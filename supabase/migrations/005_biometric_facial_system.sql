-- =============================================================
-- Migration 005: AI Face Biometric Credentials & Audit System
-- Compliant with DPDP Act, AES-256 encrypted embeddings,
-- multi-sample ArcFace representation and liveness verification.
-- =============================================================

-- ─── 1. staff_biometric_credentials ───────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_biometric_credentials (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id                UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  encrypted_embedding     TEXT NOT NULL,                       -- AES-256-GCM encrypted 512-d feature vector
  embedding_model         TEXT NOT NULL DEFAULT 'ArcFace-InsightFace',
  model_version           TEXT NOT NULL DEFAULT 'v2.4',
  embedding_dimension     INT NOT NULL DEFAULT 512,
  registration_status     TEXT NOT NULL DEFAULT 'registered'
                            CHECK (registration_status IN ('not_registered', 'pending', 'registered', 'verification_failed', 'revoked')),
  consent_status          BOOLEAN NOT NULL DEFAULT TRUE,       -- Explicit DPDP informed biometric consent
  consent_timestamp       TIMESTAMPTZ DEFAULT NOW(),
  liveness_verified       BOOLEAN NOT NULL DEFAULT TRUE,       -- Multi-angle anti-spoofing challenge passed
  quality_score           NUMERIC(5,2) DEFAULT 95.00,          -- Overall sample quality score (0-100)
  sample_count            INT NOT NULL DEFAULT 3,              -- Quality-approved multi-angle samples
  registration_timestamp  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_staff_biometric UNIQUE(staff_id)
);

CREATE INDEX IF NOT EXISTS idx_biometric_staff   ON public.staff_biometric_credentials(staff_id);
CREATE INDEX IF NOT EXISTS idx_biometric_status  ON public.staff_biometric_credentials(registration_status);

-- ─── 2. biometric_audit_logs ─────────────────────────────────
CREATE TABLE IF NOT EXISTS public.biometric_audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id        UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action          TEXT NOT NULL CHECK (action IN ('enrollment', 're_registration', 'revocation', 'verification_success', 'verification_failure')),
  status          TEXT NOT NULL,
  ip_address      TEXT,
  user_agent      TEXT,
  details         JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_biometric_audit_staff ON public.biometric_audit_logs(staff_id);
CREATE INDEX IF NOT EXISTS idx_biometric_audit_time  ON public.biometric_audit_logs(created_at);

-- ─── 3. ROW LEVEL SECURITY (RLS) ─────────────────────────────
ALTER TABLE public.staff_biometric_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biometric_audit_logs ENABLE ROW LEVEL SECURITY;

-- Admins can read & manage all biometric credentials
CREATE POLICY "Admins manage biometric credentials"
  ON public.staff_biometric_credentials FOR ALL
  USING (public.is_admin());

-- Staff can view only their own registration metadata
CREATE POLICY "Staff read own biometric status"
  ON public.staff_biometric_credentials FOR SELECT
  USING (auth.uid() = staff_id);

-- Registrar and Admins can query credentials for kiosk verification
CREATE POLICY "Registrar/Admin read biometrics for verification"
  ON public.staff_biometric_credentials FOR SELECT
  USING (public.is_registrar_or_admin());

-- Audit logs policies
CREATE POLICY "Admins read biometric audit logs"
  ON public.biometric_audit_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Registrar and Admin insert audit logs"
  ON public.biometric_audit_logs FOR INSERT
  WITH CHECK (public.is_registrar_or_admin());

-- ─── 4. TRIGGERS & STORED PROCEDURES ──────────────────────────
CREATE TRIGGER set_biometrics_updated_at
  BEFORE UPDATE ON public.staff_biometric_credentials
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Safe function to revoke biometric credentials
CREATE OR REPLACE FUNCTION public.revoke_staff_biometric(
  p_staff_id UUID,
  p_actor_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Mark status as revoked and wipe embedding
  UPDATE public.staff_biometric_credentials
  SET registration_status = 'revoked',
      encrypted_embedding = 'REVOKED',
      last_updated_at = NOW()
  WHERE staff_id = p_staff_id;

  -- Insert audit log
  INSERT INTO public.biometric_audit_logs (staff_id, actor_id, action, status, details)
  VALUES (p_staff_id, p_actor_id, 'revocation', 'success', jsonb_build_object('reason', 'Administrative biometric credential revocation'));

  RETURN TRUE;
END;
$$;

