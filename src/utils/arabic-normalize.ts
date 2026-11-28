/**
 * Arabic search normalization, shared by the app (for user queries) and the
 * content pipeline (for the search index). Both sides MUST use this same
 * function so queries match the index.
 *
 * The normalized form is used ONLY for searching. Displayed Quran text always
 * comes unchanged from the KFGQPC source.
 */

/** Harakat/tanween/shadda/sukun and other combining marks (U+064B to U+065F). */
const HARAKAT = /[ً-ٟ]/g;
/** Superscript (dagger) alef. */
const SUPERSCRIPT_ALEF = /ٰ/g;
/** Quranic annotation marks (small high letters, pause signs, etc.) U+06D6 to U+06ED. */
const QURANIC_MARKS = /[ۖ-ۭ]/g;
/** Tatweel / kashida (stretching character). */
const TATWEEL = /ـ/g;

/** Alef with hamza above/below, alef with madda, alef wasla become a bare alef. */
const ALEF_FORMS = /[آأإٱ]/g;
/** Waw with hamza becomes waw. */
const WAW_HAMZA = /ؤ/g;
/** Yeh with hamza and alef maksura become yeh. */
const YEH_FORMS = /[ئى]/g;
/** Teh marbuta becomes heh. */
const TEH_MARBUTA = /ة/g;

const WHITESPACE = /\s+/g;

export function normalizeArabic(input: string): string {
  return input
    .normalize('NFC')
    .replace(HARAKAT, '')
    .replace(SUPERSCRIPT_ALEF, '')
    .replace(QURANIC_MARKS, '')
    .replace(TATWEEL, '')
    .replace(ALEF_FORMS, 'ا')
    .replace(WAW_HAMZA, 'و')
    .replace(YEH_FORMS, 'ي')
    .replace(TEH_MARBUTA, 'ه')
    .replace(WHITESPACE, ' ')
    .trim();
}
