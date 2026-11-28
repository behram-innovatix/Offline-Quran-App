import type { SQLiteDatabase } from 'expo-sqlite';

/** Facts about the Quran, all computed from the bundled, verified database. */
export interface QuranStats {
  surahs: number;
  ayahs: number;
  words: number | null;
  juz: number;
  hizbQuarters: number;
  manzils: number;
  rukus: number;
  pages: number;
  sajdas: number;
  meccan: { surahs: number; ayahs: number };
  medinan: { surahs: number; ayahs: number };
  longest: { number: number; name: string; ayahs: number };
  shortest: { number: number; name: string; ayahs: number };
}

export async function getQuranStats(db: SQLiteDatabase): Promise<QuranStats> {
  const one = async (sql: string) => (await db.getFirstAsync<{ n: number }>(sql))?.n ?? 0;
  const byType = await db.getAllAsync<{ t: string; s: number; a: number }>(
    'SELECT revelation_type t, COUNT(*) s, SUM(ayah_count) a FROM surahs GROUP BY revelation_type',
  );
  const longest = await db.getFirstAsync<{ number: number; name: string; ayahs: number }>(
    'SELECT number, name_transliterated name, ayah_count ayahs FROM surahs ORDER BY ayah_count DESC, number LIMIT 1',
  );
  const shortest = await db.getFirstAsync<{ number: number; name: string; ayahs: number }>(
    'SELECT number, name_transliterated name, ayah_count ayahs FROM surahs ORDER BY ayah_count ASC, number LIMIT 1',
  );
  const words = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = 'uthmani_word_count'",
  );
  const type = (t: string) => {
    const r = byType.find((x) => x.t === t);
    return { surahs: r?.s ?? 0, ayahs: r?.a ?? 0 };
  };
  return {
    surahs: await one('SELECT COUNT(*) n FROM surahs'),
    ayahs: await one('SELECT COUNT(*) n FROM ayahs'),
    words: words ? Number(words.value) : null,
    juz: await one('SELECT MAX(juz) n FROM ayahs'),
    hizbQuarters: await one('SELECT MAX(hizb_quarter) n FROM ayahs'),
    manzils: await one('SELECT MAX(manzil) n FROM ayahs'),
    rukus: await one('SELECT MAX(ruku) n FROM ayahs'),
    pages: await one('SELECT MAX(page) n FROM ayahs'),
    sajdas: await one('SELECT COUNT(*) n FROM ayahs WHERE sajda IS NOT NULL'),
    meccan: type('Meccan'),
    medinan: type('Medinan'),
    longest: longest ?? { number: 0, name: '', ayahs: 0 },
    shortest: shortest ?? { number: 0, name: '', ayahs: 0 },
  };
}

export interface JuzRange {
  juz: number;
  start: { surah: number; ayah: number; name: string };
  end: { surah: number; ayah: number; name: string };
  ayahs: number;
}

/** Where each juz starts and ends. */
export async function getJuzRanges(db: SQLiteDatabase): Promise<JuzRange[]> {
  const rows = await db.getAllAsync<{
    juz: number;
    first: number;
    last: number;
    n: number;
  }>('SELECT juz, MIN(id) first, MAX(id) last, COUNT(*) n FROM ayahs GROUP BY juz ORDER BY juz');
  const ref = async (id: number) =>
    (await db.getFirstAsync<{ surah: number; ayah: number; name: string }>(
      `SELECT a.surah, a.ayah, s.name_transliterated name FROM ayahs a
         JOIN surahs s ON s.number = a.surah WHERE a.id = ?`,
      id,
    )) ?? { surah: 0, ayah: 0, name: '' };
  const out: JuzRange[] = [];
  for (const r of rows) {
    out.push({ juz: r.juz, start: await ref(r.first), end: await ref(r.last), ayahs: r.n });
  }
  return out;
}

export interface SajdaRef {
  surah: number;
  ayah: number;
  name: string;
  type: string;
}

export async function getSajdas(db: SQLiteDatabase): Promise<SajdaRef[]> {
  return db.getAllAsync<SajdaRef>(
    `SELECT a.surah, a.ayah, s.name_transliterated name, a.sajda type FROM ayahs a
       JOIN surahs s ON s.number = a.surah WHERE a.sajda IS NOT NULL ORDER BY a.id`,
  );
}

export interface RevelationEntry {
  number: number;
  order: number;
  name: string;
  nameArabic: string;
  type: string;
  ayahs: number;
}

export async function getRevelationOrder(db: SQLiteDatabase): Promise<RevelationEntry[]> {
  return db.getAllAsync<RevelationEntry>(
    `SELECT number, revelation_order "order", name_transliterated name, name_arabic nameArabic,
            revelation_type type, ayah_count ayahs FROM surahs ORDER BY revelation_order`,
  );
}

/** For the quiz: each surah with the juz its first ayah is in. */
export async function getSurahQuizData(db: SQLiteDatabase): Promise<QuizSurah[]> {
  return db.getAllAsync<QuizSurah>(
    `SELECT s.number, s.name_transliterated name, s.name_arabic nameArabic, s.name_english nameEnglish,
            s.ayah_count ayahs, s.revelation_type type, a.juz startJuz
       FROM surahs s JOIN ayahs a ON a.id = s.first_ayah_id ORDER BY s.number`,
  );
}

export interface QuizSurah {
  number: number;
  name: string;
  nameArabic: string;
  nameEnglish: string;
  ayahs: number;
  type: string;
  startJuz: number;
}
