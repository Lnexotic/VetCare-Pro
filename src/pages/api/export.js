// src/pages/api/export.js
import { requireAuth } from '../../lib/apiHelpers.js';
import { getDb } from '../../db/database.js';

export const prerender = false;

export async function GET({ request }) {
    const { response, session } = requireAuth(request);
    if (response) return response;
    if (session.role !== 'admin') {
        return new Response(JSON.stringify({ error: 'Solo administradores' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }

    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const db = getDb();

    let rows, headers, filename;

    switch (type) {
        case 'clients': {
            rows = db.prepare('SELECT id, full_name, email, phone, address, created_at FROM clients ORDER BY full_name').all();
            headers = ['ID', 'Nombre Completo', 'Email', 'Teléfono', 'Dirección', 'Fecha Registro'];
            filename = 'clientes';
            break;
        }
        case 'pets': {
            rows = db.prepare(`
                SELECT p.id, p.name, p.species, p.breed, p.age_years, p.age_months, p.weight, p.sex, c.full_name AS owner
                FROM pets p LEFT JOIN clients c ON p.client_id = c.id ORDER BY p.name
            `).all();
            headers = ['ID', 'Nombre', 'Especie', 'Raza', 'Años', 'Meses', 'Peso (kg)', 'Sexo', 'Propietario'];
            filename = 'mascotas';
            break;
        }
        case 'appointments': {
            rows = db.prepare(`
                SELECT a.id, a.date, a.time, a.status, a.reason, a.diagnosis, a.treatment, a.cost,
                       c.full_name AS client_name, p.name AS pet_name
                FROM appointments a
                LEFT JOIN clients c ON a.client_id = c.id
                LEFT JOIN pets p ON a.pet_id = p.id
                ORDER BY a.date DESC
            `).all();
            headers = ['ID', 'Fecha', 'Hora', 'Estado', 'Motivo', 'Diagnóstico', 'Tratamiento', 'Costo', 'Cliente', 'Mascota'];
            filename = 'citas';
            break;
        }
        case 'invoices': {
            rows = db.prepare(`
                SELECT i.invoice_number, i.date, i.status, i.subtotal, i.tax, i.total, i.payment_method, i.notes,
                       c.full_name AS client_name
                FROM invoices i LEFT JOIN clients c ON i.client_id = c.id ORDER BY i.date DESC
            `).all();
            headers = ['Número', 'Fecha', 'Estado', 'Subtotal', 'IVA', 'Total', 'Método Pago', 'Notas', 'Cliente'];
            filename = 'facturas';
            break;
        }
        default:
            return new Response(JSON.stringify({ error: 'type debe ser clients, pets, appointments o invoices' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    // Build CSV
    const escape = (val) => {
        if (val === null || val === undefined) return '';
        const str = String(val);
        return str.includes(',') || str.includes('"') || str.includes('\n') ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const csvLines = [headers.join(',')];
    for (const row of rows) {
        csvLines.push(Object.values(row).map(escape).join(','));
    }
    const csv = '\uFEFF' + csvLines.join('\r\n'); // BOM for Excel compatibility

    const today = new Date().toISOString().split('T')[0];
    return new Response(csv, {
        headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="vetcare_${filename}_${today}.csv"`,
        }
    });
}
