import { Platform } from 'react-native';

/**
 * The default reciter's complete recitation (all 114 surahs) is built into the Android
 * app by plugins/with-recitation-assets.js (verified against audio-manifest.json).
 * It is read straight from the app's assets: no download, fully offline.
 */
export const BUNDLED_RECITER_ID = 'hudhaifi';

/** asset:/// URI of a built-in surah, or null if this reciter/platform has none. */
export function bundledAudioUri(reciterId: string, surah: number): string | null {
  if (Platform.OS !== 'android' || reciterId !== BUNDLED_RECITER_ID) return null;
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) return null;
  return `asset:///recitations/${BUNDLED_RECITER_ID}/${String(surah).padStart(3, '0')}.mp3`;
}
