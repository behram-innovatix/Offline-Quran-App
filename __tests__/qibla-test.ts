import { isFacingQibla, normalizeDegrees, qiblaBearing, turnAngle } from '@/prayer/qibla';

// Independent great-circle initial-bearing formula, used to cross-check the adhan library.
const KAABA = { latitude: 21.4225241, longitude: 39.8261818 };
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
function greatCircleBearing(from: { latitude: number; longitude: number }) {
  const φ1 = rad(from.latitude);
  const φ2 = rad(KAABA.latitude);
  const Δλ = rad(KAABA.longitude - from.longitude);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

describe('qiblaBearing', () => {
  it.each([
    ['South Asia', { latitude: 24.86, longitude: 67.0 }],
    ['West Africa', { latitude: 14.7, longitude: -17.4 }],
    ['Europe', { latitude: 51.5, longitude: -0.12 }],
    ['North America', { latitude: 40.7, longitude: -74.0 }],
    ['South-East Asia', { latitude: -6.2, longitude: 106.8 }],
    ['Southern hemisphere', { latitude: -33.9, longitude: 151.2 }],
  ])('matches the great-circle bearing from %s', (_name, place) => {
    expect(Math.abs(turnAngle(qiblaBearing(place), greatCircleBearing(place)))).toBeLessThan(0.5);
  });

  it('points south from directly north of the Kaaba and north from directly south', () => {
    expect(qiblaBearing({ latitude: 30, longitude: KAABA.longitude })).toBeCloseTo(180, 0);
    expect(
      normalizeDegrees(qiblaBearing({ latitude: 10, longitude: KAABA.longitude }) + 180),
    ).toBeCloseTo(180, 0);
  });
});

describe('turnAngle', () => {
  it('returns the shortest signed turn', () => {
    expect(turnAngle(0, 90)).toBe(90);
    expect(turnAngle(90, 0)).toBe(-90);
    expect(turnAngle(350, 10)).toBe(20);
    expect(turnAngle(10, 350)).toBe(-20);
    expect(turnAngle(0, 180)).toBe(180);
  });
});

describe('isFacingQibla', () => {
  it('uses a tolerance in degrees', () => {
    expect(isFacingQibla(258, 260)).toBe(true);
    expect(isFacingQibla(250, 260)).toBe(false);
    expect(isFacingQibla(359, 2, 5)).toBe(true);
  });
});
