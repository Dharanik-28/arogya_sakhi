-- ============================================================================
-- Migration 0001: Initial Arogya Sakhi Schema (PostgreSQL 16 Compatible)
-- Non-destructive migration: uses IF NOT EXISTS so existing records are preserved.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. profiles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('beneficiary', 'field_worker', 'supervisor', 'admin')),
  worker_type TEXT CHECK (worker_type IN ('ASHA', 'AWW', 'ANM') OR worker_type IS NULL),
  area_code TEXT,
  language TEXT NOT NULL DEFAULT 'te' CHECK (language IN ('te', 'en')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_profiles_contact CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_profiles_area_code ON profiles (area_code);
CREATE INDEX IF NOT EXISTS idx_profiles_role_status ON profiles (role, status);

-- 2. beneficiaries
CREATE TABLE IF NOT EXISTS beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_beneficiaries_assigned_worker ON beneficiaries (assigned_worker_id);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_area_code ON beneficiaries (area_code);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_profile_id ON beneficiaries (profile_id);

-- 3. pregnancies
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

-- 4. anc_visits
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

-- 5. children
CREATE TABLE IF NOT EXISTS children (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mother_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dob DATE NOT NULL,
  sex TEXT NOT NULL CHECK (sex IN ('female', 'male', 'other')),
  anganwadi_centre TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_children_mother ON children (mother_id);

-- 6. growth_records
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

-- 7. schemes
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

-- 8. referrals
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

-- 9. consents
CREATE TABLE IF NOT EXISTS consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  given_by TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'te' CHECK (language IN ('te', 'en')),
  given_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  withdrawn_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_consents_beneficiary ON consents (beneficiary_id);

-- 10. audit_logs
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
