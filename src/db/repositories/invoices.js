// src/db/repositories/invoices.js
import { getDb } from '../database.js';

// Generate invoice number: INV-YYYYMM-XXXX
export function generateInvoiceNumber() {
    const db = getDb();
    const prefix = `INV-${new Date().toISOString().slice(0, 7).replace('-', '')}`;
    const last = db.prepare(`SELECT invoice_number FROM invoices WHERE invoice_number LIKE ? ORDER BY invoice_number DESC LIMIT 1`).get(`${prefix}%`);
    const seq = last ? parseInt(last.invoice_number.split('-')[2]) + 1 : 1;
    return `${prefix}-${String(seq).padStart(4, '0')}`;
}

export function getAll({ status, clientId, sortBy = 'created_at', order = 'DESC', page = 1, limit = 20 } = {}) {
    const db = getDb();
    let where = [];
    let params = [];
    if (status) { where.push('i.status = ?'); params.push(status); }
    if (clientId) { where.push('i.client_id = ?'); params.push(clientId); }
    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const allowedSort = ['created_at', 'date', 'total', 'invoice_number'];
    const col = allowedSort.includes(sortBy) ? `i.${sortBy}` : 'i.created_at';
    const dir = order === 'ASC' ? 'ASC' : 'DESC';

    const total = db.prepare(`SELECT COUNT(*) AS cnt FROM invoices i ${whereClause}`).get(...params).cnt;
    const offset = (page - 1) * limit;
    const data = db.prepare(`
        SELECT i.*, c.full_name AS client_name
        FROM invoices i
        LEFT JOIN clients c ON i.client_id = c.id
        ${whereClause}
        ORDER BY ${col} ${dir}
        LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export function getById(id) {
    const db = getDb();
    return db.prepare(`
        SELECT i.*, c.full_name AS client_name, c.email AS client_email, c.phone AS client_phone
        FROM invoices i
        LEFT JOIN clients c ON i.client_id = c.id
        WHERE i.id = ?
    `).get(id);
}

export function create({ id, clientId, appointmentId, date, dueDate, items, subtotal, taxRate, tax, total, status, paymentMethod, notes }) {
    const db = getDb();
    const invoiceNumber = generateInvoiceNumber();
    db.prepare(`
        INSERT INTO invoices (id, invoice_number, client_id, appointment_id, date, due_date, items, subtotal, tax_rate, tax, total, status, payment_method, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, invoiceNumber, clientId, appointmentId || null, date, dueDate || null, JSON.stringify(items || []), subtotal, taxRate ?? 0.16, tax, total, status || 'pending', paymentMethod || '', notes || '');
    return getById(id);
}

export function update(id, data) {
    const db = getDb();
    const sets = [];
    const params = [];
    const fields = { client_id: 'clientId', appointment_id: 'appointmentId', date: 'date', due_date: 'dueDate', status: 'status', payment_method: 'paymentMethod', notes: 'notes', subtotal: 'subtotal', tax_rate: 'taxRate', tax: 'tax', total: 'total' };
    for (const [col, key] of Object.entries(fields)) {
        if (data[key] !== undefined) { sets.push(`${col} = ?`); params.push(data[key]); }
    }
    if (data.items !== undefined) { sets.push('items = ?'); params.push(JSON.stringify(data.items)); }
    if (!sets.length) return getById(id);
    sets.push("updated_at = datetime('now')");
    params.push(id);
    db.prepare(`UPDATE invoices SET ${sets.join(', ')} WHERE id = ?`).run(...params);
    return getById(id);
}

export function remove(id) {
    const db = getDb();
    return db.prepare('DELETE FROM invoices WHERE id = ?').run(id).changes > 0;
}

export function getStats() {
    const db = getDb();
    const totals = db.prepare(`SELECT status, COUNT(*) as cnt, SUM(total) as sum FROM invoices GROUP BY status`).all();
    const overall = db.prepare(`SELECT COUNT(*) as cnt, SUM(total) as sum FROM invoices`).get();
    const paid = db.prepare(`SELECT SUM(total) as sum FROM invoices WHERE status = 'paid'`).get();
    return { byStatus: totals, total: overall, totalPaid: paid?.sum || 0 };
}
