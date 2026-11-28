import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioSource,
  type AudioStatus,
} from 'expo-audio';
import { create } from 'zustand';

import { bundledAsset, ensureOnline, OfflineError, playableFile, useDownloads } from './downloads';
import { getReciter, surahFileFor } from './manifest';
import { findWordIndex, setHighlight, type SurahTimings } from './timings';

/**
 * One shared player for the whole app. Source order:
 *   1. shipped inside the app (bundled),
 *   2. downloaded and verified on the phone,
 *   3. streamed from the internet, while the file is saved and verified in the
 *      background so it plays offline next time.
 * Background play and lock-screen controls come from expo-audio.
 */

export type PlaySource = 'bundled' | 'saved' | 'stream';

let player: AudioPlayer | null = null;
let modeSet = false;
let timings: SurahTimings | null = null;
let playingSurah: number | null = null;

function onStatus(status: AudioStatus): void {
  if (!timings || playingSurah === null) return;
  const i = findWordIndex(timings.words, status.currentTime * 1000);
  const w = i >= 0 ? timings.words[i] : undefined;
  setHighlight(w ? { surah: playingSurah, ayah: w[0], charStart: w[1], charEnd: w[2] } : null);
}

export function getPlayer(): AudioPlayer {
  if (!player) {
    player = createAudioPlayer(null, { updateInterval: 100 });
    player.addListener('playbackStatusUpdate', onStatus);
  }
  return player;
}

async function ensureAudioMode(): Promise<void> {
  if (modeSet) return;
  await setAudioModeAsync({
    shouldPlayInBackground: true,
    playsInSilentMode: true,
    interruptionMode: 'doNotMix',
  });
  modeSet = true;
}

/** Resolves true once the player has loaded its source, false after 	imeoutMs. */
function waitUntilLoaded(p: AudioPlayer, timeoutMs: number): Promise<boolean> {
  if (p.isLoaded) return Promise.resolve(true);
  return new Promise((resolve) => {
    const sub = p.addListener('playbackStatusUpdate', (s) => {
      if (s.isLoaded) {
        clearTimeout(timer);
        sub.remove();
        resolve(true);
      }
    });
    const timer = setTimeout(() => {
      sub.remove();
      resolve(p.isLoaded);
    }, timeoutMs);
  });
}

/** Where a surah would play from right now (null = needs the internet). */
export function localSource(
  reciterId: string,
  surah: number,
): { source: AudioSource; kind: PlaySource } | null {
  const asset = bundledAsset(reciterId, surah);
  if (asset !== null) return { source: { uri: asset }, kind: 'bundled' };
  const file = playableFile(reciterId, surah);
  if (file) return { source: { uri: file.uri }, kind: 'saved' };
  return null;
}

interface NowPlaying {
  reciterId: string;
  surah: number;
  surahName: string;
  kind: PlaySource;
  /** Word highlighting is available for this recording. */
  synced: boolean;
}

interface PlayerState {
  nowPlaying: NowPlaying | null;
  /**
   * Plays a surah from the best available source. Throws OfflineError when it is
   * not on the phone and there is no internet connection.
   */
  playSurah: (
    reciterId: string,
    surah: number,
    surahName: string,
    rate: number,
    surahTimings: SurahTimings | null,
  ) => Promise<void>;
  toggle: () => void;
  stop: () => void;
  setRate: (rate: number) => void;
}

export const usePlayer = create<PlayerState>()((set, get) => ({
  nowPlaying: null,
  playSurah: async (reciterId, surah, surahName, rate, surahTimings) => {
    const reciter = getReciter(reciterId);
    const meta = reciter ? surahFileFor(reciter, surah) : null;
    if (!reciter || !meta) return;

    let local = localSource(reciterId, surah);
    if (!local) {
      await ensureOnline(); // throws OfflineError with no connection
      // Save for offline use in the background; a failure here does not stop playback.
      void useDownloads
        .getState()
        .start(reciterId, surah)
        .catch(() => undefined);
      local = { source: { uri: meta.url }, kind: 'stream' };
    }

    await ensureAudioMode();
    const p = getPlayer();
    const current = get().nowPlaying;
    if (!current || current.reciterId !== reciterId || current.surah !== surah) {
      p.replace(local.source);
      // A build without the built-in recitation (e.g. an older development build) cannot
      // open asset:/// files: fall back to streaming instead of staying silent.
      if (local.kind === 'bundled' && !(await waitUntilLoaded(p, 4000))) {
        await ensureOnline();
        local = { source: { uri: meta.url }, kind: 'stream' };
        p.replace(local.source);
      }
    }
    // Timings are only used with the exact recording they were made from.
    timings = surahTimings && surahTimings.audioSha256 === meta.sha256 ? surahTimings : null;
    playingSurah = surah;
    p.setPlaybackRate(rate);
    p.play();
    p.setActiveForLockScreen(true, { title: surahName, artist: reciter.nameEnglish });
    set({
      nowPlaying: { reciterId, surah, surahName, kind: local.kind, synced: timings !== null },
    });
  },
  toggle: () => {
    const p = getPlayer();
    if (p.playing) p.pause();
    else if (get().nowPlaying) p.play();
  },
  stop: () => {
    const p = getPlayer();
    p.pause();
    void p.seekTo(0);
    p.clearLockScreenControls();
    timings = null;
    playingSurah = null;
    setHighlight(null);
    set({ nowPlaying: null });
  },
  setRate: (rate) => getPlayer().setPlaybackRate(rate),
}));

export { OfflineError };
