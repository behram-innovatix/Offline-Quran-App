import * as Location from 'expo-location';

import type { LatLng } from './prayer-times';

export type GpsResult =
  | { status: 'ok'; position: LatLng }
  | { status: 'denied' }
  | { status: 'services-off' }
  | { status: 'error' };

/**
 * Asks for location permission (only called when the user opens Prayer or Qibla
 * and taps "Use my location") and reads the position. Nothing leaves the phone.
 */
export async function getGpsPosition(): Promise<GpsResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== Location.PermissionStatus.GRANTED) return { status: 'denied' };
    if (!(await Location.hasServicesEnabledAsync())) return { status: 'services-off' };

    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
    const pos =
      last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return {
      status: 'ok',
      position: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
    };
  } catch {
    return { status: 'error' };
  }
}

/** Whether location permission was already granted (does not prompt). */
export async function hasLocationPermission(): Promise<boolean> {
  try {
    const p = await Location.getForegroundPermissionsAsync();
    return p.status === Location.PermissionStatus.GRANTED;
  } catch {
    return false;
  }
}
