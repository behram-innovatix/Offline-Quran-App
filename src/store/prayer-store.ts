import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  DAILY_PRAYERS,
  defaultPreferencesForRegion,
  isCalculationMethod,
  type AsrMadhab,
  type CalculationMethodKey,
  type DailyPrayer,
} from '@/prayer/prayer-times';

import { mmkvStateStorage } from './storage';

/** Where prayer times are calculated for. Stored only on the phone. */
export type SavedLocation =
  | { kind: 'gps'; latitude: number; longitude: number; updatedAt: number }
  | {
      kind: 'city';
      cityId: number;
      name: string;
      country: string;
      latitude: number;
      longitude: number;
    };

export interface PrayerState {
  location: SavedLocation | null;
  method: CalculationMethodKey;
  madhab: AsrMadhab;
  adhanEnabled: boolean;
  adhanPrayers: Record<DailyPrayer, boolean>;
  setLocation: (location: SavedLocation) => void;
  setMethod: (method: CalculationMethodKey) => void;
  setMadhab: (madhab: AsrMadhab) => void;
  setAdhanEnabled: (enabled: boolean) => void;
  setAdhanPrayer: (prayer: DailyPrayer, enabled: boolean) => void;
}

type PersistedPrayer = Pick<
  PrayerState,
  'location' | 'method' | 'madhab' | 'adhanEnabled' | 'adhanPrayers'
>;

const ALL_ON: Record<DailyPrayer, boolean> = {
  fajr: true,
  dhuhr: true,
  asr: true,
  maghrib: true,
  isha: true,
};

function isNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Keeps only valid stored values. */
export function sanitizePrayer(stored: unknown): Partial<PersistedPrayer> {
  if (typeof stored !== 'object' || stored === null) return {};
  const s = stored as Record<string, unknown>;
  const out: Partial<PersistedPrayer> = {};
  const loc = s.location as Record<string, unknown> | null | undefined;
  if (loc && isNumber(loc.latitude) && isNumber(loc.longitude)) {
    if (loc.kind === 'gps' && isNumber(loc.updatedAt)) {
      out.location = {
        kind: 'gps',
        latitude: loc.latitude,
        longitude: loc.longitude,
        updatedAt: loc.updatedAt,
      };
    } else if (
      loc.kind === 'city' &&
      isNumber(loc.cityId) &&
      typeof loc.name === 'string' &&
      typeof loc.country === 'string'
    ) {
      out.location = {
        kind: 'city',
        cityId: loc.cityId,
        name: loc.name,
        country: loc.country,
        latitude: loc.latitude,
        longitude: loc.longitude,
      };
    }
  }
  if (isCalculationMethod(s.method)) out.method = s.method;
  if (s.madhab === 'shafi' || s.madhab === 'hanafi') out.madhab = s.madhab;
  if (typeof s.adhanEnabled === 'boolean') out.adhanEnabled = s.adhanEnabled;
  const ap = s.adhanPrayers as Record<string, unknown> | undefined;
  if (ap && typeof ap === 'object') {
    const prayers = { ...ALL_ON };
    for (const p of DAILY_PRAYERS) if (typeof ap[p] === 'boolean') prayers[p] = ap[p];
    out.adhanPrayers = prayers;
  }
  return out;
}

const regionDefaults = defaultPreferencesForRegion(getLocales()[0]?.regionCode);

export const usePrayer = create<PrayerState>()(
  persist(
    (set) => ({
      location: null,
      method: regionDefaults.method,
      madhab: regionDefaults.madhab,
      adhanEnabled: false,
      adhanPrayers: ALL_ON,
      setLocation: (location) => set({ location }),
      setMethod: (method) => set({ method }),
      setMadhab: (madhab) => set({ madhab }),
      setAdhanEnabled: (adhanEnabled) => set({ adhanEnabled }),
      setAdhanPrayer: (prayer, enabled) =>
        set((s) => ({ adhanPrayers: { ...s.adhanPrayers, [prayer]: enabled } })),
    }),
    {
      name: 'prayer',
      version: 1,
      storage: createJSONStorage(() => mmkvStateStorage),
      partialize: (s): PersistedPrayer => ({
        location: s.location,
        method: s.method,
        madhab: s.madhab,
        adhanEnabled: s.adhanEnabled,
        adhanPrayers: s.adhanPrayers,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitizePrayer(persisted) }),
    },
  ),
);
