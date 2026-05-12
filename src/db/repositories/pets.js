// src/db/repositories/pets.js
import { getDb } from '../database.js';

// Helper: calculate age from birth_date
export function calcAge(birthDate) {
    if (!birthDate) return { years: 0, months: 0 };
    const birth = new Date(birthDate);
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    if (months < 0) { years--; months += 12; }
    if (now.getDate() < birth.getDate()) months--;
    if (months < 0) { years--; months += 12; }
    return { years: Math.max(0, years), months: Math.max(0, months) };
}

export function findAll({ clientId, search = '', sortBy = 'created_at', order = 'DESC', page = 1, limit = 20 } = {}) {
    const db = getDb();
    const allowed = ['name', 'species', 'breed', 'created_at', 'age_years'];
    const col = allowed.includes(sortBy) ? sortBy : 'created_at';
    const dir = order === 'ASC' ? 'ASC' : 'DESC';
    const offset = (Math.max(1, page) - 1) * limit;

    const conditions = [];
    const params = [];

    if (clientId) { conditions.push('client_id = ?'); params.push(clientId); }
    if (search) {
        conditions.push('(name LIKE ? OR species LIKE ? OR breed LIKE ?)');
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const total = db.prepare(`SELECT COUNT(*) as cnt FROM pets ${where}`).get(...params).cnt;
    const data = db.prepare(`SELECT * FROM pets ${where} ORDER BY ${col} ${dir} LIMIT ? OFFSET ?`).all(...params, limit, offset);

    return { data, total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) };
}

export function findById(id) {
    const db = getDb();
    return db.prepare('SELECT * FROM pets WHERE id = ?').get(id);
}

export function create({ id, clientId, name, species, breed = '', birthDate = null, ageYears = 0, ageMonths = 0, weight = 0, color = '', sex = 'Desconocido', notes = '' }) {
    const db = getDb();
    // If birth date provided, auto-calculate age
    let finalYears = ageYears;
    let finalMonths = ageMonths;
    if (birthDate) {
        const calc = calcAge(birthDate);
        finalYears = calc.years;
        finalMonths = calc.months;
    }
    db.prepare(`
    INSERT INTO pets (id, client_id, name, species, breed, birth_date, age_years, age_months, weight, color, sex, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, clientId, name, species, breed, birthDate, finalYears, finalMonths, weight, color, sex, notes);
    return findById(id);
}

export function update(id, data) {
    const db = getDb();
    const fields = [];
    const values = [];

    // If birth_date is being updated, recalculate age
    if (data.birthDate !== undefined) {
        const calc = calcAge(data.birthDate);
        data.ageYears = calc.years;
        data.ageMonths = calc.months;
    }

    const map = {
        name: 'name', species: 'species', breed: 'breed',
        birthDate: 'birth_date', ageYears: 'age_years', ageMonths: 'age_months',
        weight: 'weight', color: 'color', sex: 'sex', notes: 'notes'
    };
    for (const [jsKey, col] of Object.entries(map)) {
        if (data[jsKey] !== undefined) {
            fields.push(`${col} = ?`);
            values.push(data[jsKey]);
        }
    }
    if (fields.length === 0) return findById(id);

    fields.push("updated_at = datetime('now')");
    values.push(id);
    db.prepare(`UPDATE pets SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return findById(id);
}

export function remove(id) {
    const db = getDb();
    try {
        const result = db.prepare('DELETE FROM pets WHERE id = ?').run(id);
        if (result.changes === 0) return { success: false, message: 'Mascota no encontrada' };
        return { success: true, message: 'Mascota eliminada correctamente' };
    } catch (err) {
        if (err.message.includes('FOREIGN KEY')) {
            return { success: false, message: 'No se puede eliminar una mascota con citas registradas' };
        }
        throw err;
    }
}
