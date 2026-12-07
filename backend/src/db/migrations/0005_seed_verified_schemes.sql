-- Populate the verified scheme register from the existing documented seed data.
-- Never update existing scheme records; skip matching names and conflicting IDs.
INSERT INTO public.schemes (
  id,
  name_en,
  name_te,
  category,
  summary_en,
  summary_te,
  eligibility_notes,
  documents_needed,
  official_source_url,
  last_verified_on,
  verified_by
)
SELECT
  seed.id::UUID,
  seed.name_en,
  seed.name_te,
  seed.category,
  seed.summary_en,
  seed.summary_te,
  seed.eligibility_notes,
  seed.documents_needed::JSONB,
  seed.official_source_url,
  seed.last_verified_on::DATE,
  seed.verified_by
FROM (
  VALUES
    (
      '77777777-7777-4777-8777-777777777701',
      'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
      'ప్రధాన మంత్రి మాతృ వందన యోజన (PMMVY)',
      'maternity',
      'Central maternity support programme administered through Women and Child Development channels. Check current official guidelines for applicable conditions and benefit schedule.',
      'గర్భిణీ మరియు బాలింతల కోసం కేంద్ర మాతృత్వ సహాయ పథకం. తాజా నిబంధనలు మరియు ప్రయోజనాల కోసం అధికారిక పోర్టల్ లేదా అంగన్‌వాడీ కార్యకర్త వద్ద నిర్ధారించుకోండి.',
      'Final eligibility and current benefit terms must be verified against official Ministry of Women & Child Development (MWCD) / AP WCD guidelines.',
      '["Mother & Child Protection (MCP) Card", "Aadhaar Card (with mobile linkage)", "Active Bank or Post Office Account (Aadhaar-seeded)", "Pregnancy registration record at Anganwadi/PHC"]',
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
      '["Beneficiary registration at nearest Anganwadi Centre", "MCP Card / Child Birth Record", "Identity proof (Aadhaar / local ID as advised by AWW)"]',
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
      '["MCP Card with ANC registration", "Institutional delivery discharge summary", "Identity proof and bank account details", "BPL / eligible category certificate where required"]',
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
      '["Antenatal / MCP Card", "Government facility registration slip", "Referral slip (if referred from sub-centre/PHC)"]',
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
      '["Mother & Child Protection (MCP) Card", "Previous lab/Hb/ultrasound reports (if available)", "Basic identity record"]',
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
      '["MCP Card or School/AWC Health Register entry", "Recent haemoglobin screening note (if tested)"]',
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
      '["No documents required for emergency helpline contact (181 / 112)", "Identity proof only if requested later for formal shelter/legal applications"]',
      'https://wcd.gov.in/',
      '2025-03-01',
      'Project Documentation Register (Verify against official portal before field use)'
    )
) AS seed (
  id,
  name_en,
  name_te,
  category,
  summary_en,
  summary_te,
  eligibility_notes,
  documents_needed,
  official_source_url,
  last_verified_on,
  verified_by
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.schemes existing
  WHERE lower(existing.name_en) = lower(seed.name_en)
)
ON CONFLICT DO NOTHING;
