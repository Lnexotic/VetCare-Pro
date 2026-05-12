// validators.js - Módulo de validación de datos

// Configuration constants
const VALIDATION_CONFIG = {
    MIN_EDAD: 0,
    MAX_EDAD: 50,
    MIN_PESO: 0.1,
    MAX_PESO: 200,
    MAX_NOTAS: 1000,
    TIPOS_MASCOTA: ['Perro', 'Gato', 'Ave', 'Roedor', 'Reptil', 'Otro'],
};

const Validator = {
    nombreCliente(nombre) {
        if (!nombre || nombre.trim().length < 3) {
            return 'El nombre debe tener al menos 3 caracteres';
        }
        if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(nombre)) {
            return 'El nombre solo puede contener letras';
        }
        return null;
    },

    mascota(datos) {
        if (!datos.name || datos.name.trim().length < 2) {
            return 'El nombre debe tener al menos 2 caracteres';
        }

        if (!datos.species || !VALIDATION_CONFIG.TIPOS_MASCOTA.includes(datos.species)) {
            return 'Tipo de mascota no válido';
        }

        if (datos.breed !== undefined && datos.breed.trim && datos.breed.trim().length > 0 && datos.breed.trim().length < 2) {
            return 'La raza debe tener al menos 2 caracteres';
        }

        // Validate age via birthDate or ageYears
        if (datos.birthDate) {
            const birth = new Date(datos.birthDate);
            if (isNaN(birth.getTime())) {
                return 'Fecha de nacimiento no válida';
            }
            if (birth > new Date()) {
                return 'La fecha de nacimiento no puede ser en el futuro';
            }
        } else if (datos.ageYears !== undefined) {
            const edad = parseFloat(datos.ageYears);
            if (isNaN(edad) || edad < VALIDATION_CONFIG.MIN_EDAD || edad > VALIDATION_CONFIG.MAX_EDAD) {
                return `La edad debe estar entre ${VALIDATION_CONFIG.MIN_EDAD} y ${VALIDATION_CONFIG.MAX_EDAD} años`;
            }
        }

        if (datos.weight !== undefined && datos.weight !== '' && datos.weight !== 0) {
            const peso = parseFloat(datos.weight);
            if (isNaN(peso) || peso < VALIDATION_CONFIG.MIN_PESO || peso > VALIDATION_CONFIG.MAX_PESO) {
                return `El peso debe estar entre ${VALIDATION_CONFIG.MIN_PESO} y ${VALIDATION_CONFIG.MAX_PESO} kg`;
            }
        }

        if (datos.notes && datos.notes.length > VALIDATION_CONFIG.MAX_NOTAS) {
            return `Las notas no pueden exceder ${VALIDATION_CONFIG.MAX_NOTAS} caracteres`;
        }

        return null;
    },

    vacuna(datos) {
        if (!datos.name || datos.name.trim().length < 2) {
            return 'El nombre de la vacuna es requerido';
        }

        if (!datos.date) {
            return 'La fecha es requerida';
        }

        return null;
    },

    visita(datos) {
        if (!datos.date) {
            return 'La fecha es requerida';
        }

        if (!datos.reason || datos.reason.trim().length < 2) {
            return 'El motivo de la visita es requerido';
        }

        if (datos.cost !== undefined && datos.cost !== '' && (isNaN(parseFloat(datos.cost)) || parseFloat(datos.cost) < 0)) {
            return 'El costo debe ser un número positivo';
        }

        return null;
    }
};

export { Validator };
