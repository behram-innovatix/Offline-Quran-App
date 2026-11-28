import { router } from 'expo-router';

/** Opens the reader at a surah, optionally scrolled to an ayah. */
export function openSurah(surah: number, ayah?: number): void {
  router.push({
    pathname: '/surah/[number]',
    params: ayah ? { number: String(surah), ayah: String(ayah) } : { number: String(surah) },
  });
}
