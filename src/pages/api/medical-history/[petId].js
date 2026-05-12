// src/pages/api/medical-history/[petId].js
import { json, error, generateId, requireAuth } from '../../../lib/apiHelpers.js';
import * as MH from '../../../db/repositories/medicalHistory.js';

export const prerender = false;

export async function GET({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const url = new URL(request.url);
    const type = url.searchParams.get('type'); // 'vaccines' | 'visits' | 'timeline'

    const petId = params.petId;
    if (type === 'vaccines') return json(MH.getVaccines(petId));
    if (type === 'visits') return json(MH.getVisits(petId));
    if (type === 'upcoming') return json(MH.getUpcomingVaccines(petId));
    // Default: full timeline
    return json(MH.getTimeline(petId));
}

export async function POST({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const body = await request.json();
        const petId = params.petId;

        if (body.type === 'vaccine') {
            if (!body.name || !body.date) return error('Nombre y fecha de vacuna son requeridos');
            const record = MH.addVaccine(petId, { id: generateId(), ...body });
            return json({ success: true, record }, 201);
        }

        if (body.type === 'visit') {
            if (!body.date || !body.reason) return error('Fecha y motivo de visita son requeridos');
            const record = MH.addVisit(petId, { id: generateId(), ...body });
            return json({ success: true, record }, 201);
        }

        return error('type debe ser "vaccine" o "visit"');
    } catch (err) {
        console.error('[medical-history POST]', err);
        return error('Error interno del servidor', 500);
    }
}

export async function DELETE({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const url = new URL(request.url);
    const recordId = url.searchParams.get('recordId');
    const type = url.searchParams.get('type');

    if (!recordId || !type) return error('recordId y type son requeridos');

    let deleted = false;
    if (type === 'vaccine') deleted = MH.deleteVaccine(recordId);
    else if (type === 'visit') deleted = MH.deleteVisit(recordId);
    else return error('type debe ser "vaccine" o "visit"');

    return json({ success: deleted, message: deleted ? 'Registro eliminado' : 'Registro no encontrado' });
}
