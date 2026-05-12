// src/pages/api/auth/login.js
import { json, error, generateId, signSession } from '../../../lib/apiHelpers.js';
import * as Users from '../../../db/repositories/users.js';

export const prerender = false;

export async function POST({ request }) {
    try {
        const { username, password } = await request.json();
        if (!username || !password) return error('Usuario y contraseña son requeridos');

        const user = Users.findByUsername(username);
        if (!user || !Users.verifyPassword(password, user.password)) {
            return error('Usuario o contraseña incorrectos', 401);
        }

        const session = {
            id: user.id,
            username: user.username,
            role: user.role,
            fullName: user.full_name,
            email: user.email,
        };

        // Signed cookie for server-side auth (HttpOnly — JS can't read it)
        const signedValue = signSession(session);
        // Plain cookie for client-side UI (non-HttpOnly — JS can read it)
        const uiValue = encodeURIComponent(JSON.stringify(session));

        return new Response(JSON.stringify({ success: true, session, message: `¡Bienvenido, ${user.full_name}!` }), {
            status: 200,
            headers: [
                ['Content-Type', 'application/json'],
                ['Set-Cookie', `vetcare_session=${signedValue}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`],
                ['Set-Cookie', `vetcare_ui_session=${uiValue}; Path=/; SameSite=Strict; Max-Age=86400`],
            ],
        });
    } catch (err) {
        console.error('[login]', err);
        return error('Error interno del servidor', 500);
    }
}

