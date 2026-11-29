import {
  DEFAULT_KHATM_ITEMS,
  QURANIC_DUAS,
  reciteProgress,
  reciteTap,
  type ReciteState,
} from '@/content/khatm-defaults';
import { clampRepeat, isValidAyahRange } from '@/db/khatm';

describe('reciteTap', () => {
  it('repeats an item the set number of times, then moves on', () => {
    const repeats = [1, 3, 1];
    let s: ReciteState = { index: 0, done: 0 };
    let r = reciteTap(s, repeats);
    expect(r).toEqual({ state: { index: 1, done: 0 }, finished: false });
    s = r.state;
    r = reciteTap(s, repeats);
    expect(r.state).toEqual({ index: 1, done: 1 });
    r = reciteTap(r.state, repeats);
    expect(r.state).toEqual({ index: 1, done: 2 });
    r = reciteTap(r.state, repeats);
    expect(r.state).toEqual({ index: 2, done: 0 });
    r = reciteTap(r.state, repeats);
    expect(r.finished).toBe(true);
  });

  it('treats a repeat below 1 as 1', () => {
    expect(reciteTap({ index: 0, done: 0 }, [0, 1]).state).toEqual({ index: 1, done: 0 });
  });
});

describe('reciteProgress', () => {
  it('counts every repeat of every item', () => {
    const repeats = [1, 3];
    expect(reciteProgress({ index: 0, done: 0 }, repeats)).toBe(0);
    expect(reciteProgress({ index: 1, done: 1 }, repeats)).toBeCloseTo(2 / 4);
    expect(reciteProgress({ index: 2, done: 0 }, repeats)).toBe(1);
  });
});

describe('isValidAyahRange', () => {
  it('accepts ranges inside the surah and "to the end"', () => {
    expect(isValidAyahRange(1, null, 7)).toBe(true);
    expect(isValidAyahRange(3, 5, 7)).toBe(true);
    expect(isValidAyahRange(7, 7, 7)).toBe(true);
  });
  it('rejects ranges outside the surah or backwards', () => {
    expect(isValidAyahRange(0, 3, 7)).toBe(false);
    expect(isValidAyahRange(5, 3, 7)).toBe(false);
    expect(isValidAyahRange(1, 8, 7)).toBe(false);
    expect(isValidAyahRange(1.5, 3, 7)).toBe(false);
  });
});

describe('clampRepeat', () => {
  it('keeps repeats between 1 and 1000', () => {
    expect(clampRepeat(0)).toBe(1);
    expect(clampRepeat(3.4)).toBe(3);
    expect(clampRepeat(5000)).toBe(1000);
    expect(clampRepeat(Number.NaN)).toBe(1);
  });
});

describe('khatm presets', () => {
  it('store only references with sane values (text comes from the database)', () => {
    for (const item of DEFAULT_KHATM_ITEMS) {
      expect(item.repeat).toBeGreaterThanOrEqual(1);
      if (item.kind === 'ayahs') {
        expect(item.surah).toBeGreaterThanOrEqual(1);
        expect(item.surah).toBeLessThanOrEqual(114);
        expect(item.ayahFrom).toBeGreaterThanOrEqual(1);
        if (item.ayahTo !== null) expect(item.ayahTo).toBeGreaterThanOrEqual(item.ayahFrom);
        expect(Object.keys(item)).not.toContain('text');
      }
    }
    for (const d of QURANIC_DUAS) {
      expect(d.surah).toBeGreaterThanOrEqual(1);
      expect(d.surah).toBeLessThanOrEqual(114);
      expect(d.ayah).toBeGreaterThanOrEqual(1);
    }
  });
});
