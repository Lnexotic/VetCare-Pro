// src/db/repositories/users.js
import { getDb } from '../database.js';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

export function findAll() {
    const db = getDb();
    return db.prepare('SELECT id, username, role, full_name, email, phone, created_at FROM users').all();
}

export function count() {
    const db = getDb();
    return db.prepare('SELECT COUNT(*) as count FROM users').get().count;
}

export function findByUsername(username) {
    const db = getDb();
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
}

export function findById(id) {
    const db = getDb();
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function create({ id, username, password, role, fullName, email, phone = '' }) {
    const db = getDb();
    const hash = bcrypt.hashSync(password, SALT_ROUNDS);
    db.prepare(`
    INSERT INTO users (id, username, password, role, full_name, email, phone)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, username, hash, role, fullName, email, phone);
    return findById(id);
}

export function verifyPassword(plainText, hash) {
    return bcrypt.compareSync(plainText, hash);
}

export function update(id, { fullName, email, phone }) {
    const db = getDb();
    db.prepare(`
    UPDATE users
    SET full_name = COALESCE(?, full_name),
        email     = COALESCE(?, email),
        phone     = COALESCE(?, phone),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(fullName ?? null, email ?? null, phone ?? null, id);
    return findById(id);
}
