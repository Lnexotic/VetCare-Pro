// src/db/repositories/clients.js
import { getDb } from '../database.js';

export function findAll({ search = '', sortBy = 'created_at', order = 'DESC', page = 1, limit = 20 } = {}) {
    const db = getDb();
    const allowed = ['full_name', 'email', 'created_at'];
    const col = allowed.includes(sortBy) ? sortBy : 'created_at';
    const dir = order === 'ASC' ? 'ASC' : 'DESC';
    const offset = (Math.max(1, page) - 1) * limit;

    const conditions = [];
    const params = [];

    if (search) {
        conditions.push('(full_name LIKE ? OR email LIKE ? OR phone LIKE ?)');
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const total = db.prepare(`SELECT COUNT(*) as cnt FROM clients ${where}`).get(...params).cnt;
    const data = db.prepare(`SELECT * FROM clients ${where} ORDER BY ${col} ${dir} LIMIT ? OFFSET ?`).all(...params, limit, offset);

    return { data, total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) };
}

export function findById(id) {
    const db = getDb();
    return db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
}

export function create({ id, fullName, email, phone = '', address = '', notes = '' }) {
    const db = getDb();
    db.prepare(`
    INSERT INTO clients (id, full_name, email, phone, address, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, fullName, email, phone, address, notes);
    return findById(id);
}

export function update(id, data) {
    const db = getDb();
    const fields = [];
    const values = [];

    const map = { fullName: 'full_name', email: 'email', phone: 'phone', address: 'address', notes: 'notes' };
    for (const [jsKey, col] of Object.entries(map)) {
        if (data[jsKey] !== undefined) {
            fields.push(`${col} = ?`);
            values.push(data[jsKey]);
        }
    }
    if (fields.length === 0) return findById(id);

    fields.push("updated_at = datetime('now')");
    values.push(id);
    db.prepare(`UPDATE clients SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return findById(id);
}

export function remove(id) {
    const db = getDb();
    try {
        const result = db.prepare('DELETE FROM clients WHERE id = ?').run(id);
        if (result.changes === 0) return { success: false, message: 'Cliente no encontrado' };
        return { success: true, message: 'Cliente eliminado correctamente' };
    } catch (err) {
        if (err.message.includes('FOREIGN KEY')) {
            return { success: false, message: 'No se puede eliminar un cliente con mascotas registradas' };
        }
        throw err;
    }
}

export function count() {
    const db = getDb();
    return db.prepare('SELECT COUNT(*) as cnt FROM clients').get().cnt;
}
