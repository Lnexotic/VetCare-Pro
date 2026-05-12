// src/pages/api/pets/[id].js
import { json, error, requireAuth, requireRole } from '../../../lib/apiHelpers.js';
import * as Pets from '../../../db/repositories/pets.js';

export const prerender = false;

export async function GET({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const pet = Pets.findById(params.id);
    if (!pet) return error('Mascota no encontrada', 404);
    return json(pet);
}

export async function PUT({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const data = await request.json();
        const pet = Pets.update(params.id, data);
        if (!pet) return error('Mascota no encontrada', 404);
        return json({ success: true, pet });
    } catch (err) {
        console.error('[pets PUT]', err);
        return error('Error interno del servidor', 500);
    }
}

export async function DELETE({ params, request }) {
    const { response } = requireRole(request, 'admin');
    if (response) return response;

    const result = Pets.remove(params.id);
    return json(result, result.success ? 200 : 400);
}
