// src/pages/api/users/[id].js
import { json, error, requireAuth } from '../../../lib/apiHelpers.js';
import { getDb } from '../../../db/database.js';

export const prerender = false;

export async function DELETE({ params, request }) {
    const { response, session } = requireAuth(request);
    if (response) return response;
    if (session.role !== 'admin') return error('Solo administradores', 403);

    const db = getDb();
    // Don't allow deleting yourself
    const target = db.prepare('SELECT username FROM users WHERE id = ?').get(params.id);
    if (!target) return error('Usuario no encontrado', 404);
    if (target.username === session.username) return error('No puedes eliminar tu propio usuario', 400);

    const deleted = db.prepare('DELETE FROM users WHERE id = ?').run(params.id).changes > 0;
    return json({ success: deleted });
}
