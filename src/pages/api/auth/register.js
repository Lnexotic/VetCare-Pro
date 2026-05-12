// src/pages/api/auth/register.js
import { json, error, generateId } from '../../../lib/apiHelpers.js';
import * as Users from '../../../db/repositories/users.js';
import * as Vets from '../../../db/repositories/veterinarians.js';

export const prerender = false;

const DEFAULT_SCHEDULE = {
    monday: { start: '09:00', end: '17:00', available: true },
    tuesday: { start: '09:00', end: '17:00', available: true },
    wednesday: { start: '09:00', end: '17:00', available: true },
    thursday: { start: '09:00', end: '17:00', available: true },
    friday: { start: '09:00', end: '17:00', available: true },
    saturday: { start: '09:00', end: '13:00', available: false },
    sunday: { start: '00:00', end: '00:00', available: false },
};

export async function POST({ request }) {
    try {
        const { username, fullName, email, role, password } = await request.json();

        if (!username || !fullName || !email || !role || !password) {
            return error('Todos los campos son requeridos');
        }
        if (!['admin', 'veterinarian', 'client', 'secretary'].includes(role)) {
            return error('Rol inválido');
        }
        if (password.length < 6) {
            return error('La contraseña debe tener al menos 6 caracteres');
        }

        const existing = Users.findByUsername(username);
        if (existing) return error('El usuario ya existe');

        const userId = generateId();
        Users.create({ id: userId, username, password, role, fullName, email });

        if (role === 'veterinarian') {
            Vets.create({ id: generateId(), userId, schedule: DEFAULT_SCHEDULE });
        }

        return json({ success: true, message: '¡Cuenta creada exitosamente!' }, 201);
    } catch (err) {
        console.error('[register]', err);
        if (err.message?.includes('UNIQUE')) return error('El email o usuario ya está registrado');
        return error('Error interno del servidor', 500);
    }
}
