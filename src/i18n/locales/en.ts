/** English interface text. Quran and translation text never go here. */
export const en = {
  appName: 'The Noble Quran',
  surahs: 'Surahs',
  settings: 'Settings',
  credits: 'Credits',
  continueReading: 'Continue reading',
  surahAyah: 'Surah {{surah}}, ayah {{ayah}}',
  // Every surah has at least 3 ayahs, so a single plural form is enough.
  ayahCount: '{{count}} ayahs',
  meccan: 'Meccan',
  medinan: 'Medinan',
  loading: 'Loading…',
  loadError: 'Could not load the Quran content. Please restart the app.',
  surahNotFound: 'This surah does not exist.',
  translation: 'Translation',
  translationOff: 'Off',
  footnotes: 'Footnotes',
  showFootnotes: 'Show footnotes',
  hideFootnotes: 'Hide footnotes',
  interfaceLanguage: 'Interface language',
  followPhone: 'Phone setting',
  arabicTextSize: 'Arabic text size',
  sizeSmall: 'Small',
  sizeMedium: 'Medium',
  sizeLarge: 'Large',
  about: 'About',
  aboutText:
    'Free forever. No ads, no tracking, no accounts. Everything stays on your phone and works offline.',
  creditsIntro:
    'This app uses the following sources. Their text is shown unchanged, as their licenses require.',
  version: 'Version {{version}}',
  license: 'License',
  terms: 'Terms',
  openLink: 'Open website',
  sourceNotice: 'Original notice',
  softwareTitle: 'Software',
  softwareText:
    'Built with Expo and React Native (MIT), expo-sqlite, react-native-mmkv, zustand, FlashList, i18next and adhan (all MIT licensed).',
  juz: 'Juz {{juz}}',
  page: 'Page {{page}}',
  sajda: 'Sajda',
};

export type TranslationKeys = keyof typeof en;
