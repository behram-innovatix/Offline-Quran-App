import { foldLatinName, matchSurahs } from '@/db/search';

// Names exactly as stored in the database (Tanzil metadata spellings).
const surahs = [
  { number: 1, nameTransliterated: 'Al-Faatiha', nameEnglish: 'The Opening', nameArabic: 'ABC' },
  { number: 2, nameTransliterated: 'Al-Baqara', nameEnglish: 'The Cow', nameArabic: 'DEF' },
  {
    number: 3,
    nameTransliterated: 'Aal-i-Imraan',
    nameEnglish: 'The Family of Imraan',
    nameArabic: 'GHI',
  },
  { number: 18, nameTransliterated: 'Al-Kahf', nameEnglish: 'The Cave', nameArabic: 'JKL' },
  { number: 36, nameTransliterated: 'Yaseen', nameEnglish: 'Yaseen', nameArabic: 'MNO' },
  {
    number: 55,
    nameTransliterated: 'Ar-Rahmaan',
    nameEnglish: 'The Beneficent',
    // Generic Arabic letters built from code points (not a real surah name).
    nameArabic: '\u0628\u0645\u0646',
  },
];
const numbers = (q: string) => matchSurahs(surahs, q).map((s) => s.number);

describe('foldLatinName', () => {
  it('makes spelling variants equal', () => {
    expect(foldLatinName('Al-Faatiha')).toBe(foldLatinName('fatiha'));
    expect(foldLatinName('Yaseen')).toBe(foldLatinName('yasin'));
    expect(foldLatinName('Ar-Rahmaan')).toBe(foldLatinName('Rahman'));
    expect(foldLatinName('Al-Baqara')).toBe(foldLatinName('baqarah'));
  });
});

describe('matchSurahs', () => {
  it('finds surahs by everyday spellings of their names', () => {
    expect(numbers('fatiha')).toEqual([1]);
    expect(numbers('yasin')).toEqual([36]);
    expect(numbers('rahman')).toEqual([55]);
    expect(numbers('imran')[0]).toBe(3);
  });

  it('finds surahs by their English meaning', () => {
    expect(numbers('cow')).toEqual([2]);
    expect(numbers('the cave')).toEqual([18]);
  });

  it('finds a surah by number', () => {
    expect(numbers('36')).toEqual([36]);
    expect(numbers('115')).toEqual([]);
  });

  it('finds a surah by its Arabic name, ignoring diacritics', () => {
    expect(numbers('\u0628\u064E\u0645')).toEqual([55]);
  });

  it('returns nothing for empty or unmatched input', () => {
    expect(numbers('   ')).toEqual([]);
    expect(numbers('zzzz')).toEqual([]);
  });
});
