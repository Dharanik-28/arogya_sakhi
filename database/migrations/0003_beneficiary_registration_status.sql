ALTER TABLE public.beneficiaries
  ADD COLUMN IF NOT EXISTS registration_status TEXT NOT NULL DEFAULT 'legacy_unknown',
  ADD COLUMN IF NOT EXISTS registration_status_changed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS registration_status_changed_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'beneficiaries_registration_status_check'
      AND conrelid = 'public.beneficiaries'::regclass
  ) THEN
    ALTER TABLE public.beneficiaries
      ADD CONSTRAINT beneficiaries_registration_status_check
      CHECK (registration_status IN ('pending', 'verified', 'rejected', 'legacy_unknown'));
  END IF;
END $$;

ALTER TABLE public.beneficiaries
  ALTER COLUMN registration_status SET DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_beneficiaries_area_registration_status
  ON public.beneficiaries (area_code, registration_status);
