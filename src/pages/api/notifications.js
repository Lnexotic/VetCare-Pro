// src/pages/api/notifications.js
import { json, requireAuth } from '../../lib/apiHelpers.js';
import { getDb } from '../../db/database.js';

export const prerender = false;

export async function GET({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const in7 = new Date(); in7.setDate(in7.getDate() + 7);
    const in7Str = in7.toISOString().split('T')[0];
    const in30 = new Date(); in30.setDate(in30.getDate() + 30);
    const in30Str = in30.toISOString().split('T')[0];

    const notifications = [];

    // 1. Today's appointments
    const todayAppts = db.prepare(`
        SELECT a.*, c.full_name AS client_name, p.name AS pet_name
        FROM appointments a
        LEFT JOIN clients c ON a.client_id = c.id
        LEFT JOIN pets p ON a.pet_id = p.id
        WHERE a.date = ? AND a.status != 'cancelled'
        ORDER BY a.time ASC
    `).all(today);

    todayAppts.forEach(a => {
        notifications.push({
            id: `appt-today-${a.id}`,
            type: 'appointment_today',
            priority: 'high',
            icon: 'fa-calendar-check',
            color: 'blue',
            title: `Cita hoy a las ${a.time || '—'}`,
            message: `${a.client_name || 'Cliente'} — ${a.pet_name || 'Mascota'}${a.reason ? ': ' + a.reason : ''}`,
            date: today,
            link: '/appointments',
        });
    });

    // 2. Tomorrow's appointments
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    const tomorrowAppts = db.prepare(`
        SELECT a.*, c.full_name AS client_name, p.name AS pet_name
        FROM appointments a
        LEFT JOIN clients c ON a.client_id = c.id
        LEFT JOIN pets p ON a.pet_id = p.id
        WHERE a.date = ? AND a.status != 'cancelled'
        ORDER BY a.time ASC
    `).all(tomorrowStr);

    if (tomorrowAppts.length > 0) {
        notifications.push({
            id: `appt-tomorrow-summary`,
            type: 'appointment_tomorrow',
            priority: 'medium',
            icon: 'fa-calendar-day',
            color: 'purple',
            title: `${tomorrowAppts.length} cita(s) mañana`,
            message: tomorrowAppts.map(a => `${a.time || '—'} ${a.pet_name || ''}`).join(', '),
            date: tomorrowStr,
            link: '/calendar',
        });
    }

    // 3. Overdue vaccines (next_date < today)
    const overdueVaccines = db.prepare(`
        SELECT v.*, p.name AS pet_name, c.full_name AS client_name
        FROM vaccines v
        LEFT JOIN pets p ON v.pet_id = p.id
        LEFT JOIN clients c ON p.client_id = c.id
        WHERE v.next_date IS NOT NULL AND v.next_date < ?
        ORDER BY v.next_date ASC
        LIMIT 20
    `).all(today);

    overdueVaccines.forEach(v => {
        notifications.push({
            id: `vaccine-overdue-${v.id}`,
            type: 'vaccine_overdue',
            priority: 'critical',
            icon: 'fa-exclamation-triangle',
            color: 'red',
            title: `Vacuna VENCIDA: ${v.name}`,
            message: `${v.pet_name || 'Mascota'} (${v.client_name || 'Cliente'}) — Venció: ${v.next_date}`,
            date: v.next_date,
            link: `/medical-history?petId=${v.pet_id}`,
        });
    });

    // 4. Upcoming vaccines (next 7 days)
    const urgentVaccines = db.prepare(`
        SELECT v.*, p.name AS pet_name, c.full_name AS client_name
        FROM vaccines v
        LEFT JOIN pets p ON v.pet_id = p.id
        LEFT JOIN clients c ON p.client_id = c.id
        WHERE v.next_date IS NOT NULL AND v.next_date BETWEEN ? AND ?
        ORDER BY v.next_date ASC
    `).all(today, in7Str);

    urgentVaccines.forEach(v => {
        notifications.push({
            id: `vaccine-urgent-${v.id}`,
            type: 'vaccine_upcoming',
            priority: 'high',
            icon: 'fa-syringe',
            color: 'yellow',
            title: `Vacuna próxima: ${v.name}`,
            message: `${v.pet_name || 'Mascota'} (${v.client_name || 'Cliente'}) — ${v.next_date}`,
            date: v.next_date,
            link: `/medical-history?petId=${v.pet_id}`,
        });
    });

    // 5. Upcoming vaccines (8-30 days)
    const soonVaccines = db.prepare(`
        SELECT v.*, p.name AS pet_name, c.full_name AS client_name
        FROM vaccines v
        LEFT JOIN pets p ON v.pet_id = p.id
        LEFT JOIN clients c ON p.client_id = c.id
        WHERE v.next_date IS NOT NULL AND v.next_date BETWEEN ? AND ?
        ORDER BY v.next_date ASC
    `).all(in7Str, in30Str);

    soonVaccines.forEach(v => {
        notifications.push({
            id: `vaccine-soon-${v.id}`,
            type: 'vaccine_soon',
            priority: 'low',
            icon: 'fa-syringe',
            color: 'green',
            title: `Vacuna en ${Math.ceil((new Date(v.next_date) - new Date()) / 86400000)} días: ${v.name}`,
            message: `${v.pet_name || 'Mascota'} (${v.client_name || 'Cliente'}) — ${v.next_date}`,
            date: v.next_date,
            link: `/medical-history?petId=${v.pet_id}`,
        });
    });

    // 6. Pending appointments (not confirmed yet)
    const pendingAppts = db.prepare(`
        SELECT a.*, c.full_name AS client_name, p.name AS pet_name
        FROM appointments a
        LEFT JOIN clients c ON a.client_id = c.id
        LEFT JOIN pets p ON a.pet_id = p.id
        WHERE a.status = 'pending' AND a.date >= ?
        ORDER BY a.date ASC
        LIMIT 10
    `).all(today);

    if (pendingAppts.length > 0) {
        notifications.push({
            id: 'appts-pending',
            type: 'appointments_pending',
            priority: 'medium',
            icon: 'fa-clock',
            color: 'amber',
            title: `${pendingAppts.length} cita(s) por confirmar`,
            message: pendingAppts.slice(0, 3).map(a => `${a.date} ${a.pet_name || ''}`).join(', ') + (pendingAppts.length > 3 ? '...' : ''),
            date: today,
            link: '/appointments',
        });
    }

    // Sort: critical first, then high, then by date
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    notifications.sort((a, b) => (priorityOrder[a.priority] || 9) - (priorityOrder[b.priority] || 9));

    return json({
        notifications,
        count: notifications.length,
        critical: notifications.filter(n => n.priority === 'critical').length,
        high: notifications.filter(n => n.priority === 'high').length,
    });
}
