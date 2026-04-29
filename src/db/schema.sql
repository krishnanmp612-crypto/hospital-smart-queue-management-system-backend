-- ============================================================
-- SQMS — PostgreSQL Schema
-- Multi-tenant: every table carries hospital_id
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── hospitals ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hospitals (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        VARCHAR(255) NOT NULL,
  address     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── users ────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM (
  'super_admin', 'admin', 'receptionist', 'doctor', 'patient'
);

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id   UUID REFERENCES hospitals(id) ON DELETE CASCADE,
  name          VARCHAR(255) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          user_role    NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (hospital_id, phone)
);

CREATE INDEX IF NOT EXISTS idx_users_hospital_id ON users(hospital_id);
CREATE INDEX IF NOT EXISTS idx_users_role        ON users(hospital_id, role);

-- ── departments ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS departments (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id  UUID NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  name         VARCHAR(255) NOT NULL,
  code         VARCHAR(10)  NOT NULL,  -- e.g. GEN, ENT, OPD
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (hospital_id, code)
);

CREATE INDEX IF NOT EXISTS idx_departments_hospital_id ON departments(hospital_id);

-- ── doctors ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS doctors (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id       UUID NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  user_id           UUID NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
  department_id     UUID NOT NULL REFERENCES departments(id),
  is_available      BOOLEAN      NOT NULL DEFAULT TRUE,
  avg_consult_time  INT          NOT NULL DEFAULT 10,  -- minutes
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (hospital_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_doctors_hospital_id    ON doctors(hospital_id);
CREATE INDEX IF NOT EXISTS idx_doctors_department_id  ON doctors(hospital_id, department_id);
CREATE INDEX IF NOT EXISTS idx_doctors_available      ON doctors(hospital_id, is_available);

-- ── tokens (merged queue table) ──────────────────────────────
CREATE TYPE token_status AS ENUM ('waiting', 'called', 'completed', 'skipped');

CREATE TABLE IF NOT EXISTS tokens (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id     UUID         NOT NULL REFERENCES hospitals(id)   ON DELETE CASCADE,
  token_no        VARCHAR(20)  NOT NULL,
  patient_id      UUID         NOT NULL REFERENCES users(id),
  doctor_id       UUID         NOT NULL REFERENCES doctors(id),
  department_id   UUID         NOT NULL REFERENCES departments(id),
  status          token_status NOT NULL DEFAULT 'waiting',
  position        INT          NOT NULL DEFAULT 0,
  estimated_time  INT,                    -- minutes from now
  called_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tokens_hospital_status  ON tokens(hospital_id, status);
CREATE INDEX IF NOT EXISTS idx_tokens_patient_id       ON tokens(hospital_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_tokens_doctor_id        ON tokens(hospital_id, doctor_id);
CREATE INDEX IF NOT EXISTS idx_tokens_created_at       ON tokens(hospital_id, created_at);

-- ── token_counters ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS token_counters (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id    UUID NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  department_id  UUID NOT NULL REFERENCES departments(id),
  date           DATE NOT NULL,
  last_counter   INT  NOT NULL DEFAULT 0,
  UNIQUE (hospital_id, department_id, date)
);

CREATE INDEX IF NOT EXISTS idx_token_counters_lookup
  ON token_counters(hospital_id, department_id, date);

-- ── notifications ────────────────────────────────────────────
CREATE TYPE notification_type AS ENUM (
  'token_called', 'queue_update', 'general'
);

CREATE TABLE IF NOT EXISTS notifications (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id  UUID              NOT NULL REFERENCES hospitals(id)  ON DELETE CASCADE,
  user_id      UUID              NOT NULL REFERENCES users(id)      ON DELETE CASCADE,
  message      TEXT              NOT NULL,
  type         notification_type NOT NULL DEFAULT 'general',
  is_read      BOOLEAN           NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user    ON notifications(hospital_id, user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(hospital_id, created_at DESC);

-- ── audit_logs ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id   UUID        REFERENCES hospitals(id) ON DELETE SET NULL,
  action        VARCHAR(100) NOT NULL,
  performed_by  UUID        REFERENCES users(id)     ON DELETE SET NULL,
  metadata      JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_hospital ON audit_logs(hospital_id, created_at DESC);
