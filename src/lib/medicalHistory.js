// medicalHistory.js — Gestión de historial médico (API-backed)

const MedicalHistory = {
    // ─── Vaccines ───────────────────────────────────────────────────────────────

    async getVacunas(petId) {
        const res = await fetch(`/api/medical-history/${petId}?type=vaccines`);
        return res.json();
    },

    async addVacuna(petId, vacuna) {
        const res = await fetch(`/api/medical-history/${petId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'vaccine', ...vacuna }),
        });
        const data = await res.json();
        return data.success;
    },

    async deleteVacuna(petId, vacunaId) {
        const res = await fetch(
            `/api/medical-history/${petId}?type=vaccine&recordId=${vacunaId}`,
            { method: 'DELETE' }
        );
        const data = await res.json();
        return data.success;
    },

    // ─── Visits ─────────────────────────────────────────────────────────────────

    async getVisitas(petId) {
        const res = await fetch(`/api/medical-history/${petId}?type=visits`);
        return res.json();
    },

    async addVisita(petId, visita) {
        const res = await fetch(`/api/medical-history/${petId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'visit', ...visita }),
        });
        const data = await res.json();
        return data.success;
    },

    async deleteVisita(petId, visitaId) {
        const res = await fetch(
            `/api/medical-history/${petId}?type=visit&recordId=${visitaId}`,
            { method: 'DELETE' }
        );
        const data = await res.json();
        return data.success;
    },

    // ─── Reminders ──────────────────────────────────────────────────────────────

    async getUpcomingVaccines(petId, daysAhead = 30) {
        const res = await fetch(`/api/medical-history/${petId}?type=upcoming&daysAhead=${daysAhead}`);
        return res.json();
    },

    async getAllUpcomingVaccines(mascotas, daysAhead = 30) {
        const results = await Promise.all(
            mascotas.map(async mascota => {
                const vacunas = await this.getUpcomingVaccines(mascota.id, daysAhead);
                return vacunas.map(v => ({
                    mascota: mascota.name || mascota.nombre,
                    mascotaId: mascota.id,
                    vacuna: v.name || v.nombre,
                    fecha: v.next_date || v.fechaProxima,
                    diasRestantes: this.getDaysUntil(v.next_date || v.fechaProxima),
                }));
            })
        );
        return results.flat().sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
    },

    getDaysUntil(dateString) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const target = new Date(dateString);
        target.setHours(0, 0, 0, 0);
        return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    },

    // ─── Timeline ───────────────────────────────────────────────────────────────

    async getTimeline(petId) {
        const res = await fetch(`/api/medical-history/${petId}`);
        return res.json();
    },
};

export { MedicalHistory };
