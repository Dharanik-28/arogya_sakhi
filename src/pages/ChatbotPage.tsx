import React from 'react';
import { StatusBanner } from '../components/StatusBanner';
import { AiChatPanel, ChatPrompt } from '../components/AiChatPanel';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { PageId } from '../types';
import { useTranslation } from 'react-i18next';

interface ChatbotPageProps {
  onNavigate: (page: PageId) => void;
}

const BENEFICIARY_PROMPTS: ChatPrompt[] = [
  {
    en: 'What food should I eat during pregnancy?',
    te: 'గర్భధారణ సమయంలో నేను ఎలాంటి ఆహారం తినాలి?',
  },
  {
    en: 'When should I attend my next ANC checkup?',
    te: 'నా తదుపరి ANC పరీక్షకు ఎప్పుడు వెళ్లాలి?',
  },
  {
    en: 'Why is iron and folic acid important?',
    te: 'ఐరన్ మరియు ఫోలిక్ యాసిడ్ ఎందుకు ముఖ్యమైనవి?',
  },
  {
    en: "When is my baby's next vaccination?",
    te: 'నా బిడ్డకు తదుపరి టీకా ఎప్పుడు వేయించాలి?',
  },
  {
    en: 'What should I do if I experience warning symptoms?',
    te: 'హెచ్చరిక లక్షణాలు ఉంటే నేను ఏమి చేయాలి?',
  },
];

export function ChatbotPage({ onNavigate }: ChatbotPageProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isTe = i18n.language === 'te';

  if (!user || user.role !== 'beneficiary') {
    return (
      <StatusBanner
        variant="info"
        title={isTe ? 'లబ్ధిదారుల చాట్‌బాట్' : 'Beneficiary Chatbot'}
        body={isTe ? 'ఈ చాట్‌బాట్ లబ్ధిదారుల కోసం మాత్రమే.' : 'This chatbot is available to signed-in beneficiaries only.'}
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

  return (
    <AiChatPanel
      title={isTe ? 'మీ ఆరోగ్య సమాచార చాట్‌బాట్' : 'Your Maternal & Child Health Chatbot'}
      description={
        isTe
          ? 'గర్భధారణ, ANC, పోషకాహారం, టీకాలు మరియు మీ యాప్ రిమైండర్ల గురించి తెలుగులో లేదా ఆంగ్లంలో అడగండి.'
          : 'Ask in Telugu or English about pregnancy, ANC, nutrition, vaccination guidance, and reminders available in your account.'
      }
      disclaimerTitle={isTe ? 'సమాచారం మాత్రమే — వైద్య నిర్ధారణ కాదు' : 'Information only — not a medical diagnosis'}
      disclaimer={
        isTe
          ? 'ఇది వ్యాధి నిర్ధారణ చేయదు లేదా మందులు సూచించదు. సూచించిన మందులను మార్చవద్దు. అత్యవసర లక్షణాలు ఉంటే వెంటనే వైద్య సహాయం పొందండి. వ్యక్తిగత సమాధానాల కోసం మీ లింక్ చేసిన రికార్డులనే ఉపయోగిస్తుంది.'
          : 'This chatbot never diagnoses or prescribes. Do not change prescribed medicines. Seek immediate medical care for emergency symptoms. Personal answers use only records linked to your signed-in account.'
      }
      welcomeMessage={
        isTe
          ? 'నమస్కారం! గర్భధారణ సంరక్షణ, ANC పరీక్షలు, పోషకాహారం, మీ యాప్‌లోని రిమైండర్లు మరియు పథకాల గురించి అడగండి. మీ వ్యక్తిగత వివరాలను సందేశంలో టైప్ చేయవద్దు.'
          : 'Namaskaram! Ask about pregnancy care, ANC visits, nutrition, reminders in your app, and listed schemes. Please do not type personal identifiers into chat.'
      }
      suggestedPrompts={BENEFICIARY_PROMPTS}
      onSend={(message, language) => api.sendBeneficiaryChatMessage(message, language)}
      onNavigate={onNavigate}
    />
  );
}
