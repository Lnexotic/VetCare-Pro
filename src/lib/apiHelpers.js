// src/lib/apiHelpers.js
// Shared utilities for API endpoint handlers

import crypto from 'crypto';

const SESSION_SECRET = process.env.SESSION_SECRET || 'vetcare-dev-secret-change-in-production';

export function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

export function error(message, status = 400) {
    return json({ success: false, message }, status);
}

export function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

// ─── Session Signing ──────────────────────────────────────────────────────────

function signSession(sessionObj) {
    const payload = JSON.stringify(sessionObj);
    const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
    return `${encodeURIComponent(payload)}.${signature}`;
}

function verifySession(cookieValue) {
    const dotIndex = cookieValue.lastIndexOf('.');
    if (dotIndex === -1) return null;
    const encodedPayload = cookieValue.substring(0, dotIndex);
    const signature = cookieValue.substring(dotIndex + 1);
    let payload;
    try {
        payload = decodeURIComponent(encodedPayload);
    } catch {
        return null;
    }
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    // Buffers must be same length for timingSafeEqual; different length = invalid signature
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    try {
        return JSON.parse(payload);
    } catch {
        return null;
    }
}

// ─── Auth helpers ─────────────────────────────────────────────────────────────

export function getSession(request) {
    const cookie = request.headers.get('cookie') || '';
    const match = cookie.match(/vetcare_session=([^;]+)/);
    if (!match) return null;
    return verifySession(match[1]);
}

export function requireAuth(request) {
    const session = getSession(request);
    if (!session) return { session: null, response: error('No autorizado', 401) };
    return { session, response: null };
}

export function requireRole(request, ...roles) {
    const { session, response } = requireAuth(request);
    if (response) return { session: null, response };
    if (!roles.includes(session.role)) {
        return { session: null, response: error('Acceso denegado', 403) };
    }
    return { session, response: null };
}

// Export for use in login.js
export { signSession };

