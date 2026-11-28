import type { SQLiteDatabase } from 'expo-sqlite';

import type { TranslationId } from '@/content/types';
import { normalizeArabic } from '@/utils/arabic-normalize';

import { escapeLike } from './cities';

export const SEARCH_LIMIT = 100;
const ARABIC = /[؀-ۿ]/;

export interface SearchResult {
  id: number;
  surah: number;
  ayah: number;
  surahName: string;
  textUthmani: string;
  translation: string | null;
}

/**
 * Turns user input into a safe FTS5 query: normalized Arabic words, each quoted
 * (so FTS operators in the input have no effect) and prefix-matched.
 * Returns null if there is nothing to search for.
 */
export function buildArabicFtsQuery(input: string): string | null {
  const words = normalizeArabic(input)
    .replace(/[^؀-ۿ\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return null;
  return words.map((w) => `"${w}"*`).join(' ');
}

export function isArabicQuery(input: string): boolean {
  return ARABIC.test(input);
}

interface Row {
  id: number;
  surah: number;
  ayah: number;
  name_transliterated: string;
  text_uthmani: string;
  translation: string | null;
}

/**
 * Arabic queries use the FTS5 index (diacritic- and alef/hamza-insensitive).
 * Other text is searched in the selected translation.
 */
export async function searchQuran(
  db: SQLiteDatabase,
  input: string,
  edition: TranslationId | null,
): Promise<SearchResult[]> {
  const query = input.trim();
  if (query.length < 2) return [];
  let rows: Row[];
  if (isArabicQuery(query)) {
    const fts = buildArabicFtsQuery(query);
    if (!fts) return [];
    rows = await db.getAllAsync<Row>(
      `SELECT a.id, a.surah, a.ayah, s.name_transliterated, a.text_uthmani, t.text AS translation
         FROM ayahs_search f
         JOIN ayahs a ON a.id = f.rowid
         JOIN surahs s ON s.number = a.surah
         LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition_id = ?
        WHERE ayahs_search MATCH ?
        ORDER BY a.id
        LIMIT ?`,
      edition,
      fts,
      SEARCH_LIMIT,
    );
  } else {
    if (!edition) return [];
    rows = await db.getAllAsync<Row>(
      `SELECT a.id, a.surah, a.ayah, s.name_transliterated, a.text_uthmani, t.text AS translation
         FROM translations t
         JOIN ayahs a ON a.id = t.ayah_id
         JOIN surahs s ON s.number = a.surah
        WHERE t.edition_id = ? AND t.text LIKE ? ESCAPE '\\'
        ORDER BY a.id
        LIMIT ?`,
      edition,
      `%${escapeLike(query)}%`,
      SEARCH_LIMIT,
    );
  }
  return rows.map((r) => ({
    id: r.id,
    surah: r.surah,
    ayah: r.ayah,
    surahName: r.name_transliterated,
    textUthmani: r.text_uthmani,
    translation: r.translation,
  }));
}

/** A different ayah every day, the same for everyone on that date. */
export function ayahOfTheDayId(date: Date, totalAyahs = 6236): number {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  // Multiply by a prime that is coprime with 6236 so consecutive days jump around the Quran.
  return ((dayNumber * 2477) % totalAyahs) + 1;
}
