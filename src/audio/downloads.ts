import { Directory, DownloadTask, File, Paths, type DownloadPauseState } from 'expo-file-system';
import * as Network from 'expo-network';
import { create } from 'zustand';

import { storage } from '@/store/storage';

import { BUNDLED_AUDIO, BUNDLED_RECITER_ID } from './bundled-audio';
import { RECITERS, getReciter, surahFileFor, type ReciterInfo } from './manifest';

/** Metro asset id of a surah shipped inside the app, or null. */
export function bundledAsset(reciterId: string, surah: number): number | null {
  return reciterId === BUNDLED_RECITER_ID ? (BUNDLED_AUDIO[surah] ?? null) : null;
}

/**
 * Recitation downloads: app-private storage, resumable, and verified against
 * the bundled SHA-256 list before a file is ever played.
 */

export class OfflineError extends Error {
  override name = 'OfflineError';
}
export class VerificationError extends Error {
  override name = 'VerificationError';
}

export type DownloadStatus =
  | { state: 'none' }
  | { state: 'downloading'; progress: number }
  | { state: 'paused'; progress: number }
  | { state: 'verifying' }
  | { state: 'done' }
  /** Shipped inside the app; always available offline. */
  | { state: 'bundled' }
  | { state: 'error'; kind: 'offline' | 'verify' | 'failed' };

export function downloadKey(reciterId: string, surah: number): string {
  return `${reciterId}:${surah}`;
}

function reciterDir(reciterId: string): Directory {
  return new Directory(Paths.document, 'recitations', reciterId);
}

function finalFile(reciter: ReciterInfo, surah: number): File | null {
  const f = surahFileFor(reciter, surah);
  return f ? new File(reciterDir(reciter.id), f.fileName) : null;
}

function partFile(reciter: ReciterInfo, surah: number): File | null {
  const f = surahFileFor(reciter, surah);
  return f ? new File(reciterDir(reciter.id), `${f.fileName}.part`) : null;
}

const VERIFIED_PREFIX = 'audio-verified:';
const PAUSED_PREFIX = 'audio-paused:';

/** A downloaded, verified file ready to play, or null. */
export function playableFile(reciterId: string, surah: number): File | null {
  const reciter = getReciter(reciterId);
  if (!reciter) return null;
  const meta = surahFileFor(reciter, surah);
  const file = finalFile(reciter, surah);
  if (!meta || !file?.exists) return null;
  // Verified once after download (full SHA-256); later checks compare size and the stored hash.
  const verified = storage.getString(VERIFIED_PREFIX + downloadKey(reciterId, surah));
  return verified === meta.sha256 && file.size === meta.bytes ? file : null;
}

/** Throws OfflineError when the phone clearly has no internet connection. */
export async function ensureOnline(): Promise<void> {
  try {
    const state = await Network.getNetworkStateAsync();
    if (state.isConnected === false || state.isInternetReachable === false) {
      throw new OfflineError();
    }
  } catch (err) {
    if (err instanceof OfflineError) throw err;
    // If the network state cannot be read, try the download anyway.
  }
}

const activeTasks = new Map<string, DownloadTask>();

interface DownloadsState {
  statuses: Record<string, DownloadStatus>;
  setStatus: (key: string, status: DownloadStatus) => void;
  refresh: () => void;
  start: (reciterId: string, surah: number) => Promise<void>;
  pause: (reciterId: string, surah: number) => Promise<void>;
  remove: (reciterId: string, surah: number) => void;
  /** Downloads every surah of a reciter that is not yet on the phone, one after another. */
  startAll: (reciterId: string) => Promise<void>;
  removeAll: (reciterId: string) => void;
}

export const useDownloads = create<DownloadsState>()((set, get) => ({
  statuses: {},
  setStatus: (key, status) => set((s) => ({ statuses: { ...s.statuses, [key]: status } })),

  /** Reads what is on disk (call once at startup and after deletes). */
  refresh: () => {
    const statuses: Record<string, DownloadStatus> = {};
    for (const reciter of RECITERS) {
      for (let surah = 1; surah <= 114; surah++) {
        const key = downloadKey(reciter.id, surah);
        if (activeTasks.has(key)) continue;
        if (bundledAsset(reciter.id, surah) !== null) statuses[key] = { state: 'bundled' };
        else if (playableFile(reciter.id, surah)) statuses[key] = { state: 'done' };
        else if (storage.getString(PAUSED_PREFIX + key))
          statuses[key] = { state: 'paused', progress: 0 };
      }
    }
    set((s) => {
      const merged = { ...statuses };
      for (const key of activeTasks.keys()) {
        const current = s.statuses[key];
        if (current) merged[key] = current;
      }
      return { statuses: merged };
    });
  },

  start: async (reciterId, surah) => {
    const key = downloadKey(reciterId, surah);
    const reciter = getReciter(reciterId);
    const meta = reciter ? surahFileFor(reciter, surah) : null;
    const target = reciter ? finalFile(reciter, surah) : null;
    const part = reciter ? partFile(reciter, surah) : null;
    if (!reciter || !meta || !target || !part || activeTasks.has(key)) return;
    if (bundledAsset(reciterId, surah) !== null || playableFile(reciterId, surah)) return;
    const { setStatus } = get();

    try {
      await ensureOnline();
    } catch {
      setStatus(key, { state: 'error', kind: 'offline' });
      throw new OfflineError();
    }

    const dir = reciterDir(reciterId);
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });

    const onProgress = ({
      bytesWritten,
      totalBytes,
    }: {
      bytesWritten: number;
      totalBytes: number;
    }) => {
      const total = totalBytes > 0 ? totalBytes : meta.bytes;
      setStatus(key, { state: 'downloading', progress: Math.min(1, bytesWritten / total) });
    };

    // Resume a download paused earlier (also after the app was closed), else start fresh.
    const saved = storage.getString(PAUSED_PREFIX + key);
    let task: DownloadTask;
    let resumed = false;
    if (saved) {
      try {
        task = DownloadTask.fromSavable(JSON.parse(saved) as DownloadPauseState, { onProgress });
        resumed = true;
      } catch {
        storage.remove(PAUSED_PREFIX + key);
        if (part.exists) part.delete();
        task = File.createDownloadTask(meta.url, part, { onProgress });
      }
    } else {
      if (part.exists) part.delete();
      task = File.createDownloadTask(meta.url, part, { onProgress });
    }
    activeTasks.set(key, task);
    setStatus(key, { state: 'downloading', progress: 0 });

    try {
      const result = resumed ? await task.resumeAsync() : await task.downloadAsync();
      if (result === null) return; // paused
      storage.remove(PAUSED_PREFIX + key);

      setStatus(key, { state: 'verifying' });
      const downloaded = new File(result.uri);
      const hash = await downloaded.digest('SHA-256');
      if (hash !== meta.sha256 || downloaded.size !== meta.bytes) {
        downloaded.delete();
        setStatus(key, { state: 'error', kind: 'verify' });
        throw new VerificationError();
      }
      if (target.exists) target.delete();
      downloaded.move(target);
      storage.set(VERIFIED_PREFIX + key, meta.sha256);
      setStatus(key, { state: 'done' });
    } catch (err) {
      if (err instanceof VerificationError) throw err;
      storage.remove(PAUSED_PREFIX + key);
      if (part.exists) part.delete();
      setStatus(key, { state: 'error', kind: 'failed' });
      throw err;
    } finally {
      activeTasks.delete(key);
    }
  },

  pause: async (reciterId, surah) => {
    const key = downloadKey(reciterId, surah);
    const task = activeTasks.get(key);
    if (!task) return;
    await task.pauseAsync();
    try {
      storage.set(PAUSED_PREFIX + key, JSON.stringify(task.savable()));
    } catch {
      // Not resumable on this platform; it will restart from the beginning.
    }
    const current = get().statuses[key];
    get().setStatus(key, {
      state: 'paused',
      progress: current?.state === 'downloading' ? current.progress : 0,
    });
  },

  remove: (reciterId, surah) => {
    const key = downloadKey(reciterId, surah);
    if (bundledAsset(reciterId, surah) !== null) return; // shipped with the app
    activeTasks.get(key)?.cancel();
    activeTasks.delete(key);
    const reciter = getReciter(reciterId);
    if (reciter) {
      const f = finalFile(reciter, surah);
      const p = partFile(reciter, surah);
      if (f?.exists) f.delete();
      if (p?.exists) p.delete();
    }
    storage.remove(VERIFIED_PREFIX + key);
    storage.remove(PAUSED_PREFIX + key);
    get().setStatus(key, { state: 'none' });
  },

  startAll: async (reciterId) => {
    await ensureOnline();
    for (let surah = 1; surah <= 114; surah++) {
      const s = get().statuses[downloadKey(reciterId, surah)];
      if (s?.state === 'done' || s?.state === 'bundled') continue;
      try {
        await get().start(reciterId, surah);
      } catch (err) {
        if (err instanceof OfflineError) throw err;
        // A single failed surah does not stop the rest; it shows as failed in the list.
      }
    }
  },

  removeAll: (reciterId) => {
    for (let surah = 1; surah <= 114; surah++) get().remove(reciterId, surah);
  },
}));

/** Bytes used by verified downloads of one reciter. */
export function usedBytes(reciterId: string): number {
  const reciter = getReciter(reciterId);
  if (!reciter) return 0;
  let total = 0;
  for (let surah = 1; surah <= 114; surah++) {
    if (playableFile(reciterId, surah)) total += reciter.files[String(surah)]?.bytes ?? 0;
  }
  return total;
}
