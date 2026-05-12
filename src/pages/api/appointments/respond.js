// src/pages/api/appointments/respond.js
// Public endpoint — no auth required. Handles client confirmation/decline via token
import { json, error } from '../../../lib/apiHelpers.js';
import * as Appointments from '../../../db/repositories/appointments.js';

export const prerender = false;

export async function POST({ request }) {
    try {
        const { token, action } = await request.json();

        if (!token) return error('Token es requerido');
        if (!['confirm', 'decline'].includes(action)) {
            return error('Acción inválida. Debe ser "confirm" o "decline"');
        }

        // Find the appointment by token
        const appt = Appointments.findByToken(token);
        if (!appt) return error('Enlace no válido o ya fue utilizado', 404);

        // Check if already responded
        if (appt.status !== 'pending') {
            return error(`Esta cita ya fue ${appt.status === 'confirmed' ? 'confirmada' : appt.status === 'cancelled' ? 'cancelada' : 'procesada'}`);
        }

        // Check expiration
        if (appt.token_expires_at && new Date(appt.token_expires_at) < new Date()) {
            return error('Este enlace de confirmación ha expirado. Contacte a la clínica para reprogramar.');
        }

        const accepted = action === 'confirm';
        const updated = Appointments.respondToConfirmation(token, accepted);

        if (!updated) return error('No se pudo procesar la respuesta', 500);

        return json({
            success: true,
            action,
            message: accepted
                ? '¡Cita confirmada exitosamente! Te esperamos.'
                : 'La cita ha sido cancelada. Puedes contactar a la clínica para reprogramar.',
        });
    } catch (err) {
        console.error('[respond POST]', err);
        return error('Error interno del servidor', 500);
    }
}
