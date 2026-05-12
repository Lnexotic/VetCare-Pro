// src/db/repositories/veterinarians.js
import { getDb } from '../database.js';

function parseVet(row) {
    if (!row) return null;
    return {
        ...row,
        specialties: JSON.parse(row.specialties || '[]'),
        schedule: JSON.parse(row.schedule || '{}'),
    };
}

export function findAll() {
    const db = getDb();
    return db.prepare('SELECT * FROM veterinarians ORDER BY created_at DESC').all().map(parseVet);
}

export function findById(id) {
    const db = getDb();
    return parseVet(db.prepare('SELECT * FROM veterinarians WHERE id = ?').get(id));
}

export function findByUserId(userId) {
    const db = getDb();
    return parseVet(db.prepare('SELECT * FROM veterinarians WHERE user_id = ?').get(userId));
}

export function create({ id, userId, specialties = [], licenseNumber = '', schedule = {} }) {
    const db = getDb();
    db.prepare(`
    INSERT INTO veterinarians (id, user_id, specialties, license_number, schedule)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, userId, JSON.stringify(specialties), licenseNumber, JSON.stringify(schedule));
    return findById(id);
}

export function update(id, { specialties, licenseNumber, schedule }) {
    const db = getDb();
    db.prepare(`
    UPDATE veterinarians
    SET specialties    = COALESCE(?, specialties),
        license_number = COALESCE(?, license_number),
        schedule       = COALESCE(?, schedule),
        updated_at     = datetime('now')
    WHERE id = ?
  `).run(
        specialties !== undefined ? JSON.stringify(specialties) : null,
        licenseNumber ?? null,
        schedule !== undefined ? JSON.stringify(schedule) : null,
        id
    );
    return findById(id);
}
