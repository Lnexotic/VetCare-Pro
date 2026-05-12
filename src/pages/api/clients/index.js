// src/pages/api/clients/index.js
import { json, error, generateId, requireAuth, requireRole } from '../../../lib/apiHelpers.js';
import * as Clients from '../../../db/repositories/clients.js';

export const prerender = false;

export async function GET({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const url = new URL(request.url);
    const search = url.searchParams.get('search') || '';
    const sortBy = url.searchParams.get('sortBy') || 'created_at';
    const order = url.searchParams.get('order') || 'DESC';
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');

    return json(Clients.findAll({ search, sortBy, order, page, limit }));
}

export async function POST({ request }) {
    const { response } = requireRole(request, 'admin', 'veterinarian');
    if (response) return response;

    try {
        const data = await request.json();
        if (!data.fullName || !data.email) return error('Nombre y email son requeridos');

        const client = Clients.create({ id: generateId(), ...data });
        return json({ success: true, client }, 201);
    } catch (err) {
        console.error('[clients POST]', err);
        if (err.message?.includes('UNIQUE')) return error('El email ya está registrado');
        return error('Error interno del servidor', 500);
    }
}
