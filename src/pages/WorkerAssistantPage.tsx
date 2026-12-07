import React, { useCallback, useEffect, useState } from 'react';
import { Bot, LoaderCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AiChatPanel, ChatPrompt } from '../components/AiChatPanel';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { PageId, WorkerAssistantBeneficiary } from '../types';

interface WorkerAssistantPageProps {
  onNavigate: (page: PageId) => void;
}

const WORKER_PROMPTS: ChatPrompt[] = [
  {
    en: 'What pending follow-ups are recorded for my assigned beneficiaries?',
    te: 'నాకు కేటాయించిన లబ్ధిదారుల కోసం ఏ ఫాలో-అప్‌లు పెండింగ్‌లో ఉన్నాయి?',
  },
  {
    en: 'Summarize the recorded ANC and child-growth information for this beneficiary.',
    te: 'ఈ లబ్ధిదారుని ANC మరియు పిల్లల ఎదుగుదల రికార్డులను సంక్షిప్తంగా చెప్పండి.',
  },
  {
    en: 'Help me prepare a home-visit summary for the selected beneficiary.',
    te: 'ఎంచుకున్న లబ్ధిదారుని ఇంటి సందర్శన కోసం సారాంశం తయారు చేయండి.',
  },
  {
    en: 'What warning signs need immediate referral to a health facility?',
    te: 'ఏ హెచ్చరిక సంకేతాలు ఉంటే వెంటనే ఆరోగ్య కేంద్రానికి రిఫర్ చేయాలి?',
  },
  {
    en: 'How should I explain ANC visits, IFA, and nutrition to a family?',
    te: 'కుటుంబానికి ANC పరీక్షలు, ఐరన్ మాత్రలు మరియు పోషకాహారం గురించి ఎలా వివరించాలి?',
  },
];

export function WorkerAssistantPage({ onNavigate }: WorkerAssistantPageProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isTe = i18n.language === 'te';
  const [beneficiaries, setBeneficiaries] = useState<WorkerAssistantBeneficiary[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAssignedBeneficiaries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listWorkerAssistantBeneficiaries();
      setBeneficiaries(result.beneficiaries);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : isTe
            ? 'కేటాయించిన లబ్ధిదారులను లోడ్ చేయలేకపోయాము.'
            : 'Could not load assigned beneficiaries.'
      );
    } finally {
      setLoading(false);
    }
  }, [isTe]);

  useEffect(() => {
    if (user?.role === 'field_worker' && (user.workerType === 'ASHA' || user.workerType === 'ANM')) {
      void loadAssignedBeneficiaries();
    } else {
      setLoading(false);
    }
  }, [loadAssignedBeneficiaries, user]);

  if (!user || user.role !== 'field_worker' || (user.workerType !== 'ASHA' && user.workerType !== 'ANM')) {
    return (
      <StatusBanner
        variant="info"
        title={isTe ? 'ASHA / ANM AI సహాయకురాలు' : 'ASHA / ANM AI Assistant'}
        body={isTe ? 'ఈ సహాయకురాలు ASHA మరియు ANM కార్యకర్తలకు మాత్రమే.' : 'This assistant is available only to signed-in ASHA Workers and ANM users.'}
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

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="mt-1 w-10 h-10 shrink-0 rounded-xl bg-blue-100 text-blue-800 inline-flex items-center justify-center">
          <Bot className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <label htmlFor="assistant-beneficiary" className="block text-sm font-semibold text-slate-800">
            {isTe ? 'లబ్ధిదారుని సందర్భం' : 'Beneficiary context'}
          </label>
          <p className="text-xs text-slate-500 mt-0.5">
            {isTe
              ? 'వ్యక్తిగత రికార్డు ప్రశ్నల కోసం మీకు కేటాయించిన లబ్ధిదారుని ఎంచుకోండి. సాధారణ పెండింగ్ పనుల కోసం ఏదీ ఎంచుకోకండి.'
              : 'Select an assigned beneficiary for record-specific questions. Leave unselected to ask about your recorded pending follow-ups.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAssignedBeneficiaries()}
          disabled={loading}
          className="min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          {loading
            ? <LoaderCircle className="w-4 h-4 animate-spin" aria-hidden="true" />
            : <RefreshCw className="w-4 h-4" aria-hidden="true" />}
          <span className="hidden sm:inline">{isTe ? 'రిఫ్రెష్' : 'Refresh'}</span>
        </button>
      </div>

      {error && (
        <StatusBanner
          variant="danger"
          title={isTe ? 'రికార్డులు లోడ్ కాలేదు' : 'Could not load assigned records'}
          body={error}
          action={
            <button
              type="button"
              onClick={() => void loadAssignedBeneficiaries()}
              className="min-h-[40px] px-3 rounded-lg bg-white border border-red-300 text-red-800 text-sm font-semibold"
            >
              {isTe ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
            </button>
          }
        />
      )}

      {loading ? (
        <div className="h-14 rounded-xl bg-white border border-slate-200 animate-pulse" role="status" />
      ) : (
        <select
          id="assistant-beneficiary"
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          className="min-h-[44px] w-full sm:max-w-md px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:border-blue-600"
        >
          <option value="">
            {isTe ? 'నా పెండింగ్ ఫాలో-అప్‌లు (లబ్ధిదారుని ఎంచుకోలేదు)' : 'My pending follow-ups (no beneficiary selected)'}
          </option>
          {beneficiaries.map((beneficiary) => (
            <option key={beneficiary.id} value={beneficiary.id}>
              {beneficiary.beneficiaryCode} · {beneficiary.category.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
      )}

      {!loading && !error && beneficiaries.length === 0 && (
        <p className="text-xs text-slate-500">
          {isTe ? 'ప్రస్తుతం మీకు లబ్ధిదారులు కేటాయించబడలేదు.' : 'No beneficiaries are currently assigned to your account.'}
        </p>
      )}

      <AiChatPanel
        key={selectedId || 'worker-follow-ups'}
        title={isTe ? 'ASHA / ANM AI సహాయకురాలు' : 'ASHA / ANM Worker Assistant'}
        description={
          isTe
            ? 'రికార్డుల ఆధారంగా ఫాలో-అప్‌లు, ANC, పోషకాహారం, ఎదుగుదల మరియు రిఫరల్ విధానాలపై సహాయం పొందండి.'
            : 'Get support with recorded follow-ups, ANC, nutrition, growth monitoring, and referral procedures.'
        }
        disclaimerTitle={isTe ? 'వైద్య నిర్ణయాలు ఆరోగ్య నిపుణుడితో నిర్ధారించండి' : 'Verify clinical decisions with a qualified professional'}
        disclaimer={
          isTe
            ? 'ఈ సహాయకురాలు మీకు కేటాయించిన రికార్డుల పరిమిత సమాచారం మాత్రమే ఉపయోగిస్తుంది. ఇది నిర్ధారణ లేదా మందుల సలహా ఇవ్వదు మరియు ఏ రికార్డునూ సృష్టించదు/మార్చదు. సందేహం లేదా అత్యవసర లక్షణాలు ఉంటే ANM/వైద్యుడిని వెంటనే సంప్రదించండి.'
            : 'The assistant uses only limited records assigned to you. It does not diagnose, prescribe, or create/update records. Verify care decisions with an ANM/doctor and escalate emergency symptoms immediately.'
        }
        welcomeMessage={
          isTe
            ? 'నమస్కారం! ఫాలో-అప్ పనులు, రికార్డుల్లో ఉన్న ANC/ఎదుగుదల సమాచారం, రిఫరల్ విధానం లేదా ఇంటి సందర్శన సారాంశం గురించి అడగండి. నేను ఎలాంటి రికార్డును మార్చను.'
            : 'Namaskaram! Ask about recorded follow-ups, ANC/growth information, referral procedures, or a home-visit summary draft. I cannot change any record.'
        }
        suggestedPrompts={WORKER_PROMPTS}
        onSend={(message, language) =>
          api.sendWorkerAssistantMessage(message, language, selectedId || undefined)
        }
        onNavigate={onNavigate}
      />
    </div>
  );
}
