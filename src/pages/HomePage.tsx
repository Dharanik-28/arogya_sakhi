import React from 'react';
import {
  ArrowRight,
  Baby,
  Bot,
  BookOpen,
  ClipboardList,
  HeartPulse,
  MessageCircleHeart,
  PhoneCall,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { PageId } from '../types';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isTe = i18n.language === 'te';
  const assistantTile =
    user?.role === 'beneficiary'
      ? {
          id: 'chatbot' as const,
          title: isTe ? 'లబ్ధిదారుల ఆరోగ్య చాట్‌బాట్' : 'Beneficiary Health Chatbot',
          desc: t('home.tiles.chatDesc'),
          icon: MessageCircleHeart,
          tone: 'yellow' as const,
        }
      : user?.role === 'field_worker' &&
          (user.workerType === 'ASHA' || user.workerType === 'ANM')
        ? {
            id: 'worker-assistant' as const,
            title: isTe ? 'ASHA / ANM AI సహాయకురాలు' : 'ASHA / ANM Worker Assistant',
            desc: isTe
              ? 'కేటాయించిన రికార్డులు, ఫాలో-అప్‌లు మరియు ఇంటి సందర్శన సారాంశాలపై సహాయం.'
              : 'Support for assigned records, follow-ups, and home-visit summaries.',
            icon: Bot,
            tone: 'yellow' as const,
          }
        : null;

  const serviceTiles: Array<{
    id: PageId;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: 'blue' | 'yellow' | 'red';
  }> = [
    {
      id: 'pregnancy',
      title: t('home.tiles.pregnancyTitle'),
      desc: t('home.tiles.pregnancyDesc'),
      icon: ClipboardList,
      tone: 'blue',
    },
    {
      id: 'child-growth',
      title: t('home.tiles.childTitle'),
      desc: t('home.tiles.childDesc'),
      icon: Baby,
      tone: 'blue',
    },
    {
      id: 'schemes',
      title: t('home.tiles.schemesTitle'),
      desc: t('home.tiles.schemesDesc'),
      icon: BookOpen,
      tone: 'yellow',
    },
    {
      id: 'women-health',
      title: t('home.tiles.womenTitle'),
      desc: t('home.tiles.womenDesc'),
      icon: HeartPulse,
      tone: 'blue',
    },
    ...(assistantTile ? [assistantTile] : []),
    {
      id: 'emergency',
      title: t('home.tiles.emergencyTitle'),
      desc: t('home.tiles.emergencyDesc'),
      icon: PhoneCall,
      tone: 'red',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Trusted care hero */}
      <section className="relative overflow-hidden rounded-[22px] bg-slate-950 text-white p-6 sm:p-9 lg:p-11">
        <div className="absolute -right-24 -top-32 w-80 h-80 rounded-full bg-teal-500/20 blur-2xl" aria-hidden="true" />
        <div className="absolute right-16 bottom-[-70px] w-52 h-52 rounded-full border border-teal-300/20" aria-hidden="true" />
        <div className="relative grid lg:grid-cols-[minmax(0,1fr)_240px] gap-8 items-end">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-300">
              {t('brand')} · {t('brandSubtitle')}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.08] tracking-tight">
              {t('home.heroTitle')}
            </h1>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
              {t('home.heroDesc')}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('schemes')}
              className="min-h-[48px] px-6 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm sm:text-base inline-flex items-center gap-2 shadow-lg shadow-teal-950/20"
            >
              <span>{t('home.primaryCta')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('emergency')}
              className="min-h-[48px] px-5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-colors"
            >
              <PhoneCall className="w-4 h-4" aria-hidden="true" />
              <span>{t('home.emergencyCta')}</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    user.role === 'field_worker'
                      ? 'worker'
                      : user.role === 'supervisor'
                        ? 'worker'
                        : user.role === 'admin'
                        ? 'admin'
                        : 'dashboard'
                  )
                }
                className="min-h-[48px] px-5 rounded-xl bg-blue-800 hover:bg-blue-700 text-white font-medium text-sm sm:text-base inline-flex items-center gap-2 transition-colors"
              >
                {user.role === 'field_worker' || user.role === 'supervisor' ? (
                  <Users className="w-4 h-4 text-yellow-300" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-yellow-300" aria-hidden="true" />
                )}
                <span>
                  {user.role === 'field_worker' || user.role === 'supervisor'
                    ? t('nav.worker')
                    : user.role === 'admin'
                      ? t('nav.admin')
                      : t('nav.dashboard')}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="min-h-[48px] px-5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 text-white font-medium text-sm sm:text-base transition-colors"
              >
                {t('home.signInPrompt')}
              </button>
            )}
          </div>
        </div>
          <div className="hidden lg:block">
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] backdrop-blur p-5 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-teal-400 text-slate-950 flex items-center justify-center shadow-lg shadow-teal-950/20">
                <HeartPulse className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-bold">
                {isTe ? '24×7 మార్గదర్శకం' : 'Care guidance, anytime'}
              </p>
              <div className="space-y-2 text-xs text-slate-300">
                <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-teal-300" /> {isTe ? 'తెలుగు & ఆంగ్లం' : 'Telugu & English'}</p>
                <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-teal-300" /> {isTe ? 'ధృవీకృత పథకాలు' : 'Verified schemes'}</p>
                <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-teal-300" /> {isTe ? 'అత్యవసర సంపర్కాలు' : 'Emergency contacts'}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Service Tiles Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900">{t('home.tilesTitle')}</h2>
          <span className="text-xs text-slate-500">
            {isTe ? 'అన్ని 14 మాడ్యూళ్ళు అందుబాటులో ఉన్నాయి' : 'All 14 documented modules active'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {serviceTiles.map((tile, index) => {
            const Icon = tile.icon;
            const iconBg =
              tile.tone === 'red'
                ? 'bg-red-50 text-red-700 border-red-200'
                : tile.tone === 'yellow'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-teal-50 text-teal-700 border-teal-200';
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="stagger-item surface-card text-left p-5 flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-teal-700"
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <div className="space-y-3">
                  <div className={`w-11 h-11 rounded-lg border flex items-center justify-center ${iconBg}`}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{tile.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{tile.desc}</p>
                </div>
                <span className="text-sm font-semibold text-blue-700 inline-flex items-center gap-1">
                  <span>{isTe ? 'తెరవండి' : 'Open'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Synthetic Prototype & Responsible-AI Notice */}
      <StatusBanner
        variant="info"
        title={isTe ? 'బాధ్యతాయుత ఆరోగ్య సహాయ సూచన' : 'Responsible Prototype & Clinical Boundary'}
        body={t('home.prototypeNotice')}
      />
    </div>
  );
}
