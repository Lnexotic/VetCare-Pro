// src/pages/api/auth/logout.js
export const prerender = false;

export async function POST() {
    return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: [
            ['Content-Type', 'application/json'],
            ['Set-Cookie', 'vetcare_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'],
            ['Set-Cookie', 'vetcare_ui_session=; Path=/; SameSite=Strict; Max-Age=0'],
        ],
    });
}

