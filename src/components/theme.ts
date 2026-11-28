import { Platform, useColorScheme } from 'react-native';

import { amber, emerald, rose, zinc } from './palette';

/**
 * App theme built from the falah.io palette (Tailwind amber / emerald / rose / zinc).
 * Light: warm off-white (amber-50) with emerald accents. Dark: zinc with emerald accents.
 * All main text/background pairs meet WCAG AA contrast (checked when the palette was added).
 */
export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  border: string;
  chip: string;
  highlight: string;
  highlightText: string;
  recitingAyah: string;
  danger: string;
  /** Colour of card shadows. */
  shadow: string;
}

const light: ThemeColors = {
  background: amber[50],
  card: '#FFFFFF',
  text: zinc[900],
  textMuted: zinc[600],
  accent: emerald[700],
  accentText: '#FFFFFF',
  border: zinc[200],
  chip: emerald[50],
  /** Background behind the word being recited. */
  highlight: amber[200],
  highlightText: zinc[900],
  /** Background of the ayah being recited. */
  recitingAyah: amber[100],
  /** Errors and warnings (offline, permission denied…). */
  danger: rose[800],
  shadow: emerald[950],
};

const dark: ThemeColors = {
  background: zinc[950],
  card: zinc[900],
  text: zinc[100],
  textMuted: zinc[400],
  accent: emerald[400],
  accentText: emerald[950],
  border: zinc[800],
  chip: zinc[800],
  highlight: amber[800],
  highlightText: amber[50],
  recitingAyah: emerald[950],
  danger: rose[400],
  shadow: '#000000',
};

export function useThemeColors(): ThemeColors {
  return useColorScheme() === 'dark' ? dark : light;
}

/**
 * Font family of the embedded KFGQPC Uthmanic Script Hafs font.
 * Android refers to an embedded font by its file name; iOS by its PostScript name, which in
 * this font file is 'KFGQPCHAFSUthmanicScript-Regula' (truncated as published; read from the
 * font's name table).
 */
export const QURAN_FONT_FAMILY =
  Platform.select({ ios: 'KFGQPCHAFSUthmanicScript-Regula', default: 'Hafs_20' }) ?? 'Hafs_20';
