import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().optional().or(z.literal('')),
    phone: z.string().trim().min(8).max(15).optional().or(z.literal('')),
    password: z.string().min(8).max(128),
    role: z.literal('beneficiary').default('beneficiary'),
    areaCode: z.string().trim().min(2).max(40).default('AP-ASR-01'),
    language: z.enum(['te', 'en']).default('te'),
    // Beneficiary profile + explicit consent fields (required when role === 'beneficiary')
    consentAccepted: z.boolean().optional(),
    consentPurpose: z.string().trim().min(5).max(300).optional(),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    category: z
      .enum(['pregnant_woman', 'lactating_mother', 'adolescent_girl', 'woman', 'parent_guardian'])
      .optional(),
    village: z.string().trim().min(2).max(100).optional(),
    mandal: z.string().trim().min(2).max(100).optional(),
    habitationType: z.enum(['rural', 'tribal', 'semi_urban']).optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or phone number is required.',
    path: ['email'],
  })
  .refine(
    (data) => data.role !== 'beneficiary' || data.consentAccepted === true,
    {
      message: 'Explicit informed consent is required before creating a beneficiary record.',
      path: ['consentAccepted'],
    }
  );

const managedProfileFields = {
  fullName: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(60).regex(/^[A-Za-z0-9._-]+$/),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().min(8).max(15),
  password: z.string().min(8).max(128),
};

export const createSupervisorSchema = z.object({
  ...managedProfileFields,
  areaCode: z.string().trim().min(2).max(40),
});

export const createHealthWorkerSchema = z.object({
  ...managedProfileFields,
  workerType: z.enum(['ASHA', 'ANM', 'AWW']),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(120),
  password: z.string().min(1).max(128),
});

export const createBeneficiarySchema = z.object({
  name: z.string().trim().min(2).max(120),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.enum([
    'pregnant_woman',
    'lactating_mother',
    'adolescent_girl',
    'woman',
    'parent_guardian',
  ]),
  village: z.string().trim().min(2).max(100),
  mandal: z.string().trim().min(2).max(100),
  habitationType: z.enum(['rural', 'tribal', 'semi_urban']).default('rural'),
  areaCode: z.string().trim().min(2).max(40).optional(),
  phone: z.string().trim().min(8).max(15).optional().or(z.literal('')),
  consentAccepted: z.literal(true, {
    error: 'Explicit consent must be recorded before creating a beneficiary record.',
  }),
  consentGivenBy: z.string().trim().min(2).max(120),
  consentPurpose: z.string().trim().min(5).max(300),
  consentLanguage: z.enum(['te', 'en']).default('te'),
});

export const updateBeneficiaryRegistrationStatusSchema = z.object({
  status: z.enum(['verified', 'rejected']),
});

export const createPregnancySchema = z.object({
  beneficiaryId: z.string().uuid(),
  lmpDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  edd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gravida: z.number().int().min(1).max(20).default(1),
});

export const createAncVisitSchema = z.object({
  pregnancyId: z.string().uuid(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  status: z.enum(['scheduled', 'completed', 'missed']).default('completed'),
  hbValue: z.number().min(2).max(25).nullable().optional(),
  bpSystolic: z.number().int().min(50).max(260).nullable().optional(),
  bpDiastolic: z.number().int().min(30).max(160).nullable().optional(),
  weightKg: z.number().min(20).max(200).nullable().optional(),
  ifaGiven: z.boolean().default(false),
});

export const reviewPregnancyFlagSchema = z.object({
  riskFlag: z.boolean(),
  riskReason: z.string().trim().max(500).nullable().optional(),
});

export const createChildSchema = z.object({
  motherId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sex: z.enum(['female', 'male', 'other']),
  anganwadiCentre: z.string().trim().min(2).max(150),
});

export const createGrowthRecordSchema = z.object({
  childId: z.string().uuid(),
  measuredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().positive().max(60),
  heightCm: z.number().min(20).max(180),
  muacCm: z.number().min(5).max(35).nullable().optional(),
});

export const createReferralSchema = z.object({
  beneficiaryId: z.string().uuid().optional(),
  source: z
    .enum(['emergency_page', 'field_worker', 'chatbot_escalation', 'risk_flag'])
    .default('emergency_page'),
  reason: z.string().trim().min(5).max(600),
  consentConfirmed: z.literal(true, {
    error: 'Please confirm consent to share referral details with an authorised health worker.',
  }),
});

export const updateReferralSchema = z.object({
  status: z.enum(['open', 'assigned', 'escalated', 'closed']),
  assignedTo: z.string().uuid().nullable().optional(),
});

export const createSchemeSchema = z.object({
  nameEn: z.string().trim().min(3).max(200),
  nameTe: z.string().trim().min(2).max(240),
  category: z.enum(['maternity', 'nutrition', 'delivery', 'antenatal', 'anaemia', 'women_safety']),
  summaryEn: z.string().trim().min(10).max(1000),
  summaryTe: z.string().trim().min(5).max(1200),
  eligibilityNotes: z.string().trim().min(5).max(800),
  documentsNeeded: z.array(z.string().trim().min(2).max(200)).min(1),
  officialSourceUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'Valid http(s) URL required'),
  lastVerifiedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  verifiedBy: z.string().trim().min(2).max(160),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'inactive']),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['beneficiary', 'field_worker', 'supervisor', 'admin']),
  workerType: z.enum(['ASHA', 'AWW', 'ANM']).nullable().optional(),
  areaCode: z.string().trim().min(2).max(40).nullable().optional(),
});

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  language: z.enum(['te', 'en']).default('te'),
});

export const workerAssistantRequestSchema = chatRequestSchema.extend({
  beneficiaryId: z.string().uuid().optional(),
});
