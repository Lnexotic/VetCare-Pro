// src/db/repositories/medicalHistory.js
import { getDb } from '../database.js';

// ─── Vaccines ─────────────────────────────────────────────────────────────────

export function getVaccines(petId) {
    const db = getDb();
    return db.prepare('SELECT * FROM vaccines WHERE pet_id = ? ORDER BY date DESC').all(petId);
}

export function addVaccine(petId, { id, name, date, nextDate = null, batch = '', vetName = '', notes = '' }) {
    const db = getDb();
    db.prepare(`
    INSERT INTO vaccines (id, pet_id, name, date, next_date, batch, vet_name, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, petId, name, date, nextDate, batch, vetName, notes);
    return db.prepare('SELECT * FROM vaccines WHERE id = ?').get(id);
}

export function deleteVaccine(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM vaccines WHERE id = ?').run(id);
    return result.changes > 0;
}

// ─── Visits ───────────────────────────────────────────────────────────────────

export function getVisits(petId) {
    const db = getDb();
    return db.prepare('SELECT * FROM visits WHERE pet_id = ? ORDER BY date DESC').all(petId);
}

export function addVisit(petId, { id, date, reason, diagnosis = '', treatment = '', vetName = '', cost = 0, notes = '' }) {
    const db = getDb();
    db.prepare(`
    INSERT INTO visits (id, pet_id, date, reason, diagnosis, treatment, vet_name, cost, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, petId, date, reason, diagnosis, treatment, vetName, cost, notes);
    return db.prepare('SELECT * FROM visits WHERE id = ?').get(id);
}

export function deleteVisit(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM visits WHERE id = ?').run(id);
    return result.changes > 0;
}

// ─── Timeline (vaccines + visits merged) ─────────────────────────────────────

export function getTimeline(petId) {
    const vaccines = getVaccines(petId).map(v => ({ ...v, type: 'vaccine' }));
    const visits = getVisits(petId).map(v => ({ ...v, type: 'visit' }));
    return [...vaccines, ...visits].sort((a, b) => new Date(b.date) - new Date(a.date));
}

// ─── Upcoming vaccines (for reminders) ───────────────────────────────────────

export function getUpcomingVaccines(petId, daysAhead = 30) {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const future = new Date();
    future.setDate(future.getDate() + daysAhead);
    const futureStr = future.toISOString().split('T')[0];

    return db.prepare(`
    SELECT * FROM vaccines
    WHERE pet_id = ? AND next_date IS NOT NULL AND next_date BETWEEN ? AND ?
    ORDER BY next_date ASC
  `).all(petId, today, futureStr);
}
