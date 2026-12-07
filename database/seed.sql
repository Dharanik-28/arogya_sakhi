-- ============================================================================
-- Arogya Sakhi — Synthetic Demo Seed Data (arogya_sakhi)
-- Strictly synthetic records only (Demo ASHA 1, Demo Mother A, Demo Child B).
-- Never load real beneficiary personal or clinical records into demo databases.
--
-- Synthetic Demo Login Password (for all seeded accounts): ArogyaDemo@2026
-- Password hashes below are generated using pgcrypto crypt(..., gen_salt('bf', 10))
-- which is fully compatible with bcryptjs on Node.js.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Seed Synthetic Profiles
INSERT INTO profiles (id, full_name, email, phone, password_hash, role, worker_type, area_code, language, status)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Demo Admin User',
    'admin@arogyasakhi.demo',
    '9000000001',
    crypt('ArogyaDemo@2026', gen_salt('bf', 10)),
    'admin',
    NULL,
    'AP-ALL',
    'en',
    'active'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Demo Supervisor CDPO 1',
    'supervisor@arogyasakhi.demo',
    '9000000002',
    crypt('ArogyaDemo@2026', gen_salt('bf', 10)),
    'supervisor',
    NULL,
    'AP-ASR-01',
    'te',
    'active'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Demo ASHA 1',
    'asha1@arogyasakhi.demo',
    '9000000003',
    crypt('ArogyaDemo@2026', gen_salt('bf', 10)),
    'field_worker',
    'ASHA',
    'AP-ASR-01',
    'te',
    'active'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Demo ANM 1',
    'anm1@arogyasakhi.demo',
    '9000000004',
    crypt('ArogyaDemo@2026', gen_salt('bf', 10)),
    'field_worker',
    'ANM',
    'AP-ASR-01',
    'te',
    'active'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Demo Mother A',
    'mothera@arogyasakhi.demo',
    '9000000005',
    crypt('ArogyaDemo@2026', gen_salt('bf', 10)),
    'beneficiary',
    NULL,
    'AP-ASR-01',
    'te',
    'active'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Demo Mother C',
    'motherc@arogyasakhi.demo',
    '9000000006',
    crypt('ArogyaDemo@2026', gen_salt('bf', 10)),
    'beneficiary',
    NULL,
    'AP-ASR-01',
    'te',
    'active'
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Seed Synthetic Beneficiaries
INSERT INTO beneficiaries (id, profile_id, registered_by, assigned_worker_id, name, dob, category, village, mandal, habitation_type, area_code, phone)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111105',
    '11111111-1111-4111-8111-111111111103',
    '11111111-1111-4111-8111-111111111103',
    'Demo Mother A',
    '1998-05-14',
    'pregnant_woman',
    'Paderu Demo Hamlet',
    'Paderu',
    'tribal',
    'AP-ASR-01',
    '9000000005'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111106',
    '11111111-1111-4111-8111-111111111103',
    '11111111-1111-4111-8111-111111111103',
    'Demo Mother C',
    '1995-11-20',
    'lactating_mother',
    'Araku Demo Village',
    'Araku Valley',
    'tribal',
    'AP-ASR-01',
    '9000000006'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    NULL,
    '11111111-1111-4111-8111-111111111103',
    '11111111-1111-4111-8111-111111111103',
    'Demo Adolescent D',
    '2009-08-10',
    'adolescent_girl',
    'Chintapalli Demo Hamlet',
    'Chintapalli',
    'rural',
    'AP-ASR-01',
    '9000000007'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Seed Informed Consent Records
INSERT INTO consents (id, beneficiary_id, purpose, given_by, language, given_at)
VALUES
  (
    '99999999-9999-4999-8999-999999999901',
    '22222222-2222-4222-8222-222222222201',
    'Antenatal follow-up tracking, nutrition guidance, and referral coordination',
    'Demo Mother A (Self)',
    'te',
    NOW() - INTERVAL '45 days'
  ),
  (
    '99999999-9999-4999-8999-999999999902',
    '22222222-2222-4222-8222-222222222202',
    'Child growth monitoring and maternal nutrition follow-up',
    'Demo Mother C (Guardian)',
    'te',
    NOW() - INTERVAL '90 days'
  ),
  (
    '99999999-9999-4999-8999-999999999903',
    '22222222-2222-4222-8222-222222222203',
    'Adolescent nutrition awareness and IFA follow-up (guardian consent)',
    'Guardian of Demo Adolescent D',
    'te',
    NOW() - INTERVAL '20 days'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Seed Synthetic Pregnancies
INSERT INTO pregnancies (id, beneficiary_id, lmp_date, edd, gravida, status, risk_flag, risk_reason)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '22222222-2222-4222-8222-222222222201',
    CURRENT_DATE - INTERVAL '185 days',
    CURRENT_DATE + INTERVAL '95 days',
    2,
    'active',
    TRUE,
    'Configurable review flag: Low Hb (9.6 g/dL < 11.0 placeholder threshold) and overdue ANC visit. Route to ANM/doctor for human review.'
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Seed Synthetic Antenatal Visits (includes completed & missed visits)
INSERT INTO anc_visits (id, pregnancy_id, due_date, visit_date, status, hb_value, bp_systolic, bp_diastolic, weight_kg, ifa_given, recorded_by)
VALUES
  (
    '44444444-4444-4444-8444-444444444401',
    '33333333-3333-4333-8333-333333333301',
    CURRENT_DATE - INTERVAL '90 days',
    CURRENT_DATE - INTERVAL '88 days',
    'completed',
    10.4,
    118,
    76,
    49.5,
    TRUE,
    '11111111-1111-4111-8111-111111111103'
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '33333333-3333-4333-8333-333333333301',
    CURRENT_DATE - INTERVAL '40 days',
    CURRENT_DATE - INTERVAL '38 days',
    'completed',
    9.6,
    126,
    82,
    51.2,
    TRUE,
    '11111111-1111-4111-8111-111111111104'
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    '33333333-3333-4333-8333-333333333301',
    CURRENT_DATE - INTERVAL '7 days',
    NULL,
    'missed',
    NULL,
    NULL,
    NULL,
    NULL,
    FALSE,
    '11111111-1111-4111-8111-111111111103'
  ),
  (
    '44444444-4444-4444-8444-444444444404',
    '33333333-3333-4333-8333-333333333301',
    CURRENT_DATE + INTERVAL '21 days',
    NULL,
    'scheduled',
    NULL,
    NULL,
    NULL,
    NULL,
    FALSE,
    '11111111-1111-4111-8111-111111111103'
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Seed Synthetic Children (Demo Child B)
INSERT INTO children (id, mother_id, name, dob, sex, anganwadi_centre)
VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    '22222222-2222-4222-8222-222222222202',
    'Demo Child B',
    CURRENT_DATE - INTERVAL '18 months',
    'female',
    'AWC Araku Demo Centre 02'
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    '22222222-2222-4222-8222-222222222201',
    'Demo Child E',
    CURRENT_DATE - INTERVAL '32 months',
    'male',
    'AWC Paderu Demo Centre 01'
  )
ON CONFLICT (id) DO NOTHING;

-- 7. Seed Synthetic Child Growth Records (includes faltering / low MUAC alert for review)
INSERT INTO growth_records (id, child_id, measured_on, weight_kg, height_cm, muac_cm, flag, recorded_by)
VALUES
  (
    '66666666-6666-4666-8666-666666666601',
    '55555555-5555-4555-8555-555555555501',
    CURRENT_DATE - INTERVAL '120 days',
    8.2,
    72.5,
    13.2,
    'normal',
    '11111111-1111-4111-8111-111111111103'
  ),
  (
    '66666666-6666-4666-8666-666666666602',
    '55555555-5555-4555-8555-555555555501',
    CURRENT_DATE - INTERVAL '60 days',
    8.5,
    74.8,
    12.8,
    'monitor',
    '11111111-1111-4111-8111-111111111103'
  ),
  (
    '66666666-6666-4666-8666-666666666603',
    '55555555-5555-4555-8555-555555555501',
    CURRENT_DATE - INTERVAL '5 days',
    8.3,
    76.1,
    12.1,
    'review_required',
    '11111111-1111-4111-8111-111111111103'
  ),
  (
    '66666666-6666-4666-8666-666666666604',
    '55555555-5555-4555-8555-555555555502',
    CURRENT_DATE - INTERVAL '90 days',
    11.6,
    86.0,
    14.0,
    'normal',
    '11111111-1111-4111-8111-111111111103'
  ),
  (
    '66666666-6666-4666-8666-666666666605',
    '55555555-5555-4555-8555-555555555502',
    CURRENT_DATE - INTERVAL '15 days',
    12.2,
    88.4,
    14.2,
    'normal',
    '11111111-1111-4111-8111-111111111103'
  )
ON CONFLICT (id) DO NOTHING;

-- 8. Seed Verified Central Government Scheme Register (Section 21 — strictly no unverified benefit amounts invented)
INSERT INTO schemes (id, name_en, name_te, category, summary_en, summary_te, eligibility_notes, documents_needed, official_source_url, last_verified_on, verified_by)
VALUES
  (
    '77777777-7777-4777-8777-777777777701',
    'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    'ప్రధాన మంత్రి మాతృ వందన యోజన (PMMVY)',
    'maternity',
    'Central maternity support programme administered through Women and Child Development channels. Check current official guidelines for applicable conditions and benefit schedule.',
    'గర్భిణీ మరియు బాలింతల కోసం కేంద్ర మాతృత్వ సహాయ పథకం. తాజా నిబంధనలు మరియు ప్రయోజనాల కోసం అధికారిక పోర్టల్ లేదా అంగన్‌వాడీ కార్యకర్త వద్ద నిర్ధారించుకోండి.',
    'Final eligibility and current benefit terms must be verified against official Ministry of Women & Child Development (MWCD) / AP WCD guidelines.',
    '["Mother & Child Protection (MCP) Card", "Aadhaar Card (with mobile linkage)", "Active Bank or Post Office Account (Aadhaar-seeded)", "Pregnancy registration record at Anganwadi/PHC"]'::jsonb,
    'https://pmmvy.wcd.gov.in/',
    '2025-03-01',
    'Project Documentation Register (Verify against official portal before field use)'
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    'Saksham Anganwadi and Poshan 2.0',
    'సక్షమ్ అంగన్‌వాడీ మరియు పోషణ్ 2.0',
    'nutrition',
    'Nutrition support programme for children, pregnant women, lactating mothers, and adolescent girls delivered through local Anganwadi Centres.',
    'పిల్లలు, గర్భిణీలు మరియు బాలింతలకు అంగన్‌వాడీ కేంద్రాల ద్వారా పోషకాహార సహాయం మరియు ఎదుగుదల పర్యవేక్షణ అందించే కేంద్ర కార్యక్రమం.',
    'Check local Anganwadi Centre registration norms and state-specific supplementary nutrition guidelines before applying.',
    '["Beneficiary registration at nearest Anganwadi Centre", "MCP Card / Child Birth Record", "Identity proof (Aadhaar / local ID as advised by AWW)"]'::jsonb,
    'https://wcd.gov.in/',
    '2025-03-01',
    'Project Documentation Register (Verify against official portal before field use)'
  ),
  (
    '77777777-7777-4777-8777-777777777703',
    'Janani Suraksha Yojana (JSY)',
    'జననీ సురక్షా యోజన (JSY)',
    'delivery',
    'Safe motherhood intervention promoting institutional delivery among pregnant women under the National Health Mission.',
    'సురక్షిత ఆసుపత్రి ప్రసవాలను ప్రోత్సహించే జాతీయ ఆరోగ్య మిషన్ (NHM) పథకం. అర్హత వివరాలను PHC / ASHA కార్యకర్త వద్ద ధృవీకరించుకోండి.',
    'Verify current state-category eligibility and institutional delivery documentation directly with your local PHC/ANM or NHM portal.',
    '["MCP Card with ANC registration", "Institutional delivery discharge summary", "Identity proof and bank account details", "BPL / eligible category certificate where required"]'::jsonb,
    'https://nhm.gov.in/',
    '2025-03-01',
    'Project Documentation Register (Verify against official portal before field use)'
  ),
  (
    '77777777-7777-4777-8777-777777777704',
    'Janani Shishu Suraksha Karyakram (JSSK)',
    'జననీ శిశు సురక్షా కార్యక్రమం (JSSK)',
    'delivery',
    'Maternal and newborn care entitlements at public health facilities under the National Health Mission.',
    'ప్రభుత్వ ఆసుపత్రులలో గర్భిణీలు మరియు నవజాత శిశువులకు ఆరోగ్య సేవల కోసం జాతీయ ఆరోగ్య మిషన్ కార్యక్రమం.',
    'Confirm applicable facility-level entitlements and referral transport norms with the nearest Government PHC/CHC/Area Hospital.',
    '["Antenatal / MCP Card", "Government facility registration slip", "Referral slip (if referred from sub-centre/PHC)"]'::jsonb,
    'https://nhm.gov.in/',
    '2025-03-01',
    'Project Documentation Register (Verify against official portal before field use)'
  ),
  (
    '77777777-7777-4777-8777-777777777705',
    'Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA)',
    'ప్రధాన మంత్రి సురక్షిత మాతృత్వ అభియాన్ (PMSMA)',
    'antenatal',
    'Structured antenatal check-up initiative conducted at designated public health facilities for pregnant women.',
    'ప్రభుత్వ ఆరోగ్య కేంద్రాలలో గర్భిణీలకు నిపుణులచే సమగ్ర ప్రసవ పూర్వ పరీక్షలు (ANC) నిర్వహించే కార్యక్రమం.',
    'Check scheduled PMSMA clinic dates (typically 9th of every month; confirm locally) with your ANM or nearest PHC.',
    '["Mother & Child Protection (MCP) Card", "Previous lab/Hb/ultrasound reports (if available)", "Basic identity record"]'::jsonb,
    'https://pmsma.mohfw.gov.in/',
    '2025-03-01',
    'Project Documentation Register (Verify against official portal before field use)'
  ),
  (
    '77777777-7777-4777-8777-777777777706',
    'Anaemia Mukt Bharat',
    'అనీమియా ముక్త్ భారత్',
    'anaemia',
    'National initiative for anaemia prevention, testing, Iron and Folic Acid (IFA) supplementation, and nutrition counselling across age groups.',
    'రక్తహీనత నివారణ, పరీక్షలు, ఐరన్-ఫోలిక్ యాసిడ్ (IFA) మాత్రలు మరియు పోషకాహార అవగాహన కోసం జాతీయ కార్యక్రమం.',
    'Consult ASHA, Anganwadi worker, or PHC medical officer for age-appropriate testing and IFA supplementation schedules.',
    '["MCP Card or School/AWC Health Register entry", "Recent haemoglobin screening note (if tested)"]'::jsonb,
    'https://anemiamuktbharat.info/',
    '2025-03-01',
    'Project Documentation Register (Verify against official portal before field use)'
  ),
  (
    '77777777-7777-4777-8777-777777777707',
    'Mission Shakti and Women Helplines',
    'మిషన్ శక్తి మరియు మహిళా హెల్ప్‌లైన్లు',
    'women_safety',
    'Umbrella women safety, protection, and empowerment framework including Women Helpline 181 and One Stop Centres.',
    'మహిళల భద్రత, రక్షణ మరియు సహాయం కోసం మహిళా హెల్ప్‌లైన్ 181 మరియు వన్ స్టాప్ సెంటర్ సేవలను అందించే కార్యక్రమం.',
    'Confidential assistance is available via 181 (Women Helpline) and 112 (Emergency). No documents are required to call for urgent help.',
    '["No documents required for emergency helpline contact (181 / 112)", "Identity proof only if requested later for formal shelter/legal applications"]'::jsonb,
    'https://wcd.gov.in/',
    '2025-03-01',
    'Project Documentation Register (Verify against official portal before field use)'
  )
ON CONFLICT (id) DO NOTHING;

-- 9. Seed Synthetic Referrals
INSERT INTO referrals (id, beneficiary_id, source, reason, assigned_to, status, created_at)
VALUES
  (
    '88888888-8888-4888-8888-888888888801',
    '22222222-2222-4222-8222-222222222201',
    'risk_flag',
    'Missed ANC visit + Hb 9.6 g/dL recorded in previous visit. Needs ANM follow-up and PHC physician review.',
    '11111111-1111-4111-8111-111111111104',
    'assigned',
    NOW() - INTERVAL '3 days'
  )
ON CONFLICT (id) DO NOTHING;

-- 10. Seed Initial Audit Log Entries
INSERT INTO audit_logs (id, actor_id, action, table_name, record_id, logged_at)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    '11111111-1111-4111-8111-111111111103',
    'BENEFICIARY_REGISTERED_WITH_CONSENT',
    'beneficiaries',
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '45 days'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
    '11111111-1111-4111-8111-111111111104',
    'ANC_VISIT_RECORDED_RISK_FLAGGED',
    'anc_visits',
    '44444444-4444-4444-8444-444444444402',
    NOW() - INTERVAL '38 days'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
    '11111111-1111-4111-8111-111111111103',
    'GROWTH_RECORD_LOGGED_REVIEW_FLAG',
    'growth_records',
    '66666666-6666-4666-8666-666666666603',
    NOW() - INTERVAL '5 days'
  )
ON CONFLICT (id) DO NOTHING;
