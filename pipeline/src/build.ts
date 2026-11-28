/**
 * Stage 2: verify the downloaded sources and build the bundled content.
 *
 *   npm run pipeline:build
 *
 * Output:
 *   assets/content/quran.db     SQLite database (read-only in the app) with FTS5 search
 *   assets/fonts/Hafs_20.ttf    KFGQPC Uthmanic Script Hafs font, copied unchanged
 *   assets/content/manifest.json  checksums of the bundled files + source versions
 *
 * Text is copied byte-for-byte from the sources. The only derived text is the
 * search index column (normalizeArabic), which is never displayed.
 */
import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { XMLParser } from 'fast-xml-parser';
import { unzipSync } from 'fflate';

import { normalizeArabic } from '../../src/utils/arabic-normalize.ts';
import { parseCsv } from './csv.ts';
import {
  APP_CONTENT_DIR,
  APP_FONTS_DIR,
  LOCK_FILE,
  PipelineError,
  SOURCES_DIR,
  decodeUtf8,
  readJsonIfExists,
  sha256,
  writeFileEnsuringDir,
} from './lib.ts';
import { SOURCES, type QuranEncTranslationSource, type Source } from './sources.ts';

const SCHEMA_VERSION = 1;
const TOTAL_AYAHS = 6236;
const TOTAL_SURAHS = 114;

interface LockEntry {
  file: string;
  sha256: string;
  version: string;
}

interface AyahRef {
  surah: number;
  ayah: number;
}

function fail(message: string): never {
  throw new PipelineError(message);
}

function toInt(value: string | undefined, label: string): number {
  if (value === undefined || !/^\d+$/.test(value))
    fail(`${label}: expected an integer, got "${value}"`);
  return Number(value);
}

/** Reads a source file and verifies its checksum against the lock file before use. */
async function readVerified(src: Source, lock: Record<string, LockEntry>): Promise<Uint8Array> {
  const entry = lock[src.id] ?? fail(`${src.id} is missing from sources.lock.json`);
  const file = path.join(SOURCES_DIR, src.id, entry.file);
  if (!existsSync(file))
    fail(`${src.id}: ${entry.file} not downloaded. Run npm run pipeline:fetch`);
  const bytes = new Uint8Array(await readFile(file));
  const actual = sha256(bytes);
  if (actual !== entry.sha256) {
    fail(
      `${src.id}: checksum mismatch (locked ${entry.sha256}, file ${actual}). Nothing was used.`,
    );
  }
  if (entry.version !== src.version) {
    fail(`${src.id}: lock has version ${entry.version} but sources.ts pins ${src.version}`);
  }
  return bytes;
}

function sourceById<K extends Source['kind']>(id: string, kind: K): Extract<Source, { kind: K }> {
  const src = SOURCES.find((s) => s.id === id);
  if (!src || src.kind !== kind) fail(`Source ${id} (${kind}) is not defined in sources.ts`);
  return src as Extract<Source, { kind: K }>;
}

// ---------- KFGQPC Hafs v20 ----------

interface HafsData {
  ayahs: (AyahRef & { id: number; text: string })[];
  fontTtf: Uint8Array;
}

function parseHafs(zipBytes: Uint8Array): HafsData {
  const entries = unzipSync(zipBytes);
  const csvBytes = entries['Quran_text.csv'] ?? fail('Hafs_20.zip: Quran_text.csv not found');
  const fontTtf = entries['Hafs_20.ttf'] ?? fail('Hafs_20.zip: Hafs_20.ttf not found');

  const rows = parseCsv(decodeUtf8(csvBytes, 'Quran_text.csv'), 'Quran_text.csv');
  const header = rows.shift();
  if (header?.join(',') !== 'id,sura,aya,uthmani') {
    fail(`Quran_text.csv: unexpected header ${JSON.stringify(header)}`);
  }
  const ayahs = rows.map((r, index) => {
    if (r.length !== 4) fail(`Quran_text.csv row ${index + 2}: expected 4 fields, got ${r.length}`);
    const [id, sura, aya, text] = r as [string, string, string, string];
    if (text.length === 0) fail(`Quran_text.csv row ${index + 2}: empty text`);
    return {
      id: toInt(id, `Quran_text.csv row ${index + 2} id`),
      surah: toInt(sura, `Quran_text.csv row ${index + 2} sura`),
      ayah: toInt(aya, `Quran_text.csv row ${index + 2} aya`),
      text,
    };
  });
  return { ayahs, fontTtf };
}

// ---------- Tanzil simple-clean ----------

interface TanzilText {
  ayahs: (AyahRef & { text: string })[];
  /** The copyright block, verbatim (must be reproduced with derived files). */
  notice: string;
}

function parseTanzilText(bytes: Uint8Array): TanzilText {
  const lines = decodeUtf8(bytes, 'quran-simple-clean.txt').split(/\r?\n/);
  const notice = lines.filter((l) => l.startsWith('#')).join('\n');
  if (!notice.includes('Simple Clean, Version 1.1')) {
    fail('Tanzil simple-clean: header does not say "Simple Clean, Version 1.1"');
  }
  const ayahs = lines
    .filter((l) => l.length > 0 && !l.startsWith('#'))
    .map((l, index) => {
      const m = /^(\d+)\|(\d+)\|(.+)$/.exec(l) ?? fail(`Tanzil line ${index + 1}: bad format`);
      return {
        surah: toInt(m[1], 'Tanzil sura'),
        ayah: toInt(m[2], 'Tanzil aya'),
        text: m[3] ?? '',
      };
    });
  return { ayahs, notice };
}

// ---------- Tanzil metadata ----------

interface SurahMeta {
  index: number;
  ayas: number;
  start: number;
  name: string;
  tname: string;
  ename: string;
  type: string;
  order: number;
  rukus: number;
}
interface Marker {
  index: number;
  sura: number;
  aya: number;
  type?: string;
}
interface Metadata {
  version: string;
  surahs: SurahMeta[];
  juzs: Marker[];
  quarters: Marker[];
  manzils: Marker[];
  rukus: Marker[];
  pages: Marker[];
  sajdas: Marker[];
}

function parseMetadata(bytes: Uint8Array): Metadata {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    parseAttributeValue: false,
    // Every element is a list; attributes stay plain strings.
    isArray: (_name: string, _jpath: unknown, _isLeaf: boolean, isAttribute: boolean) =>
      !isAttribute,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped XML tree, validated field by field below
  const doc: any = parser.parse(decodeUtf8(bytes, 'quran-data.xml'));
  const quran = doc?.quran?.[0] ?? fail('quran-data.xml: no <quran> root');
  if (quran.type !== 'metadata' || quran.version !== '1.0') {
    fail(`quran-data.xml: expected metadata version 1.0, got ${quran.type} ${quran.version}`);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above
  const list = (group: string, item: string): any[] =>
    quran[group]?.[0]?.[item] ?? fail(`quran-data.xml: missing <${group}><${item}>`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above
  const marker = (m: any, label: string): Marker => ({
    index: toInt(m.index, `${label} index`),
    sura: toInt(m.sura, `${label} sura`),
    aya: toInt(m.aya, `${label} aya`),
    ...(typeof m.type === 'string' ? { type: m.type } : {}),
  });

  return {
    version: quran.version,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above
    surahs: list('suras', 'sura').map((s: any) => ({
      index: toInt(s.index, 'sura index'),
      ayas: toInt(s.ayas, 'sura ayas'),
      start: toInt(s.start, 'sura start'),
      name: String(s.name),
      tname: String(s.tname),
      ename: String(s.ename),
      type: String(s.type),
      order: toInt(s.order, 'sura order'),
      rukus: toInt(s.rukus, 'sura rukus'),
    })),
    juzs: list('juzs', 'juz').map((m) => marker(m, 'juz')),
    quarters: list('hizbs', 'quarter').map((m) => marker(m, 'quarter')),
    manzils: list('manzils', 'manzil').map((m) => marker(m, 'manzil')),
    rukus: list('rukus', 'ruku').map((m) => marker(m, 'ruku')),
    pages: list('pages', 'page').map((m) => marker(m, 'page')),
    sajdas: list('sajdas', 'sajda').map((m) => marker(m, 'sajda')),
  };
}

// ---------- QuranEnc translations ----------

interface TranslationRow extends AyahRef {
  id: number;
  text: string;
  footnotes: string | null;
}

function readTranslation(file: string, src: QuranEncTranslationSource): TranslationRow[] {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db
      .prepare('SELECT id, sura, aya, translation, footnotes FROM translations ORDER BY id')
      .all() as {
      id: number;
      sura: number;
      aya: number;
      translation: string | null;
      footnotes: string | null;
    }[];
    return rows.map((r) => {
      if (r.translation === null) fail(`${src.key}: ayah ${r.sura}:${r.aya} has no translation`);
      return {
        id: r.id,
        surah: r.sura,
        ayah: r.aya,
        text: r.translation,
        footnotes: r.footnotes !== null && r.footnotes.length > 0 ? r.footnotes : null,
      };
    });
  } finally {
    db.close();
  }
}

// ---------- Cross-checks ----------

function verifyOrder(label: string, ayahs: AyahRef[], expected: AyahRef[]): void {
  if (ayahs.length !== TOTAL_AYAHS)
    fail(`${label}: expected ${TOTAL_AYAHS} ayahs, got ${ayahs.length}`);
  ayahs.forEach((a, i) => {
    const e = expected[i];
    if (!e || a.surah !== e.surah || a.ayah !== e.ayah) {
      fail(`${label}: row ${i + 1} is ${a.surah}:${a.ayah}, expected ${e?.surah}:${e?.ayah}`);
    }
  });
}

/** For markers sorted by position, return the marker index covering each ayah position. */
function assignMarkers(markers: Marker[], posOf: (r: AyahRef) => number): Int32Array {
  const result = new Int32Array(TOTAL_AYAHS);
  const starts = markers.map((m) => ({
    index: m.index,
    pos: posOf({ surah: m.sura, ayah: m.aya }),
  }));
  starts.forEach((s, i) => {
    if (i === 0 && s.pos !== 0) fail('First marker does not start at 1:1');
    const prev = starts[i - 1];
    if (prev && s.pos <= prev.pos) fail(`Markers out of order at index ${s.index}`);
  });
  let current = 0;
  for (let pos = 0; pos < TOTAL_AYAHS; pos++) {
    while (current + 1 < starts.length && (starts[current + 1]?.pos ?? Infinity) <= pos) current++;
    result[pos] = starts[current]?.index ?? fail('No marker for ayah');
  }
  return result;
}

// ---------- Build ----------

const SCHEMA = `
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;

CREATE TABLE sources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  publisher TEXT NOT NULL,
  version TEXT NOT NULL,
  url TEXT NOT NULL,
  license_name TEXT NOT NULL,
  license_url TEXT NOT NULL,
  license_terms TEXT NOT NULL,
  notice TEXT,
  sha256 TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE surahs (
  number INTEGER PRIMARY KEY,
  ayah_count INTEGER NOT NULL,
  first_ayah_id INTEGER NOT NULL,
  name_arabic TEXT NOT NULL,
  name_transliterated TEXT NOT NULL,
  name_english TEXT NOT NULL,
  revelation_type TEXT NOT NULL,
  revelation_order INTEGER NOT NULL,
  ruku_count INTEGER NOT NULL
);

CREATE TABLE ayahs (
  id INTEGER PRIMARY KEY,
  surah INTEGER NOT NULL REFERENCES surahs(number),
  ayah INTEGER NOT NULL,
  text_uthmani TEXT NOT NULL,
  text_simple TEXT NOT NULL,
  page INTEGER NOT NULL,
  juz INTEGER NOT NULL,
  hizb_quarter INTEGER NOT NULL,
  manzil INTEGER NOT NULL,
  ruku INTEGER NOT NULL,
  sajda TEXT,
  UNIQUE (surah, ayah)
);

CREATE TABLE translation_editions (
  id TEXT PRIMARY KEY,
  quranenc_key TEXT NOT NULL,
  language TEXT NOT NULL,
  title TEXT NOT NULL,
  translator TEXT NOT NULL,
  version TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources(id)
) WITHOUT ROWID;

CREATE TABLE translations (
  edition_id TEXT NOT NULL REFERENCES translation_editions(id),
  ayah_id INTEGER NOT NULL REFERENCES ayahs(id),
  text TEXT NOT NULL,
  footnotes TEXT,
  PRIMARY KEY (edition_id, ayah_id)
) WITHOUT ROWID;

-- Arabic search: normalized copy of the Tanzil simple-clean text (search only, never displayed).
CREATE VIRTUAL TABLE ayahs_search USING fts5(
  text_normalized,
  tokenize = 'unicode61 remove_diacritics 2'
);

-- Manual location picker (GeoNames cities15000, trimmed).
CREATE TABLE cities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  ascii_name TEXT NOT NULL,
  search_key TEXT NOT NULL,
  arabic_search TEXT,
  country_code TEXT NOT NULL,
  country_name TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  population INTEGER NOT NULL
);
CREATE INDEX cities_search_key ON cities(search_key);

-- Word-level recitation timings from forced alignment (pipeline/align/align.py).
-- Valid only for the audio file with this SHA-256.
CREATE TABLE recitation_timings (
  reciter_id TEXT NOT NULL,
  surah INTEGER NOT NULL,
  audio_sha256 TEXT NOT NULL,
  ayahs_json TEXT NOT NULL,
  words_json TEXT NOT NULL,
  PRIMARY KEY (reciter_id, surah)
) WITHOUT ROWID;
`;

interface TimingFile {
  reciterId: string;
  surahs: Record<string, { sha256: string; ayahs: number[][]; words: number[][] }>;
}

/** Loads alignment output and keeps only surahs whose audio checksum matches the manifest. */
async function readTimings(): Promise<
  { reciterId: string; surah: number; t: TimingFile['surahs'][string] }[]
> {
  const manifestFile = path.join(APP_CONTENT_DIR, 'audio-manifest.json');
  const dir = path.join(APP_CONTENT_DIR, 'timings');
  if (!existsSync(manifestFile) || !existsSync(dir)) return [];
  const manifest = JSON.parse(await readFile(manifestFile, 'utf8')) as {
    reciters: { id: string; files: Record<string, { sha256: string }> }[];
  };
  const out: { reciterId: string; surah: number; t: TimingFile['surahs'][string] }[] = [];
  for (const reciter of manifest.reciters) {
    const file = path.join(dir, `${reciter.id}.json`);
    if (!existsSync(file)) continue;
    const timing = JSON.parse(await readFile(file, 'utf8')) as TimingFile;
    for (const [key, t] of Object.entries(timing.surahs)) {
      if (reciter.files[key]?.sha256 !== t.sha256) {
        console.log(`  timings ${reciter.id} ${key}: audio checksum differs, skipped`);
        continue;
      }
      out.push({ reciterId: reciter.id, surah: Number(key), t });
    }
  }
  return out;
}

// ---------- GeoNames ----------

interface City {
  id: number;
  name: string;
  asciiName: string;
  arabicNames: string[];
  countryCode: string;
  latitude: number;
  longitude: number;
  population: number;
}

const ARABIC_SCRIPT = /[؀-ۿ]/;

function parseCities(zipBytes: Uint8Array): City[] {
  const entries = unzipSync(zipBytes);
  const txt = entries['cities15000.txt'] ?? fail('cities15000.zip: cities15000.txt not found');
  const lines = decodeUtf8(txt, 'cities15000.txt')
    .split('\n')
    .filter((l) => l.length > 0);
  const cities = lines.map((line, i) => {
    const c = line.split('\t');
    if (c.length !== 19)
      fail(`cities15000.txt line ${i + 1}: expected 19 columns, got ${c.length}`);
    const latitude = Number(c[4]);
    const longitude = Number(c[5]);
    if (!Number.isFinite(latitude) || Math.abs(latitude) > 90)
      fail(`city line ${i + 1}: bad latitude`);
    if (!Number.isFinite(longitude) || Math.abs(longitude) > 180)
      fail(`city line ${i + 1}: bad longitude`);
    return {
      id: toInt(c[0], `city line ${i + 1} id`),
      name: c[1] ?? '',
      asciiName: c[2] ?? '',
      arabicNames: (c[3] ?? '').split(',').filter((n) => ARABIC_SCRIPT.test(n)),
      countryCode: c[8] ?? '',
      latitude,
      longitude,
      population: Number(c[14]) || 0,
    };
  });
  if (cities.length < 20000) fail(`cities15000.txt: only ${cities.length} cities`);
  return cities;
}

function parseCountries(bytes: Uint8Array): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of decodeUtf8(bytes, 'countryInfo.txt').split('\n')) {
    if (line.startsWith('#') || line.trim().length === 0) continue;
    const c = line.split('\t');
    if (c[0] && c[4]) map.set(c[0], c[4]);
  }
  if (map.size < 200) fail(`countryInfo.txt: only ${map.size} countries`);
  return map;
}

/** Lowercase ASCII key for prefix search ("new york" -> "new york"). */
function searchKey(s: string): string {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

async function main(): Promise<void> {
  const lock =
    (await readJsonIfExists<Record<string, LockEntry>>(LOCK_FILE)) ??
    fail('No sources.lock.json. Run npm run pipeline:fetch -- --lock first.');

  console.log('Verifying source checksums...');
  const hafsSrc = sourceById('kfgqpc-hafs', 'file');
  const tanzilSrc = sourceById('tanzil-simple-clean', 'file');
  const metaSrc = sourceById('tanzil-metadata', 'file');
  const translationSrcs = SOURCES.filter(
    (s): s is QuranEncTranslationSource => s.kind === 'quranenc-translation',
  );

  const hafs = parseHafs(await readVerified(hafsSrc, lock));
  const tanzil = parseTanzilText(await readVerified(tanzilSrc, lock));
  const meta = parseMetadata(await readVerified(metaSrc, lock));
  const translations = new Map<string, TranslationRow[]>();
  for (const src of translationSrcs) {
    await readVerified(src, lock);
    const file = path.join(SOURCES_DIR, src.id, lock[src.id]?.file ?? '');
    translations.set(src.id, readTranslation(file, src));
  }
  const cities = parseCities(await readVerified(sourceById('geonames-cities15000', 'file'), lock));
  const countries = parseCountries(
    await readVerified(sourceById('geonames-countryinfo', 'file'), lock),
  );
  console.log('  all checksums OK');

  console.log('Cross-checking structure...');
  if (meta.surahs.length !== TOTAL_SURAHS) fail(`metadata: ${meta.surahs.length} surahs`);
  const canonical: AyahRef[] = [];
  meta.surahs.forEach((s, i) => {
    if (s.index !== i + 1) fail(`metadata: surah ${i + 1} has index ${s.index}`);
    if (s.start !== canonical.length)
      fail(`metadata: surah ${s.index} start ${s.start} != ${canonical.length}`);
    for (let a = 1; a <= s.ayas; a++) canonical.push({ surah: s.index, ayah: a });
  });
  if (canonical.length !== TOTAL_AYAHS) fail(`metadata: ayah counts sum to ${canonical.length}`);

  verifyOrder('KFGQPC Quran_text.csv', hafs.ayahs, canonical);
  hafs.ayahs.forEach((a, i) => {
    if (a.id !== i + 1) fail(`KFGQPC: row ${i + 1} has id ${a.id}`);
  });
  verifyOrder('Tanzil simple-clean', tanzil.ayahs, canonical);
  for (const [id, rows] of translations) {
    verifyOrder(id, rows, canonical);
    rows.forEach((r, i) => {
      if (r.id !== i + 1) fail(`${id}: row ${i + 1} has id ${r.id}`);
    });
  }
  if (meta.pages.length !== 604) fail(`metadata: ${meta.pages.length} pages, expected 604`);
  if (meta.juzs.length !== 30) fail(`metadata: ${meta.juzs.length} juz, expected 30`);
  console.log(
    `  ${TOTAL_SURAHS} surahs, ${TOTAL_AYAHS} ayahs aligned across ${3 + translations.size} sources`,
  );

  const posIndex = new Map(canonical.map((r, i) => [`${r.surah}:${r.ayah}`, i]));
  const posOf = (r: AyahRef) =>
    posIndex.get(`${r.surah}:${r.ayah}`) ??
    fail(`metadata references unknown ayah ${r.surah}:${r.ayah}`);
  const pageOf = assignMarkers(meta.pages, posOf);
  const juzOf = assignMarkers(meta.juzs, posOf);
  const quarterOf = assignMarkers(meta.quarters, posOf);
  const manzilOf = assignMarkers(meta.manzils, posOf);
  const rukuOf = assignMarkers(meta.rukus, posOf);
  const sajdaOf = new Map(
    meta.sajdas.map((s) => [posOf({ surah: s.sura, ayah: s.aya }), s.type ?? 'unknown']),
  );

  console.log('Building assets/content/quran.db...');
  const dbFile = path.join(APP_CONTENT_DIR, 'quran.db');
  await rm(dbFile, { force: true });
  await writeFileEnsuringDir(path.join(APP_CONTENT_DIR, '.keep'), '');
  await rm(path.join(APP_CONTENT_DIR, '.keep'));
  const db = new DatabaseSync(dbFile);
  try {
    db.exec('PRAGMA journal_mode = DELETE; PRAGMA page_size = 4096;');
    db.exec(SCHEMA);
    db.exec('BEGIN');

    const insMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)');
    insMeta.run('schema_version', String(SCHEMA_VERSION));
    insMeta.run('built_at', new Date().toISOString());
    insMeta.run('ayah_count', String(TOTAL_AYAHS));
    insMeta.run('surah_count', String(TOTAL_SURAHS));
    // Words as written in the KFGQPC Uthmani text: whitespace-separated tokens that contain
    // at least one Arabic letter (standalone pause marks are not words). Same rule as align.py.
    const LETTER = /[ء-يٱ-ۓە]/;
    const wordCount = hafs.ayahs.reduce(
      (n, a) => n + a.text.split(/\s+/).filter((w) => LETTER.test(w)).length,
      0,
    );
    insMeta.run('uthmani_word_count', String(wordCount));
    console.log(`  ${wordCount} words in the Uthmani text`);

    const insSource = db.prepare(
      `INSERT INTO sources (id, title, publisher, version, url, license_name, license_url, license_terms, notice, sha256)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const src of SOURCES) {
      const entry = lock[src.id] ?? fail(`lock missing ${src.id}`);
      const isTanzil = src.id.startsWith('tanzil-');
      insSource.run(
        src.id,
        src.title,
        src.kind === 'file' ? src.publisher : `QuranEnc.com (translator: ${src.translator})`,
        src.version,
        src.kind === 'file' ? src.homepage : `https://quranenc.com/en/browse/${src.key}`,
        src.license.name,
        src.license.url,
        src.license.terms,
        isTanzil ? tanzil.notice : null,
        entry.sha256,
      );
    }

    const insSurah = db.prepare(
      `INSERT INTO surahs (number, ayah_count, first_ayah_id, name_arabic, name_transliterated, name_english,
         revelation_type, revelation_order, ruku_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const s of meta.surahs) {
      insSurah.run(
        s.index,
        s.ayas,
        s.start + 1,
        s.name,
        s.tname,
        s.ename,
        s.type,
        s.order,
        s.rukus,
      );
    }

    const insAyah = db.prepare(
      `INSERT INTO ayahs (id, surah, ayah, text_uthmani, text_simple, page, juz, hizb_quarter, manzil, ruku, sajda)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insSearch = db.prepare('INSERT INTO ayahs_search (rowid, text_normalized) VALUES (?, ?)');
    hafs.ayahs.forEach((a, pos) => {
      const simple = tanzil.ayahs[pos]?.text ?? fail(`Tanzil text missing at ${pos}`);
      insAyah.run(
        a.id,
        a.surah,
        a.ayah,
        a.text,
        simple,
        pageOf[pos] ?? 0,
        juzOf[pos] ?? 0,
        quarterOf[pos] ?? 0,
        manzilOf[pos] ?? 0,
        rukuOf[pos] ?? 0,
        sajdaOf.get(pos) ?? null,
      );
      insSearch.run(a.id, normalizeArabic(simple));
    });

    const insEdition = db.prepare(
      `INSERT INTO translation_editions (id, quranenc_key, language, title, translator, version, source_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const insTranslation = db.prepare(
      'INSERT INTO translations (edition_id, ayah_id, text, footnotes) VALUES (?, ?, ?, ?)',
    );
    for (const src of translationSrcs) {
      insEdition.run(
        src.language,
        src.key,
        src.language,
        src.title,
        src.translator,
        src.version,
        src.id,
      );
      for (const r of translations.get(src.id) ?? []) {
        insTranslation.run(src.language, r.id, r.text, r.footnotes);
      }
    }

    const insCity = db.prepare(
      `INSERT INTO cities (id, name, ascii_name, search_key, arabic_search, country_code, country_name,
         latitude, longitude, population) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const c of cities) {
      const arabic = [...new Set(c.arabicNames.map((n) => normalizeArabic(n)))].join('|');
      insCity.run(
        c.id,
        c.name,
        c.asciiName,
        searchKey(c.asciiName || c.name),
        arabic.length > 0 ? arabic : null,
        c.countryCode,
        countries.get(c.countryCode) ?? c.countryCode,
        c.latitude,
        c.longitude,
        c.population,
      );
    }
    console.log(`  ${cities.length} cities`);

    const insTiming = db.prepare(
      `INSERT INTO recitation_timings (reciter_id, surah, audio_sha256, ayahs_json, words_json)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const timings = await readTimings();
    for (const { reciterId, surah, t } of timings) {
      const ayahCount = meta.surahs[surah - 1]?.ayas;
      if (t.ayahs.length !== ayahCount) fail(`timings ${reciterId} ${surah}: wrong ayah count`);
      insTiming.run(reciterId, surah, t.sha256, JSON.stringify(t.ayahs), JSON.stringify(t.words));
    }
    console.log(`  ${timings.length} surah timings`);

    db.exec('COMMIT');
    db.exec("INSERT INTO ayahs_search(ayahs_search) VALUES ('optimize')");
    db.exec('VACUUM');

    // Read-back check: stored text must equal the source text exactly.
    const check = db.prepare('SELECT text_uthmani, text_simple FROM ayahs WHERE id = ?');
    hafs.ayahs.forEach((a, pos) => {
      const row = check.get(a.id) as { text_uthmani: string; text_simple: string } | undefined;
      if (row?.text_uthmani !== a.text || row.text_simple !== tanzil.ayahs[pos]?.text) {
        fail(`Read-back mismatch at ayah id ${a.id}`);
      }
    });
    const footnoteCounts = db
      .prepare('SELECT edition_id, count(footnotes) AS n FROM translations GROUP BY edition_id')
      .all() as { edition_id: string; n: number }[];
    console.log(
      '  footnotes per edition: ' + footnoteCounts.map((f) => `${f.edition_id}=${f.n}`).join(', '),
    );
  } finally {
    db.close();
  }

  const fontFile = path.join(APP_FONTS_DIR, 'Hafs_20.ttf');
  await writeFileEnsuringDir(fontFile, hafs.fontTtf);

  const dbBytes = new Uint8Array(await readFile(dbFile));
  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    files: {
      'assets/content/quran.db': { sha256: sha256(dbBytes), bytes: dbBytes.byteLength },
      'assets/fonts/Hafs_20.ttf': { sha256: sha256(hafs.fontTtf), bytes: hafs.fontTtf.byteLength },
    },
    sources: Object.fromEntries(
      SOURCES.map((s) => [s.id, { version: s.version, sha256: lock[s.id]?.sha256 }]),
    ),
  };
  await writeFileEnsuringDir(
    path.join(APP_CONTENT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
  );
  console.log(`  quran.db: ${(dbBytes.byteLength / 1024 / 1024).toFixed(1)} MB`);
  console.log(`  Hafs_20.ttf copied unchanged (${hafs.fontTtf.byteLength} bytes)`);
  console.log('Build complete.');
}

main().catch((err: unknown) => {
  console.error(`\nPIPELINE STOPPED: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
