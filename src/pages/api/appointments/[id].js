// src/pages/api/appointments/[id].js
import { json, error, requireAuth, requireRole } from '../../../lib/apiHelpers.js';
import * as Appointments from '../../../db/repositories/appointments.js';
import * as Vets from '../../../db/repositories/veterinarians.js';

export const prerender = false;

const DAY_MAP = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_NAMES = {
    sunday: 'domingos', monday: 'lunes', tuesday: 'martes', wednesday: 'miércoles',
    thursday: 'jueves', friday: 'viernes', saturday: 'sábados',
};
const VALID_DURATIONS = [15, 30, 45, 60, 90, 120];

export async function GET({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const appt = Appointments.findById(params.id);
    if (!appt) return error('Cita no encontrada', 404);
    return json(appt);
}

export async function PUT({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const data = await request.json();
        const existing = Appointments.findById(params.id);
        if (!existing) return error('Cita no encontrada', 404);

        // Only run rescheduling validations if date/time/duration/vet actually CHANGED
        const isRescheduling = (data.date && data.date !== existing.date) ||
            (data.time && data.time !== existing.time) ||
            (data.duration && parseInt(data.duration) !== (existing.duration || 30)) ||
            (data.vetId && data.vetId !== existing.vet_id);

        if (isRescheduling) {
            const newDate = data.date || existing.date;
            const newTime = data.time || existing.time;
            const newDuration = data.duration ? parseInt(data.duration) : (existing.duration || 30);
            const vetId = data.vetId || existing.vet_id;

            // Validate date format
            if (data.date && !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
                return error('Formato de fecha inválido (se espera YYYY-MM-DD)');
            }

            // Validate time format
            if (data.time && !/^\d{2}:\d{2}$/.test(data.time)) {
                return error('Formato de hora inválido (se espera HH:MM)');
            }

            // Validate duration
            if (data.duration && !VALID_DURATIONS.includes(newDuration)) {
                return error(`Duración inválida. Valores permitidos: ${VALID_DURATIONS.join(', ')} minutos`);
            }

            // Block past dates (only for non-completed/non-cancelled)
            if (existing.status !== 'completed' && existing.status !== 'cancelled') {
                const now = new Date();
                now.setMinutes(now.getMinutes() - 5); // 5min grace
                const apptDate = new Date(newDate + 'T' + newTime + ':00');
                if (apptDate < now) {
                    return error('No se puede reprogramar a una fecha/hora en el pasado');
                }
            }

            // Validate vet schedule
            const vet = Vets.findById(vetId);
            if (!vet) return error('Veterinario no encontrado', 404);

            if (vet.schedule) {
                const dayOfWeek = DAY_MAP[new Date(newDate + 'T12:00').getDay()];
                const daySchedule = vet.schedule[dayOfWeek];

                if (!daySchedule || !daySchedule.available) {
                    return error(`El veterinario no está disponible los ${DAY_NAMES[dayOfWeek] || dayOfWeek}`);
                }

                if (daySchedule.start && daySchedule.end) {
                    const apptStart = Appointments.timeToMinutes(newTime);
                    const apptEnd = apptStart + newDuration;
                    const schedStart = Appointments.timeToMinutes(daySchedule.start);
                    const schedEnd = Appointments.timeToMinutes(daySchedule.end);

                    if (apptStart < schedStart) {
                        return error(`La cita no puede iniciar antes de las ${daySchedule.start}`);
                    }
                    if (apptEnd > schedEnd) {
                        return error(`La cita (${newTime} + ${newDuration}min) terminaría después del horario (${daySchedule.end})`);
                    }
                }
            }

            // Conflict check with time-range overlap
            const conflict = Appointments.hasConflict(vetId, newDate, newTime, params.id, newDuration);
            if (conflict) {
                return error(conflict.message || 'El veterinario ya tiene una cita en ese horario');
            }

            // Invalidate any existing confirmation token when rescheduling (#7)
            if (existing.confirmation_token) {
                data.confirmation_token = null;
                data.token_expires_at = null;
            }
        }

        // State transition validation (#6)
        if (data.status && data.status !== existing.status) {
            const VALID_TRANSITIONS = {
                pending:   ['confirmed', 'cancelled', 'completed'],
                confirmed: ['completed', 'cancelled'],
                completed: [],  // final state
                cancelled: [],  // final state
            };
            const allowed = VALID_TRANSITIONS[existing.status] || [];
            if (!allowed.includes(data.status)) {
                return error(`No se puede cambiar el estado de "${existing.status}" a "${data.status}"`);
            }
        }

        const appt = Appointments.update(params.id, data);
        if (!appt) return error('Cita no encontrada', 404);
        return json({ success: true, appointment: appt });
    } catch (err) {
        console.error('[appointments PUT]', err);
        return error('Error interno del servidor', 500);
    }
}

export async function DELETE({ params, request }) {
    const { response } = requireRole(request, 'admin');
    if (response) return response;

    const result = Appointments.remove(params.id);
    return json(result, result.success ? 200 : 400);
}
