import {
  DAILY_PRAYERS,
  PRAYER_TIME_ORDER,
  defaultPreferencesForRegion,
  nextPrayer,
  prayerTimesFor,
  timeUntil,
  upcomingPrayers,
  type PrayerPreferences,
} from '@/prayer/prayer-times';

// A mid-latitude test location and a fixed date (times are compared to each other, not to memorized values).
const place = { latitude: 24.86, longitude: 67.0 };
const date = new Date(2026, 2, 15, 12, 0, 0);
const shafi: PrayerPreferences = { method: 'MuslimWorldLeague', madhab: 'shafi' };

describe('prayerTimesFor', () => {
  it('returns times in the correct daily order', () => {
    const t = prayerTimesFor(place, date, shafi);
    for (let i = 1; i < PRAYER_TIME_ORDER.length; i++) {
      const prev = PRAYER_TIME_ORDER[i - 1]!;
      const cur = PRAYER_TIME_ORDER[i]!;
      expect(t[cur].getTime()).toBeGreaterThan(t[prev].getTime());
    }
  });

  it('puts every time on the requested calendar day (or within a day)', () => {
    const t = prayerTimesFor(place, date, shafi);
    for (const name of PRAYER_TIME_ORDER) {
      expect(Math.abs(t[name].getTime() - date.getTime())).toBeLessThan(24 * 3600 * 1000);
    }
  });

  it('gives a later Asr for the Hanafi method than for Shafi', () => {
    const s = prayerTimesFor(place, date, shafi);
    const h = prayerTimesFor(place, date, { ...shafi, madhab: 'hanafi' });
    expect(h.asr.getTime()).toBeGreaterThan(s.asr.getTime());
    expect(h.dhuhr.getTime()).toBe(s.dhuhr.getTime());
  });

  it('changes Fajr when the calculation method changes', () => {
    const mwl = prayerTimesFor(place, date, shafi);
    const egypt = prayerTimesFor(place, date, { ...shafi, method: 'Egyptian' });
    expect(egypt.fajr.getTime()).not.toBe(mwl.fajr.getTime());
  });
});

describe('nextPrayer', () => {
  it('finds the next prayer later today', () => {
    const t = prayerTimesFor(place, date, shafi);
    const justAfterDhuhr = new Date(t.dhuhr.getTime() + 60_000);
    expect(nextPrayer(place, justAfterDhuhr, shafi)).toEqual({ prayer: 'asr', time: t.asr });
  });

  it("rolls over to tomorrow's Fajr after Isha", () => {
    const t = prayerTimesFor(place, date, shafi);
    const afterIsha = new Date(t.isha.getTime() + 60_000);
    const next = nextPrayer(place, afterIsha, shafi);
    expect(next.prayer).toBe('fajr');
    expect(next.time.getTime()).toBeGreaterThan(afterIsha.getTime());
    expect(next.time.getTime() - afterIsha.getTime()).toBeLessThan(24 * 3600 * 1000);
  });
});

describe('upcomingPrayers', () => {
  it('lists five prayers per future day and none in the past', () => {
    const t = prayerTimesFor(place, date, shafi);
    const now = new Date(t.dhuhr.getTime() + 60_000); // after Fajr and Dhuhr today
    const list = upcomingPrayers(place, now, shafi, 3);
    expect(list).toHaveLength(3 + 5 + 5);
    expect(list.every((p) => p.time.getTime() > now.getTime())).toBe(true);
    expect(list.map((p) => p.prayer).slice(0, 3)).toEqual(['asr', 'maghrib', 'isha']);
    expect(new Set(list.map((p) => p.prayer))).toEqual(new Set(DAILY_PRAYERS));
  });
});

describe('defaultPreferencesForRegion', () => {
  it('uses Karachi and Hanafi in South Asia', () => {
    expect(defaultPreferencesForRegion('PK')).toEqual({ method: 'Karachi', madhab: 'hanafi' });
    expect(defaultPreferencesForRegion('bd')).toEqual({ method: 'Karachi', madhab: 'hanafi' });
  });

  it('uses Umm al-Qura in Saudi Arabia and MWL as the fallback', () => {
    expect(defaultPreferencesForRegion('SA').method).toBe('UmmAlQura');
    expect(defaultPreferencesForRegion(undefined)).toEqual({
      method: 'MuslimWorldLeague',
      madhab: 'shafi',
    });
  });
});

describe('timeUntil', () => {
  it('rounds up to whole minutes', () => {
    const now = new Date(2026, 0, 1, 10, 0, 0);
    expect(timeUntil(new Date(2026, 0, 1, 11, 30, 10), now)).toEqual({ hours: 1, minutes: 31 });
    expect(timeUntil(new Date(2026, 0, 1, 9, 0, 0), now)).toEqual({ hours: 0, minutes: 0 });
  });
});
