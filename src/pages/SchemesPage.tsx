import React, { useEffect, useState } from 'react';
import { CheckSquare, ExternalLink, Search, Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from '../components/StatusBanner';
import { api } from '../services/api';
import { Scheme } from '../types';

const CATEGORIES = [
  { id: 'all', labelTe: 'అన్నీ', labelEn: 'All' },
  { id: 'maternity', labelTe: 'మాతృత్వ సహాయం', labelEn: 'Maternity' },
  { id: 'nutrition', labelTe: 'పోషకాహారం', labelEn: 'Nutrition' },
  { id: 'delivery', labelTe: 'ఆసుపత్రి ప్రసవం', labelEn: 'Delivery' },
  { id: 'antenatal', labelTe: 'ప్రసవ పూర్వ పరీక్షలు', labelEn: 'Antenatal' },
  { id: 'anaemia', labelTe: 'రక్తహీనత నివారణ', labelEn: 'Anaemia' },
  { id: 'women_safety', labelTe: 'మహిళా భద్రత', labelEn: 'Women Safety' },
];

export function SchemesPage() {
  const { t, i18n } = useTranslation();
  const isTe = i18n.language === 'te';

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .listSchemes(category, query)
      .then((res) => setSchemes(res.schemes))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load schemes.'))
      .finally(() => setLoading(false));
  }, [category, query]);

  const toggleDoc = (key: string) => {
    setCheckedDocs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('home.tiles.schemesTitle')}</h1>
        <p className="text-sm text-slate-600 mt-1">
          {isTe
            ? 'ధృవీకరించబడిన కేంద్ర ప్రభుత్వ పథకాల జాబితా, డాక్యుమెంట్ చెక్‌లిస్ట్ మరియు చివరి ధృవీకరణ తేదీ.'
            : 'Search verified central government schemes, prepare your document checklist, and view official source verification dates.'}
        </p>
      </div>

      <StatusBanner
        variant="info"
        title={isTe ? 'అర్హత నిర్ధారణ సూచన' : 'Official Eligibility Verification Notice'}
        body={
          isTe
            ? 'తుది అర్హత మరియు ప్రస్తుత ప్రయోజన వివరాలను సంబంధిత ప్రభుత్వ శాఖ, అధికారిక పోర్టల్ లేదా మీ అంగన్‌వాడీ/PHC కార్యకర్త వద్ద నిర్ధారించుకోవాలి. ఆంధ్రప్రదేశ్ రాష్ట్ర పథకాలను అధికారిక AP పోర్టల్‌లో తనిఖీ చేసిన తర్వాతే అడ్మిన్ ద్వారా జోడించాలి.'
            : 'Final eligibility and current benefit amounts are determined strictly by the relevant government department. Always verify current terms via the official source link or your local Anganwadi/PHC.'
        }
      />

      {/* Search & Category Filter Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isTe ? 'పథకం పేరు లేదా అంశం ద్వారా వెతకండి (ఉదా. PMMVY, Poshan, JSY)...' : 'Search by scheme name or topic (e.g. PMMVY, Poshan, JSY)...'
            }
            className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                category === cat.id
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {isTe ? cat.labelTe : cat.labelEn}
            </button>
          ))}
        </div>
      </div>

      {error && <StatusBanner variant="danger" title="Error" body={error} />}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : error ? null : schemes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          {query || category !== 'all'
            ? isTe
              ? 'మీ శోధనకు సరిపోలే పథకాలు కనబడలేదు.'
              : 'No verified schemes matched your filters.'
            : isTe
              ? 'ప్రస్తుతం డేటాబేస్‌లో పథకాలు అందుబాటులో లేవు.'
              : 'No scheme records are currently available.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {schemes.map((scheme) => {
            const safeUrl =
              scheme.officialSourceUrl.startsWith('https://') ||
              scheme.officialSourceUrl.startsWith('http://')
                ? scheme.officialSourceUrl
                : '#';

            return (
              <article
                key={scheme.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {scheme.category.replace('_', ' ')} ·{' '}
                    {isTe ? 'ధృవీకరణ తేదీ' : 'Verified'}: {scheme.lastVerifiedOn}
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {isTe ? scheme.nameTe : scheme.nameEn}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isTe ? scheme.nameEn : scheme.nameTe}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {isTe ? scheme.summaryTe : scheme.summaryEn}
                  </p>
                  <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-1">
                    <h3 className="font-bold text-slate-800">
                      {isTe ? 'అర్హత వివరాలు' : 'Eligibility'}
                    </h3>
                    <p>{scheme.eligibilityNotes}</p>
                  </div>

                  {/* Interactive Document Checklist */}
                  <div className="pt-2 space-y-2">
                    <h3 className="text-xs font-bold text-slate-800">
                      {isTe ? 'అవసరమైన డాక్యుమెంట్ చెక్‌లిస్ట్' : 'Document Preparation Checklist'}
                    </h3>
                    <div className="space-y-1.5">
                      {scheme.documentsNeeded.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          {isTe ? 'డాక్యుమెంట్ సమాచారం అందుబాటులో లేదు.' : 'No document information provided.'}
                        </p>
                      ) : scheme.documentsNeeded.map((doc, idx) => {
                        const key = `${scheme.id}-${idx}`;
                        const checked = Boolean(checkedDocs[key]);
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => toggleDoc(key)}
                            className="w-full min-h-[38px] text-left flex items-start gap-2.5 text-sm text-slate-700 hover:text-slate-950"
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                            )}
                            <span className={checked ? 'line-through text-slate-400' : ''}>{doc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">{scheme.verifiedBy}</span>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline min-h-[36px]"
                  >
                    <span>{isTe ? 'అధికారిక పోర్టల్' : 'Official Source'}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
