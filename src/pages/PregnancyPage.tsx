import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, PlusCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Beneficiary, PageId, Pregnancy } from '../types';

interface PregnancyPageProps {
  onNavigate: (page: PageId) => void;
}

export function PregnancyPage({ onNavigate }: PregnancyPageProps) {
  const { t, i18n } = useTranslation();
  const { user, beneficiary } = useAuth();
  const isTe = i18n.language === 'te';

  const [pregnancies, setPregnancies] = useState<Pregnancy[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // New pregnancy form
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState('');
  const [lmpDate, setLmpDate] = useState(new Date().toISOString().slice(0, 10));
  const [gravida, setGravida] = useState(1);

  const loadData = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [pRes, bRes] = await Promise.all([api.listPregnancies(), api.listBeneficiaries()]);
      setPregnancies(pRes.pregnancies);
      setBeneficiaries(bRes.beneficiaries);
      if (!selectedBeneficiaryId && bRes.beneficiaries[0]) {
        setSelectedBeneficiaryId(bRes.beneficiaries[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pregnancy records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleCreatePregnancy = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const targetId = user?.role === 'beneficiary' ? beneficiary?.id : selectedBeneficiaryId;
    if (!targetId) {
      setError(isTe ? 'లబ్ధిదారుని ఎంచుకోండి.' : 'Please select a beneficiary.');
      return;
    }
    try {
      await api.createPregnancy({ beneficiaryId: targetId, lmpDate, gravida });
      setShowCreate(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create pregnancy record.');
    }
  };

  const handleCloseFlag = async (pregnancyId: string) => {
    try {
      await api.reviewPregnancyFlag(pregnancyId, false, null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to close review flag.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('home.tiles.pregnancyTitle')}</h1>
          <p className="text-sm text-slate-600 mt-1">
            {isTe
              ? 'అంచనా ప్రసవ తేదీ (EDD), ప్రసవ పూర్వ పరీక్షల షెడ్యూల్, Hb / BP నమోదు మరియు హెచ్చరిక సంకేతాలు.'
              : 'Expected delivery date (EDD), antenatal visit schedule, Hb/BP vitals, and human-review flags.'}
          </p>
        </div>

        {user && user.role !== 'admin' && (
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="min-h-[44px] px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 self-start"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{isTe ? 'కొత్త గర్భధారణ నమోదు' : 'Register Pregnancy'}</span>
          </button>
        )}
      </div>

      {/* Danger Signs Banner (always visible even before sign-in) */}
      <StatusBanner
        variant="danger"
        title={isTe ? 'గర్భధారణ హెచ్చరిక సంకేతాలు (తక్షణ వైద్య సహాయం)' : 'Pregnancy Danger Signs — Seek Immediate Care'}
        body={
          isTe
            ? 'రక్తస్రావం, తీవ్ర తలనొప్పి, కళ్ళు మసకబారడం, ముఖం/చేతులు ఉబ్బడం, తీవ్ర కడుపునొప్పి, జ్వరం లేదా బిడ్డ కదలికలు తగ్గడం కనిపిస్తే వెంటనే 108 కు కాల్ చేయండి.'
            : 'If you notice vaginal bleeding, severe headache, blurred vision, sudden swelling, high fever, fits, or reduced baby movement, call 108 or go to the nearest PHC/hospital immediately.'
        }
        action={
          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-sm font-semibold whitespace-nowrap"
          >
            {isTe ? 'అత్యవసర పేజీ' : 'Emergency Help'}
          </button>
        }
      />

      {!user ? (
        <StatusBanner
          variant="info"
          title={t('nav.pregnancy')}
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
      ) : (
        <>
          {error && <StatusBanner variant="danger" title="Error" body={error} />}

          {showCreate && (
            <form
              onSubmit={handleCreatePregnancy}
              className="bg-white rounded-xl border border-blue-200 p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900">
                {isTe ? 'గర్భధారణ వివరాలు నమోదు చేయండి' : 'Record New Pregnancy (Auto-generates 4 ANC visits)'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {user.role !== 'beneficiary' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {isTe ? 'లబ్ధిదారు' : 'Beneficiary'}
                    </label>
                    <select
                      value={selectedBeneficiaryId}
                      onChange={(e) => setSelectedBeneficiaryId(e.target.value)}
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
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {isTe ? 'చివరి రుతుక్రమ తేదీ (LMP)' : 'Last Menstrual Period (LMP)'}
                  </label>
                  <input
                    type="date"
                    required
                    value={lmpDate}
                    onChange={(e) => setLmpDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {isTe ? 'గ్రావిడా (Gravida)' : 'Gravida'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    required
                    value={gravida}
                    onChange={(e) => setGravida(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
                >
                  {t('common.save')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="h-44 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ) : pregnancies.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
              {isTe ? 'ప్రస్తుతం గర్భధారణ రికార్డులు లేవు.' : 'No pregnancy records found for your scope.'}
            </div>
          ) : (
            <div className="space-y-6">
              {pregnancies.map((preg) => (
                <section
                  key={preg.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                >
                  <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {preg.beneficiaryName || 'Beneficiary'}
                      </h2>
                      <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                        LMP: {preg.lmpDate} · EDD: {preg.edd} · Gravida {preg.gravida} · {preg.village}
                      </p>
                    </div>
                    <div className="text-sm font-semibold">
                      {preg.riskFlag ? (
                        <span className="inline-flex items-center gap-1.5 text-red-700">
                          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                          <span>{isTe ? 'మానవ పరిశీలన ఫ్లాగ్ ఉంది' : 'Human Review Flag Active'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>{isTe ? 'సాధారణ ఫాలో-అప్' : 'Routine Follow-Up'}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {preg.riskFlag && (
                    <div className="px-5 py-3 bg-red-50 border-b border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-sm text-red-900">
                        <strong className="font-semibold">
                          {isTe ? 'సమీక్ష కారణం: ' : 'Review Indicator: '}
                        </strong>
                        {preg.riskReason}
                      </p>
                      {(user.role === 'field_worker' || user.role === 'supervisor') && (
                        <button
                          type="button"
                          onClick={() => handleCloseFlag(preg.id)}
                          className="min-h-[40px] px-3.5 rounded-lg bg-white border border-red-300 text-red-700 hover:bg-red-100 text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          {isTe ? 'మానవ సమీక్ష పూర్తయింది' : 'Mark Reviewed & Close Flag'}
                        </button>
                      )}
                    </div>
                  )}

                  {/* ANC Visits Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs">
                        <tr>
                          <th className="py-3 px-4 font-semibold">{isTe ? 'గడువు తేదీ' : 'Due Date'}</th>
                          <th className="py-3 px-4 font-semibold">{isTe ? 'పరీక్ష తేదీ' : 'Visit Date'}</th>
                          <th className="py-3 px-4 font-semibold">{isTe ? 'స్థితి' : 'Status'}</th>
                          <th className="py-3 px-4 font-semibold text-right">Hb (g/dL)</th>
                          <th className="py-3 px-4 font-semibold text-right">BP (mmHg)</th>
                          <th className="py-3 px-4 font-semibold text-right">{isTe ? 'బరువు (kg)' : 'Weight (kg)'}</th>
                          <th className="py-3 px-4 font-semibold text-right">IFA</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {(preg.visits || []).map((v) => (
                          <tr key={v.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4">{v.dueDate}</td>
                            <td className="py-3 px-4">{v.visitDate || '—'}</td>
                            <td className="py-3 px-4 font-sans font-semibold">
                              <span
                                className={
                                  v.status === 'missed'
                                    ? 'text-red-700'
                                    : v.status === 'completed'
                                      ? 'text-emerald-700'
                                      : 'text-blue-700'
                                }
                              >
                                {v.status === 'missed'
                                  ? isTe
                                    ? 'మిస్ అయింది'
                                    : 'Missed'
                                  : v.status === 'completed'
                                    ? isTe
                                      ? 'పూర్తయింది'
                                      : 'Completed'
                                    : isTe
                                      ? 'షెడ్యూల్'
                                      : 'Scheduled'}
                              </span>
                            </td>
                            <td
                              className={`py-3 px-4 text-right ${
                                v.hbValue !== null && v.hbValue < 11 ? 'text-red-700 font-bold' : ''
                              }`}
                            >
                              {v.hbValue !== null ? v.hbValue.toFixed(1) : '—'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {v.bpSystolic && v.bpDiastolic ? `${v.bpSystolic}/${v.bpDiastolic}` : '—'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {v.weightKg !== null ? v.weightKg.toFixed(1) : '—'}
                            </td>
                            <td className="py-3 px-4 text-right font-sans">
                              {v.ifaGiven ? (isTe ? 'అవును' : 'Yes') : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
