import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { PageId } from '../types';

interface AuthPageProps {
  onNavigate: (page: PageId) => void;
}

const DEMO_ACCOUNTS = [
  { labelTe: 'డెమో తల్లి A (లబ్ధిదారు)', labelEn: 'Demo Mother A (Beneficiary)', email: 'mothera@arogyasakhi.demo', role: 'beneficiary' },
  { labelTe: 'డెమో ASHA 1 (కార్యకర్త)', labelEn: 'Demo ASHA 1 (Field Worker)', email: 'asha1@arogyasakhi.demo', role: 'field_worker' },
  { labelTe: 'డెమో సూపర్‌వైజర్ CDPO', labelEn: 'Demo Supervisor CDPO 1', email: 'supervisor@arogyasakhi.demo', role: 'supervisor' },
  { labelTe: 'డెమో అడ్మిన్', labelEn: 'Demo Admin User', email: 'admin@arogyasakhi.demo', role: 'admin' },
];

export function AuthPage({ onNavigate }: AuthPageProps) {
  const { t, i18n } = useTranslation();
  const { login, register, loading } = useAuth();
  const isTe = i18n.language === 'te';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);
  const [consentDeclined, setConsentDeclined] = useState(false);

  // Login form state
  const [identifier, setIdentifier] = useState('asha1@arogyasakhi.demo');
  const [password, setPassword] = useState('ArogyaDemo@2026');

  // Register form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [areaCode, setAreaCode] = useState('AP-ASR-01');
  const [dob, setDob] = useState('1999-06-15');
  const [category, setCategory] = useState<
    'pregnant_woman' | 'lactating_mother' | 'adolescent_girl' | 'woman' | 'parent_guardian'
  >('pregnant_woman');
  const [village, setVillage] = useState('Paderu Demo Hamlet');
  const [mandal, setMandal] = useState('Paderu');
  const [habitationType, setHabitationType] = useState<'rural' | 'tribal' | 'semi_urban'>('tribal');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const routeByRole = (userRole: string) => {
    if (userRole === 'field_worker') onNavigate('worker');
    else if (userRole === 'supervisor') onNavigate('worker');
    else if (userRole === 'admin') onNavigate('admin');
    else onNavigate('dashboard');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await login(identifier, password);
      routeByRole(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConsentDeclined(false);

    if (!consentAccepted) {
      setError(
        isTe
          ? 'లబ్ధిదారుని నమోదు కోసం స్పష్టమైన సమ్మతి (Consent) తప్పనిసరి.'
          : 'Explicit informed consent is required before creating a beneficiary record.'
      );
      return;
    }

    try {
      const user = await register({
        fullName,
        email: email || undefined,
        phone: phone || undefined,
        password: regPassword,
        role: 'beneficiary',
        areaCode,
        language: isTe ? 'te' : 'en',
        consentAccepted: true,
        consentPurpose:
          'Health awareness, visit reminders, and authorised field worker follow-up support',
        dob,
        category,
        village,
        mandal,
        habitationType,
      });
      routeByRole(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {mode === 'login' ? t('auth.loginTab') : t('auth.registerTab')}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isTe
                ? 'సురక్షిత పాత్ర ఆధారిత ప్రవేశం (JWT + bcrypt)'
                : 'Secure role-based access with explicit informed consent'}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-slate-100 self-start">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[40px] px-4 rounded-md text-sm font-semibold transition-colors ${
                mode === 'login' ? 'bg-blue-700 text-white' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {t('auth.loginTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[40px] px-4 rounded-md text-sm font-semibold transition-colors ${
                mode === 'register' ? 'bg-blue-700 text-white' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {t('auth.registerTab')}
            </button>
          </div>
        </div>

        {error && (
          <StatusBanner
            variant="danger"
            title={isTe ? 'దయచేసి వివరాలను తనిఖీ చేయండి' : 'Action Needed'}
            body={error}
          />
        )}

        {consentDeclined && (
          <StatusBanner
            variant="warning"
            title={t('auth.consentDecline')}
            body={t('auth.consentDeclinedMsg')}
          />
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5" htmlFor="login-id">
                {t('auth.identifier')}
              </label>
              <input
                id="login-id"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5" htmlFor="login-pass">
                {t('auth.password')}
              </label>
              <input
                id="login-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-slate-950 font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? t('common.loading') : t('auth.loginTab')}</span>
            </button>

            {/* Quick Synthetic Demo Account Selector */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-800">{t('auth.demoAccountsTitle')}</h2>
                <span className="text-xs font-mono text-slate-500">{t('auth.demoPasswordNote')}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => {
                      setIdentifier(acct.email);
                      setPassword('ArogyaDemo@2026');
                    }}
                    className="min-h-[44px] px-3.5 py-2 text-left rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-colors"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {isTe ? acct.labelTe : acct.labelEn}
                    </p>
                    <p className="text-xs font-mono text-slate-500">{acct.email}</p>
                  </button>
                ))}
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.fullName')}</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.email')}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.phone')}</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1">
                  {t('auth.password')} (min 8)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.areaCode')}</label>
                <input
                  type="text"
                  required
                  value={areaCode}
                  onChange={(e) => setAreaCode(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 font-mono"
                />
              </div>
            </div>

            <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.dob')}</label>
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.category')}</label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(
                          e.target.value as
                            | 'pregnant_woman'
                            | 'lactating_mother'
                            | 'adolescent_girl'
                            | 'woman'
                            | 'parent_guardian'
                        )
                      }
                      className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="pregnant_woman">{isTe ? 'గర్భిణీ స్త్రీ' : 'Pregnant Woman'}</option>
                      <option value="lactating_mother">{isTe ? 'బాలింత' : 'Lactating Mother'}</option>
                      <option value="adolescent_girl">{isTe ? 'కిశోర బాలిక' : 'Adolescent Girl'}</option>
                      <option value="woman">{isTe ? 'మహిళ' : 'Woman'}</option>
                      <option value="parent_guardian">{isTe ? 'తల్లిదండ్రులు / సంరక్షకులు' : 'Parent / Guardian'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.village')}</label>
                    <input
                      type="text"
                      required
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.mandal')}</label>
                    <input
                      type="text"
                      required
                      value={mandal}
                      onChange={(e) => setMandal(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1">{t('auth.habitation')}</label>
                    <select
                      value={habitationType}
                      onChange={(e) =>
                        setHabitationType(e.target.value as 'rural' | 'tribal' | 'semi_urban')
                      }
                      className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="rural">{isTe ? 'గ్రామీణ' : 'Rural'}</option>
                      <option value="tribal">{isTe ? 'గిరిజన' : 'Tribal / Agency'}</option>
                      <option value="semi_urban">{isTe ? 'అర్ధ-పట్టణ' : 'Semi-Urban'}</option>
                    </select>
                  </div>
                </div>

                {/* Explicit Informed Consent Screen (Workflow A) */}
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">{t('auth.consentHeading')}</h2>
                      <p className="text-sm text-slate-700 mt-1 leading-relaxed">{t('auth.consentBody')}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-sm font-semibold text-slate-900">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={(e) => {
                          setConsentAccepted(e.target.checked);
                          if (e.target.checked) setConsentDeclined(false);
                        }}
                        className="w-5 h-5 accent-blue-700"
                      />
                      <span>{t('auth.consentAccept')}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setConsentAccepted(false);
                        setConsentDeclined(true);
                      }}
                      className="min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      {t('auth.consentDecline')}
                    </button>
                  </div>
                </div>
            </>

            <button
              type="submit"
              disabled={loading || !consentAccepted}
              className="w-full min-h-[48px] rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-slate-950 font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? t('common.loading') : t('auth.registerTab')}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
