import { Coordinates, Qibla } from 'adhan';

import type { LatLng } from './prayer-times';

/** Qibla direction in degrees clockwise from true north (0 to 360), from the adhan library. */
export function qiblaBearing(at: LatLng): number {
  return normalizeDegrees(Qibla(new Coordinates(at.latitude, at.longitude)));
}

export function normalizeDegrees(deg: number): number {
  const d = deg % 360;
  return d < 0 ? d + 360 : d;
}

/**
 * Angle to turn from the phone's heading to face the Qibla, in -180..180
 * (positive = turn right / clockwise).
 */
export function turnAngle(heading: number, bearing: number): number {
  const diff = normalizeDegrees(bearing - heading);
  return diff > 180 ? diff - 360 : diff;
}

/** True when the phone points within `tolerance` degrees of the Qibla. */
export function isFacingQibla(heading: number, bearing: number, tolerance = 5): boolean {
  return Math.abs(turnAngle(heading, bearing)) <= tolerance;
}
