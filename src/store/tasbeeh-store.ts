import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DHIKR_PRESETS, TASBEEH_TARGETS, tapCount, type TasbeehTarget } from '@/content/dhikr';

import { mmkvStateStorage } from './storage';

export interface CustomDhikr {
  id: string;
  text: string;
}

interface TasbeehState {
  custom: CustomDhikr[];
  selectedId: string;
  count: number;
  target: TasbeehTarget;
  /** Lifetime taps per dhikr id. */
  totals: Record<string, number>;
  /** Adds one; returns true when a round was completed. */
  tap: () => boolean;
  reset: () => void;
  select: (id: string) => void;
  setTarget: (target: TasbeehTarget) => void;
  addCustom: (text: string) => void;
  removeCustom: (id: string) => void;
}

type Persisted = Pick<TasbeehState, 'custom' | 'selectedId' | 'count' | 'target' | 'totals'>;

const DEFAULT_ID = DHIKR_PRESETS[0]?.id ?? 'subhanallah';

export function sanitizeTasbeeh(stored: unknown): Partial<Persisted> {
  if (typeof stored !== 'object' || stored === null) return {};
  const s = stored as Record<string, unknown>;
  const out: Partial<Persisted> = {};
  if (Array.isArray(s.custom)) {
    out.custom = (s.custom as unknown[])
      .filter(
        (c): c is CustomDhikr =>
          typeof c === 'object' &&
          c !== null &&
          typeof (c as CustomDhikr).id === 'string' &&
          typeof (c as CustomDhikr).text === 'string',
      )
      .slice(0, 50);
  }
  if (typeof s.selectedId === 'string') out.selectedId = s.selectedId;
  if (typeof s.count === 'number' && Number.isInteger(s.count) && s.count >= 0) out.count = s.count;
  if ((TASBEEH_TARGETS as readonly unknown[]).includes(s.target))
    out.target = s.target as TasbeehTarget;
  if (typeof s.totals === 'object' && s.totals !== null) {
    out.totals = Object.fromEntries(
      Object.entries(s.totals as Record<string, unknown>).filter(
        (e): e is [string, number] => typeof e[1] === 'number' && e[1] >= 0,
      ),
    );
  }
  return out;
}

export const useTasbeeh = create<TasbeehState>()(
  persist(
    (set, get) => ({
      custom: [],
      selectedId: DEFAULT_ID,
      count: 0,
      target: 33,
      totals: {},
      tap: () => {
        const { count, target, selectedId, totals } = get();
        const next = tapCount(count, target);
        set({
          count: next.count,
          totals: { ...totals, [selectedId]: (totals[selectedId] ?? 0) + 1 },
        });
        return next.roundDone;
      },
      reset: () => set({ count: 0 }),
      select: (selectedId) => set({ selectedId, count: 0 }),
      setTarget: (target) => set({ target, count: 0 }),
      addCustom: (text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        const id = `custom-${Date.now()}`;
        set((s) => ({ custom: [...s.custom, { id, text: trimmed }], selectedId: id, count: 0 }));
      },
      removeCustom: (id) =>
        set((s) => ({
          custom: s.custom.filter((c) => c.id !== id),
          selectedId: s.selectedId === id ? DEFAULT_ID : s.selectedId,
          count: s.selectedId === id ? 0 : s.count,
        })),
    }),
    {
      name: 'tasbeeh',
      version: 1,
      storage: createJSONStorage(() => mmkvStateStorage),
      partialize: (s): Persisted => ({
        custom: s.custom,
        selectedId: s.selectedId,
        count: s.count,
        target: s.target,
        totals: s.totals,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitizeTasbeeh(persisted) }),
    },
  ),
);
