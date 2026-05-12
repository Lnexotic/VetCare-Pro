// petManager.js - Gestión de mascotas (API-backed)
// This module is now a thin wrapper over the API — kept for backward-compat with old components

import { loadPets, createPet, updatePet, deletePet } from './storage.js';

const PetManager = {
    mascotas: [],

    async init() {
        await this.load();
    },

    async load() {
        const res = await loadPets({ limit: 9999 });
        this.mascotas = res.data || res || [];
    },

    async add(datos) {
        const pet = await createPet({
            clientId: datos.clientId || datos.clienteId || datos.cliente,
            name: datos.name || datos.nombre,
            species: datos.species || datos.tipo,
            breed: datos.breed || datos.raza || '',
            birthDate: datos.birthDate || null,
            ageYears: datos.ageYears ?? (parseInt(datos.edad) || 0),
            ageMonths: datos.ageMonths || 0,
            weight: datos.weight ?? datos.peso ?? 0,
            color: datos.color || '',
            sex: datos.sex || datos.sexo || 'Desconocido',
            notes: datos.notes || datos.notas || '',
        });
        if (pet) {
            await this.load();
            return true;
        }
        return false;
    },

    async update(datos) {
        const pet = await updatePet(datos.id, {
            name: datos.name || datos.nombre,
            species: datos.species || datos.tipo,
            breed: datos.breed || datos.raza || '',
            birthDate: datos.birthDate || null,
            ageYears: datos.ageYears ?? (parseInt(datos.edad) || 0),
            ageMonths: datos.ageMonths || 0,
            weight: datos.weight ?? datos.peso ?? 0,
            color: datos.color || '',
            sex: datos.sex || datos.sexo || 'Desconocido',
            notes: datos.notes || datos.notas || '',
        });
        if (pet) {
            await this.load();
            return true;
        }
        return false;
    },

    async delete(id) {
        const result = await deletePet(id);
        if (result.success) {
            await this.load();
            return true;
        }
        return false;
    },

    getById(id) {
        return this.mascotas.find(m => m.id === id);
    },

    getByCliente(clienteId) {
        return this.mascotas.filter(m => m.client_id === clienteId);
    },

    applyFilters(clienteId, filters) {
        let filtered = this.getByCliente(clienteId);

        if (filters.search) {
            const term = filters.search.toLowerCase();
            filtered = filtered.filter(m =>
                (m.name || '').toLowerCase().includes(term) ||
                (m.breed || '').toLowerCase().includes(term) ||
                (m.species || '').toLowerCase().includes(term)
            );
        }

        if (filters.tipo) {
            filtered = filtered.filter(m => m.species === filters.tipo);
        }

        if (filters.edadMax) {
            const maxAge = parseFloat(filters.edadMax);
            filtered = filtered.filter(m => (m.age_years || 0) <= maxAge);
        }

        return filtered;
    },

    sortPets(mascotas, sortBy) {
        const sorted = [...mascotas];

        switch (sortBy) {
            case 'nombre':
                return sorted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            case 'nombre_desc':
                return sorted.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
            case 'edad':
                return sorted.sort((a, b) => (a.age_years || 0) - (b.age_years || 0));
            case 'edad_desc':
                return sorted.sort((a, b) => (b.age_years || 0) - (a.age_years || 0));
            case 'tipo':
                return sorted.sort((a, b) => (a.species || '').localeCompare(b.species || ''));
            case 'fecha':
                return sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            case 'fecha_desc':
                return sorted.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            default:
                return sorted;
        }
    },

    exportToJSON(clienteId) {
        const data = this.getByCliente(clienteId);
        const exportData = {
            version: '3.0',
            exportDate: new Date().toISOString(),
            clienteId,
            mascotas: data
        };
        const json = JSON.stringify(exportData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vetcare_backup_${clienteId}_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    async importFromJSON(file, clienteId) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (!data.mascotas || !Array.isArray(data.mascotas)) {
                        reject('Formato de archivo inválido');
                        return;
                    }
                    let imported = 0;
                    for (const mascota of data.mascotas) {
                        const pet = await createPet({
                            clientId: clienteId,
                            name: mascota.nombre || mascota.name,
                            species: mascota.tipo || mascota.species,
                            breed: mascota.raza || mascota.breed || '',
                            weight: mascota.peso || mascota.weight || 0,
                            notes: mascota.notas || mascota.notes || '',
                        });
                        if (pet) imported++;
                    }
                    if (imported > 0) {
                        await this.load();
                        resolve(imported);
                    } else {
                        reject('No se pudieron importar mascotas válidas');
                    }
                } catch (error) {
                    reject('Error al leer el archivo: ' + error.message);
                }
            };
            reader.onerror = () => reject('Error al leer el archivo');
            reader.readAsText(file);
        });
    }
};

export { PetManager };
