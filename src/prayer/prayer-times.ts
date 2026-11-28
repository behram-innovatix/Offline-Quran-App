import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  type CalculationParameters,
} from 'adhan';

/** Calculation methods offered in settings (keys of adhan's CalculationMethod, minus "Other"). */
export const CALCULATION_METHODS = [
  'MuslimWorldLeague',
  'Karachi',
  'UmmAlQura',
  'Egyptian',
  'Dubai',
  'Kuwait',
  'Qatar',
  'Singapore',
  'Turkey',
  'Tehran',
  'NorthAmerica',
  'MoonsightingCommittee',
] as const;
export type CalculationMethodKey = (typeof CALCULATION_METHODS)[number];
export type AsrMadhab = 'shafi' | 'hanafi';

export interface PrayerPreferences {
  method: CalculationMethodKey;
  madhab: AsrMadhab;
}

export interface LatLng {
  latitude: number;
  longitude: number;
}

/** The five daily prayers (sunrise is shown but is not a prayer and gets no adhan). */
export const DAILY_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type DailyPrayer = (typeof DAILY_PRAYERS)[number];
export type PrayerTimeName = DailyPrayer | 'sunrise';
export const PRAYER_TIME_ORDER: readonly PrayerTimeName[] = [
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export type DayPrayerTimes = Record<PrayerTimeName, Date>;

export function isCalculationMethod(value: unknown): value is CalculationMethodKey {
  return typeof value === 'string' && (CALCULATION_METHODS as readonly string[]).includes(value);
}

export function calculationParameters(prefs: PrayerPreferences, at: LatLng): CalculationParameters {
  const params = CalculationMethod[prefs.method]();
  params.madhab = prefs.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(
    new Coordinates(at.latitude, at.longitude),
  );
  return params;
}

/** Prayer times for the calendar day of `date` (in the phone's time zone) at `at`. */
export function prayerTimesFor(at: LatLng, date: Date, prefs: PrayerPreferences): DayPrayerTimes {
  const times = new PrayerTimes(
    new Coordinates(at.latitude, at.longitude),
    date,
    calculationParameters(prefs, at),
  );
  return {
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  };
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** The next of the five daily prayers after `now` (rolls over to tomorrow's Fajr after Isha). */
export function nextPrayer(
  at: LatLng,
  now: Date,
  prefs: PrayerPreferences,
): { prayer: DailyPrayer; time: Date } {
  const today = prayerTimesFor(at, now, prefs);
  for (const prayer of DAILY_PRAYERS) {
    if (today[prayer].getTime() > now.getTime()) return { prayer, time: today[prayer] };
  }
  const tomorrow = prayerTimesFor(at, addDays(now, 1), prefs);
  return { prayer: 'fajr', time: tomorrow.fajr };
}

/** Upcoming prayer times for the next `days` days (starting today), skipping ones already past. */
export function upcomingPrayers(
  at: LatLng,
  now: Date,
  prefs: PrayerPreferences,
  days: number,
): { prayer: DailyPrayer; time: Date }[] {
  const out: { prayer: DailyPrayer; time: Date }[] = [];
  for (let i = 0; i < days; i++) {
    const day = prayerTimesFor(at, addDays(now, i), prefs);
    for (const prayer of DAILY_PRAYERS) {
      if (day[prayer].getTime() > now.getTime()) out.push({ prayer, time: day[prayer] });
    }
  }
  return out;
}

/**
 * A sensible default calculation method for the phone's region (ISO 3166 code).
 * The user can always change it in settings.
 */
export function defaultPreferencesForRegion(
  regionCode: string | null | undefined,
): PrayerPreferences {
  switch ((regionCode ?? '').toUpperCase()) {
    case 'PK':
    case 'IN':
    case 'BD':
    case 'AF':
      return { method: 'Karachi', madhab: 'hanafi' };
    case 'SA':
    case 'YE':
      return { method: 'UmmAlQura', madhab: 'shafi' };
    case 'EG':
    case 'SD':
    case 'LY':
      return { method: 'Egyptian', madhab: 'shafi' };
    case 'AE':
      return { method: 'Dubai', madhab: 'shafi' };
    case 'KW':
      return { method: 'Kuwait', madhab: 'shafi' };
    case 'QA':
      return { method: 'Qatar', madhab: 'shafi' };
    case 'SG':
    case 'MY':
    case 'ID':
    case 'BN':
      return { method: 'Singapore', madhab: 'shafi' };
    case 'TR':
      return { method: 'Turkey', madhab: 'hanafi' };
    case 'IR':
      return { method: 'Tehran', madhab: 'shafi' };
    case 'US':
    case 'CA':
      return { method: 'NorthAmerica', madhab: 'shafi' };
    default:
      return { method: 'MuslimWorldLeague', madhab: 'shafi' };
  }
}

/** "05:12" style local time. */
export function formatTime(date: Date, locale: string): string {
  return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

/** Remaining time as { hours, minutes } (rounded up to the next minute). */
export function timeUntil(target: Date, now: Date): { hours: number; minutes: number } {
  const totalMinutes = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60000));
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}
