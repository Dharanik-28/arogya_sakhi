CREATE SEQUENCE IF NOT EXISTS public.beneficiaries_code_seq
  AS BIGINT
  START WITH 1
  INCREMENT BY 1
  NO CYCLE;

CREATE SEQUENCE IF NOT EXISTS public.consents_code_seq
  AS BIGINT
  START WITH 1
  INCREMENT BY 1
  NO CYCLE;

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

ALTER TABLE public.beneficiaries
  ADD COLUMN IF NOT EXISTS beneficiary_code TEXT;

ALTER TABLE public.consents
  ADD COLUMN IF NOT EXISTS consent_code TEXT;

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
  'public.beneficiaries_code_seq',
  GREATEST(COALESCE(MAX(substring(beneficiary_code FROM 4)::BIGINT), 1), 1),
  COUNT(*) > 0
)
FROM public.beneficiaries;

SELECT setval(
  'public.consents_code_seq',
  GREATEST(COALESCE(MAX(substring(consent_code FROM 4)::BIGINT), 1), 1),
  COUNT(*) > 0
)
FROM public.consents;

ALTER SEQUENCE public.beneficiaries_code_seq
  OWNED BY public.beneficiaries.beneficiary_code;

ALTER SEQUENCE public.consents_code_seq
  OWNED BY public.consents.consent_code;

ALTER TABLE public.beneficiaries
  ALTER COLUMN beneficiary_code SET DEFAULT
    public.next_beneficiary_code(),
  ALTER COLUMN beneficiary_code SET NOT NULL;

ALTER TABLE public.consents
  ALTER COLUMN consent_code SET DEFAULT
    public.next_consent_code(),
  ALTER COLUMN consent_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_beneficiaries_beneficiary_code
  ON public.beneficiaries (beneficiary_code);

CREATE UNIQUE INDEX IF NOT EXISTS uq_consents_consent_code
  ON public.consents (consent_code);
