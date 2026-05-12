// src/pages/api/seed.js
// POST /api/seed — inserts realistic test data: clients, pets, appointments, vaccines, visits, invoices
// Only works if DB has fewer than 10 clients (prevents accidental re-seeding)

import { json, error, generateId, requireRole } from '../../lib/apiHelpers.js';
import * as Users from '../../db/repositories/users.js';
import * as Clients from '../../db/repositories/clients.js';
import * as Pets from '../../db/repositories/pets.js';
import * as Appointments from '../../db/repositories/appointments.js';
import * as MedicalHistory from '../../db/repositories/medicalHistory.js';
import * as Vets from '../../db/repositories/veterinarians.js';
import { getDb } from '../../db/database.js';

export const prerender = false;

const FIRST_NAMES = ['Carlos', 'María', 'José', 'Ana', 'Luis', 'Laura', 'Miguel', 'Sofía', 'Pedro', 'Valentina', 'Andrés', 'Isabella', 'Diego', 'Camila', 'Jorge', 'Daniela', 'Roberto', 'Fernanda', 'Alejandro', 'Natalia', 'Fernando', 'Gabriela', 'Ricardo', 'Paola', 'Eduardo', 'Claudia', 'Sergio', 'Mónica', 'Pablo', 'Adriana', 'Héctor', 'Verónica', 'Arturo', 'Patricia', 'Guillermo', 'Sandra', 'Enrique', 'Beatriz', 'Raúl', 'Lorena'];
const LAST_NAMES = ['García', 'Rodríguez', 'Martínez', 'López', 'González', 'Pérez', 'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Gómez', 'Díaz', 'Reyes', 'Morales', 'Cruz', 'Ortiz', 'Gutiérrez', 'Chávez', 'Ramos', 'Mendoza', 'Herrera', 'Jiménez', 'Vargas', 'Castillo', 'Romero', 'Moreno', 'Navarro', 'Domínguez', 'Vega'];
const SPECIES = ['Perro', 'Perro', 'Perro', 'Gato', 'Gato', 'Ave', 'Roedor', 'Reptil'];
const BREEDS_DOG = ['Labrador', 'Golden Retriever', 'Bulldog', 'Poodle', 'Beagle', 'Pastor Alemán', 'Chihuahua', 'Dálmata', 'Boxer', 'Husky'];
const BREEDS_CAT = ['Siamés', 'Persa', 'Maine Coon', 'Bengalí', 'Ragdoll', 'Sphynx', 'Abisinio', 'Birmano'];
const BREEDS_OTHER = ['Canario', 'Periquito', 'Hámster', 'Cobaya', 'Iguana', 'Gecko'];
const COLORS = ['Negro', 'Blanco', 'Marrón', 'Gris', 'Naranja', 'Tricolor', 'Atigrado', 'Dorado', 'Crema', 'Manchado'];
const SEXES = ['Macho', 'Hembra', 'Desconocido'];
const PET_NAMES = ['Max', 'Luna', 'Bella', 'Rocky', 'Coco', 'Mia', 'Thor', 'Nala', 'Zeus', 'Lola', 'Bruno', 'Simba', 'Toby', 'Kitty', 'Charlie', 'Daisy', 'Rex', 'Mochi', 'Buddy', 'Pelusa', 'Canela', 'Oreo', 'Panda', 'Tigre', 'Nube', 'Chispas', 'Manchas', 'Gordo', 'Princesa', 'Duque'];

const REASONS = ['Consulta general', 'Vacunación', 'Desparasitación', 'Control de peso', 'Revisión dental', 'Curación de herida', 'Diarrea y vómitos', 'Problema de piel', 'Cirugía menor', 'Emergencia', 'Evaluación pre-quirúrgica', 'Análisis de sangre', 'Radiografía', 'Castración/Esterilización', 'Problemas respiratorios'];
const DIAGNOSES = ['Paciente sano', 'Dermatitis alérgica', 'Otitis externa', 'Parásitos intestinales', 'Sarro dental leve', 'Sobrepeso', 'Infección urinaria', 'Gastroenteritis', 'Conjuntivitis', 'Fractura menor', 'Anemia leve', 'Deshidratación moderada'];
const TREATMENTS = ['Sin tratamiento requerido', 'Antibiótico oral 10 días', 'Antiinflamatorio + reposo', 'Cambio de dieta', 'Limpieza dental programada', 'Crema tópica + collar isabelino', 'Desparasitante interno', 'Suero oral + dieta blanda', 'Gotas oftálmicas', 'Inmovilización + analgésicos', 'Suplemento de hierro', 'Hidratación IV'];
const VACCINE_NAMES = ['Rabia', 'Parvovirus', 'Moquillo', 'Hepatitis canina', 'Leptospirosis', 'Triple felina', 'Leucemia felina', 'Bordetella', 'Influenza canina'];
const VET_NAMES = ['Dr. Martínez', 'Dra. López', 'Dr. García', 'Dra. Hernández', 'Dr. Torres'];
const STATUSES = ['pending', 'confirmed', 'completed', 'completed', 'completed', 'cancelled'];
const TIMES = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];

function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rndInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function rndFloat(min, max) { return parseFloat((Math.random() * (max - min) + min).toFixed(1)); }

function randomBirthDate(maxYears = 15) {
    const now = new Date();
    const months = rndInt(1, maxYears * 12);
    now.setMonth(now.getMonth() - months);
    return now.toISOString().split('T')[0];
}

function randomDate(daysBack, daysForward = 0) {
    const now = new Date();
    const offset = rndInt(-daysBack, daysForward);
    now.setDate(now.getDate() + offset);
    return now.toISOString().split('T')[0];
}

function getBreed(species) {
    if (species === 'Perro') return rnd(BREEDS_DOG);
    if (species === 'Gato') return rnd(BREEDS_CAT);
    return rnd(BREEDS_OTHER);
}

export async function POST({ request }) {
    // Allow bootstrapping on fresh DB (no users yet); otherwise require admin
    const userCount = Users.count();
    if (userCount > 0) {
        const { response } = requireRole(request, 'admin');
        if (response) return response;
    }

    let body = {};
    try { body = await request.json(); } catch { /* no body is fine */ }

    const existing = Clients.count();
    if (existing >= 10 && !body.force) {
        return error(`Ya hay ${existing} clientes. Usa "force: true" para reiniciar datos de prueba.`, 409);
    }

    const db = getDb();

    // If force, clear all seeded data (keep users and vets)
    if (body.force) {
        db.exec('DELETE FROM invoices');
        db.exec('DELETE FROM vaccines');
        db.exec('DELETE FROM visits');
        db.exec('DELETE FROM appointments');
        db.exec('DELETE FROM pets');
        db.exec('DELETE FROM clients');
    }
    let clientsCreated = 0, petsCreated = 0, apptsCreated = 0, vaccinesCreated = 0, visitsCreated = 0, invoicesCreated = 0;

    // Ensure at least one vet user for appointments
    const existingVets = Vets.findAll();
    let vetIds = existingVets.map(v => v.id);

    // If no vets, create admin + vet users + profiles
    if (vetIds.length === 0) {
        const bcrypt = await import('bcryptjs');
        const hash = bcrypt.default.hashSync('admin123', 10);
        const vetHash = bcrypt.default.hashSync('vet12345', 10);

        // Create admin user if none exists
        const adminExists = db.prepare("SELECT id FROM users WHERE role = 'admin'").get();
        if (!adminExists) {
            const adminId = generateId();
            try {
                db.prepare(`INSERT INTO users (id, username, password, full_name, email, phone, role) VALUES (?, ?, ?, ?, ?, ?, 'admin')`)
                    .run(adminId, 'admin', hash, 'Administrador VetCare', 'admin@vetcare.com', '+52 55 0000 0001');
            } catch { /* already exists */ }
        }

        const DEFAULT_SCHEDULE = {
            monday: { start: '09:00', end: '17:00', available: true },
            tuesday: { start: '09:00', end: '17:00', available: true },
            wednesday: { start: '09:00', end: '17:00', available: true },
            thursday: { start: '09:00', end: '17:00', available: true },
            friday: { start: '09:00', end: '17:00', available: true },
            saturday: { start: '09:00', end: '13:00', available: false },
            sunday: { start: '00:00', end: '00:00', available: false },
        };

        const vetData = [
            { name: 'Dr. Roberto Martínez', user: 'drmartinez', email: 'martinez@vetcare.com', specs: ['Medicina general', 'Cirugía'] },
            { name: 'Dra. Carmen López', user: 'dralopez', email: 'lopez@vetcare.com', specs: ['Dermatología', 'Oftalmología'] },
            { name: 'Dr. Antonio García', user: 'drgarcia', email: 'garcia@vetcare.com', specs: ['Ortopedia', 'Urgencias'] },
        ];
        for (const vd of vetData) {
            const userId = generateId();
            try {
                db.prepare(`INSERT INTO users (id, username, password, full_name, email, phone, role) VALUES (?, ?, ?, ?, ?, ?, 'veterinarian')`)
                    .run(userId, vd.user, vetHash, vd.name, vd.email, '+52 55 0000 0000');
            } catch { continue; }
            const vetId = generateId();
            Vets.create({ id: vetId, userId, specialties: vd.specs, licenseNumber: `VET-${rndInt(10000, 99999)}`, schedule: DEFAULT_SCHEDULE });
            vetIds.push(vetId);
        }
    }

    // Track created data for cross-references
    const allClientIds = [];
    const petsByClient = {};

    for (let i = 0; i < 100; i++) {
        const firstName = rnd(FIRST_NAMES);
        const lastName = rnd(LAST_NAMES);
        const fullName = `${firstName} ${lastName}`;
        const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@ejemplo.com`;
        const phone = `+52 55 ${rndInt(1000, 9999)} ${rndInt(1000, 9999)}`;
        const address = `Calle ${rndInt(1, 200)} #${rndInt(1, 500)}, Col. Centro`;

        const clientId = generateId();
        const client = Clients.create({ id: clientId, fullName, email, phone, address, notes: '' });
        allClientIds.push(clientId);
        petsByClient[clientId] = [];
        clientsCreated++;

        // 1-3 pets per client
        const petCount = rndInt(1, 3);
        for (let j = 0; j < petCount; j++) {
            const species = rnd(SPECIES);
            const birthDate = randomBirthDate(15);
            const petId = generateId();
            Pets.create({
                id: petId,
                clientId: client.id,
                name: rnd(PET_NAMES),
                species,
                breed: getBreed(species),
                birthDate,
                weight: rndFloat(0.5, 40),
                color: rnd(COLORS),
                sex: rnd(SEXES),
                notes: '',
            });
            petsByClient[clientId].push(petId);
            petsCreated++;
        }
    }

    // Create appointments (past + future)
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    for (let i = 0; i < 200; i++) {
        const clientId = rnd(allClientIds);
        const pets = petsByClient[clientId];
        if (!pets.length || !vetIds.length) continue;

        const apptDate = randomDate(90, 14);  // 90 days back to 14 days forward
        const isFuture = apptDate >= todayStr;
        const status = isFuture ? rnd(['pending', 'confirmed']) : rnd(STATUSES);
        const reason = rnd(REASONS);
        const hasResults = status === 'completed';
        const cost = hasResults ? rndFloat(200, 3500) : 0;

        const apptId = generateId();
        try {
            Appointments.create({
                id: apptId,
                petId: rnd(pets),
                vetId: rnd(vetIds),
                clientId,
                date: apptDate,
                time: rnd(TIMES),
                reason,
                notes: '',
            });
            if (hasResults) {
                Appointments.update(apptId, {
                    status: 'completed',
                    diagnosis: rnd(DIAGNOSES),
                    treatment: rnd(TREATMENTS),
                    cost,
                });
            } else {
                Appointments.update(apptId, { status });
            }
            apptsCreated++;
        } catch { /* skip conflicts */ }
    }

    // Create vaccines for ~40% of pets
    const allPets = Object.values(petsByClient).flat();
    for (const petId of allPets) {
        if (Math.random() > 0.4) continue;
        const vacCount = rndInt(1, 3);
        for (let v = 0; v < vacCount; v++) {
            const vaccDate = randomDate(365, 0);
            const nextDate = new Date(vaccDate);
            nextDate.setFullYear(nextDate.getFullYear() + 1);
            const nextStr = nextDate.toISOString().split('T')[0];
            try {
                MedicalHistory.addVaccine(petId, {
                    id: generateId(),
                    name: rnd(VACCINE_NAMES),
                    date: vaccDate,
                    nextDate: nextStr,
                    batch: `LOT-${rndInt(1000, 9999)}`,
                    vetName: rnd(VET_NAMES),
                    notes: '',
                });
                vaccinesCreated++;
            } catch { /* skip duplicates */ }
        }
    }

    // Create visits for ~30% of pets
    for (const petId of allPets) {
        if (Math.random() > 0.3) continue;
        const visitCount = rndInt(1, 2);
        for (let v = 0; v < visitCount; v++) {
            try {
                MedicalHistory.addVisit(petId, {
                    id: generateId(),
                    date: randomDate(180, 0),
                    reason: rnd(REASONS),
                    diagnosis: rnd(DIAGNOSES),
                    treatment: rnd(TREATMENTS),
                    vetName: rnd(VET_NAMES),
                    cost: rndFloat(200, 2500),
                    notes: '',
                });
                visitsCreated++;
            } catch { /* skip */ }
        }
    }

    // Create invoices for some completed appointments
    const completedAppts = db.prepare(`SELECT id, client_id, cost, date FROM appointments WHERE status = 'completed' AND cost > 0 ORDER BY RANDOM() LIMIT 40`).all();
    let invSeq = 1;

    for (const appt of completedAppts) {
        const invoiceNumber = `INV-${appt.date.substring(0, 7).replace('-', '')}-${String(invSeq++).padStart(4, '0')}`;
        const items = [
            { description: rnd(REASONS), quantity: 1, unitPrice: appt.cost * 0.7 },
            { description: 'Medicamento', quantity: rndInt(1, 3), unitPrice: rndFloat(50, 300) },
        ];
        const subtotal = items.reduce((s, item) => s + item.quantity * item.unitPrice, 0);
        const tax = parseFloat((subtotal * 0.16).toFixed(2));
        const total = parseFloat((subtotal + tax).toFixed(2));
        const paidStatus = rnd(['paid', 'paid', 'paid', 'pending', 'partial']);

        try {
            db.prepare(`
                INSERT INTO invoices (id, invoice_number, client_id, appointment_id, items, date, due_date, subtotal, tax, total, status, payment_method, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                generateId(), invoiceNumber, appt.client_id, appt.id,
                JSON.stringify(items), appt.date,
                new Date(new Date(appt.date).getTime() + 30 * 86400000).toISOString().split('T')[0],
                parseFloat(subtotal.toFixed(2)), tax, total,
                paidStatus, rnd(['cash', 'card', 'transfer']), ''
            );
            invoicesCreated++;
        } catch { /* skip */ }
    }

    return json({
        success: true,
        message: `✅ Seed completado: ${clientsCreated} clientes, ${petsCreated} mascotas, ${apptsCreated} citas, ${vaccinesCreated} vacunas, ${visitsCreated} visitas, ${invoicesCreated} facturas.`
    }, 201);
}
