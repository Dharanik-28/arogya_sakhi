import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import te from './te.json';

i18n.use(initReactI18next).init({
  resources: {
    te: { translation: te },
    en: { translation: en },
  },
  lng: 'te', // Telugu default per Section 23 demonstration scenario
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
