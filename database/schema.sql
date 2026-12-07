-- ============================================================================
-- Arogya Sakhi — Women & Child Welfare Assistance System
-- PostgreSQL Database Schema (arogya_sakhi)
-- Compatible with Local PostgreSQL 14+ / 15+ / 16+ on Windows, macOS & Linux
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SEQUENCE IF NOT EXISTS public.beneficiaries_code_seq
  AS BIGINT START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public.consents_code_seq
  AS BIGINT START WITH 1 INCREMENT BY 1 NO CYCLE;

CREATE OR REPLACE FUNCTION public.next_beneficiary_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  code_number BIGINT;
BEGIN
  code_number := nextval('public.beneficiaries_code_seq'::regclass);
  RETURN 'BEN' || lpad(code_number::TEXT, GREATEST(5, length(code_number::TEXT)), '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.next_consent_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  code_number BIGINT;
BEGIN
  code_number := nextval('public.consents_code_seq'::regclass);
  RETURN 'CON' || lpad(code_number::TEXT, GREATEST(5, length(code_number::TEXT)), '0');
END;
$$;

-- 1. profiles: Authenticated users (Beneficiary, Field Worker, Supervisor, Admin)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  username TEXT,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('beneficiary', 'field_worker', 'supervisor', 'admin')),
  worker_type TEXT CHECK (worker_type IN ('ASHA', 'AWW', 'ANM') OR worker_type IS NULL),
  area_code TEXT,
  supervisor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  language TEXT NOT NULL DEFAULT 'te' CHECK (language IN ('te', 'en')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_profiles_contact CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_profiles_area_code ON profiles (area_code);
CREATE INDEX IF NOT EXISTS idx_profiles_role_status ON profiles (role, status);
CREATE INDEX IF NOT EXISTS idx_profiles_supervisor_id ON profiles (supervisor_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_username_lower ON profiles (lower(username));

-- 2. beneficiaries: Women, pregnant/lactating mothers, adolescent girls, guardians
CREATE TABLE IF NOT EXISTS beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_code TEXT NOT NULL DEFAULT public.next_beneficiary_code(),
  profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  registered_by UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  assigned_worker_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  dob DATE NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('pregnant_woman', 'lactating_mother', 'adolescent_girl', 'woman', 'parent_guardian')
  ),
  village TEXT NOT NULL,
  mandal TEXT NOT NULL,
  habitation_type TEXT NOT NULL DEFAULT 'rural' CHECK (habitation_type IN ('rural', 'tribal', 'semi_urban')),
  area_code TEXT NOT NULL,
  phone TEXT,
  registration_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (registration_status IN ('pending', 'verified', 'rejected', 'legacy_unknown')),
  registration_status_changed_at TIMESTAMPTZ,
  registration_status_changed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.beneficiaries
  ADD COLUMN IF NOT EXISTS beneficiary_code TEXT;

WITH numbered AS (
  SELECT
    id,
    COALESCE(
      (SELECT MAX(substring(beneficiary_code FROM 4)::BIGINT) FROM public.beneficiaries),
      0
    ) + row_number() OVER (ORDER BY created_at, id) AS code_number
  FROM public.beneficiaries
  WHERE beneficiary_code IS NULL
)
UPDATE public.beneficiaries AS beneficiary
SET beneficiary_code = 'BEN' || lpad(
  numbered.code_number::TEXT,
  GREATEST(5, length(numbered.code_number::TEXT)),
  '0'
)
FROM numbered
WHERE beneficiary.id = numbered.id
  AND beneficiary.beneficiary_code IS NULL;

SELECT setval(
  'public.beneficiaries_code_seq',
  GREATEST(COALESCE(MAX(substring(beneficiary_code FROM 4)::BIGINT), 1), 1),
  COUNT(*) > 0
)
FROM public.beneficiaries;

ALTER SEQUENCE public.beneficiaries_code_seq
  OWNED BY public.beneficiaries.beneficiary_code;

ALTER TABLE public.beneficiaries
  ALTER COLUMN beneficiary_code SET DEFAULT public.next_beneficiary_code(),
  ALTER COLUMN beneficiary_code SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_beneficiaries_assigned_worker ON beneficiaries (assigned_worker_id);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_area_code ON beneficiaries (area_code);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_profile_id ON beneficiaries (profile_id);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_area_registration_status
  ON beneficiaries (area_code, registration_status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_beneficiaries_beneficiary_code
  ON beneficiaries (beneficiary_code);

-- 3. pregnancies: Maternal tracking records & deterministic review flags
CREATE TABLE IF NOT EXISTS pregnancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  lmp_date DATE NOT NULL,
  edd DATE NOT NULL,
  gravida INTEGER NOT NULL DEFAULT 1 CHECK (gravida >= 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'delivered', 'closed')),
  risk_flag BOOLEAN NOT NULL DEFAULT FALSE,
  risk_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pregnancies_beneficiary ON pregnancies (beneficiary_id);
CREATE INDEX IF NOT EXISTS idx_pregnancies_risk_status ON pregnancies (status, risk_flag);

-- 4. anc_visits: Antenatal visit schedule and recorded vitals
CREATE TABLE IF NOT EXISTS anc_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pregnancy_id UUID NOT NULL REFERENCES pregnancies(id) ON DELETE CASCADE,
  due_date DATE NOT NULL,
  visit_date DATE,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'missed')),
  hb_value NUMERIC(4, 1) CHECK (hb_value IS NULL OR (hb_value >= 2.0 AND hb_value <= 25.0)),
  bp_systolic INTEGER CHECK (bp_systolic IS NULL OR (bp_systolic >= 50 AND bp_systolic <= 260)),
  bp_diastolic INTEGER CHECK (bp_diastolic IS NULL OR (bp_diastolic >= 30 AND bp_diastolic <= 160)),
  weight_kg NUMERIC(5, 2) CHECK (weight_kg IS NULL OR (weight_kg >= 20 AND weight_kg <= 200)),
  ifa_given BOOLEAN NOT NULL DEFAULT FALSE,
  recorded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_anc_visits_pregnancy ON anc_visits (pregnancy_id);
CREATE INDEX IF NOT EXISTS idx_anc_visits_due_date ON anc_visits (due_date);
CREATE INDEX IF NOT EXISTS idx_anc_visits_status ON anc_visits (status);

-- 5. children: Guardian/mother-controlled child records (no child login accounts)
CREATE TABLE IF NOT EXISTS children (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mother_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dob DATE NOT NULL,
  sex TEXT NOT NULL CHECK (sex IN ('female', 'male', 'other')),
  anganwadi_centre TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_children_mother ON children (mother_id);

-- 6. growth_records: Child growth measurements and rule-based alert flags
CREATE TABLE IF NOT EXISTS growth_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  measured_on DATE NOT NULL,
  weight_kg NUMERIC(5, 2) NOT NULL CHECK (weight_kg > 0 AND weight_kg <= 60),
  height_cm NUMERIC(5, 2) NOT NULL CHECK (height_cm > 20 AND height_cm <= 180),
  muac_cm NUMERIC(4, 1) CHECK (muac_cm IS NULL OR (muac_cm >= 5.0 AND muac_cm <= 35.0)),
  flag TEXT NOT NULL DEFAULT 'normal' CHECK (flag IN ('normal', 'monitor', 'review_required', 'urgent_review')),
  recorded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_growth_records_child ON growth_records (child_id, measured_on DESC);
CREATE INDEX IF NOT EXISTS idx_growth_records_flag ON growth_records (flag);

-- 7. schemes: Verified central/state welfare scheme register
CREATE TABLE IF NOT EXISTS schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en TEXT NOT NULL,
  name_te TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('maternity', 'nutrition', 'delivery', 'antenatal', 'anaemia', 'women_safety')
  ),
  summary_en TEXT NOT NULL,
  summary_te TEXT NOT NULL,
  eligibility_notes TEXT NOT NULL,
  documents_needed JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_source_url TEXT NOT NULL,
  last_verified_on DATE NOT NULL,
  verified_by TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_schemes_category ON schemes (category);

-- 8. referrals: Emergency and field-worker escalation referrals
CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('emergency_page', 'field_worker', 'chatbot_escalation', 'risk_flag')),
  reason TEXT NOT NULL,
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'assigned', 'escalated', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_referrals_beneficiary ON referrals (beneficiary_id);
CREATE INDEX IF NOT EXISTS idx_referrals_assigned_status ON referrals (assigned_to, status);

-- 9. consents: Explicit Telugu/English informed consent with withdrawal support
CREATE TABLE IF NOT EXISTS consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consent_code TEXT NOT NULL DEFAULT public.next_consent_code(),
  beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  given_by TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'te' CHECK (language IN ('te', 'en')),
  given_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  withdrawn_at TIMESTAMPTZ
);

ALTER TABLE public.consents
  ADD COLUMN IF NOT EXISTS consent_code TEXT;

WITH numbered AS (
  SELECT
    id,
    COALESCE(
      (SELECT MAX(substring(consent_code FROM 4)::BIGINT) FROM public.consents),
      0
    ) + row_number() OVER (ORDER BY given_at, id) AS code_number
  FROM public.consents
  WHERE consent_code IS NULL
)
UPDATE public.consents AS consent
SET consent_code = 'CON' || lpad(
  numbered.code_number::TEXT,
  GREATEST(5, length(numbered.code_number::TEXT)),
  '0'
)
FROM numbered
WHERE consent.id = numbered.id
  AND consent.consent_code IS NULL;

SELECT setval(
  'public.consents_code_seq',
  GREATEST(COALESCE(MAX(substring(consent_code FROM 4)::BIGINT), 1), 1),
  COUNT(*) > 0
)
FROM public.consents;

ALTER SEQUENCE public.consents_code_seq
  OWNED BY public.consents.consent_code;

ALTER TABLE public.consents
  ALTER COLUMN consent_code SET DEFAULT public.next_consent_code(),
  ALTER COLUMN consent_code SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_consents_beneficiary ON consents (beneficiary_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_consents_consent_code ON consents (consent_code);

-- 10. audit_logs: Immutable record of sensitive reads and writes
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_logged_at ON audit_logs (logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs (table_name, record_id);
