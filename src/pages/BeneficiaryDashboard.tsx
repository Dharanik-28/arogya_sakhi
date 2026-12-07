import React, { useEffect, useState } from 'react';
import { Baby, Calendar, ClipboardList, MessageCircleHeart, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Child, PageId, Pregnancy } from '../types';

interface BeneficiaryDashboardProps {
  onNavigate: (page: PageId) => void;
}

export function BeneficiaryDashboard({ onNavigate }: BeneficiaryDashboardProps) {
  const { t, i18n } = useTranslation();
  const { user, beneficiary, consents, refreshProfile } = useAuth();
  const isTe = i18n.language === 'te';

  const [pregnancies, setPregnancies] = useState<Pregnancy[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    Promise.all([api.listPregnancies(), api.listChildren()])
      .then(([pRes, cRes]) => {
        setPregnancies(pRes.pregnancies);
        setChildren(cRes.children);
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <StatusBanner
        variant="info"
        title={t('nav.dashboard')}
        body={t('common.signInRequired')}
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

  const activePregnancy = pregnancies.find((p) => p.status === 'active');
  const nextScheduledVisit = activePregnancy?.visits?.find((v) => v.status === 'scheduled');
  const missedVisits = activePregnancy?.visits?.filter((v) => v.status === 'missed') || [];

  const handleWithdrawConsent = async (consentId: string) => {
    await api.withdrawConsent(consentId);
    await refreshProfile();
    setMessage(
      isTe
        ? 'మీ సమ్మతి ఉపసంహరణ తేదీ నమోదు చేయబడింది.'
        : 'Your consent withdrawal timestamp has been recorded.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isTe ? `నమస్కారం, ${user.fullName}` : `Welcome, ${user.fullName}`}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {beneficiary
              ? `${beneficiary.village}, ${beneficiary.mandal} · ${beneficiary.areaCode}`
              : user.areaCode}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('chatbot')}
          className="min-h-[44px] px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 self-start"
        >
          <MessageCircleHeart className="w-4 h-4" aria-hidden="true" />
          <span>{isTe ? 'ఆరోగ్య చాట్‌బాట్ తెరవండి' : 'Open Health Chatbot'}</span>
        </button>
      </div>

      {message && <StatusBanner variant="info" title={isTe ? 'అప్‌డేట్' : 'Updated'} body={message} />}

      {activePregnancy?.riskFlag && (
        <StatusBanner
          variant="danger"
          title={isTe ? 'ఆరోగ్య కార్యకర్త పరిశీలన ఫ్లాగ్' : 'Follow-Up Flag for Health Worker Review'}
          body={activePregnancy.riskReason || t('common.humanReviewNote')}
          action={
            <button
              type="button"
              onClick={() => onNavigate('pregnancy')}
              className="min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-sm font-semibold"
            >
              {isTe ? 'వివరాలు చూడండి' : 'View Visits'}
            </button>
          }
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Next Visit Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <div className="flex items-center gap-2 text-blue-700 text-sm font-semibold">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>{isTe ? 'తదుపరి ANC పరీక్ష తేదీ' : 'Next Antenatal Visit'}</span>
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {nextScheduledVisit?.dueDate || (isTe ? 'షెడ్యూల్ లేదు' : 'None scheduled')}
            </p>
            <p className="text-xs text-slate-600">
              {missedVisits.length > 0
                ? isTe
                  ? `${missedVisits.length} మిస్ అయిన పరీక్ష — ASHA/ANM ను సంప్రదించండి`
                  : `${missedVisits.length} missed visit(s) — please contact ASHA/ANM`
                : isTe
                  ? 'క్రమమైన పరీక్షల కోసం MCP కార్డు తీసుకెళ్ళండి.'
                  : 'Carry your MCP Card for routine check-ups.'}
            </p>
          </div>

          {/* Pregnancy Summary */}
          <button
            type="button"
            onClick={() => onNavigate('pregnancy')}
            className="text-left bg-white rounded-xl border border-slate-200 hover:border-blue-400 p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center gap-2 text-blue-700 text-sm font-semibold">
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>{t('nav.pregnancy')}</span>
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {activePregnancy ? activePregnancy.edd : '—'}
            </p>
            <p className="text-xs text-slate-600">
              {activePregnancy
                ? isTe
                  ? `అంచనా ప్రసవ తేదీ (EDD) · గ్రావిడా ${activePregnancy.gravida}`
                  : `Expected Delivery Date (EDD) · Gravida ${activePregnancy.gravida}`
                : isTe
                  ? 'గర్భధారణ వివరాలు చూడండి'
                  : 'Open Pregnancy Tracking'}
            </p>
          </button>

          {/* Linked Children */}
          <button
            type="button"
            onClick={() => onNavigate('child-growth')}
            className="text-left bg-white rounded-xl border border-slate-200 hover:border-blue-400 p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center gap-2 text-blue-700 text-sm font-semibold">
              <Baby className="w-4 h-4" aria-hidden="true" />
              <span>{t('nav.childGrowth')}</span>
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {children.length}
            </p>
            <p className="text-xs text-slate-600">
              {isTe
                ? 'తల్లి/సంరక్షకుల నియంత్రణలోని పిల్లల రికార్డులు'
                : 'Guardian-controlled linked child records'}
            </p>
          </button>
        </div>
      )}

      {/* Daily Telugu Nutrition & Care Tips */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          {isTe ? 'రోజువారీ పోషకాహార & రక్తహీనత సూచనలు' : 'Daily Nutrition & Maternal Care Reminders'}
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
          <li>
            {isTe
              ? 'ప్రతిరోజూ ఆకుకూరలు (మునగాకు, తోటకూర), పప్పులు, రాగి జావ మరియు గుడ్లు ఆహారంలో చేర్చండి.'
              : 'Include locally available leafy greens (drumstick leaves, amaranth), pulses, ragi malt, and eggs daily.'}
          </li>
          <li>
            {isTe
              ? 'వైద్యుడు లేదా ANM సూచించిన ఐరన్-ఫోలిక్ యాసిడ్ (IFA) మాత్రలను టీ/కాఫీతో కాకుండా విటమిన్ C ఆహారంతో తీసుకోండి.'
              : 'Take ANM/doctor-advised Iron & Folic Acid tablets with Vitamin C foods rather than tea or coffee.'}
          </li>
          <li>
            {isTe
              ? 'రక్తస్రావం, తీవ్ర తలనొప్పి లేదా బిడ్డ కదలికలు తగ్గితే వెంటనే 108 కు కాల్ చేయండి.'
              : 'Call 108 immediately for any bleeding, severe headache, blurred vision, or reduced baby movement.'}
          </li>
        </ul>
      </section>

      {/* Consent Record Management */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">
            {isTe ? 'నా సమ్మతి రికార్డులు (Consent History)' : 'My Informed Consent Records'}
          </h2>
        </div>

        {consents.length === 0 ? (
          <p className="text-sm text-slate-600">
            {isTe ? 'సమ్మతి రికార్డులు కనబడలేదు.' : 'No consent records found.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {consents.map((c) => (
              <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-slate-900">{c.purpose}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {c.consentCode} · {c.givenBy} · {c.language.toUpperCase()} · {c.givenAt.slice(0, 10)}
                    {c.withdrawnAt ? ` · Withdrawn ${c.withdrawnAt.slice(0, 10)}` : ' · Active'}
                  </p>
                </div>
                {!c.withdrawnAt && (
                  <button
                    type="button"
                    onClick={() => handleWithdrawConsent(c.id)}
                    className="min-h-[40px] px-3.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold self-start"
                  >
                    {isTe ? 'సమ్మతి ఉపసంహరించుకోండి' : 'Withdraw Consent'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
