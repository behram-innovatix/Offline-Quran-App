import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PIPELINE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PROJECT_DIR = path.resolve(PIPELINE_DIR, '..');
export const SOURCES_DIR = path.join(PIPELINE_DIR, 'sources');
export const LOCK_FILE = path.join(PIPELINE_DIR, 'sources.lock.json');
export const APP_CONTENT_DIR = path.join(PROJECT_DIR, 'assets', 'content');
export const APP_FONTS_DIR = path.join(PROJECT_DIR, 'assets', 'fonts');

/** Thrown for any problem that must stop the pipeline. */
export class PipelineError extends Error {
  override name = 'PipelineError';
}

export function sha256(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Downloads a URL over HTTPS only. Redirects must also stay on HTTPS. */
export async function download(url: string): Promise<Uint8Array> {
  if (!url.startsWith('https://')) {
    throw new PipelineError(`Refusing non-HTTPS URL: ${url}`);
  }
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'quran-offline-content-pipeline' },
    signal: AbortSignal.timeout(180_000),
  });
  if (!res.url.startsWith('https://')) {
    throw new PipelineError(`Redirected to a non-HTTPS URL: ${res.url}`);
  }
  if (!res.ok) {
    throw new PipelineError(`Download failed (${res.status} ${res.statusText}): ${url}`);
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.byteLength === 0) {
    throw new PipelineError(`Download returned an empty file: ${url}`);
  }
  return bytes;
}

export async function downloadJson<T>(url: string): Promise<T> {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await download(url));
  return JSON.parse(text) as T;
}

export async function writeFileEnsuringDir(file: string, data: Uint8Array | string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
}

export async function readJsonIfExists<T>(file: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw err;
  }
}

/** Strict UTF-8 decoding: invalid bytes stop the pipeline instead of being replaced. */
export function decodeUtf8(bytes: Uint8Array, label: string): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new PipelineError(`${label} is not valid UTF-8`);
  }
}
