import {
  AdminSummary,
  AiChatReply,
  AncVisit,
  AuditLog,
  Beneficiary,
  Child,
  Consent,
  FollowUpItem,
  GrowthRecord,
  Language,
  Pregnancy,
  Referral,
  Scheme,
  UserProfile,
  WorkerAssistantBeneficiary,
} from '../types';

let inMemoryToken: string | null = null;
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '');

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = options.method || 'GET';
  const url = `${apiBaseUrl}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
    });
  } catch (error) {
    console.error(`[api] ${method} ${url} network failure`, error);
    throw error;
  }

  let data: {
    error?: string;
    details?: Array<{ message?: string }>;
  };
  try {
    data = await res.json();
  } catch (error) {
    console.error(`[api] ${method} ${url} returned an invalid JSON response`, error);
    throw new Error('The API returned an invalid response.');
  }
  if (!res.ok) {
    console.error(`[api] ${method} ${url} returned HTTP ${res.status}`);
    const detail = Array.isArray(data.details) && data.details[0]?.message
      ? `: ${data.details[0].message}`
      : '';
    throw new Error((data.error || 'Request failed') + detail);
  }
  return data as T;
}

export const api = {
  // Auth
  login: (identifier: string, password: string) =>
    request<{ token: string; user: UserProfile; beneficiary: Beneficiary | null }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  register: (payload: Record<string, unknown>) =>
    request<{ token: string; user: UserProfile; beneficiary: Beneficiary | null; consent: Consent | null }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getMe: () =>
    request<{ user: UserProfile; beneficiary: Beneficiary | null; consents: Consent[] }>('/auth/me'),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),

  // Beneficiaries & Consents
  listBeneficiaries: () =>
    request<{ beneficiaries: Beneficiary[]; anonymised?: boolean; total?: number }>('/beneficiaries'),

  createBeneficiary: (payload: Record<string, unknown>) =>
    request<{ beneficiary: Beneficiary; consent: Consent }>('/beneficiaries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  withdrawConsent: (consentId: string) =>
    request<{ consent: Consent }>(`/consents/${consentId}/withdraw`, { method: 'PATCH' }),

  // Pregnancies & ANC Visits
  listPregnancies: () => request<{ pregnancies: Pregnancy[] }>('/pregnancies'),

  createPregnancy: (payload: { beneficiaryId: string; lmpDate: string; edd?: string; gravida: number }) =>
    request<{ pregnancy: Pregnancy }>('/pregnancies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewPregnancyFlag: (pregnancyId: string, riskFlag: boolean, riskReason?: string | null) =>
    request<{ pregnancy: Pregnancy }>(`/pregnancies/${pregnancyId}/review-flag`, {
      method: 'PATCH',
      body: JSON.stringify({ riskFlag, riskReason }),
    }),

  createAncVisit: (payload: Record<string, unknown>) =>
    request<{ ancVisit: AncVisit; riskEvaluation: { riskFlag: boolean; reasons: string[]; severity: string } }>(
      '/anc-visits',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  // Children & Growth Records
  listChildren: () => request<{ children: Child[] }>('/children'),

  createChild: (payload: {
    motherId: string;
    name: string;
    dob: string;
    sex: 'female' | 'male' | 'other';
    anganwadiCentre: string;
  }) =>
    request<{ child: Child }>('/children', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createGrowthRecord: (payload: {
    childId: string;
    measuredOn: string;
    weightKg: number;
    heightCm: number;
    muacCm?: number | null;
  }) =>
    request<{ growthRecord: GrowthRecord }>('/growth-records', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Verified Schemes
  listSchemes: (category?: string, q?: string) => {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request<{ schemes: Scheme[] }>(`/schemes${qs ? `?${qs}` : ''}`);
  },

  createScheme: (payload: Omit<Scheme, 'id'>) =>
    request<{ scheme: Scheme }>('/schemes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteScheme: (id: string) =>
    request<{ deleted: boolean }>(`/schemes/${id}`, { method: 'DELETE' }),

  // Referrals
  listReferrals: () => request<{ referrals: Referral[] }>('/referrals'),

  createReferral: (payload: {
    beneficiaryId?: string;
    source: Referral['source'];
    reason: string;
    consentConfirmed: true;
  }) =>
    request<{ referral: Referral }>('/referrals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateReferralStatus: (id: string, status: Referral['status']) =>
    request<{ referral: Referral }>(`/referrals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Field Worker Priority Queue
  getMyRegisteredBeneficiaries: () =>
    request<{ beneficiaries: Beneficiary[]; total: number }>('/worker/beneficiaries'),

  listWorkerLocations: () =>
    request<{ locations: Array<{ mandal: string; villages: string[] }> }>('/worker/locations'),

  getSupervisorRegistrations: () =>
    request<{
      counts: { total: number; pending: number; verified: number; rejected: number; legacyUnknown: number };
      beneficiaries: Beneficiary[];
    }>('/supervisor/registrations'),

  updateBeneficiaryRegistrationStatus: (id: string, status: 'verified' | 'rejected') =>
    request<{ beneficiary: Beneficiary }>(`/beneficiaries/${id}/registration-status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getWorkerFollowUps: () =>
    request<{ totalItems: number; urgentCount: number; highCount: number; followUps: FollowUpItem[] }>(
      '/worker/follow-ups'
    ),

  // Guardrailed AI Chatbot
  sendChatMessage: (message: string, language: Language) =>
    request<AiChatReply>('/chat', {
      method: 'POST',
      body: JSON.stringify({ message, language }),
    }),
  sendBeneficiaryChatMessage: (message: string, language: Language) =>
    request<AiChatReply>('/chat/beneficiary', {
      method: 'POST',
      body: JSON.stringify({ message, language }),
    }),
  listWorkerAssistantBeneficiaries: () =>
    request<{ beneficiaries: WorkerAssistantBeneficiary[] }>('/chat/worker/beneficiaries'),
  sendWorkerAssistantMessage: (message: string, language: Language, beneficiaryId?: string) =>
    request<AiChatReply>('/chat/worker', {
      method: 'POST',
      body: JSON.stringify({ message, language, beneficiaryId }),
    }),

  // Admin & Audit
  getAdminSummary: () => request<AdminSummary>('/admin/summary'),

  listAdminUsers: (q?: string) =>
    request<{ users: UserProfile[] }>(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  updateUserStatus: (id: string, status: 'active' | 'inactive') =>
    request<{ user: UserProfile }>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateUserRole: (
    id: string,
    payload: { role: UserProfile['role']; workerType?: UserProfile['workerType']; areaCode?: string | null }
  ) =>
    request<{ user: UserProfile }>(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  createSupervisor: (payload: {
    fullName: string;
    username: string;
    email?: string;
    phone: string;
    password: string;
    areaCode: string;
  }) =>
    request<{ message: string; user: UserProfile }>('/admin/supervisors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listSupervisorWorkers: (q?: string) =>
    request<{ users: UserProfile[] }>(
      `/supervisor/workers${q ? `?q=${encodeURIComponent(q)}` : ''}`
    ),

  createHealthWorker: (payload: {
    fullName: string;
    username: string;
    email?: string;
    phone: string;
    password: string;
    workerType: Exclude<UserProfile['workerType'], null>;
  }) =>
    request<{ message: string; user: UserProfile }>('/supervisor/workers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateSupervisorWorkerStatus: (id: string, status: 'active' | 'inactive') =>
    request<{ user: UserProfile }>(`/supervisor/workers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  listAuditLogs: () => request<{ auditLogs: AuditLog[] }>('/audit-logs'),
};
