import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';

import {
  upcomingPrayers,
  type DailyPrayer,
  type LatLng,
  type PrayerPreferences,
} from './prayer-times';

/**
 * Android freezes a channel's sound once created, so a fixed channel gets a new id.
 * v1 ('adhan') wrongly asked for a custom sound file named "default".
 */
export const ADHAN_CHANNEL_ID = 'adhan-v2';
const OLD_CHANNEL_IDS = ['adhan'];
/** How far ahead notifications are scheduled. Rescheduled every time the app opens. */
export const SCHEDULE_DAYS = 7;

export interface AdhanScheduleInput {
  location: LatLng;
  prefs: PrayerPreferences;
  enabledPrayers: Record<DailyPrayer, boolean>;
  /** Localized notification text for each prayer. */
  title: (prayer: DailyPrayer) => string;
  body: (prayer: DailyPrayer, time: Date) => string;
  channelName: string;
}

/** Shows notifications even when the app is open. Call once at startup. */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function ensureChannel(name: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  for (const id of OLD_CHANNEL_IDS) {
    await Notifications.deleteNotificationChannelAsync(id).catch(() => undefined);
  }
  // No `sound` key: the channel then uses the phone's default notification sound.
  // (`sound` here means the file name of a custom sound bundled with the app.)
  await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ID, {
    name,
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 400, 200, 400],
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
}

/** Asks for notification permission. Returns true if notifications may be shown. */
export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Whether Android lets the app schedule exact alarms (otherwise times may drift by minutes). */
export async function hasExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Opens the system screen where the user can allow exact alarms. */
export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function cancelAdhanNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Replaces all scheduled adhan notifications with the upcoming ones.
 * Returns how many were scheduled.
 */
export async function scheduleAdhanNotifications(input: AdhanScheduleInput): Promise<number> {
  await cancelAdhanNotifications();
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return 0;
  await ensureChannel(input.channelName);

  const upcoming = upcomingPrayers(input.location, new Date(), input.prefs, SCHEDULE_DAYS).filter(
    (p) => input.enabledPrayers[p.prayer],
  );
  for (const { prayer, time } of upcoming) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: input.title(prayer),
        body: input.body(prayer, time),
        sound: true,
        data: { prayer },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: time,
        channelId: ADHAN_CHANNEL_ID,
      },
    });
  }
  return upcoming.length;
}
