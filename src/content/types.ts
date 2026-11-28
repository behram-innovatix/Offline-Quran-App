/** Rows of the bundled content database (built by pipeline/src/build.ts). */

export interface Surah {
  number: number;
  ayahCount: number;
  firstAyahId: number;
  nameArabic: string;
  nameTransliterated: string;
  nameEnglish: string;
  revelationType: 'Meccan' | 'Medinan';
}

export interface AyahWithTranslation {
  id: number;
  surah: number;
  ayah: number;
  textUthmani: string;
  page: number;
  juz: number;
  sajda: string | null;
  /** null when translations are switched off */
  translation: string | null;
  footnotes: string | null;
}

export interface ContentSource {
  id: string;
  title: string;
  publisher: string;
  version: string;
  url: string;
  licenseName: string;
  licenseUrl: string;
  licenseTerms: string;
  /** Verbatim copyright notice that must accompany the text (Tanzil). */
  notice: string | null;
}

export interface TranslationEdition {
  id: TranslationId;
  title: string;
  translator: string;
  version: string;
}

export const TRANSLATION_IDS = ['en', 'ur', 'hi', 'bn'] as const;
export type TranslationId = (typeof TRANSLATION_IDS)[number];
export type TranslationChoice = TranslationId | 'off';

export interface AyahRef {
  surah: number;
  ayah: number;
}
