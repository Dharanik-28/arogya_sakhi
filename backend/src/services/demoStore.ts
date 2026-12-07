import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { DEMO_LOGIN_PASSWORD } from '../config/demoCredentials.ts';

/**
 * Synthetic prototype fallback data store (Section 6 Availability).
 * Used only when synthetic fallback is enabled outside production. Mirrors all
 * 10 PostgreSQL tables and seeded synthetic records (Demo ASHA 1, Demo Mother A,
 * Demo Child B, 7 verified schemes).
 */

export interface ProfileRecord {
  id: string;
  fullName: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  passwordHash: string;
  role: 'beneficiary' | 'field_worker' | 'supervisor' | 'admin';
  workerType: 'ASHA' | 'AWW' | 'ANM' | null;
  areaCode: string | null;
  supervisorId: string | null;
  language: 'te' | 'en';
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface BeneficiaryRecord {
  id: string;
  beneficiaryCode: string;
  profileId: string | null;
  registeredBy: string;
  assignedWorkerId: string | null;
  name: string;
  dob: string;
  category: 'pregnant_woman' | 'lactating_mother' | 'adolescent_girl' | 'woman' | 'parent_guardian';
  village: string;
  mandal: string;
  habitationType: 'rural' | 'tribal' | 'semi_urban';
  areaCode: string;
  phone: string | null;
  registrationStatus: 'pending' | 'verified' | 'rejected' | 'legacy_unknown';
  registrationStatusChangedAt: string | null;
  registrationStatusChangedBy: string | null;
  createdAt: string;
}

export interface PregnancyRecord {
  id: string;
  beneficiaryId: string;
  lmpDate: string;
  edd: string;
  gravida: number;
  status: 'active' | 'delivered' | 'closed';
  riskFlag: boolean;
  riskReason: string | null;
  createdAt: string;
}

export interface AncVisitRecord {
  id: string;
  pregnancyId: string;
  dueDate: string;
  visitDate: string | null;
  status: 'scheduled' | 'completed' | 'missed';
  hbValue: number | null;
  bpSystolic: number | null;
  bpDiastolic: number | null;
  weightKg: number | null;
  ifaGiven: boolean;
  recordedBy: string;
}

export interface ChildRecord {
  id: string;
  motherId: string;
  name: string;
  dob: string;
  sex: 'female' | 'male' | 'other';
  anganwadiCentre: string;
}

export interface GrowthRecord {
  id: string;
  childId: string;
  measuredOn: string;
  weightKg: number;
  heightCm: number;
  muacCm: number | null;
  flag: 'normal' | 'monitor' | 'review_required' | 'urgent_review';
  recordedBy: string;
}

export interface SchemeRecord {
  id: string;
  nameEn: string;
  nameTe: string;
  category: 'maternity' | 'nutrition' | 'delivery' | 'antenatal' | 'anaemia' | 'women_safety';
  summaryEn: string;
  summaryTe: string;
  eligibilityNotes: string;
  documentsNeeded: string[];
  officialSourceUrl: string;
  lastVerifiedOn: string;
  verifiedBy: string;
}

export interface ReferralRecord {
  id: string;
  beneficiaryId: string;
  source: 'emergency_page' | 'field_worker' | 'chatbot_escalation' | 'risk_flag';
  reason: string;
  assignedTo: string | null;
  status: 'open' | 'assigned' | 'escalated' | 'closed';
  createdAt: string;
  closedAt: string | null;
}

export interface ConsentRecord {
  id: string;
  consentCode: string;
  beneficiaryId: string;
  purpose: string;
  givenBy: string;
  language: 'te' | 'en';
  givenAt: string;
  withdrawnAt: string | null;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  action: string;
  tableName: string;
  recordId: string | null;
  recordCode?: string | null;
  loggedAt: string;
}

function isoDateOffset(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoTimestampOffset(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

const demoHash = bcrypt.hashSync(DEMO_LOGIN_PASSWORD, 10);

export interface DemoStoreState {
  profiles: ProfileRecord[];
  beneficiaries: BeneficiaryRecord[];
  pregnancies: PregnancyRecord[];
  ancVisits: AncVisitRecord[];
  children: ChildRecord[];
  growthRecords: GrowthRecord[];
  schemes: SchemeRecord[];
  referrals: ReferralRecord[];
  consents: ConsentRecord[];
  auditLogs: AuditLogRecord[];
}

export function createInitialDemoStore(): DemoStoreState {
  return {
    profiles: [
      {
        id: '11111111-1111-4111-8111-111111111101',
        fullName: 'Demo Admin User',
        username: null,
        email: 'admin@arogyasakhi.demo',
        phone: '9000000001',
        passwordHash: demoHash,
        role: 'admin',
        workerType: null,
        areaCode: 'AP-ALL',
        supervisorId: null,
        language: 'en',
        status: 'active',
        createdAt: isoTimestampOffset(-120),
      },
      {
        id: '11111111-1111-4111-8111-111111111102',
        fullName: 'Demo Supervisor CDPO 1',
        username: null,
        email: 'supervisor@arogyasakhi.demo',
        phone: '9000000002',
        passwordHash: demoHash,
        role: 'supervisor',
        workerType: null,
        areaCode: 'AP-ASR-01',
        supervisorId: null,
        language: 'te',
        status: 'active',
        createdAt: isoTimestampOffset(-110),
      },
      {
        id: '11111111-1111-4111-8111-111111111103',
        fullName: 'Demo ASHA 1',
        username: null,
        email: 'asha1@arogyasakhi.demo',
        phone: '9000000003',
        passwordHash: demoHash,
        role: 'field_worker',
        workerType: 'ASHA',
        areaCode: 'AP-ASR-01',
        supervisorId: null,
        language: 'te',
        status: 'active',
        createdAt: isoTimestampOffset(-100),
      },
      {
        id: '11111111-1111-4111-8111-111111111104',
        fullName: 'Demo ANM 1',
        username: null,
        email: 'anm1@arogyasakhi.demo',
        phone: '9000000004',
        passwordHash: demoHash,
        role: 'field_worker',
        workerType: 'ANM',
        areaCode: 'AP-ASR-01',
        supervisorId: null,
        language: 'te',
        status: 'active',
        createdAt: isoTimestampOffset(-95),
      },
      {
        id: '11111111-1111-4111-8111-111111111105',
        fullName: 'Demo Mother A',
        username: null,
        email: 'mothera@arogyasakhi.demo',
        phone: '9000000005',
        passwordHash: demoHash,
        role: 'beneficiary',
        workerType: null,
        areaCode: 'AP-ASR-01',
        supervisorId: null,
        language: 'te',
        status: 'active',
        createdAt: isoTimestampOffset(-45),
      },
      {
        id: '11111111-1111-4111-8111-111111111106',
        fullName: 'Demo Mother C',
        username: null,
        email: 'motherc@arogyasakhi.demo',
        phone: '9000000006',
        passwordHash: demoHash,
        role: 'beneficiary',
        workerType: null,
        areaCode: 'AP-ASR-01',
        supervisorId: null,
        language: 'te',
        status: 'active',
        createdAt: isoTimestampOffset(-90),
      },
    ],
    beneficiaries: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        beneficiaryCode: 'BEN00002',
        profileId: '11111111-1111-4111-8111-111111111105',
        registeredBy: '11111111-1111-4111-8111-111111111103',
        assignedWorkerId: '11111111-1111-4111-8111-111111111103',
        name: 'Demo Mother A',
        dob: '1998-05-14',
        category: 'pregnant_woman',
        village: 'Paderu Demo Hamlet',
        mandal: 'Paderu',
        habitationType: 'tribal',
        areaCode: 'AP-ASR-01',
        phone: '9000000005',
        registrationStatus: 'legacy_unknown',
        registrationStatusChangedAt: null,
        registrationStatusChangedBy: null,
        createdAt: isoTimestampOffset(-45),
      },
      {
        id: '22222222-2222-4222-8222-222222222202',
        beneficiaryCode: 'BEN00001',
        profileId: '11111111-1111-4111-8111-111111111106',
        registeredBy: '11111111-1111-4111-8111-111111111103',
        assignedWorkerId: '11111111-1111-4111-8111-111111111103',
        name: 'Demo Mother C',
        dob: '1995-11-20',
        category: 'lactating_mother',
        village: 'Araku Demo Village',
        mandal: 'Araku Valley',
        habitationType: 'tribal',
        areaCode: 'AP-ASR-01',
        phone: '9000000006',
        registrationStatus: 'legacy_unknown',
        registrationStatusChangedAt: null,
        registrationStatusChangedBy: null,
        createdAt: isoTimestampOffset(-90),
      },
      {
        id: '22222222-2222-4222-8222-222222222203',
        beneficiaryCode: 'BEN00003',
        profileId: null,
        registeredBy: '11111111-1111-4111-8111-111111111103',
        assignedWorkerId: '11111111-1111-4111-8111-111111111103',
        name: 'Demo Adolescent D',
        dob: '2009-08-10',
        category: 'adolescent_girl',
        village: 'Chintapalli Demo Hamlet',
        mandal: 'Chintapalli',
        habitationType: 'rural',
        areaCode: 'AP-ASR-01',
        phone: '9000000007',
        registrationStatus: 'legacy_unknown',
        registrationStatusChangedAt: null,
        registrationStatusChangedBy: null,
        createdAt: isoTimestampOffset(-20),
      },
    ],
    pregnancies: [
      {
        id: '33333333-3333-4333-8333-333333333301',
        beneficiaryId: '22222222-2222-4222-8222-222222222201',
        lmpDate: isoDateOffset(-185),
        edd: isoDateOffset(95),
        gravida: 2,
        status: 'active',
        riskFlag: true,
        riskReason:
          'Configurable review flag: Low Hb (9.6 g/dL < 11.0 placeholder threshold) and missed ANC visit. Route to ANM/doctor for human review.',
        createdAt: isoTimestampOffset(-120),
      },
    ],
    ancVisits: [
      {
        id: '44444444-4444-4444-8444-444444444401',
        pregnancyId: '33333333-3333-4333-8333-333333333301',
        dueDate: isoDateOffset(-90),
        visitDate: isoDateOffset(-88),
        status: 'completed',
        hbValue: 10.4,
        bpSystolic: 118,
        bpDiastolic: 76,
        weightKg: 49.5,
        ifaGiven: true,
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
      {
        id: '44444444-4444-4444-8444-444444444402',
        pregnancyId: '33333333-3333-4333-8333-333333333301',
        dueDate: isoDateOffset(-40),
        visitDate: isoDateOffset(-38),
        status: 'completed',
        hbValue: 9.6,
        bpSystolic: 126,
        bpDiastolic: 82,
        weightKg: 51.2,
        ifaGiven: true,
        recordedBy: '11111111-1111-4111-8111-111111111104',
      },
      {
        id: '44444444-4444-4444-8444-444444444403',
        pregnancyId: '33333333-3333-4333-8333-333333333301',
        dueDate: isoDateOffset(-7),
        visitDate: null,
        status: 'missed',
        hbValue: null,
        bpSystolic: null,
        bpDiastolic: null,
        weightKg: null,
        ifaGiven: false,
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
      {
        id: '44444444-4444-4444-8444-444444444404',
        pregnancyId: '33333333-3333-4333-8333-333333333301',
        dueDate: isoDateOffset(21),
        visitDate: null,
        status: 'scheduled',
        hbValue: null,
        bpSystolic: null,
        bpDiastolic: null,
        weightKg: null,
        ifaGiven: false,
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
    ],
    children: [
      {
        id: '55555555-5555-4555-8555-555555555501',
        motherId: '22222222-2222-4222-8222-222222222202',
        name: 'Demo Child B',
        dob: isoDateOffset(-540),
        sex: 'female',
        anganwadiCentre: 'AWC Araku Demo Centre 02',
      },
      {
        id: '55555555-5555-4555-8555-555555555502',
        motherId: '22222222-2222-4222-8222-222222222201',
        name: 'Demo Child E',
        dob: isoDateOffset(-960),
        sex: 'male',
        anganwadiCentre: 'AWC Paderu Demo Centre 01',
      },
    ],
    growthRecords: [
      {
        id: '66666666-6666-4666-8666-666666666601',
        childId: '55555555-5555-4555-8555-555555555501',
        measuredOn: isoDateOffset(-120),
        weightKg: 8.2,
        heightCm: 72.5,
        muacCm: 13.2,
        flag: 'normal',
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
      {
        id: '66666666-6666-4666-8666-666666666602',
        childId: '55555555-5555-4555-8555-555555555501',
        measuredOn: isoDateOffset(-60),
        weightKg: 8.5,
        heightCm: 74.8,
        muacCm: 12.8,
        flag: 'monitor',
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
      {
        id: '66666666-6666-4666-8666-666666666603',
        childId: '55555555-5555-4555-8555-555555555501',
        measuredOn: isoDateOffset(-5),
        weightKg: 8.3,
        heightCm: 76.1,
        muacCm: 12.1,
        flag: 'review_required',
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
      {
        id: '66666666-6666-4666-8666-666666666604',
        childId: '55555555-5555-4555-8555-555555555502',
        measuredOn: isoDateOffset(-90),
        weightKg: 11.6,
        heightCm: 86.0,
        muacCm: 14.0,
        flag: 'normal',
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
      {
        id: '66666666-6666-4666-8666-666666666605',
        childId: '55555555-5555-4555-8555-555555555502',
        measuredOn: isoDateOffset(-15),
        weightKg: 12.2,
        heightCm: 88.4,
        muacCm: 14.2,
        flag: 'normal',
        recordedBy: '11111111-1111-4111-8111-111111111103',
      },
    ],
    schemes: [
      {
        id: '77777777-7777-4777-8777-777777777701',
        nameEn: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
        nameTe: 'ప్రధాన మంత్రి మాతృ వందన యోజన (PMMVY)',
        category: 'maternity',
        summaryEn:
          'Central maternity support programme administered through Women and Child Development channels. Check current official guidelines for applicable conditions and benefit schedule.',
        summaryTe:
          'గర్భిణీ మరియు బాలింతల కోసం కేంద్ర మాతృత్వ సహాయ పథకం. తాజా నిబంధనలు మరియు ప్రయోజనాల కోసం అధికారిక పోర్టల్ లేదా అంగన్‌వాడీ కార్యకర్త వద్ద నిర్ధారించుకోండి.',
        eligibilityNotes:
          'Final eligibility and current benefit terms must be verified against official Ministry of Women & Child Development (MWCD) / AP WCD guidelines.',
        documentsNeeded: [
          'Mother & Child Protection (MCP) Card',
          'Aadhaar Card (with mobile linkage)',
          'Active Bank or Post Office Account (Aadhaar-seeded)',
          'Pregnancy registration record at Anganwadi/PHC',
        ],
        officialSourceUrl: 'https://pmmvy.wcd.gov.in/',
        lastVerifiedOn: '2025-03-01',
        verifiedBy: 'Project Documentation Register (Verify against official portal before field use)',
      },
      {
        id: '77777777-7777-4777-8777-777777777702',
        nameEn: 'Saksham Anganwadi and Poshan 2.0',
        nameTe: 'సక్షమ్ అంగన్‌వాడీ మరియు పోషణ్ 2.0',
        category: 'nutrition',
        summaryEn:
          'Nutrition support programme for children, pregnant women, lactating mothers, and adolescent girls delivered through local Anganwadi Centres.',
        summaryTe:
          'పిల్లలు, గర్భిణీలు మరియు బాలింతలకు అంగన్‌వాడీ కేంద్రాల ద్వారా పోషకాహార సహాయం మరియు ఎదుగుదల పర్యవేక్షణ అందించే కేంద్ర కార్యక్రమం.',
        eligibilityNotes:
          'Check local Anganwadi Centre registration norms and state-specific supplementary nutrition guidelines before applying.',
        documentsNeeded: [
          'Beneficiary registration at nearest Anganwadi Centre',
          'MCP Card / Child Birth Record',
          'Identity proof (Aadhaar / local ID as advised by AWW)',
        ],
        officialSourceUrl: 'https://wcd.gov.in/',
        lastVerifiedOn: '2025-03-01',
        verifiedBy: 'Project Documentation Register (Verify against official portal before field use)',
      },
      {
        id: '77777777-7777-4777-8777-777777777703',
        nameEn: 'Janani Suraksha Yojana (JSY)',
        nameTe: 'జననీ సురక్షా యోజన (JSY)',
        category: 'delivery',
        summaryEn:
          'Safe motherhood intervention promoting institutional delivery among pregnant women under the National Health Mission.',
        summaryTe:
          'సురక్షిత ఆసుపత్రి ప్రసవాలను ప్రోత్సహించే జాతీయ ఆరోగ్య మిషన్ (NHM) పథకం. అర్హత వివరాలను PHC / ASHA కార్యకర్త వద్ద ధృవీకరించుకోండి.',
        eligibilityNotes:
          'Verify current state-category eligibility and institutional delivery documentation directly with your local PHC/ANM or NHM portal.',
        documentsNeeded: [
          'MCP Card with ANC registration',
          'Institutional delivery discharge summary',
          'Identity proof and bank account details',
          'BPL / eligible category certificate where required',
        ],
        officialSourceUrl: 'https://nhm.gov.in/',
        lastVerifiedOn: '2025-03-01',
        verifiedBy: 'Project Documentation Register (Verify against official portal before field use)',
      },
      {
        id: '77777777-7777-4777-8777-777777777704',
        nameEn: 'Janani Shishu Suraksha Karyakram (JSSK)',
        nameTe: 'జననీ శిశు సురక్షా కార్యక్రమం (JSSK)',
        category: 'delivery',
        summaryEn:
          'Maternal and newborn care entitlements at public health facilities under the National Health Mission.',
        summaryTe:
          'ప్రభుత్వ ఆసుపత్రులలో గర్భిణీలు మరియు నవజాత శిశువులకు ఆరోగ్య సేవల కోసం జాతీయ ఆరోగ్య మిషన్ కార్యక్రమం.',
        eligibilityNotes:
          'Confirm applicable facility-level entitlements and referral transport norms with the nearest Government PHC/CHC/Area Hospital.',
        documentsNeeded: [
          'Antenatal / MCP Card',
          'Government facility registration slip',
          'Referral slip (if referred from sub-centre/PHC)',
        ],
        officialSourceUrl: 'https://nhm.gov.in/',
        lastVerifiedOn: '2025-03-01',
        verifiedBy: 'Project Documentation Register (Verify against official portal before field use)',
      },
      {
        id: '77777777-7777-4777-8777-777777777705',
        nameEn: 'Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA)',
        nameTe: 'ప్రధాన మంత్రి సురక్షిత మాతృత్వ అభియాన్ (PMSMA)',
        category: 'antenatal',
        summaryEn:
          'Structured antenatal check-up initiative conducted at designated public health facilities for pregnant women.',
        summaryTe:
          'ప్రభుత్వ ఆరోగ్య కేంద్రాలలో గర్భిణీలకు నిపుణులచే సమగ్ర ప్రసవ పూర్వ పరీక్షలు (ANC) నిర్వహించే కార్యక్రమం.',
        eligibilityNotes:
          'Check scheduled PMSMA clinic dates (typically 9th of every month; confirm locally) with your ANM or nearest PHC.',
        documentsNeeded: [
          'Mother & Child Protection (MCP) Card',
          'Previous lab/Hb/ultrasound reports (if available)',
          'Basic identity record',
        ],
        officialSourceUrl: 'https://pmsma.mohfw.gov.in/',
        lastVerifiedOn: '2025-03-01',
        verifiedBy: 'Project Documentation Register (Verify against official portal before field use)',
      },
      {
        id: '77777777-7777-4777-8777-777777777706',
        nameEn: 'Anaemia Mukt Bharat',
        nameTe: 'అనీమియా ముక్త్ భారత్',
        category: 'anaemia',
        summaryEn:
          'National initiative for anaemia prevention, testing, Iron and Folic Acid (IFA) supplementation, and nutrition counselling across age groups.',
        summaryTe:
          'రక్తహీనత నివారణ, పరీక్షలు, ఐరన్-ఫోలిక్ యాసిడ్ (IFA) మాత్రలు మరియు పోషకాహార అవగాహన కోసం జాతీయ కార్యక్రమం.',
        eligibilityNotes:
          'Consult ASHA, Anganwadi worker, or PHC medical officer for age-appropriate testing and IFA supplementation schedules.',
        documentsNeeded: [
          'MCP Card or School/AWC Health Register entry',
          'Recent haemoglobin screening note (if tested)',
        ],
        officialSourceUrl: 'https://anemiamuktbharat.info/',
        lastVerifiedOn: '2025-03-01',
        verifiedBy: 'Project Documentation Register (Verify against official portal before field use)',
      },
      {
        id: '77777777-7777-4777-8777-777777777707',
        nameEn: 'Mission Shakti and Women Helplines',
        nameTe: 'మిషన్ శక్తి మరియు మహిళా హెల్ప్‌లైన్లు',
        category: 'women_safety',
        summaryEn:
          'Umbrella women safety, protection, and empowerment framework including Women Helpline 181 and One Stop Centres.',
        summaryTe:
          'మహిళల భద్రత, రక్షణ మరియు సహాయం కోసం మహిళా హెల్ప్‌లైన్ 181 మరియు వన్ స్టాప్ సెంటర్ సేవలను అందించే కార్యక్రమం.',
        eligibilityNotes:
          'Confidential assistance is available via 181 (Women Helpline) and 112 (Emergency). No documents are required to call for urgent help.',
        documentsNeeded: [
          'No documents required for emergency helpline contact (181 / 112)',
          'Identity proof only if requested later for formal shelter/legal applications',
        ],
        officialSourceUrl: 'https://wcd.gov.in/',
        lastVerifiedOn: '2025-03-01',
        verifiedBy: 'Project Documentation Register (Verify against official portal before field use)',
      },
    ],
    referrals: [
      {
        id: '88888888-8888-4888-8888-888888888801',
        beneficiaryId: '22222222-2222-4222-8222-222222222201',
        source: 'risk_flag',
        reason:
          'Missed ANC visit + Hb 9.6 g/dL recorded in previous visit. Needs ANM follow-up and PHC physician review.',
        assignedTo: '11111111-1111-4111-8111-111111111104',
        status: 'assigned',
        createdAt: isoTimestampOffset(-3),
        closedAt: null,
      },
    ],
    consents: [
      {
        id: '99999999-9999-4999-8999-999999999901',
        consentCode: 'CON00002',
        beneficiaryId: '22222222-2222-4222-8222-222222222201',
        purpose: 'Antenatal follow-up tracking, nutrition guidance, and referral coordination',
        givenBy: 'Demo Mother A (Self)',
        language: 'te',
        givenAt: isoTimestampOffset(-45),
        withdrawnAt: null,
      },
      {
        id: '99999999-9999-4999-8999-999999999902',
        consentCode: 'CON00001',
        beneficiaryId: '22222222-2222-4222-8222-222222222202',
        purpose: 'Child growth monitoring and maternal nutrition follow-up',
        givenBy: 'Demo Mother C (Guardian)',
        language: 'te',
        givenAt: isoTimestampOffset(-90),
        withdrawnAt: null,
      },
      {
        id: '99999999-9999-4999-8999-999999999903',
        consentCode: 'CON00003',
        beneficiaryId: '22222222-2222-4222-8222-222222222203',
        purpose: 'Adolescent nutrition awareness and IFA follow-up (guardian consent)',
        givenBy: 'Guardian of Demo Adolescent D',
        language: 'te',
        givenAt: isoTimestampOffset(-20),
        withdrawnAt: null,
      },
    ],
    auditLogs: [
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
        actorId: '11111111-1111-4111-8111-111111111103',
        action: 'BENEFICIARY_REGISTERED_WITH_CONSENT',
        tableName: 'beneficiaries',
        recordId: '22222222-2222-4222-8222-222222222201',
        loggedAt: isoTimestampOffset(-45),
      },
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
        actorId: '11111111-1111-4111-8111-111111111104',
        action: 'ANC_VISIT_RECORDED_RISK_FLAGGED',
        tableName: 'anc_visits',
        recordId: '44444444-4444-4444-8444-444444444402',
        loggedAt: isoTimestampOffset(-38),
      },
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
        actorId: '11111111-1111-4111-8111-111111111103',
        action: 'GROWTH_RECORD_LOGGED_REVIEW_FLAG',
        tableName: 'growth_records',
        recordId: '66666666-6666-4666-8666-666666666603',
        loggedAt: isoTimestampOffset(-5),
      },
    ],
  };
}

export const demoStore: DemoStoreState = createInitialDemoStore();
export const newUuid = (): string => crypto.randomUUID();
