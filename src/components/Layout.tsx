import React from 'react';
import {
  Baby,
  Bot,
  BookOpen,
  ClipboardList,
  HeartPulse,
  Home,
  Languages,
  LogIn,
  LogOut,
  MessageCircleHeart,
  PhoneCall,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { PageId } from '../types';

interface LayoutProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}

export function Layout({ currentPage, onNavigate, children }: LayoutProps) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const isTe = i18n.language === 'te';

  const toggleLanguage = () => {
    const next = isTe ? 'en' : 'te';
    i18n.changeLanguage(next);
    document.documentElement.lang = next;
  };

  const sidebarItems: Array<{
    id: PageId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
    urgent?: boolean;
  }> = [
    { id: 'home', label: t('nav.home'), icon: Home, visible: true },
    { id: 'dashboard', label: t('nav.dashboard'), icon: UserCheck, visible: user?.role === 'beneficiary' },
    {
      id: 'worker',
      label: t('nav.worker'),
      icon: Users,
      visible: user?.role === 'field_worker' || user?.role === 'supervisor',
    },
    {
      id: 'admin',
      label: t('nav.admin'),
      icon: ShieldCheck,
      visible: user?.role === 'admin' || user?.role === 'supervisor',
    },
    { id: 'women-health', label: t('nav.womenHealth'), icon: HeartPulse, visible: true },
    { id: 'pregnancy', label: t('nav.pregnancy'), icon: ClipboardList, visible: true },
    { id: 'child-growth', label: t('nav.childGrowth'), icon: Baby, visible: true },
    { id: 'schemes', label: t('nav.schemes'), icon: BookOpen, visible: true },
    {
      id: 'chatbot',
      label: t('nav.beneficiaryChatbot'),
      icon: MessageCircleHeart,
      visible: user?.role === 'beneficiary',
    },
    {
      id: 'worker-assistant',
      label: t('nav.workerAssistant'),
      icon: Bot,
      visible:
        user?.role === 'field_worker' &&
        (user.workerType === 'ASHA' || user.workerType === 'ANM'),
    },
    { id: 'emergency', label: t('nav.emergency'), icon: PhoneCall, visible: true, urgent: true },
  ];

  const mobileTabs: Array<{
    id: PageId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    urgent?: boolean;
  }> = [
    { id: 'home', label: t('nav.home'), icon: Home },
    {
      id:
        user?.role === 'field_worker' || user?.role === 'supervisor'
          ? 'worker'
        : user?.role === 'admin'
            ? 'admin'
            : 'pregnancy',
      label:
        user?.role === 'field_worker' || user?.role === 'supervisor'
          ? t('nav.worker')
          : user?.role === 'admin'
            ? t('nav.admin')
            : t('nav.pregnancy'),
      icon:
        user?.role === 'field_worker' || user?.role === 'supervisor'
          ? Users
          : user?.role === 'admin'
            ? ShieldCheck
            : ClipboardList,
    },
    { id: 'schemes', label: t('nav.schemes'), icon: BookOpen },
    ...(user?.role === 'beneficiary'
      ? [{ id: 'chatbot' as const, label: t('nav.beneficiaryChatbot'), icon: MessageCircleHeart }]
      : user?.role === 'field_worker' &&
          (user.workerType === 'ASHA' || user.workerType === 'ANM')
        ? [{ id: 'worker-assistant' as const, label: t('nav.workerAssistant'), icon: Bot }]
        : []),
    { id: 'emergency', label: t('nav.emergency'), icon: PhoneCall, urgent: true },
  ];

  const handleLogout = async () => {
    await logout();
    onNavigate('home');
  };

  return (
    <div className="min-h-screen lg:flex bg-[#f4f7fb] text-slate-900">
      <aside className="hidden lg:flex lg:flex-col w-[260px] shrink-0 h-screen sticky top-0 bg-white border-r border-slate-200/80">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="h-20 px-6 flex items-center gap-3 text-left border-b border-slate-100"
          aria-label="Arogya Sakhi"
        >
          <img
            src="/arogya-sakhi-mark.svg"
            alt=""
            aria-hidden="true"
            className="brand-mark-image"
          />
          <span className="min-w-0">
            <span className="block text-lg font-extrabold tracking-tight text-slate-950 leading-tight">Arogya Sakhi</span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700 mt-1">
              {isTe ? 'ఆరోగ్య సహచరి' : 'Health companion'}
            </span>
          </span>
        </button>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          <p className="px-3 mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            {isTe ? 'సేవలు' : 'Care services'}
          </p>
          {sidebarItems.filter((item) => item.visible).map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`sidebar-link ${active ? 'sidebar-link-active' : ''} ${item.urgent ? 'sidebar-link-urgent' : ''}`}
              >
                <span className={`sidebar-icon ${active ? 'sidebar-icon-active' : ''}`}>
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100">
          {user ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-teal-700 text-white flex items-center justify-center text-sm font-bold">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{user.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user.workerType || user.role.replace('_', ' ')}</p>
                </div>
                <button type="button" onClick={handleLogout} className="icon-button" aria-label={t('nav.logout')}>
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="w-full min-h-[44px] rounded-xl bg-slate-950 hover:bg-teal-800 text-white px-4 inline-flex items-center justify-center gap-2 text-sm font-bold transition-colors"
            >
              <LogIn className="w-4 h-4" />
              {t('nav.login')}
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80">
          <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
            <button type="button" onClick={() => onNavigate('home')} className="lg:hidden flex items-center gap-2 min-h-[44px]" aria-label="Arogya Sakhi">
              <img src="/arogya-sakhi-mark.svg" alt="" aria-hidden="true" className="brand-mark-image brand-mark-image-small" />
              <span className="font-extrabold text-slate-950">Arogya Sakhi</span>
            </button>
            <div className="hidden lg:block">
              <p className="text-sm font-bold text-slate-900">
                {sidebarItems.find((item) => item.id === currentPage)?.label || t('nav.home')}
              </p>
              <p className="text-[11px] text-slate-500">{isTe ? 'మాతా మరియు శిశు ఆరోగ్య సేవ' : 'Maternal & child health services'}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLanguage}
                aria-label="Toggle Telugu and English"
                className="min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Languages className="w-4 h-4 text-teal-700" aria-hidden="true" />
                <span>{isTe ? 'English' : 'తెలుగు'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 sm:px-6 lg:px-8 xl:px-10 py-6 pb-24 lg:pb-10 max-w-[1500px] mx-auto">
          <div className="page-enter">{children}</div>
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (56px height, well under 15% mobile viewport cap) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white border-t border-slate-200 grid grid-cols-5"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = currentPage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 transition-colors ${
                active
                  ? tab.urgent
                    ? 'text-red-600 font-semibold'
                    : 'text-blue-700 font-semibold'
                  : tab.urgent
                    ? 'text-red-600'
                    : 'text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] leading-tight truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
