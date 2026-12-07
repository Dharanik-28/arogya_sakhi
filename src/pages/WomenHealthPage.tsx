import React, { useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { HEALTH_TOPICS, HealthTopicCard } from '../data/healthContent';
import { PageId } from '../types';

interface WomenHealthPageProps {
  onNavigate: (page: PageId) => void;
}

const MODULE_TABS: Array<{
  id: 'all' | HealthTopicCard['module'];
  labelTe: string;
  labelEn: string;
}> = [
  { id: 'all', labelTe: 'అన్నీ (6 మాడ్యూళ్ళు)', labelEn: 'All Topics' },
  { id: 'women_health', labelTe: 'మహిళా ఆరోగ్యం', labelEn: 'Women Health' },
  { id: 'nutrition_anaemia', labelTe: 'పోషకాహారం & రక్తహీనత', labelEn: 'Nutrition & Anaemia' },
  { id: 'menstrual_health', labelTe: 'రుతుక్రమ ఆరోగ్యం', labelEn: 'Menstrual Health' },
  { id: 'adolescent_support', labelTe: 'కిశోర బాలికలు', labelEn: 'Adolescent Support' },
  { id: 'anganwadi_services', labelTe: 'అంగన్‌వాడీ సేవలు', labelEn: 'Anganwadi Services' },
  { id: 'women_safety', labelTe: 'మహిళా భద్రత', labelEn: 'Women Safety' },
];

export function WomenHealthPage({ onNavigate }: WomenHealthPageProps) {
  const { i18n } = useTranslation();
  const isTe = i18n.language === 'te';
  const [activeTab, setActiveTab] = useState<'all' | HealthTopicCard['module']>('all');

  const visibleTopics =
    activeTab === 'all'
      ? HEALTH_TOPICS
      : HEALTH_TOPICS.filter((topic) => topic.module === activeTab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isTe ? 'మహిళా ఆరోగ్యం, పోషకాహారం & అంగన్‌వాడీ సమాచార కేంద్రం' : 'Women Health, Nutrition & Anganwadi Hub'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isTe
              ? 'పోషకాహారం, రక్తహీనత, రుతుక్రమ ఆరోగ్యం, కిశోర బాలికల సహాయం, అంగన్‌వాడీ సేవలు మరియు మహిళా భద్రతా మార్గదర్శకాలు.'
              : 'Bilingual awareness across Women Health, Nutrition & Anaemia, Menstrual Health, Adolescent Support, Anganwadi Services, and Women Safety.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('emergency')}
          className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold inline-flex items-center gap-2 self-start"
        >
          <PhoneCall className="w-4 h-4" aria-hidden="true" />
          <span>{isTe ? 'హెల్ప్‌లైన్లు (108 / 181)' : 'Helplines (108 / 181)'}</span>
        </button>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl">
        {MODULE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'bg-blue-700 text-white'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
          >
            {isTe ? tab.labelTe : tab.labelEn}
          </button>
        ))}
      </div>

      {/* Topic Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleTopics.map((topic) => (
          <article
            key={topic.id}
            className={`bg-white rounded-xl border p-6 space-y-4 ${
              topic.module === 'women_safety' ? 'border-red-200' : 'border-slate-200'
            }`}
          >
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-blue-700">
                {MODULE_TABS.find((t) => t.id === topic.module)?.[isTe ? 'labelTe' : 'labelEn']}
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {isTe ? topic.titleTe : topic.titleEn}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isTe ? topic.summaryTe : topic.summaryEn}
              </p>
            </div>

            <ul className="list-disc pl-5 space-y-2 text-sm text-slate-800 leading-relaxed">
              {(isTe ? topic.pointsTe : topic.pointsEn).map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>

            <div className="pt-3 border-t border-slate-100 text-xs font-medium text-slate-700">
              {isTe ? topic.actionNoteTe : topic.actionNoteEn}
            </div>
          </article>
        ))}
      </div>

      <StatusBanner
        variant="info"
        title={isTe ? 'సమాచారం మాత్రమే' : 'Educational Guidance Notice'}
        body={
          isTe
            ? 'ఈ సమాచారం సాధారణ ఆరోగ్య అవగాహన కోసం మాత్రమే. వైద్య నిర్ధారణ లేదా చికిత్స కోసం ఎల్లప్పుడూ సమీప PHC వైద్యుడు లేదా ANM ను సంప్రదించండి.'
            : 'This awareness hub provides general public health education only. Always consult a qualified PHC doctor or ANM for clinical advice.'
        }
      />
    </div>
  );
}
