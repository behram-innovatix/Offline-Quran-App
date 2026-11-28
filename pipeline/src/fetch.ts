/**
 * Stage 1: download every source, save its license page and metadata, and
 * verify SHA-256 checksums against pipeline/sources.lock.json.
 *
 *   npm run pipeline:fetch               verify against the lock file (normal run). Local
 *                                        copies that still match the lock are reused.
 *   npm run pipeline:fetch -- --lock     record checksums for new sources (or after a
 *                                        reviewed upstream update)
 *   npm run pipeline:fetch -- --refresh  ignore local copies and download everything again
 *
 * Any failure stops the pipeline. Nothing is ever substituted.
 */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import {
  LOCK_FILE,
  PipelineError,
  SOURCES_DIR,
  download,
  downloadJson,
  readJsonIfExists,
  sha256,
  writeFileEnsuringDir,
} from './lib.ts';
import { SOURCES, type QuranEncTranslationSource, type Source } from './sources.ts';

interface LockEntry {
  url: string;
  file: string;
  sha256: string;
  bytes: number;
  version: string;
}
type LockFile = Record<string, LockEntry>;

interface QuranEncListEntry {
  key: string;
  version: string;
  language_iso_code: string;
  title: string;
  description: string;
  last_update: number;
  database_uncompressed_url: string;
}

async function resolveQuranEnc(
  src: QuranEncTranslationSource,
  list: QuranEncListEntry[],
): Promise<{ url: string; listEntry: QuranEncListEntry }> {
  const entry = list.find((t) => t.key === src.key);
  if (!entry) {
    throw new PipelineError(`QuranEnc no longer lists translation "${src.key}". Stop and review.`);
  }
  if (entry.version !== src.version) {
    throw new PipelineError(
      `QuranEnc reports ${src.key} version ${entry.version}, but ${src.version} is pinned. ` +
        `Review the new version, update sources.ts, then run with --lock.`,
    );
  }
  if (!entry.database_uncompressed_url) {
    throw new PipelineError(`QuranEnc has no SQLite download for ${src.key}.`);
  }
  return { url: entry.database_uncompressed_url, listEntry: entry };
}

/** Returns the local copy if it exists and still matches the locked checksum. */
async function verifiedLocalCopy(
  src: Source,
  locked: LockEntry | undefined,
): Promise<Uint8Array | undefined> {
  if (!locked) return undefined;
  const file = path.join(SOURCES_DIR, src.id, locked.file);
  if (!existsSync(file)) return undefined;
  const bytes = new Uint8Array(await readFile(file));
  return sha256(bytes) === locked.sha256 ? bytes : undefined;
}

async function fetchOne(
  src: Source,
  quranEncList: QuranEncListEntry[],
  locked: LockEntry | undefined,
  refresh: boolean,
): Promise<{ id: string; entry: LockEntry }> {
  const dir = path.join(SOURCES_DIR, src.id);
  let url: string;
  let fileName: string;
  let extraMeta: Record<string, unknown> = {};

  if (src.kind === 'file') {
    url = src.url;
    fileName = src.fileName;
  } else {
    // Always checks the live version, even when a local copy exists.
    const resolved = await resolveQuranEnc(src, quranEncList);
    url = resolved.url;
    fileName = `${src.key}.sqlite`;
    extraMeta = { quranEncListEntry: resolved.listEntry };
  }

  // Some sources (GeoNames) are regenerated daily upstream; a verified local snapshot is reused.
  const local = refresh ? undefined : await verifiedLocalCopy(src, locked);
  if (local && locked && locked.version === src.version) {
    console.log(`  verified local copy of ${src.id}: ${locked.file} sha256=${locked.sha256}`);
    return { id: src.id, entry: locked };
  }

  const bytes = await download(url);
  const hash = sha256(bytes);
  await writeFileEnsuringDir(path.join(dir, fileName), bytes);

  const licensePage = await download(src.licensePageUrl);
  const licenseExt = src.licensePageUrl.endsWith('.txt') ? 'txt' : 'html';
  await writeFileEnsuringDir(path.join(dir, `license-page.${licenseExt}`), licensePage);

  const meta = {
    id: src.id,
    title: src.title,
    url,
    file: fileName,
    version: src.version,
    sha256: hash,
    bytes: bytes.byteLength,
    downloadedAt: new Date().toISOString(),
    license: src.license,
    licensePageUrl: src.licensePageUrl,
    ...extraMeta,
  };
  await writeFileEnsuringDir(path.join(dir, 'source.json'), JSON.stringify(meta, null, 2) + '\n');

  console.log(`  downloaded ${src.id}: ${fileName} (${bytes.byteLength} bytes) sha256=${hash}`);
  return {
    id: src.id,
    entry: { url, file: fileName, sha256: hash, bytes: bytes.byteLength, version: src.version },
  };
}

async function main(): Promise<void> {
  const writeLock = process.argv.includes('--lock');
  const refresh = process.argv.includes('--refresh');
  console.log('Fetching content sources...');
  const existingLock = (await readJsonIfExists<LockFile>(LOCK_FILE)) ?? {};

  const needsQuranEnc = SOURCES.some((s) => s.kind === 'quranenc-translation');
  const quranEncList = needsQuranEnc
    ? (
        await downloadJson<{ translations: QuranEncListEntry[] }>(
          'https://quranenc.com/api/v1/translations/list',
        )
      ).translations
    : [];

  const results: { id: string; entry: LockEntry }[] = [];
  for (const src of SOURCES) {
    results.push(await fetchOne(src, quranEncList, existingLock[src.id], refresh));
  }

  const current: LockFile = Object.fromEntries(results.map((r) => [r.id, r.entry]));

  if (writeLock) {
    await writeFileEnsuringDir(LOCK_FILE, JSON.stringify(current, null, 2) + '\n');
    console.log(
      `\nRecorded ${results.length} checksums in ${path.relative(process.cwd(), LOCK_FILE)}`,
    );
    return;
  }

  const lock = await readJsonIfExists<LockFile>(LOCK_FILE);
  if (!lock) {
    throw new PipelineError(
      'No sources.lock.json yet. Review the downloads, then run with --lock.',
    );
  }
  const problems: string[] = [];
  for (const { id, entry } of results) {
    const locked = lock[id];
    if (!locked) problems.push(`${id}: not in the lock file`);
    else if (locked.sha256 !== entry.sha256)
      problems.push(`${id}: checksum changed (locked ${locked.sha256}, got ${entry.sha256})`);
  }
  for (const id of Object.keys(lock)) {
    if (!current[id]) problems.push(`${id}: in the lock file but no longer a source`);
  }
  if (problems.length > 0) {
    throw new PipelineError(
      `Checksum verification FAILED. Nothing was used.\n  - ${problems.join('\n  - ')}\n` +
        'Review the upstream change. Only after review, run with --lock.',
    );
  }
  console.log(`\nAll ${results.length} sources match sources.lock.json.`);
}

main().catch((err: unknown) => {
  console.error(`\nPIPELINE STOPPED: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
