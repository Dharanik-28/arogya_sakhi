export type AppRole = 'beneficiary' | 'field_worker' | 'supervisor' | 'admin';
export type WorkerType = 'ASHA' | 'AWW' | 'ANM' | null;
export type Language = 'te' | 'en';

export interface UserProfile {
  id: string;
  fullName: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  role: AppRole;
  workerType: WorkerType;
  areaCode: string | null;
  language: Language;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface Beneficiary {
  id: string;
  beneficiaryCode: string;
  profileId: string | null;
  registeredBy: string;
  assignedWorkerId: string | null;
  name?: string;
  dob?: string;
  category: 'pregnant_woman' | 'lactating_mother' | 'adolescent_girl' | 'woman' | 'parent_guardian';
  village?: string;
  mandal: string;
  habitationType: 'rural' | 'tribal' | 'semi_urban';
  areaCode: string;
  phone?: string | null;
  registrationStatus: 'pending' | 'verified' | 'rejected' | 'legacy_unknown';
  registrationStatusChangedAt: string | null;
  registrationStatusChangedBy: string | null;
  createdAt: string;
}

export interface Consent {
  id: string;
  consentCode: string;
  beneficiaryId: string;
  purpose: string;
  givenBy: string;
  language: Language;
  givenAt: string;
  withdrawnAt: string | null;
}

export interface AncVisit {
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

export interface Pregnancy {
  id: string;
  beneficiaryId: string;
  beneficiaryName?: string;
  beneficiaryCode?: string;
  village?: string;
  mandal?: string;
  lmpDate: string;
  edd: string;
  gravida: number;
  status: 'active' | 'delivered' | 'closed';
  riskFlag: boolean;
  riskReason: string | null;
  createdAt: string;
  visits?: AncVisit[];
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

export interface Child {
  id: string;
  motherId: string;
  motherName?: string;
  village?: string;
  name: string;
  dob: string;
  sex: 'female' | 'male' | 'other';
  anganwadiCentre: string;
  latestGrowth?: GrowthRecord | null;
  growthRecords?: GrowthRecord[];
}

export interface Scheme {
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

export interface Referral {
  id: string;
  beneficiaryId: string;
  beneficiaryName?: string;
  village?: string;
  source: 'emergency_page' | 'field_worker' | 'chatbot_escalation' | 'risk_flag';
  reason: string;
  assignedTo: string | null;
  assignedToName?: string;
  status: 'open' | 'assigned' | 'escalated' | 'closed';
  createdAt: string;
  closedAt: string | null;
}

export interface FollowUpItem {
  id: string;
  priorityScore: number;
  priorityLevel: 'urgent' | 'high' | 'medium';
  type: 'referral' | 'pregnancy_flag' | 'missed_anc' | 'child_growth';
  beneficiaryId: string;
  beneficiaryName: string;
  village: string;
  mandal: string;
  summary: string;
  dueOrLoggedDate: string;
  relatedRecordId: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName?: string;
  actorRole?: string;
  action: string;
  tableName: string;
  recordId: string | null;
  recordCode?: string | null;
  loggedAt: string;
}

export interface AiChatReply {
  reply: string;
  disclaimer: string;
  escalate: boolean;
}

export interface WorkerAssistantBeneficiary {
  id: string;
  beneficiaryCode: string;
  category: Beneficiary['category'];
}

export interface AdminSummary {
  scope: string;
  privacyNotice: string;
  counts: {
    totalBeneficiaries: number;
    activePregnancies: number;
    overdueAncVisits: number;
    activePregnancyRiskFlags: number;
    trackedChildren: number;
    childGrowthAlerts: number;
    openReferrals: number;
    verifiedSchemes: number;
    activeFieldWorkers: number;
  };
  categoryBreakdown: Array<{ category: string; count: number }>;
  mandalBreakdown: Array<{ mandal: string; count: number }>;
}

export type PageId =
  | 'home'
  | 'auth'
  | 'dashboard'
  | 'women-health'
  | 'pregnancy'
  | 'child-growth'
  | 'schemes'
  | 'chatbot'
  | 'worker-assistant'
  | 'emergency'
  | 'worker'
  | 'admin';
