import {
  ayahIdFor,
  parseAyahNumber,
  parseSurahNumber,
  toArabicIndicDigits,
} from '@/content/ayah-lookup';

describe('parseSurahNumber', () => {
  it.each([
    ['1', 1],
    ['114', 114],
    ['36', 36],
  ])('accepts %s', (input, expected) => {
    expect(parseSurahNumber(input)).toBe(expected);
  });

  it.each(['0', '115', '-1', '1.5', 'abc', '', '0001', undefined, null, 7])(
    'rejects %p',
    (input) => {
      expect(parseSurahNumber(input)).toBeNull();
    },
  );

  it('uses the first value when the route gives an array', () => {
    expect(parseSurahNumber(['2', '3'])).toBe(2);
  });
});

describe('parseAyahNumber', () => {
  it('accepts ayahs within the surah', () => {
    expect(parseAyahNumber('1', 7)).toBe(1);
    expect(parseAyahNumber('7', 7)).toBe(7);
  });

  it('rejects ayahs outside the surah', () => {
    expect(parseAyahNumber('0', 7)).toBeNull();
    expect(parseAyahNumber('8', 7)).toBeNull();
    expect(parseAyahNumber(undefined, 7)).toBeNull();
  });
});

describe('ayahIdFor', () => {
  // Shapes match the surahs table: firstAyahId is the global id of ayah 1.
  const first = { firstAyahId: 1, ayahCount: 7 };
  const second = { firstAyahId: 8, ayahCount: 286 };
  const last = { firstAyahId: 6231, ayahCount: 6 };

  it('maps the first and last ayah of a surah', () => {
    expect(ayahIdFor({ surah: 1, ayah: 1 }, first)).toBe(1);
    expect(ayahIdFor({ surah: 1, ayah: 7 }, first)).toBe(7);
    expect(ayahIdFor({ surah: 2, ayah: 1 }, second)).toBe(8);
    expect(ayahIdFor({ surah: 2, ayah: 286 }, second)).toBe(293);
  });

  it('maps the very last ayah to 6236', () => {
    expect(ayahIdFor({ surah: 114, ayah: 6 }, last)).toBe(6236);
  });

  it('returns null outside the surah', () => {
    expect(ayahIdFor({ surah: 1, ayah: 0 }, first)).toBeNull();
    expect(ayahIdFor({ surah: 1, ayah: 8 }, first)).toBeNull();
    expect(ayahIdFor({ surah: 1, ayah: 1.5 }, first)).toBeNull();
  });
});

describe('toArabicIndicDigits', () => {
  it('converts each digit', () => {
    expect(toArabicIndicDigits(0)).toBe('٠');
    expect(toArabicIndicDigits(286)).toBe('٢٨٦');
  });
});
