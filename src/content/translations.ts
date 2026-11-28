import type { TranslationChoice, TranslationId } from './types';

/** Writing direction of each bundled translation language (from QuranEnc's `direction` field). */
export const TRANSLATION_DIRECTION: Record<TranslationId, 'rtl' | 'ltr'> = {
  en: 'ltr',
  ur: 'rtl',
  hi: 'ltr',
  bn: 'ltr',
};

/** Language names shown in each language's own script (interface labels, not Quran text). */
export const TRANSLATION_NATIVE_NAME: Record<TranslationId, string> = {
  en: 'English',
  ur: 'اردو',
  hi: 'हिन्दी',
  bn: 'বাংলা',
};

export const TRANSLATION_CHOICES: readonly TranslationChoice[] = ['en', 'ur', 'hi', 'bn', 'off'];

export function isTranslationChoice(value: unknown): value is TranslationChoice {
  return typeof value === 'string' && (TRANSLATION_CHOICES as readonly string[]).includes(value);
}
