/**
 * Builds assets/content/audio-manifest.json: the SHA-256 and size of every
 * per-surah recitation file, so the app can verify each download on the phone
 * before playing it.
 *
 *   npm run pipeline:audio
 *
 * Files are streamed and hashed, not stored. Each file must carry the KFGQPC
 * copyright tag ("Reserved For KFGQPC") in its ID3 header, or the run stops.
 */
import { createHash } from 'node:crypto';
import path from 'node:path';

import { APP_CONTENT_DIR, PipelineError, writeFileEnsuringDir } from './lib.ts';

export interface ReciterSource {
  id: string;
  nameEnglish: string;
  nameArabic: string;
  /** URL with {NNN} for the zero-padded surah number. */
  urlTemplate: string;
  sourceNote: string;
}

/** Decided 2026-11-28: KFGQPC recordings mirrored on mp3quran.net (official host is offline). */
export const RECITERS: readonly ReciterSource[] = [
  {
    id: 'hudhaifi',
    nameEnglish: 'Ali Al-Hudhaifi',
    nameArabic: 'علي الحذيفي',
    urlTemplate: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/{NNN}.mp3',
    sourceNote: 'KFGQPC recording (ID3: "Reserved For KFGQPC"), Hafs, mirrored by mp3quran.net',
  },
  {
    id: 'ayyub',
    nameEnglish: 'Muhammad Ayyub',
    nameArabic: 'محمد أيوب',
    urlTemplate: 'https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/{NNN}.mp3',
    sourceNote: 'KFGQPC recording (ID3: "Reserved For KFGQPC"), Hafs, mirrored by mp3quran.net',
  },
];

export const AUDIO_LICENSE = {
  name: 'KFGQPC free-use permission for its recitation recordings',
  url: 'https://web.archive.org/web/20250730/https://qurancomplex.gov.sa/en/sounds/',
  terms:
    'King Fahd Glorious Quran Printing Complex offers its recitation recordings for free general use in computer apps (statement on its former recitations page, archived 2025). Recordings are used unchanged.',
};

const KFGQPC_TAG = 'Reserved For KFGQPC';
const CONCURRENCY = 4;

export function surahFileUrl(template: string, surah: number): string {
  return template.replace('{NNN}', String(surah).padStart(3, '0'));
}

interface FileEntry {
  sha256: string;
  bytes: number;
}

async function hashUrl(url: string): Promise<FileEntry & { tagged: boolean }> {
  if (!url.startsWith('https://')) throw new PipelineError(`Refusing non-HTTPS URL: ${url}`);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'quran-offline-content-pipeline' },
    signal: AbortSignal.timeout(600_000),
  });
  if (!res.ok || !res.body) throw new PipelineError(`Download failed (${res.status}): ${url}`);
  const hash = createHash('sha256');
  let bytes = 0;
  let head = Buffer.alloc(0);
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    hash.update(chunk);
    bytes += chunk.byteLength;
    if (head.length < 4096) head = Buffer.concat([head, Buffer.from(chunk)]).subarray(0, 4096);
  }
  // ID3 text frames may be Latin-1 or UTF-16; check both encodings.
  const tagged =
    head.includes(Buffer.from(KFGQPC_TAG, 'latin1')) ||
    head.includes(Buffer.from(KFGQPC_TAG, 'utf16le'));
  return { sha256: hash.digest('hex'), bytes, tagged };
}

async function runPool<T>(items: T[], worker: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < items.length) {
        const item = items[next++] as T;
        await worker(item);
      }
    }),
  );
}

async function main(): Promise<void> {
  const manifest: {
    generatedAt: string;
    license: typeof AUDIO_LICENSE;
    reciters: (Omit<ReciterSource, 'urlTemplate'> & {
      urlTemplate: string;
      totalBytes: number;
      files: Record<string, FileEntry>;
    })[];
  } = { generatedAt: new Date().toISOString(), license: AUDIO_LICENSE, reciters: [] };

  for (const reciter of RECITERS) {
    console.log(`Hashing ${reciter.nameEnglish} (114 files)...`);
    const files: Record<string, FileEntry> = {};
    let done = 0;
    const surahs = Array.from({ length: 114 }, (_, i) => i + 1);
    await runPool(surahs, async (surah) => {
      const url = surahFileUrl(reciter.urlTemplate, surah);
      let result: Awaited<ReturnType<typeof hashUrl>> | undefined;
      for (let attempt = 1; attempt <= 3 && !result; attempt++) {
        try {
          result = await hashUrl(url);
        } catch (err) {
          if (attempt === 3) throw err;
        }
      }
      if (!result) throw new PipelineError(`No result for ${url}`);
      if (!result.tagged) {
        throw new PipelineError(`${url} does not carry the "${KFGQPC_TAG}" tag. Stopping.`);
      }
      files[String(surah)] = { sha256: result.sha256, bytes: result.bytes };
      done += 1;
      if (done % 10 === 0 || done === 114) console.log(`  ${done}/114`);
    });
    const totalBytes = Object.values(files).reduce((s, f) => s + f.bytes, 0);
    manifest.reciters.push({ ...reciter, totalBytes, files: sortKeys(files) });
    console.log(`  total ${(totalBytes / 1024 / 1024).toFixed(0)} MB`);
  }

  const out = path.join(APP_CONTENT_DIR, 'audio-manifest.json');
  await writeFileEnsuringDir(out, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Wrote ${path.relative(process.cwd(), out)}`);
}

function sortKeys<T>(o: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(o).sort((a, b) => Number(a[0]) - Number(b[0])));
}

main().catch((err: unknown) => {
  console.error(`\nPIPELINE STOPPED: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
