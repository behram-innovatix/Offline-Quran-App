import { useColorScheme } from 'react-native';

/**
 * Warm off-white / beige palette, chosen to be easy on the eyes.
 * Dark mode is a warm sepia (not pure black) with beige text.
 */
const light = {
  background: '#F4EEDF',
  card: '#FBF7EC',
  text: '#2E2A22',
  textMuted: '#6F6656',
  accent: '#3F6B4E',
  accentText: '#FBF7EC',
  border: '#E2D8C1',
  chip: '#EAE1CC',
  /** Background behind the word being recited. */
  highlight: '#E9D7A4',
  highlightText: '#2E2A22',
  /** Background of the ayah being recited. */
  recitingAyah: '#EFE5CC',
};

const dark: typeof light = {
  background: '#1C1913',
  card: '#26221A',
  text: '#E9E0CB',
  textMuted: '#A89D86',
  accent: '#C8A966',
  accentText: '#1C1913',
  border: '#3A3427',
  chip: '#302A20',
  highlight: '#6B5726',
  highlightText: '#FFF6DE',
  recitingAyah: '#2C271D',
};

export type ThemeColors = typeof light;

export function useThemeColors(): ThemeColors {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Font family of the embedded KFGQPC Uthmanic Script Hafs font (file name without extension). */
export const QURAN_FONT_FAMILY = 'Hafs_20';
