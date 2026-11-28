import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { InterfaceLanguage } from '@/store/settings-store';

import { ar } from './locales/ar';
import { en } from './locales/en';

/** Interface language from the phone's settings: Arabic if the phone uses Arabic, else English. */
export function deviceLanguage(): InterfaceLanguage {
  return getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
}

export function isRtlLanguage(language: InterfaceLanguage): boolean {
  return language === 'ar';
}

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
