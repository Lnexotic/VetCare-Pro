// src/pages/api/appointments/index.js
import { json, error, generateId, requireAuth } from '../../../lib/apiHelpers.js';
import * as Appointments from '../../../db/repositories/appointments.js';
import * as Vets from '../../../db/repositories/veterinarians.js';

export const prerender = false;

const DAY_MAP = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_NAMES = {
    sunday: 'domingos', monday: 'lunes', tuesday: 'martes', wednesday: 'miércoles',
    thursday: 'jueves', friday: 'viernes', saturday: 'sábados',
};
const MAX_DAILY_APPOINTMENTS = 20;
const VALID_DURATIONS = [15, 30, 45, 60, 90, 120];

// ─── Shared validators ──────────────────────────────────────────────────────

function validateDateFormat(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Formato de fecha inválido (se espera YYYY-MM-DD)';
    const d = new Date(date + 'T12:00');
    if (isNaN(d.getTime())) return 'Fecha inválida';
    return null;
}

function validateTimeFormat(time) {
    if (!/^\d{2}:\d{2}$/.test(time)) return 'Formato de hora inválido (se espera HH:MM)';
    const [h, m] = time.split(':').map(Number);
    if (h < 0 || h > 23 || m < 0 || m > 59) return 'Hora fuera de rango';
    return null;
}

function validateNotPastDate(date, time) {
    const now = new Date();
    const apptDate = new Date(date + 'T' + time + ':00');
    // Allow a 5-minute grace period
    now.setMinutes(now.getMinutes() - 5);
    if (apptDate < now) return 'No se pueden crear citas en el pasado';
    return null;
}

function validateVetSchedule(vet, date, time, duration) {
    if (!vet.schedule) return null; // No schedule = always available

    const dayOfWeek = DAY_MAP[new Date(date + 'T12:00').getDay()];
    const daySchedule = vet.schedule[dayOfWeek];

    if (!daySchedule || !daySchedule.available) {
        return `El veterinario no está disponible los ${DAY_NAMES[dayOfWeek] || dayOfWeek}`;
    }

    if (daySchedule.start && daySchedule.end) {
        const apptStart = Appointments.timeToMinutes(time);
        const apptEnd = apptStart + duration;
        const schedStart = Appointments.timeToMinutes(daySchedule.start);
        const schedEnd = Appointments.timeToMinutes(daySchedule.end);

        if (apptStart < schedStart) {
            return `La cita no puede iniciar antes de las ${daySchedule.start}`;
        }
        if (apptEnd > schedEnd) {
            return `La cita (${time} + ${duration}min) terminaría después del horario del veterinario (${daySchedule.end})`;
        }
    }

    return null;
}

// ─── GET ─────────────────────────────────────────────────────────────────────

export async function GET({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    // Opportunistic cleanup of expired tokens
    try { Appointments.cleanExpiredTokens(); } catch { /* non-critical */ }

    const url = new URL(request.url);
    const petId = url.searchParams.get('petId') || undefined;
    const vetId = url.searchParams.get('vetId') || undefined;
    const clientId = url.searchParams.get('clientId') || undefined;
    const status = url.searchParams.get('status') || undefined;
    const date = url.searchParams.get('date') || undefined;
    const dateFrom = url.searchParams.get('dateFrom') || undefined;
    const dateTo = url.searchParams.get('dateTo') || undefined;
    const sortBy = url.searchParams.get('sortBy') || 'date';
    const order = url.searchParams.get('order') || 'DESC';
    const page = parseInt(url.searchParams.get('page')) || 1;
    const limit = parseInt(url.searchParams.get('limit')) || 50;

    return json(Appointments.findAll({ petId, vetId, clientId, status, date, dateFrom, dateTo, sortBy, order, page, limit }));
}

// ─── POST ────────────────────────────────────────────────────────────────────

export async function POST({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const data = await request.json();

        // 1. Required fields
        if (!data.petId || !data.vetId || !data.clientId || !data.date || !data.time) {
            return error('petId, vetId, clientId, fecha y hora son requeridos');
        }

        // 2. Format validation
        const dateErr = validateDateFormat(data.date);
        if (dateErr) return error(dateErr);

        const timeErr = validateTimeFormat(data.time);
        if (timeErr) return error(timeErr);

        // 3. Duration validation
        const duration = data.duration ? parseInt(data.duration) : 30;
        if (!VALID_DURATIONS.includes(duration)) {
            return error(`Duración inválida. Valores permitidos: ${VALID_DURATIONS.join(', ')} minutos`);
        }

        // 4. Block past dates
        const pastErr = validateNotPastDate(data.date, data.time);
        if (pastErr) return error(pastErr);

        // 5. Validate vet exists
        const vet = Vets.findById(data.vetId);
        if (!vet) return error('Veterinario no encontrado', 404);

        // 6. Validate vet schedule
        const schedErr = validateVetSchedule(vet, data.date, data.time, duration);
        if (schedErr) return error(schedErr);

        // 7. Daily limit
        const dailyCount = Appointments.countByVetAndDate(data.vetId, data.date);
        if (dailyCount >= MAX_DAILY_APPOINTMENTS) {
            return error(`El veterinario ya tiene ${MAX_DAILY_APPOINTMENTS} citas para ese día. No se pueden agendar más.`);
        }

        // 8. Conflict check with time-range overlap
        const conflict = Appointments.hasConflict(data.vetId, data.date, data.time, null, duration);
        if (conflict) {
            return error(conflict.message || 'El veterinario ya tiene una cita en ese horario');
        }

        // 9. Validate pet belongs to client
        const pet = (await import('../../../db/repositories/pets.js')).findById(data.petId);
        if (!pet) return error('Mascota no encontrada', 404);
        if (pet.client_id !== data.clientId) {
            return error('La mascota seleccionada no pertenece al cliente indicado');
        }

        const appointment = Appointments.create({ id: generateId(), ...data, duration });
        return json({ success: true, appointment }, 201);
    } catch (err) {
        console.error('[appointments POST]', err);
        if (err.message?.includes('FOREIGN KEY')) return error('Referencia inválida (mascota, veterinario o cliente no existe)');
        return error('Error interno del servidor', 500);
    }
}
