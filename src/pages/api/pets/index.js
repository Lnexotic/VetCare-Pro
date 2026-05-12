// src/pages/api/pets/index.js
import { json, error, generateId, requireAuth } from '../../../lib/apiHelpers.js';
import * as Pets from '../../../db/repositories/pets.js';

export const prerender = false;

export async function GET({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const url = new URL(request.url);
    const clientId = url.searchParams.get('clientId') || undefined;
    const search = url.searchParams.get('search') || '';
    const sortBy = url.searchParams.get('sortBy') || 'created_at';
    const order = url.searchParams.get('order') || 'DESC';
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');

    return json(Pets.findAll({ clientId, search, sortBy, order, page, limit }));
}

export async function POST({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const data = await request.json();
        if (!data.clientId || !data.name || !data.species) {
            return error('clientId, nombre y especie son requeridos');
        }
        const pet = Pets.create({
            id: generateId(),
            clientId: data.clientId,
            name: data.name,
            species: data.species,
            breed: data.breed,
            birthDate: data.birthDate || null,
            ageYears: data.ageYears || 0,
            ageMonths: data.ageMonths || 0,
            weight: data.weight || 0,
            color: data.color || '',
            sex: data.sex || 'Desconocido',
            notes: data.notes || '',
        });
        return json({ success: true, pet }, 201);
    } catch (err) {
        console.error('[pets POST]', err);
        if (err.message?.includes('FOREIGN KEY')) return error('Cliente no encontrado');
        return error('Error interno del servidor', 500);
    }
}
