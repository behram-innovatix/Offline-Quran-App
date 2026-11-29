/**
 * Standard dhikr phrases offered as Tasbeeh presets. These are common words of
 * remembrance typed for the app (the user chose to include them); they are not
 * shown as Quran text. Users can add their own dhikr as well.
 */
export interface Dhikr {
  id: string;
  arabic: string;
  transliteration: string;
  meaning: { en: string; ar: string };
}

export const DHIKR_PRESETS: readonly Dhikr[] = [
  {
    id: 'subhanallah',
    arabic: 'سبحان الله',
    transliteration: 'SubhanAllah',
    meaning: { en: 'Glory be to Allah', ar: 'تنزيه الله' },
  },
  {
    id: 'alhamdulillah',
    arabic: 'الحمد لله',
    transliteration: 'Alhamdulillah',
    meaning: { en: 'All praise is for Allah', ar: 'الثناء على الله' },
  },
  {
    id: 'allahuakbar',
    arabic: 'الله أكبر',
    transliteration: 'Allahu Akbar',
    meaning: { en: 'Allah is the Greatest', ar: 'تعظيم الله' },
  },
  {
    id: 'tahlil',
    arabic: 'لا إله إلا الله',
    transliteration: 'La ilaha illallah',
    meaning: { en: 'There is no god but Allah', ar: 'كلمة التوحيد' },
  },
  {
    id: 'istighfar',
    arabic: 'أستغفر الله',
    transliteration: 'Astaghfirullah',
    meaning: { en: 'I seek forgiveness from Allah', ar: 'طلب المغفرة' },
  },
];

export const TASBEEH_TARGETS = [33, 99, 100, 0] as const;
/** 0 = no target (count freely). */
export type TasbeehTarget = (typeof TASBEEH_TARGETS)[number];

/** Counting rule: returns the new count and whether this tap completed a round. */
export function tapCount(
  count: number,
  target: TasbeehTarget,
): { count: number; roundDone: boolean } {
  const next = count + 1;
  return { count: next, roundDone: target > 0 && next % target === 0 };
}

/** Progress within the current round, 0..1 (always 0 without a target). */
export function roundProgress(count: number, target: TasbeehTarget): number {
  if (target <= 0) return 0;
  const inRound = count % target;
  return count > 0 && inRound === 0 ? 1 : inRound / target;
}
