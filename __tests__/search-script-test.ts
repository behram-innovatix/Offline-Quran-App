import { detectScript, splitMatches, translationEditionsFor } from '@/db/search';

describe('detectScript', () => {
  it('detects the writing system of the query', () => {
    expect(detectScript('mercy')).toBe('latin');
    expect(detectScript('رحمة')).toBe('arabic');
    expect(detectScript('दया')).toBe('devanagari');
    expect(detectScript('দয়া')).toBe('bengali');
    expect(detectScript('123')).toBe('other');
  });
});

describe('translationEditionsFor', () => {
  it('searches English for Latin text and the matching translation otherwise', () => {
    expect(translationEditionsFor('latin')).toEqual(['en']);
    expect(translationEditionsFor('arabic')).toEqual(['ur']);
    expect(translationEditionsFor('devanagari')).toEqual(['hi']);
    expect(translationEditionsFor('bengali')).toEqual(['bn']);
    expect(translationEditionsFor('other')).toEqual([]);
  });
});

describe('splitMatches', () => {
  it('marks every case-insensitive match and keeps the text intact', () => {
    const parts = splitMatches('The Mercy and the mercy', 'mercy');
    expect(parts).toEqual([
      { text: 'The ', match: false },
      { text: 'Mercy', match: true },
      { text: ' and the ', match: false },
      { text: 'mercy', match: true },
    ]);
    expect(parts.map((p) => p.text).join('')).toBe('The Mercy and the mercy');
  });

  it('returns the whole text when there is no match or no query', () => {
    expect(splitMatches('abc', 'x')).toEqual([{ text: 'abc', match: false }]);
    expect(splitMatches('abc', '  ')).toEqual([{ text: 'abc', match: false }]);
  });
});
