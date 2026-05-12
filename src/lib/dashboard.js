// dashboard.js - Cálculo de estadísticas y métricas

const Dashboard = {
    calculateStats(mascotas) {
        const stats = {
            total: mascotas.length,
            activos: mascotas.length, // All pets are active (no status column exists)
            inactivos: 0,
            porTipo: {},
            porSexo: {},
            edadPromedio: 0,
            pesoPromedio: 0,
            recientes: 0
        };

        if (mascotas.length === 0) return stats;

        let sumaEdad = 0;
        let sumaPeso = 0;
        let countPeso = 0;
        const treintaDiasAtras = new Date();
        treintaDiasAtras.setDate(treintaDiasAtras.getDate() - 30);

        mascotas.forEach(m => {
            // Por tipo (species en BD)
            const tipo = m.species || 'Otro';
            stats.porTipo[tipo] = (stats.porTipo[tipo] || 0) + 1;

            // Por sexo (sex en BD)
            const sexo = m.sex || 'Desconocido';
            stats.porSexo[sexo] = (stats.porSexo[sexo] || 0) + 1;

            // Edad (age_years + age_months en BD)
            sumaEdad += (m.age_years || 0) + ((m.age_months || 0) / 12);

            // Peso (weight en BD)
            if (m.weight) {
                sumaPeso += parseFloat(m.weight);
                countPeso++;
            }

            // Recientes (created_at en BD)
            if (m.created_at && new Date(m.created_at) > treintaDiasAtras) {
                stats.recientes++;
            }
        });

        stats.edadPromedio = (sumaEdad / mascotas.length).toFixed(1);
        stats.pesoPromedio = countPeso > 0 ? (sumaPeso / countPeso).toFixed(1) : 0;

        return stats;
    },

    getTypeIcon(tipo) {
        const icons = {
            'Perro': '🐶',
            'Gato': '🐱',
            'Ave': '🦜',
            'Roedor': '🐹',
            'Reptil': '🦎',
            'Otro': '🐾'
        };
        return icons[tipo] || '🐾';
    },

    getTypeColor(tipo) {
        const colors = {
            'Perro': '#f59e0b',
            'Gato': '#ec4899',
            'Ave': '#3b82f6',
            'Roedor': '#10b981',
            'Reptil': '#059669',
            'Otro': '#8b5cf6'
        };
        return colors[tipo] || '#6b7280';
    }
};

export { Dashboard };
