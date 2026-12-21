import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import fr from './locales/fr.json';

// French is the reference language and the only enabled one (ADR 0004).
export const defaultLocale = 'fr';

export const resources = {
  fr: { translation: fr },
} as const;

const i18n = createInstance();

i18n.use(initReactI18next).init({
  lng: defaultLocale,
  fallbackLng: defaultLocale,
  supportedLngs: [defaultLocale],
  resources,
  initAsync: false,
  interpolation: {
    // React escapes the values.
    escapeValue: false,
  },
});

export default i18n;
