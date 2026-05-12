// ========== STORAGE LIBRARY (API-backed) ==========
// All data is now persisted in SQLite via server API endpoints.
// This module keeps the same function signatures as before so components don't need to change.

// ─── Utilities ────────────────────────────────────────────────────────────────

export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleString('es-ES', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

/** Format age_years + age_months into a readable string */
export function formatAge(years, months) {
  const parts = [];
  if (years > 0) parts.push(`${years} año${years !== 1 ? 's' : ''}`);
  if (months > 0) parts.push(`${months} mes${months !== 1 ? 'es' : ''}`);
  return parts.length ? parts.join(' y ') : 'Menos de 1 mes';
}

// ─── Session (client-side only — cookie is managed by the server) ─────────────

let _session = null;

export function loadSession() {
  if (_session) return _session;
  // Try to read from a non-HttpOnly cookie set by the server for UI purposes
  const match = document.cookie.match(/vetcare_ui_session=([^;]+)/);
  if (match) {
    try { _session = JSON.parse(decodeURIComponent(match[1])); } catch { }
  }
  return _session;
}

export function saveSession(session) {
  _session = session;
  if (session) {
    document.cookie = `vetcare_ui_session=${encodeURIComponent(JSON.stringify(session))}; Path=/; SameSite=Strict; Max-Age=86400`;
  } else {
    document.cookie = 'vetcare_ui_session=; Path=/; SameSite=Strict; Max-Age=0';
  }
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export async function register(username, fullName, email, role, password) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, fullName, email, role, password }),
  });
  return res.json();
}

export async function login(username, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (data.success) saveSession(data.session);
  return data;
}

export async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  saveSession(null);
}

// ─── Clients ──────────────────────────────────────────────────────────────────

export async function loadClients({ search = '', sortBy = 'created_at', order = 'DESC', page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({ search, sortBy, order, page, limit });
  const res = await fetch(`/api/clients?${params}`);
  return res.json(); // { data, total, page, limit, totalPages }
}

export async function createClient(clientData) {
  const res = await fetch('/api/clients', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clientData),
  });
  const data = await res.json();
  return data.client || null;
}

export async function updateClient(id, clientData) {
  const res = await fetch(`/api/clients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clientData),
  });
  const data = await res.json();
  return data.client || null;
}

export async function deleteClient(id) {
  const res = await fetch(`/api/clients/${id}`, { method: 'DELETE' });
  return res.json();
}

// ─── Pets ─────────────────────────────────────────────────────────────────────

export async function loadPets({ clientId, search = '', sortBy = 'created_at', order = 'DESC', page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({ search, sortBy, order, page, limit });
  if (clientId) params.set('clientId', clientId);
  const res = await fetch(`/api/pets?${params}`);
  return res.json(); // { data, total, page, limit, totalPages }
}

export async function createPet(petData) {
  const res = await fetch('/api/pets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(petData),
  });
  const data = await res.json();
  return data.pet || null;
}

export async function updatePet(id, petData) {
  const res = await fetch(`/api/pets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(petData),
  });
  const data = await res.json();
  return data.pet || null;
}

export async function deletePet(id) {
  const res = await fetch(`/api/pets/${id}`, { method: 'DELETE' });
  return res.json();
}

// ─── Appointments ─────────────────────────────────────────────────────────────

export async function loadAppointments(filters = {}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== '') params.set(k, v);
  }
  const res = await fetch(`/api/appointments?${params}`);
  return res.json(); // Returns { data, total, page, limit }
}

export async function createAppointment(apptData) {
  const res = await fetch('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apptData),
  });
  return res.json();
}

export async function updateAppointment(id, apptData) {
  const res = await fetch(`/api/appointments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apptData),
  });
  return res.json();
}

export async function deleteAppointment(id) {
  const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
  return res.json();
}

// ─── Veterinarians ────────────────────────────────────────────────────────────

export async function loadVeterinarians() {
  const res = await fetch('/api/veterinarians');
  return res.json();
}

export async function updateVeterinarian(id, vetData) {
  const res = await fetch(`/api/veterinarians/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(vetData),
  });
  const data = await res.json();
  return data.vet || null;
}

// ─── Appointment Confirmation ─────────────────────────────────────────────────

export async function generateConfirmationLink(appointmentId) {
  const res = await fetch('/api/appointments/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appointmentId }),
  });
  return res.json();
}

export async function cancelAppointmentWithReason(id, cancellationReason) {
  return updateAppointment(id, { status: 'cancelled', cancellationReason });
}

// ─── Seed ─────────────────────────────────────────────────────────────────────

export async function seedData(force = false) {
  const res = await fetch('/api/seed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ force }),
  });
  return res.json();
}
