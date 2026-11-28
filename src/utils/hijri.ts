/**
 * Hijri (Islamic) date.
 *
 * 1. Uses the Umm al-Qura calendar from the JavaScript engine's Intl support when available.
 * 2. Otherwise falls back to the arithmetic (tabular) Islamic calendar.
 * The user can shift the result by up to ±2 days, because the start of a month
 * depends on local moon sighting.
 */

export interface HijriDate {
  day: number;
  /** 1 = Muharram ... 12 = Dhu al-Hijjah */
  month: number;
  year: number;
}

export const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  'Rabi al-Awwal',
  'Rabi al-Thani',
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qa'dah",
  'Dhu al-Hijjah',
] as const;

export const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
] as const;

/** Julian Day Number of a Gregorian calendar date (at noon). */
export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** Arithmetic Islamic calendar (civil epoch, 30-year leap cycle): JDN to Hijri date. */
export function jdnToTabularHijri(jdn: number): HijriDate {
  let l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { day, month, year };
}

/** Inverse of jdnToTabularHijri. */
export function tabularHijriToJdn({ day, month, year }: HijriDate): number {
  return (
    day +
    Math.ceil(29.5 * (month - 1)) +
    (year - 1) * 354 +
    Math.floor((3 + 11 * year) / 30) +
    1948440 -
    1
  );
}

/** Umm al-Qura date from Intl, or null if the engine does not support that calendar. */
export function intlUmmAlQura(date: Date): HijriDate | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    if (fmt.resolvedOptions().calendar !== 'islamic-umalqura') return null;
    const parts = fmt.formatToParts(date);
    const num = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const result = { day: num('day'), month: num('month'), year: num('year') };
    const valid =
      Number.isInteger(result.day) &&
      result.day >= 1 &&
      result.day <= 30 &&
      Number.isInteger(result.month) &&
      result.month >= 1 &&
      result.month <= 12 &&
      Number.isInteger(result.year) &&
      result.year > 1300;
    return valid ? result : null;
  } catch {
    return null;
  }
}

/** The Hijri date for a local calendar day, shifted by `adjustDays` (−2..+2). */
export function toHijri(date: Date, adjustDays = 0): HijriDate {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + adjustDays, 12);
  return (
    intlUmmAlQura(shifted) ??
    jdnToTabularHijri(
      gregorianToJdn(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate()),
    )
  );
}

export function formatHijri(h: HijriDate, language: 'en' | 'ar'): string {
  if (language === 'ar') {
    const months = HIJRI_MONTHS_AR;
    return `${h.day} ${months[h.month - 1] ?? ''} ${h.year} هـ`;
  }
  return `${h.day} ${HIJRI_MONTHS_EN[h.month - 1] ?? ''} ${h.year} AH`;
}
