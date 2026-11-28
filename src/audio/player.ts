import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { create } from 'zustand';

import { playableFile } from './downloads';
import { getReciter } from './manifest';

/**
 * One shared player for the whole app. Plays only downloaded, verified files,
 * so playback always works offline. Background play and lock-screen controls
 * come from expo-audio.
 */

let player: AudioPlayer | null = null;
let modeSet = false;

export function getPlayer(): AudioPlayer {
  if (!player) player = createAudioPlayer(null, { updateInterval: 500 });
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

interface NowPlaying {
  reciterId: string;
  surah: number;
  surahName: string;
}

interface PlayerState {
  nowPlaying: NowPlaying | null;
  /** Starts a downloaded surah. Returns false if the file is not downloaded and verified. */
  playSurah: (
    reciterId: string,
    surah: number,
    surahName: string,
    rate: number,
  ) => Promise<boolean>;
  toggle: () => void;
  stop: () => void;
  setRate: (rate: number) => void;
}

export const usePlayer = create<PlayerState>()((set, get) => ({
  nowPlaying: null,
  playSurah: async (reciterId, surah, surahName, rate) => {
    const file = playableFile(reciterId, surah);
    const reciter = getReciter(reciterId);
    if (!file || !reciter) return false;
    await ensureAudioMode();
    const p = getPlayer();
    const current = get().nowPlaying;
    if (!current || current.reciterId !== reciterId || current.surah !== surah) {
      p.replace({ uri: file.uri });
    }
    p.setPlaybackRate(rate);
    p.play();
    p.setActiveForLockScreen(true, { title: surahName, artist: reciter.nameEnglish });
    set({ nowPlaying: { reciterId, surah, surahName } });
    return true;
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
    set({ nowPlaying: null });
  },
  setRate: (rate) => getPlayer().setPlaybackRate(rate),
}));
