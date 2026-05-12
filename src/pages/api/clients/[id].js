// src/pages/api/clients/[id].js
import { json, error, requireAuth, requireRole } from '../../../lib/apiHelpers.js';
import * as Clients from '../../../db/repositories/clients.js';

export const prerender = false;

export async function GET({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const client = Clients.findById(params.id);
    if (!client) return error('Cliente no encontrado', 404);
    return json(client);
}

export async function PUT({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const data = await request.json();
        const client = Clients.update(params.id, data);
        if (!client) return error('Cliente no encontrado', 404);
        return json({ success: true, client });
    } catch (err) {
        console.error('[clients PUT]', err);
        return error('Error interno del servidor', 500);
    }
}

export async function DELETE({ params, request }) {
    const { response } = requireRole(request, 'admin');
    if (response) return response;

    const result = Clients.remove(params.id);
    return json(result, result.success ? 200 : 400);
}
