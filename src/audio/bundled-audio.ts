import { Platform } from 'react-native';

import compressed from '../../assets/content/audio-compressed-manifest.json';

/**
 * The default reciter's complete recitation (all 114 surahs) is built into the Android
 * app by plugins/with-recitation-assets.js. To keep the app small it is the compressed
 * Opus set (made from the checksum-verified KFGQPC recordings, same length, so word
 * timings still apply). It is read straight from the app's assets: no download, offline.
 */
export const BUNDLED_RECITER_ID = 'hudhaifi';

/** File extension of the built-in files: must match what the build plugin copies. */
export const BUNDLED_EXTENSION =
  (compressed as { reciterId: string; extension: string }).reciterId === BUNDLED_RECITER_ID
    ? (compressed as { extension: string }).extension
    : 'mp3';

/** asset:/// URI of a built-in surah, or null if this reciter/platform has none. */
export function bundledAudioUri(reciterId: string, surah: number): string | null {
  if (Platform.OS !== 'android' || reciterId !== BUNDLED_RECITER_ID) return null;
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) return null;
  return `asset:///recitations/${BUNDLED_RECITER_ID}/${String(surah).padStart(3, '0')}.${BUNDLED_EXTENSION}`;
}
