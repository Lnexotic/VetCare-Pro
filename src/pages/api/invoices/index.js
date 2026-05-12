// src/pages/api/invoices/index.js
import { json, error, generateId, requireAuth } from '../../../lib/apiHelpers.js';
import * as Invoices from '../../../db/repositories/invoices.js';

export const prerender = false;

export async function GET({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const url = new URL(request.url);
    const status = url.searchParams.get('status') || undefined;
    const clientId = url.searchParams.get('clientId') || undefined;
    const sortBy = url.searchParams.get('sortBy') || 'created_at';
    const order = url.searchParams.get('order') || 'DESC';
    const page = parseInt(url.searchParams.get('page')) || 1;
    const limit = parseInt(url.searchParams.get('limit')) || 20;

    if (url.searchParams.get('stats') === 'true') {
        return json(Invoices.getStats());
    }

    return json(Invoices.getAll({ status, clientId, sortBy, order, page, limit }));
}

export async function POST({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const body = await request.json();
        if (!body.clientId) return error('clientId es requerido');
        if (!body.items || !body.items.length) return error('Se requiere al menos un item');

        const subtotal = body.items.reduce((s, i) => s + ((i.quantity || 1) * (i.price ?? i.unitPrice ?? 0)), 0);
        const taxRate = body.taxRate ?? 0.16;
        const tax = subtotal * taxRate;
        const total = subtotal + tax;

        const invoice = Invoices.create({
            id: generateId(),
            clientId: body.clientId,
            appointmentId: body.appointmentId,
            date: body.date || new Date().toISOString().split('T')[0],
            dueDate: body.dueDate,
            items: body.items,
            subtotal,
            taxRate,
            tax,
            total,
            status: body.status || 'pending',
            paymentMethod: body.paymentMethod || '',
            notes: body.notes || '',
        });

        return json({ success: true, invoice }, 201);
    } catch (err) {
        console.error('[invoices POST]', err);
        return error('Error interno del servidor', 500);
    }
}
