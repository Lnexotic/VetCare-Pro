// src/db/database.js
// Singleton SQLite connection — imported by all repositories

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// DB file lives at project root: <project>/vetcare.db
const DB_PATH = join(__dirname, '..', '..', 'vetcare.db');

let _db = null;

export function getDb() {
  if (_db) return _db;

  _db = new Database(DB_PATH);

  // Performance & safety settings
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');
  _db.pragma('synchronous = NORMAL');

  initSchema(_db);
  runMigrations(_db);
  return _db;
}

// ─── Schema ───────────────────────────────────────────────────────────────────

function initSchema(db) {
  db.exec(`
    -- ── Users ──────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      username    TEXT UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      role        TEXT NOT NULL CHECK(role IN ('admin','veterinarian','client','secretary')),
      full_name   TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      phone       TEXT NOT NULL DEFAULT '',
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Veterinarians ──────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS veterinarians (
      id             TEXT PRIMARY KEY,
      user_id        TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      specialties    TEXT NOT NULL DEFAULT '[]',
      license_number TEXT NOT NULL DEFAULT '',
      schedule       TEXT NOT NULL DEFAULT '{}',
      created_at     TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Clients ────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS clients (
      id         TEXT PRIMARY KEY,
      full_name  TEXT NOT NULL,
      email      TEXT NOT NULL,
      phone      TEXT NOT NULL DEFAULT '',
      address    TEXT NOT NULL DEFAULT '',
      notes      TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Pets ───────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS pets (
      id          TEXT PRIMARY KEY,
      client_id   TEXT NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
      name        TEXT NOT NULL,
      species     TEXT NOT NULL,
      breed       TEXT NOT NULL DEFAULT '',
      birth_date  TEXT,
      age_years   INTEGER NOT NULL DEFAULT 0,
      age_months  INTEGER NOT NULL DEFAULT 0,
      weight      REAL NOT NULL DEFAULT 0,
      color       TEXT NOT NULL DEFAULT '',
      sex         TEXT NOT NULL DEFAULT 'Desconocido',
      notes       TEXT NOT NULL DEFAULT '',
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Appointments ───────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS appointments (
      id          TEXT PRIMARY KEY,
      pet_id      TEXT NOT NULL REFERENCES pets(id) ON DELETE RESTRICT,
      vet_id      TEXT NOT NULL REFERENCES veterinarians(id) ON DELETE RESTRICT,
      client_id   TEXT NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
      date        TEXT NOT NULL,
      time        TEXT NOT NULL,
      reason      TEXT NOT NULL DEFAULT '',
      status      TEXT NOT NULL DEFAULT 'pending'
                  CHECK(status IN ('pending','confirmed','completed','cancelled')),
      diagnosis   TEXT NOT NULL DEFAULT '',
      treatment   TEXT NOT NULL DEFAULT '',
      cost        REAL NOT NULL DEFAULT 0,
      notes       TEXT NOT NULL DEFAULT '',
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Vaccines ───────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS vaccines (
      id              TEXT PRIMARY KEY,
      pet_id          TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      name            TEXT NOT NULL,
      date            TEXT NOT NULL,
      next_date       TEXT,
      batch           TEXT NOT NULL DEFAULT '',
      vet_name        TEXT NOT NULL DEFAULT '',
      notes           TEXT NOT NULL DEFAULT '',
      registered_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Visits ─────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS visits (
      id            TEXT PRIMARY KEY,
      pet_id        TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      date          TEXT NOT NULL,
      reason        TEXT NOT NULL,
      diagnosis     TEXT NOT NULL DEFAULT '',
      treatment     TEXT NOT NULL DEFAULT '',
      vet_name      TEXT NOT NULL DEFAULT '',
      cost          REAL NOT NULL DEFAULT 0,
      notes         TEXT NOT NULL DEFAULT '',
      registered_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Invoices ───────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS invoices (
      id              TEXT PRIMARY KEY,
      invoice_number  TEXT NOT NULL UNIQUE,
      client_id       TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      appointment_id  TEXT REFERENCES appointments(id) ON DELETE SET NULL,
      date            TEXT NOT NULL DEFAULT (date('now')),
      due_date        TEXT,
      items           TEXT NOT NULL DEFAULT '[]',
      subtotal        REAL NOT NULL DEFAULT 0,
      tax_rate        REAL NOT NULL DEFAULT 0.16,
      tax             REAL NOT NULL DEFAULT 0,
      total           REAL NOT NULL DEFAULT 0,
      status          TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','partial','overdue','cancelled')),
      payment_method  TEXT NOT NULL DEFAULT '',
      notes           TEXT NOT NULL DEFAULT '',
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Indexes ────────────────────────────────────────────────────────────
    CREATE INDEX IF NOT EXISTS idx_pets_client     ON pets(client_id);
    CREATE INDEX IF NOT EXISTS idx_appts_pet       ON appointments(pet_id);
    CREATE INDEX IF NOT EXISTS idx_appts_vet       ON appointments(vet_id);
    CREATE INDEX IF NOT EXISTS idx_appts_date      ON appointments(date);
    CREATE INDEX IF NOT EXISTS idx_vaccines_pet    ON vaccines(pet_id);
    CREATE INDEX IF NOT EXISTS idx_visits_pet      ON visits(pet_id);
    CREATE INDEX IF NOT EXISTS idx_vets_user       ON veterinarians(user_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
  `);
}

// ─── Migrations (safe ALTER TABLE for existing DBs) ───────────────────────────

function runMigrations(db) {
  const migrations = [
    `ALTER TABLE pets ADD COLUMN birth_date TEXT`,
    `ALTER TABLE pets ADD COLUMN age_years INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE pets ADD COLUMN age_months INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE pets ADD COLUMN sex TEXT NOT NULL DEFAULT 'Desconocido'`,
    `ALTER TABLE appointments ADD COLUMN cancellation_reason TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE appointments ADD COLUMN confirmation_token TEXT`,
    `ALTER TABLE appointments ADD COLUMN token_expires_at TEXT`,
    `ALTER TABLE appointments ADD COLUMN duration INTEGER NOT NULL DEFAULT 30`,
    `ALTER TABLE appointments ADD COLUMN vet_reschedule_request TEXT NOT NULL DEFAULT ''`,
  ];

  for (const sql of migrations) {
    try { db.exec(sql); } catch { /* column already exists */ }
  }

  // Index for fast token lookup
  try { db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_appts_token ON appointments(confirmation_token) WHERE confirmation_token IS NOT NULL`); } catch { }

  // Unique email per client
  try { db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_email ON clients(email)`); } catch { }
}
