import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

/**
 * Word-level recitation timings produced by forced alignment (pipeline/align).
 * Each word: [ayah (0 = basmala header), charStart, charEnd, startMs].
 * Character offsets point into the unchanged KFGQPC text of that ayah.
 */
export type TimedWord = readonly [
  ayah: number,
  charStart: number,
  charEnd: number,
  startMs: number,
];

export interface SurahTimings {
  reciterId: string;
  surah: number;
  audioSha256: string;
  /** [startMs, endMs] per ayah, index 0 = ayah 1 */
  ayahs: readonly (readonly [number, number])[];
  words: readonly TimedWord[];
}

export async function getSurahTimings(
  db: SQLiteDatabase,
  reciterId: string,
  surah: number,
): Promise<SurahTimings | null> {
  const row = await db.getFirstAsync<{
    audio_sha256: string;
    ayahs_json: string;
    words_json: string;
  }>(
    'SELECT audio_sha256, ayahs_json, words_json FROM recitation_timings WHERE reciter_id = ? AND surah = ?',
    reciterId,
    surah,
  );
  if (!row) return null;
  return {
    reciterId,
    surah,
    audioSha256: row.audio_sha256,
    ayahs: JSON.parse(row.ayahs_json) as [number, number][],
    words: JSON.parse(row.words_json) as TimedWord[],
  };
}

/**
 * Index of the word being recited at `ms` (the last word that has started), or -1
 * before the first word. Words are sorted by start time.
 */
export function findWordIndex(words: readonly TimedWord[], ms: number): number {
  let lo = 0;
  let hi = words.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const w = words[mid];
    if (w && w[3] <= ms) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/** Splits text into [before, current word, after] using character offsets. */
export function splitAtWord(
  text: string,
  start: number,
  end: number,
): [before: string, word: string, after: string] {
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  return [text.slice(0, s), text.slice(s, e), text.slice(e)];
}

export interface Highlight {
  surah: number;
  /** 0 = basmala header */
  ayah: number;
  charStart: number;
  charEnd: number;
}

/** The word currently being recited (null when nothing with timings is playing). */
export const useHighlight = create<{ current: Highlight | null }>()(() => ({ current: null }));

export function setHighlight(next: Highlight | null): void {
  const prev = useHighlight.getState().current;
  if (
    prev === next ||
    (prev &&
      next &&
      prev.surah === next.surah &&
      prev.ayah === next.ayah &&
      prev.charStart === next.charStart &&
      prev.charEnd === next.charEnd)
  ) {
    return;
  }
  useHighlight.setState({ current: next });
}
