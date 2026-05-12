// src/pages/api/users/index.js
import { json, requireAuth } from '../../../lib/apiHelpers.js';
import { getDb } from '../../../db/database.js';

export const prerender = false;

export async function GET({ request }) {
    const { response, session } = requireAuth(request);
    if (response) return response;
    if (session.role !== 'admin') return json([], 200);

    const db = getDb();
    const users = db.prepare('SELECT id, username, full_name, email, phone, role, created_at FROM users ORDER BY created_at DESC').all();
    return json(users);
}
