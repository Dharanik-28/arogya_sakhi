import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Baby,
  Bot,
  CircleCheck,
  CircleX,
  ClipboardList,
  Clock3,
  Eye,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Beneficiary, Child, FollowUpItem, PageId, Pregnancy, UserProfile } from '../types';

function getAge(dob?: string): number | null {
  if (!dob) return null;
  const [year, month, day] = dob.split('-').map(Number);
  const birthDate = new Date(year, month - 1, day);
  if (
    Number.isNaN(birthDate.getTime()) ||
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() !== month - 1 ||
    birthDate.getDate() !== day
  ) {
    return null;
  }

  const today = new Date();
  let age = today.getFullYear() - year;
  if (
    today.getMonth() < month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() < day)
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

function formatRegistrationDate(value: string, isTe: boolean): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(isTe ? 'te-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function getCategoryLabel(category: Beneficiary['category'], isTe: boolean): string {
  const labels: Record<Beneficiary['category'], string> = {
    pregnant_woman: isTe ? 'గర్భిణీ స్త్రీ' : 'Pregnant Woman',
    lactating_mother: isTe ? 'బాలింత' : 'Lactating Mother',
    adolescent_girl: isTe ? 'కిశోర బాలిక' : 'Adolescent Girl',
    woman: isTe ? 'మహిళ' : 'Woman',
    parent_guardian: isTe ? 'సంరక్షకులు' : 'Parent / Guardian',
  };
  return labels[category];
}

function getHabitationLabel(type: Beneficiary['habitationType'], isTe: boolean): string {
  const labels: Record<Beneficiary['habitationType'], string> = {
    rural: isTe ? 'గ్రామీణ' : 'Rural',
    tribal: isTe ? 'గిరిజన / ఏజెన్సీ' : 'Tribal / Agency',
    semi_urban: isTe ? 'అర్ధ-పట్టణ' : 'Semi-Urban',
  };
  return labels[type];
}

interface FieldWorkerDashboardProps {
  onNavigate: (page: PageId) => void;
}

export function FieldWorkerDashboard({ onNavigate }: FieldWorkerDashboardProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isTe = i18n.language === 'te';

  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [pregnancies, setPregnancies] = useState<Pregnancy[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [teamWorkers, setTeamWorkers] = useState<UserProfile[]>([]);
  const [locations, setLocations] = useState<Array<{ mandal: string; villages: string[] }>>([]);
  const [registrationCounts, setRegistrationCounts] = useState({
    total: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
    legacyUnknown: 0,
  });
  const [reviewingRegistrationId, setReviewingRegistrationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<string | null>(null);

  const [activeAction, setActiveAction] = useState<
    'none' | 'register' | 'anc' | 'growth' | 'create-worker'
  >('none');
  const [creatingWorker, setCreatingWorker] = useState(false);
  const [workerName, setWorkerName] = useState('');
  const [workerUsername, setWorkerUsername] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [workerPassword, setWorkerPassword] = useState('');
  const [newWorkerType, setNewWorkerType] = useState<Exclude<UserProfile['workerType'], null>>('ASHA');

  // Workflow B: Register beneficiary with consent
  const [benName, setBenName] = useState('');
  const [benDob, setBenDob] = useState('');
  const [benCategory, setBenCategory] = useState<Beneficiary['category']>('pregnant_woman');
  const [benVillage, setBenVillage] = useState('');
  const [benMandal, setBenMandal] = useState('');
  const [customVillageMode, setCustomVillageMode] = useState(false);
  const [customMandalMode, setCustomMandalMode] = useState(false);
  const [customVillage, setCustomVillage] = useState('');
  const [customMandal, setCustomMandal] = useState('');
  const [benHabitation, setBenHabitation] = useState<'rural' | 'tribal' | 'semi_urban'>('tribal');
  const [benPhone, setBenPhone] = useState('');
  const [consentGivenBy, setConsentGivenBy] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Quick ANC visit entry
  const [ancPregId, setAncPregId] = useState('');
  const [ancDueDate, setAncDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [ancStatus, setAncStatus] = useState<'completed' | 'missed' | 'scheduled'>('completed');
  const [ancHb, setAncHb] = useState('10.2');
  const [ancBpSys, setAncBpSys] = useState('124');
  const [ancBpDia, setAncBpDia] = useState('80');
  const [ancWeight, setAncWeight] = useState('52.5');
  const [ancIfa, setAncIfa] = useState(true);

  // Quick child growth measurement entry
  const [growthChildId, setGrowthChildId] = useState('');
  const [growthDate, setGrowthDate] = useState(new Date().toISOString().slice(0, 10));
  const [growthWeight, setGrowthWeight] = useState('8.1');
  const [growthHeight, setGrowthHeight] = useState('76.5');
  const [growthMuac, setGrowthMuac] = useState('12.0');

  const loadWorkspace = async () => {
    if (!user || (user.role !== 'field_worker' && user.role !== 'supervisor')) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [fuRes, benRes, pregRes, childRes, teamRes, locationRes, registrationRes] = await Promise.all([
        api.getWorkerFollowUps(),
        api.getMyRegisteredBeneficiaries(),
        api.listPregnancies(),
        api.listChildren(),
        user.role === 'supervisor' ? api.listSupervisorWorkers() : Promise.resolve({ users: [] }),
        api.listWorkerLocations(),
        user.role === 'supervisor'
          ? api.getSupervisorRegistrations()
          : Promise.resolve(null),
      ]);
      setFollowUps(fuRes.followUps);
      const visibleBeneficiaries = registrationRes?.beneficiaries ?? benRes.beneficiaries;
      setBeneficiaries(visibleBeneficiaries);
      setPregnancies(pregRes.pregnancies);
      setAncPregId((current) =>
        pregRes.pregnancies.some((pregnancy) => pregnancy.id === current)
          ? current
          : pregRes.pregnancies[0]?.id ?? ''
      );
      setChildren(childRes.children);
      setTeamWorkers(teamRes.users);
      setLocations(locationRes.locations);
      setRegistrationCounts(
        registrationRes?.counts ?? {
          total: benRes.beneficiaries.length,
          pending: benRes.beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'pending').length,
          verified: benRes.beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'verified').length,
          rejected: benRes.beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'rejected').length,
          legacyUnknown: benRes.beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'legacy_unknown').length,
        }
      );
      setWorkspaceLoaded(true);
      if (!growthChildId && childRes.children[0]) setGrowthChildId(childRes.children[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load field worker workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [user]);

  if (!user || (user.role !== 'field_worker' && user.role !== 'supervisor')) {
    return (
      <StatusBanner
        variant="info"
        title={t('nav.worker')}
        body={
          isTe
            ? 'కార్యకర్త డెస్క్ ASHA / AWW / ANM మరియు సూపర్‌వైజర్లకు మాత్రమే అందుబాటులో ఉంది. డెమో ASHA 1 (asha1@arogyasakhi.demo) తో లాగిన్ చేయండి.'
            : 'The Field Worker Monitoring Desk is restricted to authorised ASHA / AWW / ANM workers and Supervisors. Sign in with Demo ASHA 1 (asha1@arogyasakhi.demo) to test.'
        }
        action={
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="min-h-[44px] px-4 rounded-lg bg-yellow-400 text-slate-950 font-semibold text-sm"
          >
            {t('common.goToLogin')}
          </button>
        }
      />
    );
  }

  const handleRegisterBeneficiary = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const res = await api.createBeneficiary({
        name: benName,
        dob: benDob,
        category: benCategory,
        village: customVillageMode ? customVillage.trim() : benVillage,
        mandal: customMandalMode ? customMandal.trim() : benMandal,
        habitationType: benHabitation,
        phone: benPhone || undefined,
        consentAccepted: true,
        consentGivenBy: consentGivenBy || `${benName} (Explained in ${isTe ? 'Telugu' : 'English'})`,
        consentPurpose: 'Field worker antenatal/child growth tracking and safe referral coordination',
        consentLanguage: isTe ? 'te' : 'en',
      });
      setBeneficiaries((current) => [
        res.beneficiary,
        ...current.filter((beneficiary) => beneficiary.id !== res.beneficiary.id),
      ]);
      setWorkspaceLoaded(true);
      setSelectedBeneficiaryId(res.beneficiary.id);
      setFeedback(
        isTe
          ? `${res.beneficiary.name} సమ్మతితో విజయవంతంగా నమోదు చేయబడింది (ఆడిట్ లాగ్ నమోదైంది).`
          : `${res.beneficiary.name} registered with recorded consent and audit log entry.`
      );
      setBenName('');
      setBenDob('');
      setBenVillage('');
      setBenMandal('');
      setCustomVillage('');
      setCustomMandal('');
      setCustomVillageMode(false);
      setCustomMandalMode(false);
      setBenCategory('pregnant_woman');
      setBenPhone('');
      setConsentGivenBy('');
      setConsentAccepted(false);
      setActiveAction('none');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Beneficiary registration failed.');
    }
  };

  const handleReviewRegistration = async (
    beneficiaryId: string,
    status: 'verified' | 'rejected'
  ) => {
    setError(null);
    setFeedback(null);
    setReviewingRegistrationId(beneficiaryId);
    try {
      const response = await api.updateBeneficiaryRegistrationStatus(beneficiaryId, status);
      setFeedback(`${response.beneficiary.name || 'Beneficiary'} registration ${status}.`);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update registration status.');
    } finally {
      setReviewingRegistrationId(null);
    }
  };

  const handleCreateHealthWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setCreatingWorker(true);
    try {
      const response = await api.createHealthWorker({
        fullName: workerName,
        username: workerUsername,
        email: workerEmail || undefined,
        phone: workerPhone,
        password: workerPassword,
        workerType: newWorkerType,
      });
      setFeedback(`${response.user.fullName} (${response.user.workerType}) created successfully.`);
      setWorkerName('');
      setWorkerUsername('');
      setWorkerEmail('');
      setWorkerPhone('');
      setWorkerPassword('');
      setNewWorkerType('ASHA');
      setActiveAction('none');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create Health Worker account.');
    } finally {
      setCreatingWorker(false);
    }
  };

  const handleToggleWorkerStatus = async (worker: UserProfile) => {
    setError(null);
    setFeedback(null);
    try {
      const status = worker.status === 'active' ? 'inactive' : 'active';
      const response = await api.updateSupervisorWorkerStatus(worker.id, status);
      setTeamWorkers((current) =>
        current.map((item) => (item.id === response.user.id ? response.user : item))
      );
      setFeedback(`${worker.fullName} account set to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update Health Worker account.');
    }
  };

  const handleLogAncVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!pregnancies.some((pregnancy) => pregnancy.id === ancPregId)) {
      setError(
        isTe
          ? 'నమోదు చేయడానికి మీ పరిధిలో గర్భధారణ రికార్డు అందుబాటులో లేదు.'
          : 'No available pregnancy record is selected for your permitted scope.'
      );
      return;
    }
    try {
      const res = await api.createAncVisit({
        pregnancyId: ancPregId,
        dueDate: ancDueDate,
        visitDate: ancStatus === 'completed' ? ancDueDate : null,
        status: ancStatus,
        hbValue: ancStatus === 'completed' && ancHb ? Number(ancHb) : null,
        bpSystolic: ancStatus === 'completed' && ancBpSys ? Number(ancBpSys) : null,
        bpDiastolic: ancStatus === 'completed' && ancBpDia ? Number(ancBpDia) : null,
        weightKg: ancStatus === 'completed' && ancWeight ? Number(ancWeight) : null,
        ifaGiven: ancIfa,
      });
      setFeedback(
        res.riskEvaluation.riskFlag
          ? `ANC visit logged. Deterministic review flag triggered: ${res.riskEvaluation.reasons.join(' ')}`
          : isTe
            ? 'ప్రసవ పూర్వ పరీక్ష వివరాలు సేవ్ చేయబడ్డాయి.'
            : 'Antenatal visit recorded successfully.'
      );
      setActiveAction('none');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log ANC visit.');
    }
  };

  const handleLogGrowth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const res = await api.createGrowthRecord({
        childId: growthChildId,
        measuredOn: growthDate,
        weightKg: Number(growthWeight),
        heightCm: Number(growthHeight),
        muacCm: growthMuac ? Number(growthMuac) : null,
      });
      setFeedback(
        `Child growth measurement logged (configured alert status: ${res.growthRecord.flag.replace('_', ' ')}).`
      );
      setActiveAction('none');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log child growth measurement.');
    }
  };

  const handleEscalateToSupervisor = async (item: FollowUpItem) => {
    setError(null);
    try {
      if (item.type === 'referral') {
        await api.updateReferralStatus(item.relatedRecordId, 'escalated');
      } else {
        await api.createReferral({
          beneficiaryId: item.beneficiaryId,
          source: 'risk_flag',
          reason: `Worker escalation: ${item.summary}`,
          consentConfirmed: true,
        });
      }
      setFeedback(
        isTe
          ? `${item.beneficiaryName} కేసు ANM / సూపర్‌వైజర్ సమీక్షకు ఎస్కలేట్ చేయబడింది.`
          : `Escalated ${item.beneficiaryName} to ANM / Supervisor queue.`
      );
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Escalation failed.');
    }
  };

  const registrationMetrics = [
    {
      label: isTe ? 'మొత్తం నమోదైన లబ్ధిదారులు' : 'Total Registered Beneficiaries',
      value: workspaceLoaded ? String(registrationCounts.total) : '—',
      icon: Users,
      available: workspaceLoaded,
    },
    {
      label: isTe ? 'పెండింగ్ నమోదు' : 'Pending Registrations',
      value: workspaceLoaded ? String(registrationCounts.pending) : '—',
      icon: Clock3,
      available: workspaceLoaded,
    },
    {
      label: isTe ? 'ధృవీకరించిన నమోదు' : 'Verified Registrations',
      value: workspaceLoaded ? String(registrationCounts.verified) : '—',
      icon: CircleCheck,
      available: workspaceLoaded,
    },
    {
      label: isTe ? 'తిరస్కరించిన నమోదు' : 'Rejected Registrations',
      value: workspaceLoaded ? String(registrationCounts.rejected) : '—',
      icon: CircleX,
      available: workspaceLoaded,
    },
  ];
  const selectedMandal = customMandalMode ? customMandal.trim() : benMandal;
  const availableVillages =
    locations.find((location) => location.mandal === selectedMandal)?.villages ?? [];
  const selectedAncPregnancy = pregnancies.find((pregnancy) => pregnancy.id === ancPregId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user.role === 'supervisor'
              ? isTe ? 'సూపర్‌వైజర్ బృందం & ఫాలో-అప్ డెస్క్' : 'Supervisor Team & Follow-Up Desk'
              : isTe ? 'ఆరోగ్య కార్యకర్త ప్రాధాన్యత ఫాలో-అప్ డెస్క్' : 'Field Worker Prioritised Follow-Up Desk'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {user.fullName} ({user.workerType || user.role}) · {isTe ? 'ప్రాంతం' : 'Area'}:{' '}
            <span className="font-mono">{user.areaCode}</span> ·{' '}
            {workspaceLoaded ? beneficiaries.length : loading ? '…' : '—'}{' '}
            {isTe ? 'లబ్ధిదారులు' : 'registered beneficiaries'}
          </p>
        </div>

        {/* Quick Worker Action Bar */}
        <div className="flex flex-wrap gap-2">
          {user.role === 'supervisor' && (
            <button
              type="button"
              onClick={() => setActiveAction(activeAction === 'create-worker' ? 'none' : 'create-worker')}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Add Health Worker</span>
            </button>
          )}
         {(user.workerType === 'ASHA' || user.workerType === 'ANM') && (
           <button
             type="button"
             onClick={() => onNavigate('worker-assistant')}
             className="min-h-[44px] px-4 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-sm inline-flex items-center gap-1.5"
           >
             <Bot className="w-4 h-4" aria-hidden="true" />
             <span>{isTe ? 'AI సహాయకురాలు' : 'AI Assistant'}</span>
           </button>
         )}
          <button
            type="button"
            onClick={() => setActiveAction(activeAction === 'register' ? 'none' : 'register')}
            className="min-h-[44px] px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-semibold text-sm inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{isTe ? 'కొత్త లబ్ధిదారు నమోదు' : 'Register Beneficiary'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveAction(activeAction === 'anc' ? 'none' : 'anc')}
            className="min-h-[44px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm inline-flex items-center gap-1.5"
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            <span>{isTe ? 'ANC పరీక్ష నమోదు' : 'Log ANC Visit'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveAction(activeAction === 'growth' ? 'none' : 'growth')}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 hover:border-blue-500 text-slate-900 font-semibold text-sm inline-flex items-center gap-1.5"
          >
            <Baby className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <span>{isTe ? 'పిల్లల కొలత నమోదు' : 'Log Child Growth'}</span>
          </button>
        </div>
      </div>

      {error && <StatusBanner variant="danger" title="Error" body={error} />}
      {feedback && <StatusBanner variant="info" title={isTe ? 'విజయవంతం' : 'Recorded'} body={feedback} />}

      {activeAction === 'create-worker' && user.role === 'supervisor' && (
        <form onSubmit={handleCreateHealthWorker} className="bg-white rounded-xl border border-emerald-200 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Add Health Worker</h2>
            <p className="mt-1 text-sm text-slate-600">
              New account is assigned to your area ({user.areaCode}) and your supervisor team.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="text-sm font-medium text-slate-700">
              Full Name
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                value={workerName}
                onChange={(e) => setWorkerName(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Phone Number
              <input
                type="tel"
                required
                minLength={8}
                maxLength={15}
                autoComplete="tel"
                value={workerPhone}
                onChange={(e) => setWorkerPhone(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Email (optional)
              <input
                type="email"
                autoComplete="email"
                value={workerEmail}
                onChange={(e) => setWorkerEmail(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Username / Login ID
              <input
                type="text"
                required
                minLength={3}
                maxLength={60}
                pattern="[A-Za-z0-9._-]+"
                autoComplete="username"
                value={workerUsername}
                onChange={(e) => setWorkerUsername(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Password (minimum 8 characters)
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={workerPassword}
                onChange={(e) => setWorkerPassword(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Worker Type
              <select
                value={newWorkerType}
                onChange={(e) => setNewWorkerType(e.target.value as Exclude<UserProfile['workerType'], null>)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                <option value="ASHA">ASHA</option>
                <option value="ANM">ANM</option>
                <option value="AWW">AWW</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Assigned Area / Village / Mandal
              <input
                type="text"
                readOnly
                value={user.areaCode || ''}
                className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-slate-100 text-slate-600"
              />
            </label>
            <p className="text-sm text-slate-600 self-center">Role: Field Worker</p>
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={creatingWorker}
              className="min-h-[44px] px-5 rounded-lg bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {creatingWorker ? 'Creating…' : 'Create Health Worker'}
            </button>
            <button
              type="button"
              onClick={() => setActiveAction('none')}
              className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 text-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      <section aria-label={isTe ? 'నమోదు సారాంశం' : 'Registration summary'}>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {registrationMetrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <div key={metric.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3">
                  <span className={`w-10 h-10 shrink-0 rounded-lg flex items-center justify-center ${
                    metric.available ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-600">{metric.label}</p>
                    <p className={`mt-1 font-bold ${
                      metric.available ? 'text-2xl text-slate-950 tabular-nums' : 'text-sm text-slate-500'
                    }`}>
                      {metric.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!loading && (
          <p className="mt-2 text-xs text-slate-500">
            {isTe
              ? `పరిశీలన తెలియని పాత రికార్డులు: ${registrationCounts.legacyUnknown}.`
              : `Legacy records with unknown review status: ${registrationCounts.legacyUnknown}.`}
          </p>
        )}
      </section>

      {user.role === 'supervisor' && (
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Assigned Health Workers</h2>
              <p className="text-xs text-slate-500 mt-1">
                Only workers assigned to your supervisor account and permitted area are listed.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">{teamWorkers.length} workers</span>
          </div>
          {loading ? (
            <div className="p-5 text-sm text-slate-500">{t('common.loading')}</div>
          ) : teamWorkers.length === 0 ? (
            <div className="p-6 text-sm text-slate-600">No Health Workers have been assigned to your team yet.</div>
          ) : (
            <div className="divide-y divide-slate-200">
              {teamWorkers.map((worker) => (
                <div key={worker.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {worker.fullName} <span className="text-slate-500">· {worker.workerType}</span>
                    </p>
                    <p className="text-xs text-slate-500 font-mono break-all">
                      {worker.username} · {worker.phone} · {worker.areaCode}
                      {worker.email ? ` · ${worker.email}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-semibold ${worker.status === 'active' ? 'text-emerald-700' : 'text-red-700'}`}>
                      {worker.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleWorkerStatus(worker)}
                      className="min-h-[36px] px-3 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-800"
                    >
                      {worker.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {user.role === 'supervisor'
                ? (isTe ? 'అధీకృత ప్రాంతంలోని లబ్ధిదారులు' : 'Beneficiaries in Your Permitted Area')
                : (isTe ? 'నేను నమోదు చేసిన లబ్ధిదారులు' : 'My Registered Beneficiaries')}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {user.role === 'supervisor'
                ? 'Review status is limited to beneficiaries in your assigned area.'
                : (isTe ? 'మీ ఖాతా ద్వారా నమోదు చేసిన రికార్డులు మాత్రమే' : 'Records registered by your account')}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {beneficiaries.length} {isTe ? 'రికార్డులు' : 'records'}
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">{t('common.loading')}</div>
        ) : !workspaceLoaded ? (
          <div className="p-6 text-sm text-red-700">
            {isTe ? 'నమోదు రికార్డులు లోడ్ కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.' : 'Registration records could not be loaded. Please retry.'}
          </div>
        ) : beneficiaries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            {isTe ? 'మీరు ఇంకా లబ్ధిదారులను నమోదు చేయలేదు.' : 'You have not registered any beneficiaries yet.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {beneficiaries.map((beneficiary) => {
              const age = getAge(beneficiary.dob);
              const detailsId = `beneficiary-details-${beneficiary.id}`;
              const detailsOpen = selectedBeneficiaryId === beneficiary.id;
              return (
                <article key={beneficiary.id} className="p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{beneficiary.name || '—'}</h3>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                          beneficiary.registrationStatus === 'verified'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : beneficiary.registrationStatus === 'pending'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : beneficiary.registrationStatus === 'rejected'
                                ? 'bg-red-50 text-red-800 border-red-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          {beneficiary.registrationStatus === 'verified' ? (
                            <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : beneficiary.registrationStatus === 'pending' ? (
                            <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : beneficiary.registrationStatus === 'rejected' ? (
                            <CircleX className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : null}
                          {beneficiary.registrationStatus === 'legacy_unknown'
                            ? (isTe ? 'తెలియని పాత స్థితి' : 'Legacy status unknown')
                            : beneficiary.registrationStatus.charAt(0).toUpperCase() +
                              beneficiary.registrationStatus.slice(1)}
                        </span>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-x-4 gap-y-3">
                        <div>
                          <dt className="text-[11px] font-medium text-slate-500">{isTe ? 'వయస్సు' : 'Age'}</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                            {age === null ? '—' : isTe ? `${age} సంవత్సరాలు` : `${age} years`}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-slate-500">{isTe ? 'ఫోన్ నంబర్' : 'Phone Number'}</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-slate-800">{beneficiary.phone || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-slate-500">{t('auth.village')}</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-slate-800">{beneficiary.village || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-slate-500">{t('auth.category')}</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-slate-800">{getCategoryLabel(beneficiary.category, isTe)}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-slate-500">{isTe ? 'నమోదు తేదీ' : 'Registration Date'}</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-slate-800">{formatRegistrationDate(beneficiary.createdAt, isTe)}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-slate-500">{isTe ? 'నమోదు చేసిన ASHA' : 'Registered By (ASHA Worker)'}</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                            {user.fullName}{user.workerType ? ` · ${user.workerType}` : ''}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {user.role === 'supervisor' && (
                        <>
                          <button
                            type="button"
                            disabled={reviewingRegistrationId === beneficiary.id || beneficiary.registrationStatus === 'verified'}
                            onClick={() => handleReviewRegistration(beneficiary.id, 'verified')}
                            className="min-h-[40px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold"
                          >
                            {reviewingRegistrationId === beneficiary.id ? 'Saving…' : 'Verify'}
                          </button>
                          <button
                            type="button"
                            disabled={reviewingRegistrationId === beneficiary.id || beneficiary.registrationStatus === 'rejected'}
                            onClick={() => handleReviewRegistration(beneficiary.id, 'rejected')}
                            className="min-h-[40px] px-3 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-semibold"
                          >
                            {reviewingRegistrationId === beneficiary.id ? 'Saving…' : 'Reject'}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        aria-expanded={detailsOpen}
                        aria-controls={detailsId}
                        onClick={() => setSelectedBeneficiaryId(detailsOpen ? null : beneficiary.id)}
                        className="min-h-[40px] px-3.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        {detailsOpen
                          ? isTe ? 'వివరాలు మూసివేయండి' : 'Hide Details'
                          : isTe ? 'వివరాలు చూడండి' : 'View Details'}
                      </button>
                    </div>
                  </div>

                  {detailsOpen && (
                    <div id={detailsId} className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <h4 className="text-sm font-bold text-slate-900">
                          {isTe ? 'లబ్ధిదారు పూర్తి ప్రొఫైల్' : 'Complete Beneficiary Profile'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setSelectedBeneficiaryId(null)}
                          aria-label={isTe ? 'వివరాలు మూసివేయండి' : 'Close details'}
                          className="w-8 h-8 rounded-lg hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                        {[
                          [isTe ? 'లబ్ధిదారు కోడ్' : 'Beneficiary Code', beneficiary.beneficiaryCode],
                          [isTe ? 'వయస్సు' : 'Age', age === null ? '—' : `${age}`],
                          [isTe ? 'పుట్టిన తేదీ' : 'Date of Birth', beneficiary.dob || '—'],
                          [isTe ? 'ఫోన్ నంబర్' : 'Phone Number', beneficiary.phone || '—'],
                          [t('auth.category'), getCategoryLabel(beneficiary.category, isTe)],
                          [t('auth.village'), beneficiary.village || '—'],
                          [t('auth.mandal'), beneficiary.mandal || '—'],
                          [isTe ? 'నివాస రకం' : 'Habitation Type', getHabitationLabel(beneficiary.habitationType, isTe)],
                          [isTe ? 'ప్రాంత కోడ్' : 'Area Code', beneficiary.areaCode || '—'],
                          [isTe ? 'నమోదు తేదీ' : 'Registration Date', formatRegistrationDate(beneficiary.createdAt, isTe)],
                          [isTe ? 'నమోదు చేసినవారి ఐడి' : 'Registered By ID', beneficiary.registeredBy],
                          [isTe ? 'నమోదు స్థితి' : 'Registration Status', beneficiary.registrationStatus],
                          [isTe ? 'స్థితి మారిన తేదీ' : 'Status Changed At', beneficiary.registrationStatusChangedAt ? formatRegistrationDate(beneficiary.registrationStatusChangedAt, isTe) : '—'],
                          [isTe ? 'ప్రొఫైల్ ఖాతా' : 'Linked Profile', beneficiary.profileId ? (isTe ? 'లింక్ చేయబడింది' : 'Linked') : (isTe ? 'లింక్ చేయలేదు' : 'Not linked')],
                          [isTe ? 'కేటాయించిన కార్యకర్త' : 'Assigned Worker', beneficiary.assignedWorkerId ? (isTe ? 'కేటాయించబడింది' : 'Assigned') : (isTe ? 'కేటాయించలేదు' : 'Not assigned')],
                        ].map(([label, value]) => (
                          <div key={label} className="min-w-0">
                            <dt className="text-[11px] font-medium text-slate-500">{label}</dt>
                            <dd className="mt-1 text-sm font-medium text-slate-800 break-words">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Action Drawer 1: Workflow B — Register Beneficiary with Consent */}
      {activeAction === 'register' && (
        <form onSubmit={handleRegisterBeneficiary} className="bg-white rounded-xl border border-blue-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isTe ? 'సమ్మతితో లబ్ధిదారుని నమోదు (Workflow B)' : 'Register Beneficiary With Recorded Consent'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'పేరు' : 'Full Name'}</label>
              <input
                type="text"
                required
                value={benName}
                onChange={(e) => setBenName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.dob')}</label>
              <input
                type="date"
                required
                value={benDob}
                onChange={(e) => setBenDob(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.category')}</label>
              <select
                value={benCategory}
                onChange={(e) => setBenCategory(e.target.value as Beneficiary['category'])}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                <option value="pregnant_woman">{isTe ? 'గర్భిణీ స్త్రీ' : 'Pregnant Woman'}</option>
                <option value="lactating_mother">{isTe ? 'బాలింత' : 'Lactating Mother'}</option>
                <option value="adolescent_girl">{isTe ? 'కిశోర బాలిక' : 'Adolescent Girl'}</option>
                <option value="woman">{isTe ? 'మహిళ' : 'Woman'}</option>
                <option value="parent_guardian">{isTe ? 'సంరక్షకులు' : 'Parent / Guardian'}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.mandal')}</label>
              <select
                required={!customMandalMode}
                value={customMandalMode ? '__custom__' : benMandal}
                onChange={(e) => {
                  setBenVillage('');
                  setCustomVillage('');
                  setCustomVillageMode(false);
                  if (e.target.value === '__custom__') {
                    setBenMandal('');
                    setCustomMandalMode(true);
                  } else {
                    setCustomMandalMode(false);
                    setCustomMandal('');
                    setBenMandal(e.target.value);
                  }
                }}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Select Mandal</option>
                {locations.map((location) => (
                  <option key={location.mandal} value={location.mandal}>{location.mandal}</option>
                ))}
                <option value="__custom__">Enter a new Mandal</option>
              </select>
              {customMandalMode && (
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="address-level2"
                  value={customMandal}
                  onChange={(e) => setCustomMandal(e.target.value)}
                  placeholder="Mandal name"
                  className="mt-2 w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                />
              )}
              {locations.length === 0 && !customMandalMode && (
                <p className="mt-1 text-xs text-slate-500">No stored Mandals in this area yet; choose “Enter a new Mandal”.</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.village')}</label>
              <select
                required={!customVillageMode}
                disabled={!selectedMandal}
                value={customVillageMode ? '__custom__' : benVillage}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setBenVillage('');
                    setCustomVillageMode(true);
                  } else {
                    setCustomVillageMode(false);
                    setCustomVillage('');
                    setBenVillage(e.target.value);
                  }
                }}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
              >
                <option value="">{selectedMandal ? 'Select village' : 'Select a Mandal first'}</option>
                {availableVillages.map((village) => (
                  <option key={village} value={village}>{village}</option>
                ))}
                <option value="__custom__">Enter a new village</option>
              </select>
              {customVillageMode && (
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="address-level3"
                  value={customVillage}
                  onChange={(e) => setCustomVillage(e.target.value)}
                  placeholder="Village name"
                  className="mt-2 w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                />
              )}
              {availableVillages.length === 0 && selectedMandal && !customVillageMode && (
                <p className="mt-1 text-xs text-slate-500">No stored villages for this Mandal yet; choose “Enter a new village”.</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.habitation')}</label>
              <select
                value={benHabitation}
                onChange={(e) => setBenHabitation(e.target.value as 'rural' | 'tribal' | 'semi_urban')}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                <option value="tribal">{isTe ? 'గిరిజన' : 'Tribal / Agency'}</option>
                <option value="rural">{isTe ? 'గ్రామీణ' : 'Rural'}</option>
                <option value="semi_urban">{isTe ? 'అర్ధ-పట్టణ' : 'Semi-Urban'}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.phone')}</label>
              <input
                type="tel"
                value={benPhone}
                onChange={(e) => setBenPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {isTe ? 'సమ్మతి ఇచ్చిన వ్యక్తి (స్వయం / సంరక్షకులు)' : 'Consent Given By (Self / Guardian)'}
              </label>
              <input
                type="text"
                required
                value={consentGivenBy}
                onChange={(e) => setConsentGivenBy(e.target.value)}
                placeholder={isTe ? 'ఉదా: లబ్ధిదారు స్వయంగా (తెలుగులో వివరించబడింది)' : 'e.g., Beneficiary Self (Explained in Telugu)'}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-sm text-slate-800 bg-blue-50 p-3.5 rounded-lg border border-blue-200 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="w-5 h-5 mt-0.5 accent-blue-700"
            />
            <span>
              {isTe
                ? 'లబ్ధిదారుని భాషలో సమ్మతి వివరించబడింది మరియు స్పష్టమైన అంగీకారం పొందబడింది.'
                : 'Informed consent was explained in the person’s language and explicitly granted prior to record creation.'}
            </span>
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={!consentAccepted}
              className="min-h-[44px] px-5 rounded-lg bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
            >
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setActiveAction('none')}
              className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 text-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Action Drawer 2: Quick ANC Visit Entry */}
      {activeAction === 'anc' && (
        <form onSubmit={handleLogAncVisit} className="bg-white rounded-xl border border-blue-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isTe ? 'ప్రసవ పూర్వ పరీక్ష (ANC) వివరాలు నమోదు' : 'Record Antenatal Visit (Triggers Deterministic Risk Engine)'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {isTe ? 'గర్భధారణ రికార్డు' : 'Pregnancy Record'}
              </label>
              <select
                required
                value={ancPregId}
                onChange={(e) => setAncPregId(e.target.value)}
                disabled={loading || pregnancies.length === 0}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                {pregnancies.length === 0 && (
                  <option value="">
                    {loading
                      ? isTe
                        ? 'గర్భధారణ రికార్డులు లోడ్ అవుతున్నాయి…'
                        : 'Loading pregnancy records…'
                      : error
                        ? isTe
                          ? 'రికార్డులు లోడ్ కాలేదు — పై లోపాన్ని చూడండి'
                          : 'Records unavailable — see the error above'
                        : isTe
                          ? 'మీ పరిధిలో గర్భధారణ రికార్డులు లేవు'
                          : 'No pregnancy records in your permitted scope'}
                  </option>
                )}
                {pregnancies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.beneficiaryName || (isTe ? 'లబ్ధిదారు' : 'Beneficiary')}
                    {p.beneficiaryCode ? ` · ${p.beneficiaryCode}` : ''}
                    {` · LMP ${p.lmpDate} · EDD ${p.edd}`}
                  </option>
                ))}
              </select>
              {selectedAncPregnancy && (
                <p className="mt-1 break-all text-xs text-slate-500">
                  {isTe ? 'గర్భధారణ రికార్డు ID: ' : 'Pregnancy record ID: '}
                  <span className="font-mono">{selectedAncPregnancy.id}</span>
                </p>
              )}
              {!loading && !error && pregnancies.length === 0 && (
                <div className="mt-2 text-sm text-slate-600">
                  <p>
                    {isTe
                      ? 'రికార్డులు కనిపించడానికి ముందుగా మీ అధికృత పరిధిలో గర్భధారణ రికార్డు నమోదు చేయాలి.'
                      : 'A pregnancy record must exist within your authorised scope before it can be selected.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('pregnancy')}
                    className="mt-2 min-h-[40px] text-blue-700 font-semibold hover:underline"
                  >
                    {isTe ? 'గర్భధారణ పేజీకి వెళ్లండి' : 'Open pregnancy records'}
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'తేదీ' : 'Due / Visit Date'}</label>
              <input
                type="date"
                required
                value={ancDueDate}
                onChange={(e) => setAncDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'స్థితి' : 'Status'}</label>
              <select
                value={ancStatus}
                onChange={(e) => setAncStatus(e.target.value as 'completed' | 'missed' | 'scheduled')}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                <option value="completed">{isTe ? 'పూర్తయింది' : 'Completed'}</option>
                <option value="missed">{isTe ? 'మిస్ అయింది' : 'Missed'}</option>
                <option value="scheduled">{isTe ? 'షెడ్యూల్' : 'Scheduled'}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Hb (g/dL)</label>
              <input
                type="number"
                step="0.1"
                value={ancHb}
                onChange={(e) => setAncHb(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">BP Systolic</label>
              <input
                type="number"
                value={ancBpSys}
                onChange={(e) => setAncBpSys(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">BP Diastolic</label>
              <input
                type="number"
                value={ancBpDia}
                onChange={(e) => setAncBpDia(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'బరువు (kg)' : 'Weight (kg)'}</label>
              <input
                type="number"
                step="0.1"
                value={ancWeight}
                onChange={(e) => setAncWeight(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={ancIfa}
              onChange={(e) => setAncIfa(e.target.checked)}
              className="w-5 h-5 accent-blue-700"
            />
            <span>{isTe ? 'IFA మాత్రలు అందించబడ్డాయి' : 'IFA tablets provided'}</span>
          </label>

          <div className="flex gap-3">
            <button type="submit" className="min-h-[44px] px-5 rounded-lg bg-blue-700 text-white text-sm font-semibold">
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setActiveAction('none')}
              className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 text-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Action Drawer 3: Quick Child Measurement Entry */}
      {activeAction === 'growth' && (
        <form onSubmit={handleLogGrowth} className="bg-white rounded-xl border border-blue-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isTe ? 'పిల్లల ఎదుగుదల కొలత నమోదు' : 'Record Child Growth Measurement'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'బిడ్డ' : 'Child'}</label>
              <select
                value={growthChildId}
                onChange={(e) => setGrowthChildId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.anganwadiCentre})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'తేదీ' : 'Measured On'}</label>
              <input
                type="date"
                required
                value={growthDate}
                onChange={(e) => setGrowthDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'బరువు (kg)' : 'Weight (kg)'}</label>
              <input
                type="number"
                step="0.1"
                required
                value={growthWeight}
                onChange={(e) => setGrowthWeight(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{isTe ? 'ఎత్తు (cm)' : 'Height (cm)'}</label>
              <input
                type="number"
                step="0.1"
                required
                value={growthHeight}
                onChange={(e) => setGrowthHeight(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">MUAC (cm)</label>
              <input
                type="number"
                step="0.1"
                value={growthMuac}
                onChange={(e) => setGrowthMuac(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[44px] px-5 rounded-lg bg-blue-700 text-white text-sm font-semibold">
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setActiveAction('none')}
              className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 text-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Prioritised Daily Follow-Up List (Workflow G) */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            {isTe ? 'ప్రాధాన్యత క్రమంలో నేటి ఫాలో-అప్ జాబితా' : 'Prioritised Daily Follow-Up Queue'}
          </h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {followUps.length} {isTe ? 'అంశాలు' : 'items sorted by urgency'}
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">{t('common.loading')}</div>
        ) : followUps.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            {isTe ? 'ప్రస్తుతం పెండింగ్ ఫ్లాగ్‌లు లేదా మిస్ అయిన పరీక్షలు లేవు.' : 'No overdue visits or active review flags right now.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {followUps.map((item) => (
              <div key={item.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span
                      className={
                        item.priorityLevel === 'urgent'
                          ? 'text-red-700 inline-flex items-center gap-1'
                          : item.priorityLevel === 'high'
                            ? 'text-amber-700 inline-flex items-center gap-1'
                            : 'text-blue-700'
                      }
                    >
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{item.priorityLevel.toUpperCase()}</span>
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">{item.type.replace('_', ' ')}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono tabular-nums text-slate-500">{item.dueOrLoggedDate}</span>
                  </div>
                  <p className="text-base font-bold text-slate-900">
                    {item.beneficiaryName} — <span className="font-normal text-slate-600">{item.village}, {item.mandal}</span>
                  </p>
                  <p className="text-sm text-slate-700">{item.summary}</p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEscalateToSupervisor(item)}
                    className="min-h-[40px] px-3.5 rounded-lg bg-red-50 border border-red-300 text-red-700 hover:bg-red-100 text-xs font-semibold"
                  >
                    {isTe ? 'ANM / సూపర్‌వైజర్‌కు ఎస్కలేట్' : 'Escalate to ANM/Supervisor'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.type === 'child_growth' ? 'child-growth' : 'pregnancy')}
                    className="min-h-[40px] px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    {isTe ? 'రికార్డు తెరవండి' : 'Open Record'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
