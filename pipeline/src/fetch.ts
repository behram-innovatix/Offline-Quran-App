/**
 * Stage 1: download every source, save its license page and metadata, and
 * verify SHA-256 checksums against pipeline/sources.lock.json.
 *
 *   npm run pipeline:fetch              verify against the lock file (normal run)
 *   npm run pipeline:fetch -- --lock    first run, or after a reviewed upstream update:
 *                                       record the checksums in the lock file
 *
 * Any failure stops the pipeline. Nothing is ever substituted.
 */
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

async function fetchOne(
  src: Source,
  quranEncList: QuranEncListEntry[],
): Promise<{ id: string; entry: LockEntry }> {
  const dir = path.join(SOURCES_DIR, src.id);
  let url: string;
  let fileName: string;
  let extraMeta: Record<string, unknown> = {};

  if (src.kind === 'file') {
    url = src.url;
    fileName = src.fileName;
  } else {
    const resolved = await resolveQuranEnc(src, quranEncList);
    url = resolved.url;
    fileName = `${src.key}.sqlite`;
    extraMeta = { quranEncListEntry: resolved.listEntry };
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
  console.log('Fetching content sources...');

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
    results.push(await fetchOne(src, quranEncList));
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
