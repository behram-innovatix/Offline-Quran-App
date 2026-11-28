import { findWordIndex, splitAtWord, type TimedWord } from '@/audio/timings';

const words: TimedWord[] = [
  [0, 0, 4, 1000],
  [1, 0, 3, 2500],
  [1, 4, 9, 3100],
  [2, 0, 6, 5000],
];

describe('findWordIndex', () => {
  it('returns -1 before the first word', () => {
    expect(findWordIndex(words, 0)).toBe(-1);
    expect(findWordIndex(words, 999)).toBe(-1);
  });

  it('returns the last word that has started', () => {
    expect(findWordIndex(words, 1000)).toBe(0);
    expect(findWordIndex(words, 2499)).toBe(0);
    expect(findWordIndex(words, 2500)).toBe(1);
    expect(findWordIndex(words, 4000)).toBe(2);
    expect(findWordIndex(words, 99999)).toBe(3);
  });

  it('handles an empty list', () => {
    expect(findWordIndex([], 1000)).toBe(-1);
  });
});

describe('splitAtWord', () => {
  it('splits the unchanged text at character offsets', () => {
    expect(splitAtWord('abc defg hi', 4, 8)).toEqual(['abc ', 'defg', ' hi']);
    expect(splitAtWord('abc defg hi', 4, 8).join('')).toBe('abc defg hi');
  });

  it('clamps offsets outside the text', () => {
    expect(splitAtWord('abc', 2, 10)).toEqual(['ab', 'c', '']);
    expect(splitAtWord('abc', -3, 1)).toEqual(['', 'a', 'bc']);
  });
});
