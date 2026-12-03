-- =============================================================
-- Satya Setu — Complete Local PostgreSQL Database Schema
-- Includes auth schema, public core tables, and biometrics with pgvector
-- =============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- ─── 1. auth schema (Supabase Auth drop-in replacement) ────────
CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email               TEXT UNIQUE NOT NULL,
  encrypted_password  TEXT NOT NULL,
  email_confirmed_at  TIMESTAMPTZ DEFAULT NOW(),
  phone               TEXT,
  role                TEXT DEFAULT 'authenticated',
  raw_user_meta_data  JSONB DEFAULT '{}',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- auth.uid() function for RLS and SQL queries
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
$$;

-- ─── 2. public.profiles ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  role          TEXT        NOT NULL CHECK (role IN ('admin', 'registrar', 'staff')),
  employee_code TEXT        NOT NULL UNIQUE,
  department    TEXT,
  designation   TEXT,
  phone         TEXT,
  avatar_url    TEXT,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role        ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_employee    ON public.profiles(employee_code);
CREATE INDEX IF NOT EXISTS idx_profiles_department  ON public.profiles(department);

-- ─── 3. public.attendance ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.attendance (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date            DATE        NOT NULL DEFAULT CURRENT_DATE,
  check_in_time   TIMESTAMPTZ,
  check_out_time  TIMESTAMPTZ,
  status          TEXT        NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('present','absent','half_day','leave','on_duty','holiday')),
  terminal_id     TEXT,
  verification    TEXT        DEFAULT 'manual'
                    CHECK (verification IN ('biometric','manual','rfid')),
  confidence      NUMERIC(5,2),
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(staff_id, date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_date    ON public.attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_staff   ON public.attendance(staff_id);

-- ─── 4. public.performance_reports ───────────────────────────
CREATE TABLE IF NOT EXISTS public.performance_reports (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  evaluator_id    UUID        NOT NULL REFERENCES public.profiles(id),
  report_type     TEXT        NOT NULL CHECK (report_type IN ('weekly','yearly','random_check')),
  criteria_scores JSONB       NOT NULL DEFAULT '{}',
  overall_score   NUMERIC(5,2),
  comments        TEXT,
  academic_year   TEXT,
  status          TEXT        NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','submitted','approved','archived')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── 5. public.daily_planners ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.daily_planners (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date            DATE        NOT NULL DEFAULT CURRENT_DATE,
  content         JSONB       NOT NULL DEFAULT '[]',
  checklist       JSONB       NOT NULL DEFAULT '[]',
  submitted_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(staff_id, date)
);

-- ─── 6. public.leave_requests ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  leave_type      TEXT        NOT NULL CHECK (leave_type IN ('casual','medical','duty','other')),
  start_date      DATE        NOT NULL,
  end_date        DATE        NOT NULL,
  reason          TEXT,
  status          TEXT        NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','approved','rejected')),
  approved_by     UUID        REFERENCES public.profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── 7. public.staff_biometric_credentials ───────────────────
CREATE TABLE IF NOT EXISTS public.staff_biometric_credentials (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id                UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  encrypted_embedding     TEXT NOT NULL,
  encryption_iv           TEXT NOT NULL,
  encryption_tag          TEXT NOT NULL,
  embedding_vector        vector(512),
  embedding_model         TEXT NOT NULL DEFAULT 'ArcFace-InsightFace',
  model_version           TEXT NOT NULL DEFAULT 'v2.4',
  embedding_dimension     INTEGER NOT NULL DEFAULT 512,
  registration_status     TEXT NOT NULL DEFAULT 'registered'
                            CHECK (registration_status IN ('registered', 'pending', 'revoked', 'verification_failed')),
  consent_status          BOOLEAN NOT NULL DEFAULT TRUE,
  consent_timestamp       TIMESTAMPTZ DEFAULT NOW(),
  liveness_verified       BOOLEAN NOT NULL DEFAULT TRUE,
  quality_score           NUMERIC(5,2) DEFAULT 95.0,
  sample_count            INTEGER DEFAULT 3,
  registration_timestamp  TIMESTAMPTZ DEFAULT NOW(),
  last_updated_at         TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 8. public.biometric_audit_logs ──────────────────────────
CREATE TABLE IF NOT EXISTS public.biometric_audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action      TEXT NOT NULL CHECK (action IN ('enrollment', 're_enrollment', 'verification', 'revocation', 'failed_attempt')),
  status      TEXT NOT NULL CHECK (status IN ('success', 'failed', 'challenged', 'rejected')),
  ip_address  TEXT,
  details     JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── 9. Helper Functions & Triggers ──────────────────────────
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- RPC function for resolving staff email by employee code
CREATE OR REPLACE FUNCTION public.get_email_by_employee_code(p_code TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT email FROM public.profiles 
  WHERE employee_code = p_code 
     OR employee_code = UPPER(TRIM(p_code))
     OR phone = p_code 
  LIMIT 1;
$$;

-- Stored procedure for revoking biometric credentials
CREATE OR REPLACE FUNCTION public.revoke_staff_biometric(
  target_staff_id UUID,
  requesting_actor_id UUID,
  revocation_reason TEXT DEFAULT 'Revoked by administrative action'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.staff_biometric_credentials
  SET registration_status = 'revoked',
      encrypted_embedding = 'REVOKED',
      embedding_vector = NULL,
      last_updated_at = NOW()
  WHERE staff_id = target_staff_id;

  INSERT INTO public.biometric_audit_logs (staff_id, actor_id, action, status, details)
  VALUES (
    target_staff_id,
    requesting_actor_id,
    'revocation',
    'success',
    jsonb_build_object(
      'reason', revocation_reason,
      'timestamp', NOW()
    )
  );

  RETURN TRUE;
END;
$$;

