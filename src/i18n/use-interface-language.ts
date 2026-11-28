import { useEffect } from 'react';

import { useSettings, type InterfaceLanguage } from '@/store/settings-store';

import i18n, { deviceLanguage, isRtlLanguage } from './index';

/**
 * The interface language in use (the user's choice, or the phone's language),
 * kept in sync with i18next. Returns the language and whether it is right-to-left.
 */
export function useInterfaceLanguage(): { language: InterfaceLanguage; rtl: boolean } {
  const chosen = useSettings((s) => s.interfaceLanguage);
  const language = chosen ?? deviceLanguage();

  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
  }, [language]);

  return { language, rtl: isRtlLanguage(language) };
}
