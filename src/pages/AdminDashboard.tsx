import React, { useEffect, useState } from 'react';
import { BarChart3, BookOpen, PlusCircle, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { AdminSummary, AuditLog, PageId, Scheme, UserProfile } from '../types';

interface AdminDashboardProps {
  onNavigate: (page: PageId) => void;
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isTe = i18n.language === 'te';

  const [tab, setTab] = useState<'overview' | 'users' | 'schemes' | 'audit'>('overview');
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [creatingSupervisor, setCreatingSupervisor] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showAddSupervisor, setShowAddSupervisor] = useState(false);
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorUsername, setSupervisorUsername] = useState('');
  const [supervisorEmail, setSupervisorEmail] = useState('');
  const [supervisorPhone, setSupervisorPhone] = useState('');
  const [supervisorPassword, setSupervisorPassword] = useState('');
  const [supervisorArea, setSupervisorArea] = useState('');

  // Add verified scheme form (Admin only)
  const [showAddScheme, setShowAddScheme] = useState(false);
  const [schemeNameEn, setSchemeNameEn] = useState('');
  const [schemeNameTe, setSchemeNameTe] = useState('');
  const [schemeCat, setSchemeCat] = useState<Scheme['category']>('nutrition');
  const [schemeSummaryEn, setSchemeSummaryEn] = useState('');
  const [schemeSummaryTe, setSchemeSummaryTe] = useState('');
  const [schemeEligibility, setSchemeEligibility] = useState('');
  const [schemeDocs, setSchemeDocs] = useState('MCP Card, Identity Proof');
  const [schemeUrl, setSchemeUrl] = useState('https://wcd.gov.in/');
  const [schemeVerifiedOn, setSchemeVerifiedOn] = useState(new Date().toISOString().slice(0, 10));

  const loadAdminData = async () => {
    if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [sumRes, usrRes, schRes, audRes] = await Promise.all([
        api.getAdminSummary(),
        user.role === 'admin' ? api.listAdminUsers(userSearch) : api.listSupervisorWorkers(userSearch),
        api.listSchemes(),
        user.role === 'admin' ? api.listAuditLogs() : Promise.resolve({ auditLogs: [] }),
      ]);
      setSummary(sumRes);
      setUsers(usrRes.users);
      setSchemes(schRes.schemes);
      setAuditLogs(audRes.auditLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load administrative dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setCreatingSupervisor(true);
    try {
      const response = await api.createSupervisor({
        fullName: supervisorName,
        username: supervisorUsername,
        email: supervisorEmail || undefined,
        phone: supervisorPhone,
        password: supervisorPassword,
        areaCode: supervisorArea,
      });
      setFeedback(response.message);
      setSupervisorName('');
      setSupervisorUsername('');
      setSupervisorEmail('');
      setSupervisorPhone('');
      setSupervisorPassword('');
      setSupervisorArea('');
      setShowAddSupervisor(false);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create Supervisor account.');
    } finally {
      setCreatingSupervisor(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [user, userSearch]);

  useEffect(() => {
    if (user?.role === 'supervisor' && tab === 'audit') setTab('overview');
  }, [user, tab]);

  if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
    return (
      <StatusBanner
        variant="info"
        title={isTe ? 'అడ్మిన్ & కమ్యూనిటీ ఆరోగ్య డాష్‌బోర్డ్' : 'Admin & Community Health Dashboard'}
        body={
          isTe
            ? 'ఈ డాష్‌బోర్డ్ అడ్మిన్ మరియు సూపర్‌వైజర్లకు మాత్రమే అందుబాటులో ఉంది. డెమో అడ్మిన్ (admin@arogyasakhi.demo) తో లాగిన్ చేయండి.'
            : 'This dashboard is available to Admins and Supervisors. Sign in with an authorised account to continue.'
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

  const handleToggleUserStatus = async (target: UserProfile) => {
    setError(null);
    setFeedback(null);
    try {
      const nextStatus = target.status === 'active' ? 'inactive' : 'active';
      await api.updateUserStatus(target.id, nextStatus);
      setFeedback(`Updated ${target.fullName} status to ${nextStatus} (audit logged).`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account status.');
    }
  };

  const handleCreateScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createScheme({
        nameEn: schemeNameEn,
        nameTe: schemeNameTe,
        category: schemeCat,
        summaryEn: schemeSummaryEn,
        summaryTe: schemeSummaryTe,
        eligibilityNotes: schemeEligibility,
        documentsNeeded: schemeDocs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        officialSourceUrl: schemeUrl,
        lastVerifiedOn: schemeVerifiedOn,
        verifiedBy: user.fullName,
      });
      setShowAddScheme(false);
      setSchemeNameEn('');
      setSchemeNameTe('');
      setSchemeSummaryEn('');
      setSchemeSummaryTe('');
      setSchemeEligibility('');
      setFeedback('Verified scheme added and audit logged.');
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add scheme.');
    }
  };

  const handleDeleteScheme = async (id: string) => {
    try {
      await api.deleteScheme(id);
      setFeedback('Scheme removed and audit logged.');
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete scheme.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isTe ? 'అడ్మిన్ & కమ్యూనిటీ ఆరోగ్య డాష్‌బోర్డ్' : 'Admin & Community Health Dashboard'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {summary?.scope || user.areaCode} ·{' '}
            {isTe
              ? 'గుర్తింపు వివరాలు లేని సమిష్టి గణాంకాలు (Anonymised Aggregates)'
              : user.role === 'admin'
                ? 'Anonymised area counts, user governance, verified schemes, and audit trail'
                : 'Anonymised area counts, assigned worker oversight, and verified schemes'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl self-start">
          {[
            { id: 'overview', label: isTe ? 'సమిష్టి గణాంకాలు' : 'Aggregates', icon: BarChart3 },
            { id: 'users', label: isTe ? 'వినియోగదారులు' : 'Users', icon: Users },
            { id: 'schemes', label: isTe ? 'పథకాలు' : 'Schemes', icon: BookOpen },
            ...(user.role === 'admin'
              ? [{ id: 'audit' as const, label: isTe ? 'ఆడిట్ లాగ్' : 'Audit Logs', icon: ShieldCheck }]
              : []),
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  tab === item.id ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && <StatusBanner variant="danger" title="Error" body={error} />}
      {feedback && <StatusBanner variant="info" title={isTe ? 'అప్‌డేట్' : 'Updated'} body={feedback} />}

      {loading ? (
        <div className="h-56 rounded-xl bg-white border border-slate-200 animate-pulse" />
      ) : (
        <>
          {/* TAB 1: Community Health Aggregated Overview (Zero Beneficiary PII) */}
          {tab === 'overview' && summary && (
            <div className="space-y-6">
              <StatusBanner
                variant="info"
                title={isTe ? 'గోప్యత రక్షణ' : 'Privacy-Preserving Aggregates'}
                body={summary.privacyNotice}
              />

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: isTe ? 'మొత్తం లబ్ధిదారులు' : 'Total Beneficiaries', value: summary.counts.totalBeneficiaries, tone: 'text-slate-900' },
                  { label: isTe ? 'యాక్టివ్ గర్భధారణలు' : 'Active Pregnancies', value: summary.counts.activePregnancies, tone: 'text-blue-700' },
                  { label: isTe ? 'మిస్ అయిన ANC పరీక్షలు' : 'Overdue ANC Visits', value: summary.counts.overdueAncVisits, tone: 'text-red-700' },
                  { label: isTe ? 'యాక్టివ్ రిస్క్ ఫ్లాగ్‌లు' : 'Active Risk Flags', value: summary.counts.activePregnancyRiskFlags, tone: 'text-red-700' },
                  { label: isTe ? 'నమోదైన పిల్లలు' : 'Tracked Children', value: summary.counts.trackedChildren, tone: 'text-slate-900' },
                  { label: isTe ? 'ఎదుగుదల అలర్ట్‌లు' : 'Child Growth Alerts', value: summary.counts.childGrowthAlerts, tone: 'text-red-700' },
                  { label: isTe ? 'పెండింగ్ రిఫరల్స్' : 'Open Referrals', value: summary.counts.openReferrals, tone: 'text-amber-700' },
                  { label: isTe ? 'ధృవీకరించబడిన పథకాలు' : 'Verified Schemes', value: summary.counts.verifiedSchemes, tone: 'text-blue-700' },
                ].map((kpi, idx) => (
                  <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">{kpi.label}</p>
                    <p className={`text-3xl font-bold font-mono tabular-nums mt-1 ${kpi.tone}`}>
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <h2 className="text-base font-bold text-slate-900">
                    {isTe ? 'విభాగం వారీగా లబ్ధిదారులు' : 'Beneficiaries by Category (Anonymised)'}
                  </h2>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary.categoryBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <h2 className="text-base font-bold text-slate-900">
                    {isTe ? 'మండలం వారీగా కవరేజ్' : 'Coverage by Mandal (Anonymised)'}
                  </h2>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary.mandalBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="mandal" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#eab308" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: User Administration */}
          {tab === 'users' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900">
                  {isTe ? 'వినియోగదారులు & పాత్ర నిర్వహణ' : 'Application Users & Role Scope'}
                </h2>
                <div className="flex flex-col sm:flex-row gap-2">
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => setShowAddSupervisor((shown) => !shown)}
                      className="min-h-[40px] px-3.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <PlusCircle className="w-4 h-4" aria-hidden="true" />
                      Add Supervisor
                    </button>
                  )}
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder={t('common.search')}
                    className="min-h-[40px] px-3 rounded-lg border border-slate-300 text-sm w-full sm:w-64"
                  />
                </div>
              </div>
              {showAddSupervisor && user.role === 'admin' && (
                <form onSubmit={handleCreateSupervisor} className="p-4 border-b border-slate-200 bg-blue-50/50 space-y-4">
                  <h3 className="font-semibold text-slate-900">Create Supervisor account</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="text-sm font-medium text-slate-700">
                      Full Name
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        autoComplete="name"
                        value={supervisorName}
                        onChange={(e) => setSupervisorName(e.target.value)}
                        className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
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
                        value={supervisorPhone}
                        onChange={(e) => setSupervisorPhone(e.target.value)}
                        className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      Email (optional)
                      <input
                        type="email"
                        autoComplete="email"
                        value={supervisorEmail}
                        onChange={(e) => setSupervisorEmail(e.target.value)}
                        className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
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
                        value={supervisorUsername}
                        onChange={(e) => setSupervisorUsername(e.target.value)}
                        className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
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
                        value={supervisorPassword}
                        onChange={(e) => setSupervisorPassword(e.target.value)}
                        className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      Assigned Area / District / Mandal
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={40}
                        value={supervisorArea}
                        onChange={(e) => setSupervisorArea(e.target.value)}
                        className="mt-1 w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                    <p className="text-sm text-slate-600 self-center">Role: Supervisor</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={creatingSupervisor}
                      className="min-h-[42px] px-4 rounded-lg bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
                    >
                      {creatingSupervisor ? 'Creating…' : 'Create Supervisor'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddSupervisor(false)}
                      className="min-h-[42px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium"
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                </form>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs">
                    <tr>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'పేరు' : 'Name'}</th>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'పాత్ర' : 'Role'}</th>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'ప్రాంతం' : 'Area'}</th>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'స్థితి' : 'Status'}</th>
                      {user.role === 'admin' && (
                        <th className="py-3 px-4 font-semibold text-right">{isTe ? 'చర్య' : 'Action'}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{u.fullName}</p>
                          <p className="text-xs font-mono text-slate-500">
                            {u.username ? `${u.username} · ` : ''}{u.email || u.phone}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {u.role} {u.workerType ? `(${u.workerType})` : ''}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">{u.areaCode || '—'}</td>
                        <td className="py-3 px-4 font-semibold">
                          <span className={u.status === 'active' ? 'text-emerald-700' : 'text-red-700'}>
                            {u.status}
                          </span>
                        </td>
                        {user.role === 'admin' && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              disabled={u.id === user.id}
                              className="min-h-[36px] px-3 rounded-lg border border-slate-300 hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold text-slate-800"
                            >
                              {u.status === 'active'
                                ? isTe
                                  ? 'నిష్క్రియం చేయి'
                                  : 'Deactivate'
                                : isTe
                                  ? 'సక్రియం చేయి'
                                  : 'Activate'}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Verified Scheme Management (Admin CRUD) */}
          {tab === 'schemes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {isTe ? 'ధృవీకరించబడిన పథకాల నిర్వహణ' : 'Verified Scheme Register Management'}
                </h2>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => setShowAddScheme((v) => !v)}
                    className="min-h-[42px] px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-semibold text-sm inline-flex items-center gap-1.5"
                  >
                    <PlusCircle className="w-4 h-4" aria-hidden="true" />
                    <span>{isTe ? 'కొత్త పథకం జోడించు' : 'Add Verified Scheme'}</span>
                  </button>
                )}
              </div>

              {showAddScheme && user.role === 'admin' && (
                <form onSubmit={handleCreateScheme} className="bg-white rounded-xl border border-blue-200 p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Scheme Name (English)"
                      value={schemeNameEn}
                      onChange={(e) => setSchemeNameEn(e.target.value)}
                      className="min-h-[44px] px-3 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="పథకం పేరు (తెలుగు)"
                      value={schemeNameTe}
                      onChange={(e) => setSchemeNameTe(e.target.value)}
                      className="min-h-[44px] px-3 rounded-lg border border-slate-300 text-sm"
                    />
                    <select
                      value={schemeCat}
                      onChange={(e) => setSchemeCat(e.target.value as Scheme['category'])}
                      className="min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm"
                    >
                      <option value="maternity">Maternity</option>
                      <option value="nutrition">Nutrition</option>
                      <option value="delivery">Delivery</option>
                      <option value="antenatal">Antenatal</option>
                      <option value="anaemia">Anaemia</option>
                      <option value="women_safety">Women Safety</option>
                    </select>
                    <input
                      type="date"
                      required
                      value={schemeVerifiedOn}
                      onChange={(e) => setSchemeVerifiedOn(e.target.value)}
                      className="min-h-[44px] px-3 rounded-lg border border-slate-300 text-sm"
                    />
                    <textarea
                      required
                      placeholder="Verified Summary (English)"
                      value={schemeSummaryEn}
                      onChange={(e) => setSchemeSummaryEn(e.target.value)}
                      className="p-3 rounded-lg border border-slate-300 text-sm"
                    />
                    <textarea
                      required
                      placeholder="ధృవీకరించబడిన సారాంశం (తెలుగు)"
                      value={schemeSummaryTe}
                      onChange={(e) => setSchemeSummaryTe(e.target.value)}
                      className="p-3 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Eligibility verification note"
                      value={schemeEligibility}
                      onChange={(e) => setSchemeEligibility(e.target.value)}
                      className="min-h-[44px] px-3 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="url"
                      required
                      placeholder="Official government source URL (https://...)"
                      value={schemeUrl}
                      onChange={(e) => setSchemeUrl(e.target.value)}
                      className="min-h-[44px] px-3 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Documents needed (comma-separated)"
                      value={schemeDocs}
                      onChange={(e) => setSchemeDocs(e.target.value)}
                      className="sm:col-span-2 min-h-[44px] px-3 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button type="submit" className="min-h-[44px] px-5 rounded-lg bg-blue-700 text-white text-sm font-semibold">
                      {t('common.save')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddScheme(false)}
                      className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 text-sm"
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200">
                {schemes.map((s) => (
                  <div key={s.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-900">{isTe ? s.nameTe : s.nameEn}</p>
                      <p className="text-xs font-mono text-slate-500">
                        {s.category} · Verified {s.lastVerifiedOn} · {s.officialSourceUrl}
                      </p>
                    </div>
                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteScheme(s.id)}
                        aria-label={`Delete ${s.nameEn}`}
                        className="min-h-[40px] min-w-[40px] rounded-lg border border-red-200 text-red-700 hover:bg-red-50 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Audit Log Viewer */}
          {tab === 'audit' && user.role === 'admin' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200">
                <h2 className="text-base font-bold text-slate-900">
                  {isTe ? 'సున్నిత రికార్డ్ ఆడిట్ లాగ్ (Audit Logs)' : 'Sensitive Record Access & Mutation Audit Logs'}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs">
                    <tr>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'సమయం' : 'Timestamp'}</th>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'వ్యక్తి' : 'Actor'}</th>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'చర్య' : 'Action'}</th>
                      <th className="py-3 px-4 font-semibold">{isTe ? 'టేబుల్' : 'Table'}</th>
                      <th className="py-3 px-4 font-semibold">Record ID / Code</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 whitespace-nowrap">{log.loggedAt.replace('T', ' ').slice(0, 19)}</td>
                        <td className="py-2.5 px-4 font-sans text-slate-800">
                          {log.actorName} ({log.actorRole})
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-blue-800">{log.action}</td>
                        <td className="py-2.5 px-4">{log.tableName}</td>
                        <td className="py-2.5 px-4 text-slate-500">
                          {log.recordCode ?? (log.recordId ? log.recordId.slice(0, 8) : '—')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
