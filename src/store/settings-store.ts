import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isTranslationChoice } from '@/content/translations';
import type { AyahRef, TranslationChoice } from '@/content/types';

import { mmkvStateStorage } from './storage';

export type InterfaceLanguage = 'en' | 'ar';

export const ARABIC_FONT_SIZES = { small: 24, medium: 30, large: 38 } as const;
export type ArabicFontSize = keyof typeof ARABIC_FONT_SIZES;

export const HIJRI_ADJUSTMENTS = [-2, -1, 0, 1, 2] as const;
export type HijriAdjust = (typeof HIJRI_ADJUSTMENTS)[number];

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

/** One entry per surah: where the reader stopped, most recent first. */
export interface HistoryEntry {
  surah: number;
  ayah: number;
  at: number;
}
export const HISTORY_LIMIT = 30;

/** Moves the surah to the front with its latest ayah; keeps one entry per surah. */
export function pushHistory(
  history: readonly HistoryEntry[],
  ref: AyahRef,
  at: number,
): HistoryEntry[] {
  const rest = history.filter((h) => h.surah !== ref.surah);
  return [{ surah: ref.surah, ayah: ref.ayah, at }, ...rest].slice(0, HISTORY_LIMIT);
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface SettingsState {
  /** Light/dark appearance; 'system' follows the phone. */
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  readingHistory: HistoryEntry[];
  clearHistory: () => void;
  translation: TranslationChoice;
  /** null = follow the phone's language */
  interfaceLanguage: InterfaceLanguage | null;
  arabicFontSize: ArabicFontSize;
  lastRead: AyahRef | null;
  reciterId: string;
  playbackRate: PlaybackRate;
  /** Days added to the calculated Hijri date (-2..+2), for local moon sighting. */
  hijriAdjust: HijriAdjust;
  setTranslation: (choice: TranslationChoice) => void;
  setInterfaceLanguage: (language: InterfaceLanguage | null) => void;
  setArabicFontSize: (size: ArabicFontSize) => void;
  setLastRead: (ref: AyahRef) => void;
  setReciterId: (id: string) => void;
  setPlaybackRate: (rate: PlaybackRate) => void;
  setHijriAdjust: (days: HijriAdjust) => void;
}

type PersistedSettings = Pick<
  SettingsState,
  | 'translation'
  | 'interfaceLanguage'
  | 'arabicFontSize'
  | 'lastRead'
  | 'reciterId'
  | 'playbackRate'
  | 'hijriAdjust'
  | 'readingHistory'
  | 'themeMode'
>;

export const DEFAULT_SETTINGS: PersistedSettings = {
  translation: 'ur',
  interfaceLanguage: null,
  arabicFontSize: 'medium',
  lastRead: null,
  reciterId: 'hudhaifi',
  playbackRate: 1,
  hijriAdjust: 0,
  readingHistory: [],
  themeMode: 'system',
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
  if (typeof s.reciterId === 'string' && s.reciterId.length > 0) out.reciterId = s.reciterId;
  if ((PLAYBACK_RATES as readonly unknown[]).includes(s.playbackRate))
    out.playbackRate = s.playbackRate as PlaybackRate;
  if ((HIJRI_ADJUSTMENTS as readonly unknown[]).includes(s.hijriAdjust))
    out.hijriAdjust = s.hijriAdjust as HijriAdjust;
  if (s.themeMode === 'system' || s.themeMode === 'light' || s.themeMode === 'dark')
    out.themeMode = s.themeMode;
  if (Array.isArray(s.readingHistory)) {
    out.readingHistory = (s.readingHistory as unknown[])
      .filter(
        (h): h is HistoryEntry =>
          typeof h === 'object' &&
          h !== null &&
          Number.isInteger((h as HistoryEntry).surah) &&
          Number.isInteger((h as HistoryEntry).ayah) &&
          typeof (h as HistoryEntry).at === 'number',
      )
      .slice(0, HISTORY_LIMIT);
  }
  return out;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setTranslation: (translation) => set({ translation }),
      setInterfaceLanguage: (interfaceLanguage) => set({ interfaceLanguage }),
      setArabicFontSize: (arabicFontSize) => set({ arabicFontSize }),
      setLastRead: (lastRead) =>
        set((s) => ({
          lastRead,
          readingHistory: pushHistory(s.readingHistory, lastRead, Date.now()),
        })),
      clearHistory: () => set({ readingHistory: [] }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setReciterId: (reciterId) => set({ reciterId }),
      setPlaybackRate: (playbackRate) => set({ playbackRate }),
      setHijriAdjust: (hijriAdjust) => set({ hijriAdjust }),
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
        reciterId: s.reciterId,
        playbackRate: s.playbackRate,
        hijriAdjust: s.hijriAdjust,
        readingHistory: s.readingHistory,
        themeMode: s.themeMode,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);
