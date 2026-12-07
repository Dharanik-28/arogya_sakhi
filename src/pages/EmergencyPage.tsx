import React, { useEffect, useState } from 'react';
import { CheckCircle2, PhoneCall, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { EMERGENCY_HELPLINES } from '../data/healthContent';
import { api } from '../services/api';
import { Beneficiary, PageId, Referral } from '../types';

interface EmergencyPageProps {
  onNavigate: (page: PageId) => void;
}

export function EmergencyPage({ onNavigate }: EmergencyPageProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isTe = i18n.language === 'te';

  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [beneficiaryId, setBeneficiaryId] = useState('');
  const [reason, setReason] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadReferrals = async () => {
    if (!user) return;
    try {
      const [rRes, bRes] = await Promise.all([api.listReferrals(), api.listBeneficiaries()]);
      setReferrals(rRes.referrals);
      setBeneficiaries(bRes.beneficiaries);
      if (!beneficiaryId && bRes.beneficiaries[0]) {
        setBeneficiaryId(bRes.beneficiaries[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load referrals.');
    }
  };

  useEffect(() => {
    loadReferrals();
  }, [user]);

  const handleSubmitReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!consentConfirmed) {
      setError(
        isTe
          ? 'రిఫరల్ అభ్యర్థన పంపడానికి సమ్మతి (Consent) తప్పనిసరి.'
          : 'Please confirm consent before submitting a referral request.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.createReferral({
        beneficiaryId: user?.role === 'beneficiary' ? undefined : beneficiaryId,
        source: user?.role === 'field_worker' ? 'field_worker' : 'emergency_page',
        reason,
        consentConfirmed: true,
      });
      setReason('');
      setConsentConfirmed(false);
      setSuccessMsg(
        isTe
          ? 'మీ సహాయ రిఫరల్ అభ్యర్థన నమోదు చేయబడింది మరియు ప్రాంత ఆరోగ్య కార్యకర్తకు కేటాయించబడింది.'
          : 'Referral request recorded and assigned to the area health worker.'
      );
      await loadReferrals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create referral.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: Referral['status']) => {
    try {
      await api.updateReferralStatus(id, status);
      await loadReferrals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update referral status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Helplines Displayed First (Workflow F) */}
      <section className="rounded-2xl bg-red-700 text-white p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-7 h-7 text-yellow-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">
              {isTe ? 'అత్యవసర హెల్ప్‌లైన్లు & తక్షణ సహాయం' : 'Emergency Helplines & Urgent Referral'}
            </h1>
            <p className="text-red-100 text-sm sm:text-base mt-1">
              {isTe
                ? 'తీవ్ర లక్షణాలు లేదా భద్రతా ప్రమాదం ఉంటే ముందుగా కింది ఉచిత 24×7 హెల్ప్‌లైన్ నంబర్లకు కాల్ చేయండి.'
                : 'In any urgent medical or safety situation, call these free 24×7 helplines immediately first.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {EMERGENCY_HELPLINES.map((hl) => (
            <a
              key={hl.number}
              href={`tel:${hl.number}`}
              className="rounded-xl bg-white text-slate-900 p-4 flex items-start justify-between gap-3 hover:bg-yellow-50 transition-colors"
            >
              <div className="space-y-1">
                <p className="text-xl font-bold font-mono tabular-nums text-red-700">{hl.number}</p>
                <p className="text-sm font-bold text-slate-900">{isTe ? hl.nameTe : hl.nameEn}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{isTe ? hl.descTe : hl.descEn}</p>
              </div>
              <PhoneCall className="w-5 h-5 text-red-600 shrink-0 mt-1" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* Public Health Facility Information */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
        <h2 className="text-base font-bold text-slate-900">
          {isTe ? 'సమీప ప్రభుత్వ ఆరోగ్య కేంద్రాలు (డెమో సూచన)' : 'Public Health Facility Information (Synthetic Demo)'}
        </h2>
        <p className="text-sm text-slate-700">
          {isTe
            ? 'ప్రభుత్వ PHC పడేరు (24×7 ప్రసవ సేవలు) · ఏరియా ఆసుపత్రి అరకు · అంగన్‌వాడీ కేంద్రాలు AWC-01 & AWC-02. ప్రసవ అత్యవసరంలో JSSK కింద ఉచిత రవాణా కోసం 108 ను సంప్రదించండి.'
            : 'Government PHC Paderu (24×7 Delivery & ANC) · Area Hospital Araku · AWC Demo Centres 01 & 02. Call 108 for emergency obstetric transport.'}
        </p>
      </section>

      {/* Consent-Backed Request Help / Referral Form */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          {isTe ? 'సహాయ రిఫరల్ అభ్యర్థన నమోదు చేయండి' : 'Request Worker / Facility Referral (With Consent)'}
        </h2>

        {!user ? (
          <StatusBanner
            variant="info"
            title={isTe ? 'రిఫరల్ ట్రాకింగ్ కోసం లాగిన్' : 'Sign In to Submit Tracked Referral'}
            body={
              isTe
                ? 'పై హెల్ప్‌లైన్లకు ఎప్పుడైనా లాగిన్ లేకుండా కాల్ చేయవచ్చు. యాప్‌లో ట్రాక్ చేయబడిన రిఫరల్ అభ్యర్థన కోసం దయచేసి లాగిన్ చేయండి.'
                : 'You can call any helpline above without signing in. Sign in to create a consent-backed referral tracked by your ASHA/ANM worker.'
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
        ) : (
          <form onSubmit={handleSubmitReferral} className="space-y-4">
            {error && <StatusBanner variant="danger" title="Error" body={error} />}
            {successMsg && (
              <StatusBanner variant="info" title={isTe ? 'నమోదు పూర్తయింది' : 'Referral Logged'} body={successMsg} />
            )}

            {user.role !== 'beneficiary' && (
              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1">
                  {isTe ? 'లబ్ధిదారు' : 'Beneficiary'}
                </label>
                <select
                  value={beneficiaryId}
                  onChange={(e) => setBeneficiaryId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
                >
                  {beneficiaries.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name || b.beneficiaryCode} ({b.village || b.mandal})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                {isTe ? 'సహాయ కారణం / పరిస్థితి వివరాలు' : 'Reason for Help / Referral Request'}
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  isTe
                    ? 'ఉదా: ప్రసవ పూర్వ తనిఖీ లేదా రక్తహీనత ఫాలో-అప్ కోసం ANM సహాయం కావాలి...'
                    : 'Describe assistance needed for worker/ANM follow-up...'
                }
                className="w-full p-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-red-600"
              />
              <span>
                {isTe
                  ? 'ఈ సహాయ అభ్యర్థనను నా ప్రాంత అధీకృత ASHA / ANM / సూపర్‌వైజర్‌తో పంచుకోవడానికి నేను సమ్మతిస్తున్నాను.'
                  : 'I consent to sharing this referral request with an authorised ASHA / ANM / Supervisor for follow-up.'}
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] px-6 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? t('common.loading') : isTe ? 'రిఫరల్ అభ్యర్థన పంపండి' : 'Submit Referral Request'}</span>
            </button>
          </form>
        )}
      </section>

      {/* Referral Tracking List */}
      {user && referrals.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isTe ? 'రిఫరల్ స్థితి ట్రాకింగ్' : 'Active & Recent Referrals'}
          </h2>
          <div className="divide-y divide-slate-200">
            {referrals.map((r) => (
              <div key={r.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900">
                    {r.beneficiaryName} ·{' '}
                    <span
                      className={
                        r.status === 'escalated'
                          ? 'text-red-700'
                          : r.status === 'closed'
                            ? 'text-emerald-700'
                            : 'text-blue-700'
                      }
                    >
                      {r.status.toUpperCase()}
                    </span>
                  </p>
                  <p className="text-sm text-slate-700">{r.reason}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {r.source} · {r.assignedToName} · {r.createdAt.slice(0, 10)}
                  </p>
                </div>

                {(user.role === 'field_worker' || user.role === 'supervisor' || user.role === 'admin') &&
                  r.status !== 'closed' && (
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {r.status !== 'escalated' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(r.id, 'escalated')}
                          className="min-h-[40px] px-3 rounded-lg bg-red-50 border border-red-300 text-red-700 text-xs font-semibold"
                        >
                          {isTe ? 'ANM/సూపర్‌వైజర్‌కు ఎస్కలేట్' : 'Escalate'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleStatusChange(r.id, 'closed')}
                        className="min-h-[40px] px-3 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                      >
                        {isTe ? 'రిఫరల్ మూసివేయి' : 'Close Referral'}
                      </button>
                    </div>
                  )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
