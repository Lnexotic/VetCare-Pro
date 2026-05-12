// src/pages/api/appointments/confirm.js
// Generates a confirmation token for a pending appointment
import { json, error, requireAuth } from '../../../lib/apiHelpers.js';
import * as Appointments from '../../../db/repositories/appointments.js';
import crypto from 'crypto';

export const prerender = false;

export async function POST({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const { appointmentId } = await request.json();
        if (!appointmentId) return error('appointmentId es requerido');

        const appt = Appointments.findById(appointmentId);
        if (!appt) return error('Cita no encontrada', 404);
        if (appt.status !== 'pending') {
            return error(`Solo se pueden enviar enlaces para citas pendientes (estado actual: ${appt.status})`);
        }

        // Generate a secure token
        const token = crypto.randomBytes(32).toString('hex');

        // Token expires in 72 hours
        const expires = new Date();
        expires.setHours(expires.getHours() + 72);
        const expiresAt = expires.toISOString();

        Appointments.setConfirmationToken(appointmentId, token, expiresAt);

        // Build the public URL 
        const origin = new URL(request.url).origin;
        const confirmUrl = `${origin}/confirm/${token}`;

        return json({
            success: true,
            token,
            url: confirmUrl,
            expiresAt,
            message: 'Enlace de confirmación generado exitosamente',
        });
    } catch (err) {
        console.error('[confirm POST]', err);
        return error('Error interno del servidor', 500);
    }
}
