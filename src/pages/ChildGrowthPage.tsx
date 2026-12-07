import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, PlusCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Beneficiary, Child, PageId } from '../types';

interface ChildGrowthPageProps {
  onNavigate: (page: PageId) => void;
}

export function ChildGrowthPage({ onNavigate }: ChildGrowthPageProps) {
  const { t, i18n } = useTranslation();
  const { user, beneficiary } = useAuth();
  const isTe = i18n.language === 'te';

  const [children, setChildren] = useState<Child[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddChild, setShowAddChild] = useState(false);

  // Add child form
  const [motherId, setMotherId] = useState('');
  const [childName, setChildName] = useState('');
  const [childDob, setChildDob] = useState('2025-01-15');
  const [sex, setSex] = useState<'female' | 'male' | 'other'>('female');
  const [anganwadiCentre, setAnganwadiCentre] = useState('AWC Paderu Demo Centre 01');

  const loadData = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [cRes, bRes] = await Promise.all([api.listChildren(), api.listBeneficiaries()]);
      setChildren(cRes.children);
      setBeneficiaries(bRes.beneficiaries);
      if (cRes.children[0] && !selectedChildId) {
        setSelectedChildId(cRes.children[0].id);
      }
      if (bRes.beneficiaries[0] && !motherId) {
        setMotherId(bRes.beneficiaries[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load child records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const selectedChild = children.find((c) => c.id === selectedChildId) || children[0] || null;
  const latest = selectedChild?.latestGrowth || null;

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const targetMotherId = user?.role === 'beneficiary' ? beneficiary?.id : motherId;
    if (!targetMotherId) {
      setError(isTe ? 'తల్లి / సంరక్షకులను ఎంచుకోండి.' : 'Please select a parent/guardian.');
      return;
    }
    try {
      const res = await api.createChild({
        motherId: targetMotherId,
        name: childName,
        dob: childDob,
        sex,
        anganwadiCentre,
      });
      setShowAddChild(false);
      setChildName('');
      setSelectedChildId(res.child.id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add child record.');
    }
  };

  if (!user) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">{t('home.tiles.childTitle')}</h1>
        <StatusBanner
          variant="info"
          title={isTe ? 'పిల్లల గోప్యత రక్షణ' : 'Guardian-Protected Child Records'}
          body={
            isTe
              ? 'పిల్లల రికార్డులు తల్లిదండ్రులు/సంరక్షకులు మరియు అధీకృత కార్యకర్తలకు మాత్రమే అందుబాటులో ఉంటాయి. పిల్లలకు ప్రత్యేక లాగిన్ ఖాతాలు ఉండవు.'
              : 'Child growth records are protected under parent/guardian and authorised worker access only. No child login accounts are created.'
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('home.tiles.childTitle')}</h1>
          <p className="text-sm text-slate-600 mt-1">
            {isTe
              ? 'నెలవారీ బరువు, ఎత్తు, MUAC కొలతలు, ఎదుగుదల చార్ట్ మరియు కాన్ఫిగర్ చేసిన హెచ్చరికలు.'
              : 'Weight, height, MUAC progression chart, and configured growth alerts for human review.'}
          </p>
        </div>

        {user.role !== 'admin' && (
          <button
            type="button"
            onClick={() => setShowAddChild((v) => !v)}
            className="min-h-[44px] px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 self-start"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{isTe ? 'కొత్త బిడ్డను జోడించండి' : 'Add Child Record'}</span>
          </button>
        )}
      </div>

      {error && <StatusBanner variant="danger" title="Error" body={error} />}

      {showAddChild && (
        <form onSubmit={handleAddChild} className="bg-white rounded-xl border border-blue-200 p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            {isTe ? 'తల్లి/సంరక్షకుల కింద బిడ్డ వివరాలు' : 'Register Child Under Guardian Record'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {user.role !== 'beneficiary' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {isTe ? 'తల్లి / సంరక్షకులు' : 'Mother / Guardian'}
                </label>
                <select
                  value={motherId}
                  onChange={(e) => setMotherId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
                >
                  {beneficiaries.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name || b.beneficiaryCode}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {isTe ? 'బిడ్డ పేరు' : 'Child Name'}
              </label>
              <input
                type="text"
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.dob')}</label>
              <input
                type="date"
                required
                value={childDob}
                onChange={(e) => setChildDob(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {isTe ? 'లింగం' : 'Sex'}
              </label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as 'female' | 'male' | 'other')}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
              >
                <option value="female">{isTe ? 'ఆడపిల్ల' : 'Female'}</option>
                <option value="male">{isTe ? 'మగపిల్లవాడు' : 'Male'}</option>
                <option value="other">{isTe ? 'ఇతర' : 'Other'}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {isTe ? 'అంగన్‌వాడీ కేంద్రం' : 'Anganwadi Centre'}
              </label>
              <input
                type="text"
                required
                value={anganwadiCentre}
                onChange={(e) => setAnganwadiCentre(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-lg bg-blue-700 text-white text-sm font-semibold"
            >
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setShowAddChild(false)}
              className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 text-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-56 rounded-xl bg-white border border-slate-200 animate-pulse" />
      ) : children.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          {isTe ? 'పిల్లల రికార్డులు ఇంకా నమోదు కాలేదు.' : 'No child growth records found yet.'}
        </div>
      ) : (
        <>
          {/* Child Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {children.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setSelectedChildId(child.id)}
                className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold transition-colors ${
                  selectedChild?.id === child.id
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-blue-400'
                }`}
              >
                {child.name} · {child.anganwadiCentre}
              </button>
            ))}
          </div>

          {selectedChild && (
            <div className="space-y-5">
              {/* Alert Banner if configured flag != normal */}
              {latest && latest.flag !== 'normal' && (
                <StatusBanner
                  variant={latest.flag === 'urgent_review' || latest.flag === 'review_required' ? 'danger' : 'warning'}
                  title={
                    isTe
                      ? `ఎదుగుదల పరిశీలన అలర్ట్ (${latest.flag.replace('_', ' ')})`
                      : `Configured Growth Alert (${latest.flag.replace('_', ' ')})`
                  }
                  body={
                    isTe
                      ? 'తాజా బరువు లేదా MUAC కొలత ఆధారంగా అంగన్‌వాడీ / ANM సమీక్ష సూచించబడింది. ఇది వైద్య నిర్ధారణ కాదు — దయచేసి ఆరోగ్య కార్యకర్తను సంప్రదించండి.'
                      : 'Based on configured prototype rules (weight trend or MUAC threshold), this record is routed to a designated AWW/ANM for human review. This is not a clinical diagnosis.'
                  }
                />
              )}

              {/* Latest Measurements Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">{isTe ? 'తాజా బరువు' : 'Latest Weight'}</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {latest ? `${latest.weightKg.toFixed(1)} kg` : '—'}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">{isTe ? 'తాజా ఎత్తు' : 'Latest Height'}</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {latest ? `${latest.heightCm.toFixed(1)} cm` : '—'}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">MUAC</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {latest?.muacCm ? `${latest.muacCm.toFixed(1)} cm` : '—'}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">{isTe ? 'అలర్ట్ స్థితి' : 'Review Status'}</p>
                  <p className="text-sm font-bold mt-2 inline-flex items-center gap-1.5">
                    {!latest || latest.flag === 'normal' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        <span className="text-emerald-700">{isTe ? 'సాధారణం' : 'Normal'}</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-red-600" aria-hidden="true" />
                        <span className="text-red-700">{latest.flag.replace('_', ' ')}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* Interactive Recharts Growth Progression Chart */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    {selectedChild.name} — {isTe ? 'ఎదుగుదల చార్ట్ (బరువు & ఎత్తు)' : 'Growth Chart (Weight & Height)'}
                  </h2>
                  <span className="text-xs text-slate-500 font-mono">
                    DOB: {selectedChild.dob} · {selectedChild.anganwadiCentre}
                  </span>
                </div>

                {(selectedChild.growthRecords || []).length === 0 ? (
                  <p className="text-sm text-slate-600 py-8 text-center">
                    {isTe ? 'కొలతలు ఇంకా నమోదు కాలేదు.' : 'No growth measurements recorded yet.'}
                  </p>
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedChild.growthRecords}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="measuredOn" tick={{ fontSize: 12 }} />
                        <YAxis yAxisId="left" tick={{ fontSize: 12 }} unit=" kg" />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} unit=" cm" />
                        <Tooltip />
                        <Legend />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="weightKg"
                          name={isTe ? 'బరువు (kg)' : 'Weight (kg)'}
                          stroke="#1d4ed8"
                          strokeWidth={3}
                          dot={{ r: 5 }}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="heightCm"
                          name={isTe ? 'ఎత్తు (cm)' : 'Height (cm)'}
                          stroke="#eab308"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
