/**
 * End-to-end check of word highlighting logic: playSurah with timings, then the
 * player reports positions, and the highlight store must point at the right word.
 */
type Listener = (status: { currentTime: number; isLoaded: boolean }) => void;

const mockListeners: Listener[] = [];
const mockPlayer = {
  playing: false,
  isLoaded: true,
  addListener: jest.fn((_event: string, cb: Listener) => {
    mockListeners.push(cb);
    return { remove: () => mockListeners.splice(mockListeners.indexOf(cb), 1) };
  }),
  replace: jest.fn(),
  play: jest.fn(),
  pause: jest.fn(),
  seekTo: jest.fn(async () => undefined),
  setPlaybackRate: jest.fn(),
  setActiveForLockScreen: jest.fn(),
  clearLockScreenControls: jest.fn(),
};

jest.mock('expo-audio', () => ({
  createAudioPlayer: () => mockPlayer,
  setAudioModeAsync: async () => undefined,
}));

jest.mock('@/audio/downloads', () => ({
  bundledAsset: () => 'asset:///recitations/hudhaifi/112.mp3',
  playableFile: () => null,
  ensureOnline: async () => undefined,
  OfflineError: class OfflineError extends Error {},
  useDownloads: { getState: () => ({ start: async () => undefined }) },
}));

import { getReciter } from '@/audio/manifest';
import { usePlayer } from '@/audio/player';
import { useHighlight, type SurahTimings } from '@/audio/timings';

function emit(seconds: number) {
  for (const cb of [...mockListeners]) cb({ currentTime: seconds, isLoaded: true });
}

describe('word highlighting while playing', () => {
  const sha = getReciter('hudhaifi')!.files['112']!.sha256;
  const timings: SurahTimings = {
    reciterId: 'hudhaifi',
    surah: 112,
    audioSha256: sha,
    ayahs: [
      [2000, 4000],
      [4000, 6000],
      [6000, 8000],
      [8000, 10000],
    ],
    words: [
      [0, 0, 5, 500],
      [1, 0, 3, 2000],
      [1, 4, 9, 3000],
      [2, 0, 6, 4000],
    ],
  };

  it('follows the recited word and clears on stop', async () => {
    await usePlayer.getState().playSurah('hudhaifi', 112, 'Al-Ikhlas', 1, timings);
    expect(mockPlayer.play).toHaveBeenCalled();
    expect(usePlayer.getState().nowPlaying?.synced).toBe(true);

    emit(0.1);
    expect(useHighlight.getState().current).toBeNull();
    emit(0.6);
    expect(useHighlight.getState().current).toEqual({
      surah: 112,
      ayah: 0,
      charStart: 0,
      charEnd: 5,
    });
    emit(3.2);
    expect(useHighlight.getState().current).toEqual({
      surah: 112,
      ayah: 1,
      charStart: 4,
      charEnd: 9,
    });
    emit(4.5);
    expect(useHighlight.getState().current?.ayah).toBe(2);

    usePlayer.getState().stop();
    expect(useHighlight.getState().current).toBeNull();
  });

  it('ignores timings made from a different recording', async () => {
    await usePlayer
      .getState()
      .playSurah('hudhaifi', 112, 'Al-Ikhlas', 1, { ...timings, audioSha256: 'other' });
    expect(usePlayer.getState().nowPlaying?.synced).toBe(false);
    emit(3.2);
    expect(useHighlight.getState().current).toBeNull();
    usePlayer.getState().stop();
  });
});
