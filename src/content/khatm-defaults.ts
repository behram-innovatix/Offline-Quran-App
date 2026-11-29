/**
 * Khatm presets. These hold Quran *references* only (surah and ayah numbers):
 * the Arabic text and translations are always loaded from the verified database.
 * `ayahTo: null` means "to the end of the surah", so no ayah counts are typed here.
 */

export interface AyahsItemSpec {
  kind: 'ayahs';
  surah: number;
  ayahFrom: number;
  ayahTo: number | null;
  repeat: number;
}

export interface DuaItemSpec {
  kind: 'dua';
  /** Empty placeholder for the user's own dua. */
  title: string;
  text: string;
  repeat: number;
}

export type KhatmItemSpec = AyahsItemSpec | DuaItemSpec;

/** A common khatm gathering list; editable and resettable by the user. */
export const DEFAULT_KHATM_ITEMS: readonly KhatmItemSpec[] = [
  { kind: 'ayahs', surah: 1, ayahFrom: 1, ayahTo: null, repeat: 1 }, // Al-Fatiha
  { kind: 'ayahs', surah: 2, ayahFrom: 255, ayahTo: 255, repeat: 1 }, // Ayat al-Kursi
  { kind: 'ayahs', surah: 2, ayahFrom: 285, ayahTo: 286, repeat: 1 }, // End of Al-Baqarah
  { kind: 'ayahs', surah: 112, ayahFrom: 1, ayahTo: null, repeat: 3 }, // Al-Ikhlas
  { kind: 'ayahs', surah: 113, ayahFrom: 1, ayahTo: null, repeat: 1 }, // Al-Falaq
  { kind: 'ayahs', surah: 114, ayahFrom: 1, ayahTo: null, repeat: 1 }, // An-Nas
  { kind: 'dua', title: '', text: '', repeat: 1 }, // The user's own dua
];

/** Duas found in the Quran, added to a khatm by reference (text comes from the database). */
export const QURANIC_DUAS: readonly { surah: number; ayah: number }[] = [
  { surah: 2, ayah: 201 },
  { surah: 2, ayah: 127 },
  { surah: 2, ayah: 286 },
  { surah: 3, ayah: 8 },
  { surah: 7, ayah: 23 },
  { surah: 14, ayah: 41 },
  { surah: 17, ayah: 24 },
  { surah: 20, ayah: 114 },
  { surah: 21, ayah: 87 },
  { surah: 25, ayah: 74 },
];

/** Recitation progress: which item, and how many repeats of it are done. */
export interface ReciteState {
  index: number;
  done: number;
}

/**
 * One tap = one recitation of the current item. After `repeat` taps it moves to the
 * next item. Returns `finished: true` after the last repeat of the last item.
 */
export function reciteTap(
  state: ReciteState,
  repeats: readonly number[],
): { state: ReciteState; finished: boolean } {
  const need = Math.max(1, repeats[state.index] ?? 1);
  const done = state.done + 1;
  if (done < need) return { state: { index: state.index, done }, finished: false };
  const index = state.index + 1;
  return { state: { index, done: 0 }, finished: index >= repeats.length };
}

/** Overall progress 0..1 across all repeats of all items. */
export function reciteProgress(state: ReciteState, repeats: readonly number[]): number {
  const total = repeats.reduce((s, r) => s + Math.max(1, r), 0);
  if (total === 0) return 0;
  const before = repeats.slice(0, state.index).reduce((s, r) => s + Math.max(1, r), 0);
  return Math.min(1, (before + state.done) / total);
}
