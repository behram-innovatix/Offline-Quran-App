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
  /** Translation shown with the result (the matched one, or the reader's choice). */
  translationEdition: TranslationId | null;
  matchedInTranslation: boolean;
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

export type QueryScript = 'arabic' | 'latin' | 'devanagari' | 'bengali' | 'other';

/** Which writing system the user typed in. */
export function detectScript(input: string): QueryScript {
  if (/[؀-ۿ]/.test(input)) return 'arabic';
  if (/[ऀ-ॿ]/.test(input)) return 'devanagari';
  if (/[ঀ-৿]/.test(input)) return 'bengali';
  if (/[A-Za-z]/.test(input)) return 'latin';
  return 'other';
}

/**
 * Translations to search for a query, by the script it is typed in:
 * Latin → English, Arabic script → Urdu (Arabic Quran text is searched separately),
 * Devanagari → Hindi, Bengali → Bengali.
 */
export function translationEditionsFor(script: QueryScript): TranslationId[] {
  switch (script) {
    case 'latin':
      return ['en'];
    case 'arabic':
      return ['ur'];
    case 'devanagari':
      return ['hi'];
    case 'bengali':
      return ['bn'];
    default:
      return [];
  }
}

const SELECT = `SELECT a.id, a.surah, a.ayah, s.name_transliterated, a.text_uthmani, t.text AS translation`;

/**
 * Searches the Quran in the language the user types:
 * - Arabic: the Quran text through the FTS5 index (diacritic- and alef/hamza-insensitive),
 *   plus the Urdu translation (same script);
 * - English (Latin letters): the English translation;
 * - Hindi / Bengali: that translation.
 * `displayEdition` is the translation shown under Arabic-text matches.
 */
export async function searchQuran(
  db: SQLiteDatabase,
  input: string,
  displayEdition: TranslationId | null,
): Promise<SearchResult[]> {
  const query = input.trim();
  if (query.length < 2) return [];
  const script = detectScript(query);
  const results: SearchResult[] = [];
  const seen = new Set<number>();
  const add = (rows: Row[], matchedEdition: TranslationId | null) => {
    for (const r of rows) {
      if (seen.has(r.id) || results.length >= SEARCH_LIMIT) continue;
      seen.add(r.id);
      results.push({
        id: r.id,
        surah: r.surah,
        ayah: r.ayah,
        surahName: r.name_transliterated,
        textUthmani: r.text_uthmani,
        translation: r.translation,
        translationEdition: matchedEdition ?? displayEdition,
        matchedInTranslation: matchedEdition !== null,
      });
    }
  };

  if (script === 'arabic') {
    const fts = buildArabicFtsQuery(query);
    if (fts) {
      add(
        await db.getAllAsync<Row>(
          `${SELECT} FROM ayahs_search f
             JOIN ayahs a ON a.id = f.rowid
             JOIN surahs s ON s.number = a.surah
             LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition_id = ?
            WHERE ayahs_search MATCH ? ORDER BY a.id LIMIT ?`,
          displayEdition,
          fts,
          SEARCH_LIMIT,
        ),
        null,
      );
    }
  }
  for (const edition of translationEditionsFor(script)) {
    add(
      await db.getAllAsync<Row>(
        `${SELECT} FROM translations t
           JOIN ayahs a ON a.id = t.ayah_id
           JOIN surahs s ON s.number = a.surah
          WHERE t.edition_id = ? AND t.text LIKE ? ESCAPE '\\'
          ORDER BY a.id LIMIT ?`,
        edition,
        `%${escapeLike(query)}%`,
        SEARCH_LIMIT,
      ),
      edition,
    );
  }
  return results;
}

/** Splits text around case-insensitive matches of `query`, for highlighting. */
export function splitMatches(text: string, query: string): { text: string; match: boolean }[] {
  const q = query.trim();
  if (q.length === 0) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const parts: { text: string; match: boolean }[] = [];
  let from = 0;
  for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, i + needle.length)) {
    if (i > from) parts.push({ text: text.slice(from, i), match: false });
    parts.push({ text: text.slice(i, i + needle.length), match: true });
    from = i + needle.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
}
/** A different ayah every day, the same for everyone on that date. */
export function ayahOfTheDayId(date: Date, totalAyahs = 6236): number {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  // Multiply by a prime that is coprime with 6236 so consecutive days jump around the Quran.
  return ((dayNumber * 2477) % totalAyahs) + 1;
}

/** Folds a transliterated name so spelling variants compare equal ("Al-Faatiha" ≈ "fatiha"). */
export function foldLatinName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^(the\s+)/, '')
    .replace(/^a[lnrstdz]h?[-\s']+/, '')
    .replace(/[^a-z]/g, '')
    .replace(/ee/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/(.)\1+/g, '$1')
    .replace(/h$/, '');
}

interface NamedSurah {
  number: number;
  nameArabic: string;
  nameTransliterated: string;
  nameEnglish: string;
}

/**
 * Surahs matching a keyword: its number, transliterated name (spelling-tolerant),
 * English meaning, or Arabic name. Best matches first.
 */
export function matchSurahs<T extends NamedSurah>(
  surahs: readonly T[],
  input: string,
  limit = 8,
): T[] {
  const query = input.trim();
  if (query.length === 0) return [];
  if (/^\d{1,3}$/.test(query)) {
    const s = surahs.find((x) => x.number === Number(query));
    return s ? [s] : [];
  }
  const scored: { s: T; score: number }[] = [];
  if (isArabicQuery(query)) {
    const q = normalizeArabic(query);
    if (q.length === 0) return [];
    for (const s of surahs) {
      const name = normalizeArabic(s.nameArabic);
      if (name === q) scored.push({ s, score: 0 });
      else if (name.startsWith(q)) scored.push({ s, score: 1 });
      else if (name.includes(q)) scored.push({ s, score: 2 });
    }
  } else {
    const q = foldLatinName(query);
    const english = query
      .toLowerCase()
      .replace(/^the\s+/, '')
      .trim();
    if (q.length < 2 && english.length < 2) return [];
    for (const s of surahs) {
      const name = foldLatinName(s.nameTransliterated);
      const meaning = s.nameEnglish.toLowerCase().replace(/^the\s+/, '');
      if (q.length >= 2 && name === q) scored.push({ s, score: 0 });
      else if (q.length >= 2 && name.startsWith(q)) scored.push({ s, score: 1 });
      else if (english.length >= 2 && meaning.split(/\s+/).some((w) => w.startsWith(english)))
        scored.push({ s, score: 2 });
      else if (q.length >= 3 && name.includes(q)) scored.push({ s, score: 3 });
      else if (english.length >= 3 && meaning.includes(english)) scored.push({ s, score: 4 });
    }
  }
  return scored
    .sort((a, b) => a.score - b.score || a.s.number - b.s.number)
    .slice(0, limit)
    .map((x) => x.s);
}
