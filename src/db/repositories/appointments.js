// src/db/repositories/appointments.js
import { getDb } from '../database.js';

export function findAll({ petId, vetId, clientId, status, date, dateFrom, dateTo, sortBy = 'date', order = 'DESC', page = 1, limit = 50 } = {}) {
    const db = getDb();
    const allowed = ['date', 'status', 'created_at', 'cost'];
    const col = allowed.includes(sortBy) ? sortBy : 'date';
    const dir = order === 'ASC' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (petId) { conditions.push('pet_id = ?'); params.push(petId); }
    if (vetId) { conditions.push('vet_id = ?'); params.push(vetId); }
    if (clientId) { conditions.push('client_id = ?'); params.push(clientId); }
    if (status) { conditions.push('status = ?'); params.push(status); }
    if (date) { conditions.push('date = ?'); params.push(date); }
    if (dateFrom) { conditions.push('date >= ?'); params.push(dateFrom); }
    if (dateTo) { conditions.push('date <= ?'); params.push(dateTo); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const total = db.prepare(`SELECT COUNT(*) as count FROM appointments ${where}`).get(...params).count;
    const offset = (Math.max(1, page) - 1) * limit;
    const data = db.prepare(`SELECT * FROM appointments ${where} ORDER BY ${col} ${dir}, time ${dir} LIMIT ? OFFSET ?`).all(...params, limit, offset);

    return { data, total, page, limit };
}

export function findById(id) {
    const db = getDb();
    return db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
}

export function create({ id, petId, vetId, clientId, date, time, reason = '', notes = '', duration = 30 }) {
    const db = getDb();
    db.prepare(`
    INSERT INTO appointments (id, pet_id, vet_id, client_id, date, time, reason, notes, duration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, petId, vetId, clientId, date, time, reason, notes, duration);
    return findById(id);
}

export function update(id, data) {
    const db = getDb();
    const fields = [];
    const values = [];

    const map = {
        status: 'status', diagnosis: 'diagnosis', treatment: 'treatment',
        cost: 'cost', notes: 'notes', date: 'date', time: 'time', reason: 'reason',
        cancellationReason: 'cancellation_reason', duration: 'duration',
        clientId: 'client_id', petId: 'pet_id', vetId: 'vet_id',
        confirmation_token: 'confirmation_token', token_expires_at: 'token_expires_at',
        vetRescheduleRequest: 'vet_reschedule_request',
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
    db.prepare(`UPDATE appointments SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return findById(id);
}

export function remove(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
    if (result.changes === 0) return { success: false, message: 'Cita no encontrada' };
    return { success: true, message: 'Cita eliminada correctamente' };
}

// ─── Time Helpers ───────────────────────────────────────────────────────────

/** Convert "HH:MM" to total minutes since midnight */
function timeToMinutes(t) {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
}

/** Convert total minutes to "HH:MM" */
function minutesToTime(mins) {
    const h = String(Math.floor(mins / 60)).padStart(2, '0');
    const m = String(mins % 60).padStart(2, '0');
    return `${h}:${m}`;
}

// Check for scheduling conflicts using time-range overlap:
// Two intervals [startA, endA) and [startB, endB) overlap when startA < endB AND startB < endA
export function hasConflict(vetId, date, time, excludeId = null, duration = 30) {
    const db = getDb();
    const newStart = timeToMinutes(time);
    const newEnd = newStart + duration;

    let query = `
    SELECT id, time, duration FROM appointments
    WHERE vet_id = ? AND date = ? AND status NOT IN ('cancelled')
  `;
    const params = [vetId, date];
    if (excludeId) { query += ' AND id != ?'; params.push(excludeId); }

    const existing = db.prepare(query).all(...params);
    for (const appt of existing) {
        const existStart = timeToMinutes(appt.time);
        const existEnd = existStart + (appt.duration || 30);
        // Overlap check: startA < endB AND startB < endA
        if (newStart < existEnd && existStart < newEnd) {
            return { conflict: true, with: appt, message: `Conflicto con cita existente de ${appt.time} a ${minutesToTime(existEnd)}` };
        }
    }
    return false;
}

// Count appointments for a vet on a specific date (excluding cancelled)
export function countByVetAndDate(vetId, date) {
    const db = getDb();
    return db.prepare(`
    SELECT COUNT(*) as count FROM appointments
    WHERE vet_id = ? AND date = ? AND status NOT IN ('cancelled')
  `).get(vetId, date).count;
}

// Clean up expired confirmation tokens
export function cleanExpiredTokens() {
    const db = getDb();
    const result = db.prepare(`
    UPDATE appointments
    SET confirmation_token = NULL, token_expires_at = NULL
    WHERE token_expires_at IS NOT NULL AND token_expires_at < datetime('now')
  `).run();
    return result.changes;
}

// Export time helpers for use in API validation
export { timeToMinutes, minutesToTime };

// ─── Confirmation Token System ──────────────────────────────────────────────

export function setConfirmationToken(id, token, expiresAt) {
    const db = getDb();
    db.prepare(`
    UPDATE appointments SET confirmation_token = ?, token_expires_at = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(token, expiresAt, id);
    return findById(id);
}

export function findByToken(token) {
    const db = getDb();
    return db.prepare(`
    SELECT a.*, c.full_name AS client_name, c.phone AS client_phone, c.email AS client_email,
           p.name AS pet_name, p.species AS pet_species,
           v.user_id AS vet_user_id
    FROM appointments a
    LEFT JOIN clients c ON a.client_id = c.id
    LEFT JOIN pets p ON a.pet_id = p.id
    LEFT JOIN veterinarians v ON a.vet_id = v.id
    LEFT JOIN users u ON v.user_id = u.id
    WHERE a.confirmation_token = ?
  `).get(token);
}

export function findByTokenWithVetName(token) {
    const db = getDb();
    return db.prepare(`
    SELECT a.*, c.full_name AS client_name, c.phone AS client_phone, c.email AS client_email,
           p.name AS pet_name, p.species AS pet_species, p.breed AS pet_breed,
           u.full_name AS vet_name
    FROM appointments a
    LEFT JOIN clients c ON a.client_id = c.id
    LEFT JOIN pets p ON a.pet_id = p.id
    LEFT JOIN veterinarians v ON a.vet_id = v.id
    LEFT JOIN users u ON v.user_id = u.id
    WHERE a.confirmation_token = ?
  `).get(token);
}

export function respondToConfirmation(token, accepted) {
    const db = getDb();
    const newStatus = accepted ? 'confirmed' : 'cancelled';
    const reason = accepted ? '' : 'Rechazada por el cliente vía enlace de confirmación';

    const stmt = db.prepare(`
    UPDATE appointments
    SET status = ?,
        cancellation_reason = CASE WHEN ? = 'cancelled' THEN ? ELSE cancellation_reason END,
        confirmation_token = NULL,
        token_expires_at = NULL,
        updated_at = datetime('now')
    WHERE confirmation_token = ? AND status = 'pending'
  `);
    const result = stmt.run(newStatus, newStatus, reason, token);
    return result.changes > 0;
}
