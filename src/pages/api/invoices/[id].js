// src/pages/api/invoices/[id].js
import { json, error, requireAuth, requireRole } from '../../../lib/apiHelpers.js';
import * as Invoices from '../../../db/repositories/invoices.js';

export const prerender = false;

export async function GET({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const invoice = Invoices.getById(params.id);
    if (!invoice) return error('Factura no encontrada', 404);
    return json(invoice);
}

export async function PUT({ params, request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    try {
        const body = await request.json();

        // Recalculate totals if items changed
        if (body.items) {
            body.subtotal = body.items.reduce((s, i) => s + ((i.quantity || 1) * (i.price ?? i.unitPrice ?? 0)), 0);
            body.taxRate = body.taxRate ?? 0.16;
            body.tax = body.subtotal * body.taxRate;
            body.total = body.subtotal + body.tax;
        }

        const invoice = Invoices.update(params.id, body);
        if (!invoice) return error('Factura no encontrada', 404);
        return json({ success: true, invoice });
    } catch (err) {
        console.error('[invoices PUT]', err);
        return error('Error interno del servidor', 500);
    }
}

export async function DELETE({ params, request }) {
    const { response } = requireRole(request, 'admin');
    if (response) return response;

    const deleted = Invoices.remove(params.id);
    return json({ success: deleted, message: deleted ? 'Factura eliminada' : 'Factura no encontrada' });
}
