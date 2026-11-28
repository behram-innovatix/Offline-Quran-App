import {
  formatHijri,
  gregorianToJdn,
  intlUmmAlQura,
  jdnToTabularHijri,
  tabularHijriToJdn,
  toHijri,
} from '@/utils/hijri';

describe('gregorianToJdn', () => {
  it('increases by exactly one per day across month and year ends', () => {
    let prev = gregorianToJdn(2023, 12, 25);
    for (let i = 1; i < 800; i++) {
      const d = new Date(2023, 11, 25 + i);
      const jdn = gregorianToJdn(d.getFullYear(), d.getMonth() + 1, d.getDate());
      expect(jdn - prev).toBe(1);
      prev = jdn;
    }
  });
});

describe('tabular Hijri calendar', () => {
  it('round-trips every day over several years', () => {
    const start = gregorianToJdn(2020, 1, 1);
    for (let jdn = start; jdn < start + 3000; jdn++) {
      const h = jdnToTabularHijri(jdn);
      expect(h.day).toBeGreaterThanOrEqual(1);
      expect(h.day).toBeLessThanOrEqual(30);
      expect(h.month).toBeGreaterThanOrEqual(1);
      expect(h.month).toBeLessThanOrEqual(12);
      expect(tabularHijriToJdn(h)).toBe(jdn);
    }
  });

  it('moves forward one day at a time, with months of 29 or 30 days', () => {
    const start = gregorianToJdn(2024, 1, 1);
    let monthLength = 0;
    let prev = jdnToTabularHijri(start);
    for (let jdn = start + 1; jdn < start + 1500; jdn++) {
      const h = jdnToTabularHijri(jdn);
      if (h.month === prev.month) {
        expect(h.day).toBe(prev.day + 1);
        monthLength = h.day;
      } else {
        expect(h.day).toBe(1);
        if (monthLength > 0) expect([29, 30]).toContain(monthLength);
      }
      prev = h;
    }
  });

  it('stays within 2 days of the Umm al-Qura calendar (checked against Intl in Node)', () => {
    const sample = intlUmmAlQura(new Date(2026, 0, 1, 12));
    if (!sample) return; // Intl without the calendar: nothing to compare against.
    for (let i = 0; i < 1500; i += 7) {
      const d = new Date(2025, 0, 1 + i, 12);
      const intl = intlUmmAlQura(d)!;
      const tab = jdnToTabularHijri(gregorianToJdn(d.getFullYear(), d.getMonth() + 1, d.getDate()));
      expect(Math.abs(tabularHijriToJdn(intl) - tabularHijriToJdn(tab))).toBeLessThanOrEqual(2);
    }
  });
});

describe('toHijri', () => {
  it('applies the day adjustment', () => {
    const d = new Date(2026, 5, 10, 9);
    const base = tabularHijriToJdn(toHijri(d, 0));
    expect(tabularHijriToJdn(toHijri(d, 1))).toBe(base + 1);
    expect(tabularHijriToJdn(toHijri(d, -2))).toBe(base - 2);
  });
});

describe('formatHijri', () => {
  it('formats in English and Arabic', () => {
    expect(formatHijri({ day: 1, month: 9, year: 1447 }, 'en')).toBe('1 Ramadan 1447 AH');
    expect(formatHijri({ day: 10, month: 12, year: 1447 }, 'ar')).toBe('10 ذو الحجة 1447 هـ');
  });
});
