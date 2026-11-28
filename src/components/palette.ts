/**
 * Colour scales (Tailwind CSS v4 amber, emerald, rose, zinc — the palette used by falah.io).
 * The originals are OKLCH; these hex values are exact sRGB conversions (CSS Color 4 formulas).
 */
export const amber = {
  50: '#FFFBEB',
  100: '#FEF3C6',
  200: '#FEE685',
  300: '#FFD230',
  400: '#FFB900',
  500: '#FE9A00',
  600: '#E17100',
  700: '#BB4D00',
  800: '#973C00',
  900: '#7B3306',
} as const;

export const emerald = {
  50: '#ECFDF5',
  100: '#D0FAE5',
  200: '#A4F4CF',
  300: '#5EE9B5',
  400: '#00D492',
  500: '#00BC7D',
  600: '#009966',
  700: '#007A55',
  800: '#006045',
  900: '#004F3B',
  950: '#002C22',
} as const;

export const rose = {
  50: '#FFF1F2',
  300: '#FFA1AD',
  400: '#FF637E',
  500: '#FF2056',
  800: '#A50036',
} as const;

export const zinc = {
  50: '#FAFAFA',
  100: '#F4F4F5',
  200: '#E4E4E7',
  300: '#D4D4D8',
  400: '#9F9FA9',
  500: '#71717B',
  600: '#52525C',
  700: '#3F3F46',
  800: '#27272A',
  900: '#18181B',
  950: '#09090B',
} as const;
