// src/pages/api/veterinarians/[id].js
import { json, error, requireAuth, requireRole } from '../../../lib/apiHelpers.js';
import * as Vets from '../../../db/repositories/veterinarians.js';
import * as Users from '../../../db/repositories/users.js';

export const prerender = false;

export async function GET({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const vet = Vets.findById(params.id);
    if (!vet) return error('Veterinario no encontrado', 404);
    const user = Users.findById(vet.user_id);
    return json({ ...vet, fullName: user?.full_name || '', email: user?.email || '' });
}

export async function PUT({ params, request }) {
    const { session, response } = requireRole(request, 'admin');
    if (response) return response;

    try {
        const data = await request.json();
        const vet = Vets.update(params.id, data);
        if (!vet) return error('Veterinario no encontrado', 404);
        return json({ success: true, vet });
    } catch (err) {
        console.error('[vets PUT]', err);
        return error('Error interno del servidor', 500);
    }
}
