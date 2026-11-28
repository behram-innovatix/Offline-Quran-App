import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isTranslationChoice } from '@/content/translations';
import type { AyahRef, TranslationChoice } from '@/content/types';

import { mmkvStateStorage } from './storage';

export type InterfaceLanguage = 'en' | 'ar';

export const ARABIC_FONT_SIZES = { small: 24, medium: 30, large: 38 } as const;
export type ArabicFontSize = keyof typeof ARABIC_FONT_SIZES;

export interface SettingsState {
  translation: TranslationChoice;
  /** null = follow the phone's language */
  interfaceLanguage: InterfaceLanguage | null;
  arabicFontSize: ArabicFontSize;
  lastRead: AyahRef | null;
  setTranslation: (choice: TranslationChoice) => void;
  setInterfaceLanguage: (language: InterfaceLanguage | null) => void;
  setArabicFontSize: (size: ArabicFontSize) => void;
  setLastRead: (ref: AyahRef) => void;
}

type PersistedSettings = Pick<
  SettingsState,
  'translation' | 'interfaceLanguage' | 'arabicFontSize' | 'lastRead'
>;

export const DEFAULT_SETTINGS: PersistedSettings = {
  translation: 'ur',
  interfaceLanguage: null,
  arabicFontSize: 'medium',
  lastRead: null,
};

/** Drops anything invalid from stored data (e.g. after an app update) and keeps the defaults. */
export function sanitizeSettings(stored: unknown): Partial<PersistedSettings> {
  if (typeof stored !== 'object' || stored === null) return {};
  const s = stored as Record<string, unknown>;
  const out: Partial<PersistedSettings> = {};
  if (isTranslationChoice(s.translation)) out.translation = s.translation;
  if (s.interfaceLanguage === 'en' || s.interfaceLanguage === 'ar' || s.interfaceLanguage === null)
    out.interfaceLanguage = s.interfaceLanguage;
  if (typeof s.arabicFontSize === 'string' && s.arabicFontSize in ARABIC_FONT_SIZES)
    out.arabicFontSize = s.arabicFontSize as ArabicFontSize;
  const lr = s.lastRead as Record<string, unknown> | null | undefined;
  if (lr && Number.isInteger(lr.surah) && Number.isInteger(lr.ayah))
    out.lastRead = { surah: lr.surah as number, ayah: lr.ayah as number };
  return out;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setTranslation: (translation) => set({ translation }),
      setInterfaceLanguage: (interfaceLanguage) => set({ interfaceLanguage }),
      setArabicFontSize: (arabicFontSize) => set({ arabicFontSize }),
      setLastRead: (lastRead) => set({ lastRead }),
    }),
    {
      name: 'settings',
      version: 1,
      storage: createJSONStorage(() => mmkvStateStorage),
      partialize: (s): PersistedSettings => ({
        translation: s.translation,
        interfaceLanguage: s.interfaceLanguage,
        arabicFontSize: s.arabicFontSize,
        lastRead: s.lastRead,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);
