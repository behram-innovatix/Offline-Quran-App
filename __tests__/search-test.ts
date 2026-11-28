import { citySearchKey, escapeLike } from '@/db/cities';
import { ayahOfTheDayId, buildArabicFtsQuery, isArabicQuery } from '@/db/search';

const BEH = 'ب';
const MEEM = 'م';
const ALEF = 'ا';
const ALEF_HAMZA = 'أ';
const FATHA = 'َ';

describe('buildArabicFtsQuery', () => {
  it('normalizes, quotes and prefix-matches each word', () => {
    expect(buildArabicFtsQuery(`${ALEF_HAMZA}${FATHA}${BEH} ${MEEM}${BEH}`)).toBe(
      `"${ALEF}${BEH}"* "${MEEM}${BEH}"*`,
    );
  });

  it('removes FTS operators and quotes from the input', () => {
    expect(buildArabicFtsQuery(`${BEH}${MEEM}" OR * NEAR(`)).toBe(`"${BEH}${MEEM}"*`);
  });

  it('returns null when nothing Arabic remains', () => {
    expect(buildArabicFtsQuery('  "*" ')).toBeNull();
  });
});

describe('isArabicQuery', () => {
  it('detects Arabic script', () => {
    expect(isArabicQuery(`${BEH}${MEEM}`)).toBe(true);
    expect(isArabicQuery('mercy')).toBe(false);
  });
});

describe('escapeLike', () => {
  it('escapes LIKE wildcards', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });
});

describe('citySearchKey', () => {
  it('lowercases and removes accents', () => {
    expect(citySearchKey('  Zürich ')).toBe('zurich');
    expect(citySearchKey('São Paulo')).toBe('sao paulo');
  });
});

describe('ayahOfTheDayId', () => {
  it('stays within 1..6236 and changes from day to day', () => {
    const ids = new Set<number>();
    for (let d = 0; d < 365; d++) {
      const id = ayahOfTheDayId(new Date(2026, 0, 1 + d));
      expect(id).toBeGreaterThanOrEqual(1);
      expect(id).toBeLessThanOrEqual(6236);
      ids.add(id);
    }
    expect(ids.size).toBe(365);
  });

  it('is the same all day', () => {
    expect(ayahOfTheDayId(new Date(2026, 4, 3, 0, 1))).toBe(
      ayahOfTheDayId(new Date(2026, 4, 3, 23, 59)),
    );
  });
});
