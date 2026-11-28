import { useColorScheme } from 'react-native';

const light = {
  background: '#FBFAF7',
  card: '#FFFFFF',
  text: '#1C1B19',
  textMuted: '#6B675F',
  accent: '#1F6F5C',
  accentText: '#FFFFFF',
  border: '#E4E0D8',
  chip: '#EFEBE3',
};

const dark: typeof light = {
  background: '#121412',
  card: '#1B1E1B',
  text: '#ECEAE4',
  textMuted: '#A29E95',
  accent: '#5FBFA4',
  accentText: '#0D1A16',
  border: '#2D312D',
  chip: '#262A26',
};

export type ThemeColors = typeof light;

export function useThemeColors(): ThemeColors {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Font family of the embedded KFGQPC Uthmanic Script Hafs font (file name without extension). */
export const QURAN_FONT_FAMILY = 'Hafs_20';
