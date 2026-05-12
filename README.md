# 🐾 VetCare Pro — Sistema de Gestión Veterinaria

Sistema integral de gestión para clínicas veterinarias construido con **Astro**, **SQLite** y **Tailwind CSS**. Incluye control de acceso por roles, gestión completa de clientes/mascotas/citas, historial médico, facturación, reportes analíticos, calendario visual y sistema de notificaciones.

---

## 🚀 Inicio Rápido

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo
npm run dev

# Build de producción
npm run build

# Preview producción
npm run preview
```

El servidor arranca en `http://localhost:4321`. Al acceder serás redirigido al login.

### Credenciales por defecto

| Usuario  | Contraseña | Rol           |
|----------|-----------|---------------|
| `admin`  | `admin123`| Administrador |

> Para crear datos de prueba: inicia sesión como admin y haz clic en **"Cargar datos de prueba"** en el sidebar.

---

## 🏗️ Arquitectura

```
src/
├── db/
│   ├── database.js              # Conexión SQLite + schema + migraciones
│   └── repositories/            # Capa de acceso a datos
│       ├── appointments.js
│       ├── clients.js
│       ├── invoices.js
│       ├── medicalHistory.js
│       ├── pets.js
│       ├── users.js
│       └── veterinarians.js
├── layouts/
│   └── DashboardLayout.astro    # Layout compartido (sidebar responsive)
├── lib/
│   ├── apiHelpers.js            # Utilidades: auth, JSON, errores, IDs
│   └── storage.js               # Cliente-side: fetch wrappers, sesión
├── pages/
│   ├── index.astro              # Login / Registro
│   ├── dashboard.astro          # Dashboard principal
│   ├── clients.astro            # CRUD Clientes
│   ├── pets.astro               # CRUD Mascotas
│   ├── appointments.astro       # CRUD Citas
│   ├── veterinarians.astro      # Gestión Veterinarios
│   ├── medical-history.astro    # Historial médico por mascota
│   ├── calendar.astro           # Calendario visual de citas
│   ├── reports.astro            # Reportes y estadísticas
│   ├── billing.astro            # Facturación
│   ├── notifications.astro      # Centro de notificaciones
│   ├── settings.astro           # Configuración y admin
│   └── api/                     # API REST endpoints
└── styles/
    └── global.css               # Sistema de diseño global
```

### Stack Tecnológico

| Tecnología       | Uso                        |
|------------------|----------------------------|
| **Astro 5**      | Framework SSR              |
| **SQLite**       | Base de datos (better-sqlite3) |
| **Tailwind CSS** | Estilos utility-first      |
| **bcryptjs**     | Hash de contraseñas        |
| **Chart.js**     | Gráficas (CDN)             |
| **Font Awesome** | Iconografía (CDN)          |

---

## 📋 Módulos y Funcionalidades

### 🔐 Autenticación y Roles
- Login / Registro con validación
- Roles: **admin** y **veterinarian**
- Sesión basada en tokens
- Protección de rutas API con `requireAuth()`

### 👥 Clientes (`/clients`)
- Grid de tarjetas con avatares de iniciales coloreados
- Búsqueda en tiempo real
- Modal crear/editar con secciones agrupadas
- Paginación

### 🐶 Mascotas (`/pets`)
- Tarjetas premium con gradientes por especie
- Stats de edad/peso, iconos de sexo
- Filtros por especie
- Botón directo al historial médico

### 📅 Citas (`/appointments`)
- Tarjetas estilo timeline con indicadores de estado
- Filtros por estado, búsqueda
- Diagnóstico, tratamiento y costo
- Detección de conflictos de horario

### 📆 Calendario (`/calendar`)
- Vista mensual interactiva con navegación
- Dots de color por estado de cita
- Panel lateral de detalles del día
- Modal de creación rápida de citas

### 🩺 Veterinarios (`/veterinarians`)
- Tarjetas de perfil con header gradiente
- Chips de especialidades
- Acceso solo para admin

### 📋 Historial Médico (`/medical-history?petId=X`)
- Tarjeta resumen de la mascota
- Alertas de vacunas próximas (30 días)
- 3 tabs: Timeline, Vacunas, Visitas
- Modales para registrar vacunas y visitas
- Eliminación de registros

### 📊 Reportes (`/reports`)
- 4 KPI cards (clientes, mascotas, citas, ingresos)
- 5 gráficas Chart.js:
  - Citas por mes (línea)
  - Ingresos por mes (barras)
  - Distribución por especie (doughnut)
  - Estado de citas (doughnut)
  - Citas por veterinario (barras horizontales)
- Top 10 clientes tabla
- Selector de periodo (6/12/24 meses)

### 💰 Facturación (`/billing`)
- Numeración automática (INV-YYYYMM-XXXX)
- Items dinámicos con cálculo subtotal/IVA/total en tiempo real
- Estados: pendiente, pagada, parcial, vencida, cancelada
- Métodos de pago: efectivo, tarjeta, transferencia
- Vista de impresión formateada
- KPI cards financieros

### 🔔 Notificaciones (`/notifications`)
- Badge con contador en sidebar (pulsa en alertas críticas)
- Tipos de alertas:
  - 🔴 Vacunas vencidas (crítica)
  - 🟡 Vacunas próximas 7 días (urgente)
  - 🟢 Vacunas próximas 30 días (informativa)
  - 🔵 Citas de hoy
  - 🟣 Citas de mañana
  - 🟠 Citas pendientes por confirmar
- Filtros y deep links a páginas relevantes

### ⚙️ Configuración (`/settings`)
- Info del sistema y contadores
- Exportar datos a CSV (clientes, mascotas, citas, facturas)
- Gestión de usuarios (crear, eliminar)
- Solo administradores

---

## 🔌 API REST

### Autenticación
| Método | Endpoint             | Descripción          |
|--------|----------------------|----------------------|
| POST   | `/api/auth/login`    | Iniciar sesión       |
| POST   | `/api/auth/register` | Registrar usuario    |
| POST   | `/api/auth/logout`   | Cerrar sesión        |

### Clientes
| Método | Endpoint           | Descripción                    |
|--------|--------------------|--------------------------------|
| GET    | `/api/clients`     | Listar (paginación, búsqueda)  |
| POST   | `/api/clients`     | Crear cliente                  |
| GET    | `/api/clients/:id` | Obtener por ID                 |
| PUT    | `/api/clients/:id` | Actualizar                     |
| DELETE | `/api/clients/:id` | Eliminar                       |

### Mascotas
| Método | Endpoint        | Descripción                    |
|--------|-----------------|--------------------------------|
| GET    | `/api/pets`     | Listar (paginación, filtros)   |
| POST   | `/api/pets`     | Crear mascota                  |
| GET    | `/api/pets/:id` | Obtener por ID                 |
| PUT    | `/api/pets/:id` | Actualizar                     |
| DELETE | `/api/pets/:id` | Eliminar                       |

### Citas
| Método | Endpoint               | Descripción                    |
|--------|------------------------|--------------------------------|
| GET    | `/api/appointments`    | Listar todas                   |
| POST   | `/api/appointments`    | Crear cita                     |
| GET    | `/api/appointments/:id`| Obtener por ID                 |
| PUT    | `/api/appointments/:id`| Actualizar                     |
| DELETE | `/api/appointments/:id`| Eliminar                       |

### Veterinarios
| Método | Endpoint               | Descripción          |
|--------|------------------------|----------------------|
| GET    | `/api/veterinarians`   | Listar todos         |
| PUT    | `/api/veterinarians/:id` | Actualizar         |

### Historial Médico
| Método | Endpoint                        | Descripción                    |
|--------|---------------------------------|--------------------------------|
| GET    | `/api/medical-history/:petId`   | Timeline (o ?type=vaccines/visits/upcoming) |
| POST   | `/api/medical-history/:petId`   | Agregar vacuna o visita        |
| DELETE | `/api/medical-history/:petId`   | Eliminar registro              |

### Facturas
| Método | Endpoint            | Descripción                    |
|--------|---------------------|--------------------------------|
| GET    | `/api/invoices`     | Listar (paginación, ?stats=true) |
| POST   | `/api/invoices`     | Crear factura                  |
| GET    | `/api/invoices/:id` | Obtener por ID                 |
| PUT    | `/api/invoices/:id` | Actualizar                     |
| DELETE | `/api/invoices/:id` | Eliminar                       |

### Notificaciones
| Método | Endpoint             | Descripción                |
|--------|----------------------|----------------------------|
| GET    | `/api/notifications` | Obtener todas las alertas  |

### Exportar Datos
| Método | Endpoint                              | Descripción         |
|--------|---------------------------------------|---------------------|
| GET    | `/api/export?type=clients\|pets\|appointments\|invoices` | Descargar CSV |

### Usuarios
| Método | Endpoint          | Descripción          |
|--------|-------------------|----------------------|
| GET    | `/api/users`      | Listar usuarios      |
| DELETE | `/api/users/:id`  | Eliminar usuario     |

### Datos de Prueba
| Método | Endpoint    | Descripción                |
|--------|-------------|----------------------------|
| POST   | `/api/seed` | Insertar datos de prueba   |

---

## 🗃️ Base de Datos

SQLite con las siguientes tablas:

| Tabla            | Descripción                         |
|------------------|-------------------------------------|
| `users`          | Usuarios del sistema (auth)         |
| `veterinarians`  | Perfiles de veterinarios            |
| `clients`        | Clientes (propietarios)             |
| `pets`           | Mascotas (ref → clients)            |
| `appointments`   | Citas (ref → clients, pets, vets)   |
| `vaccines`       | Vacunas (ref → pets)                |
| `visits`         | Visitas médicas (ref → pets)        |
| `invoices`       | Facturas (ref → clients, appointments) |

La base de datos se crea automáticamente en `vetcare.db` en la raíz del proyecto al primer inicio.

---

## 📱 Diseño Responsive

- **Desktop**: sidebar fijo de 260px + contenido principal
- **Mobile** (<768px): sidebar oculto con menú hamburguesa, overlay, y contenido adaptado

---

## 📄 Licencia

Proyecto desarrollado como sistema de gestión veterinaria.
