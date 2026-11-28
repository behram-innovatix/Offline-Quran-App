import type { SQLiteDatabase } from 'expo-sqlite';

import manifest from '../../assets/content/manifest.json';
import type {
  AyahWithTranslation,
  ContentSource,
  Surah,
  TranslationEdition,
  TranslationId,
} from '@/content/types';

/**
 * The bundled database is copied from the app's assets on first launch. Its file
 * name includes the content checksum, so an app update with new content gets a
 * fresh copy instead of reusing the old one.
 */
export const CONTENT_DB_NAME = `quran-${manifest.files['assets/content/quran.db'].sha256.slice(0, 16)}.db`;

// Metro bundles assets through require(); the result is an asset id.
export const CONTENT_DB_ASSET: number = require('../../assets/content/quran.db');

interface SurahRow {
  number: number;
  ayah_count: number;
  first_ayah_id: number;
  name_arabic: string;
  name_transliterated: string;
  name_english: string;
  revelation_type: string;
}

function toSurah(r: SurahRow): Surah {
  return {
    number: r.number,
    ayahCount: r.ayah_count,
    firstAyahId: r.first_ayah_id,
    nameArabic: r.name_arabic,
    nameTransliterated: r.name_transliterated,
    nameEnglish: r.name_english,
    revelationType: r.revelation_type === 'Medinan' ? 'Medinan' : 'Meccan',
  };
}

const SURAH_COLUMNS =
  'number, ayah_count, first_ayah_id, name_arabic, name_transliterated, name_english, revelation_type';

export async function getSurahs(db: SQLiteDatabase): Promise<Surah[]> {
  const rows = await db.getAllAsync<SurahRow>(
    `SELECT ${SURAH_COLUMNS} FROM surahs ORDER BY number`,
  );
  return rows.map(toSurah);
}

export async function getSurah(db: SQLiteDatabase, surah: number): Promise<Surah | null> {
  const row = await db.getFirstAsync<SurahRow>(
    `SELECT ${SURAH_COLUMNS} FROM surahs WHERE number = ?`,
    surah,
  );
  return row ? toSurah(row) : null;
}

interface AyahRow {
  id: number;
  surah: number;
  ayah: number;
  text_uthmani: string;
  page: number;
  juz: number;
  sajda: string | null;
  translation: string | null;
  footnotes: string | null;
}

/** All ayahs of a surah, with the chosen translation (or none when `edition` is null). */
export async function getAyahs(
  db: SQLiteDatabase,
  surah: number,
  edition: TranslationId | null,
): Promise<AyahWithTranslation[]> {
  const rows = await db.getAllAsync<AyahRow>(
    `SELECT a.id, a.surah, a.ayah, a.text_uthmani, a.page, a.juz, a.sajda,
            t.text AS translation, t.footnotes
       FROM ayahs a
       LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition_id = ?
      WHERE a.surah = ?
      ORDER BY a.ayah`,
    edition,
    surah,
  );
  return rows.map((r) => ({
    id: r.id,
    surah: r.surah,
    ayah: r.ayah,
    textUthmani: r.text_uthmani,
    page: r.page,
    juz: r.juz,
    sajda: r.sajda,
    translation: r.translation,
    footnotes: r.footnotes,
  }));
}

/** One ayah by its global id (1 to 6236), with the chosen translation. */
export async function getAyahById(
  db: SQLiteDatabase,
  id: number,
  edition: TranslationId | null,
): Promise<AyahWithTranslation | null> {
  const r = await db.getFirstAsync<AyahRow>(
    `SELECT a.id, a.surah, a.ayah, a.text_uthmani, a.page, a.juz, a.sajda,
            t.text AS translation, t.footnotes
       FROM ayahs a
       LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition_id = ?
      WHERE a.id = ?`,
    edition,
    id,
  );
  return r
    ? {
        id: r.id,
        surah: r.surah,
        ayah: r.ayah,
        textUthmani: r.text_uthmani,
        page: r.page,
        juz: r.juz,
        sajda: r.sajda,
        translation: r.translation,
        footnotes: r.footnotes,
      }
    : null;
}

/**
 * The basmala shown above surahs: the KFGQPC text of ayah 1:1 (global id 1),
 * which is the basmala in the Hafs count. Read from the source, never typed.
 */
export async function getBasmala(db: SQLiteDatabase): Promise<string | null> {
  const r = await db.getFirstAsync<{ text_uthmani: string }>(
    'SELECT text_uthmani FROM ayahs WHERE id = 1',
  );
  return r?.text_uthmani ?? null;
}

/** Surahs that show the basmala as a header: all except Al-Fatiha (it is ayah 1) and At-Tawbah. */
export function showsBasmalaHeader(surah: number): boolean {
  return surah !== 1 && surah !== 9;
}

export async function getTranslationEditions(db: SQLiteDatabase): Promise<TranslationEdition[]> {
  return db.getAllAsync<TranslationEdition>(
    'SELECT id, title, translator, version FROM translation_editions ORDER BY id',
  );
}

interface SourceRow {
  id: string;
  title: string;
  publisher: string;
  version: string;
  url: string;
  license_name: string;
  license_url: string;
  license_terms: string;
  notice: string | null;
}

export async function getContentSources(db: SQLiteDatabase): Promise<ContentSource[]> {
  const rows = await db.getAllAsync<SourceRow>(
    `SELECT id, title, publisher, version, url, license_name, license_url, license_terms, notice
       FROM sources ORDER BY id`,
  );
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    publisher: r.publisher,
    version: r.version,
    url: r.url,
    licenseName: r.license_name,
    licenseUrl: r.license_url,
    licenseTerms: r.license_terms,
    notice: r.notice,
  }));
}
