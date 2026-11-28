import type { AyahRef } from './types';

export const SURAH_COUNT = 114;

/**
 * Parses a surah number from a route parameter. Returns null for anything that
 * is not a whole number from 1 to 114.
 */
export function parseSurahNumber(value: unknown): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string' || !/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= SURAH_COUNT ? n : null;
}

/**
 * Parses an ayah number from a route parameter, limited to the surah's ayah
 * count. Returns null if missing or invalid.
 */
export function parseAyahNumber(value: unknown, ayahCount: number): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string' || !/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= ayahCount ? n : null;
}

/**
 * Global ayah id (1 to 6236) for a surah:ayah, given the surah's first ayah id
 * and ayah count from the database. Returns null if the ayah is out of range.
 */
export function ayahIdFor(
  ref: AyahRef,
  surah: { firstAyahId: number; ayahCount: number },
): number | null {
  if (!Number.isInteger(ref.ayah) || ref.ayah < 1 || ref.ayah > surah.ayahCount) return null;
  return surah.firstAyahId + ref.ayah - 1;
}

/** Converts a number to Arabic-Indic digits (for ayah number markers). */
export function toArabicIndicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));
}
