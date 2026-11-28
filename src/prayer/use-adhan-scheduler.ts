import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { usePrayer } from '@/store/prayer-store';

import { cancelAdhanNotifications, scheduleAdhanNotifications } from './adhan-notifications';
import { formatTime } from './prayer-times';

/**
 * Keeps scheduled adhan notifications in line with the current settings.
 * Runs at app start (so the 7-day window keeps moving forward) and whenever
 * the location, method or adhan switches change.
 */
export function useAdhanScheduler(): void {
  const { t, i18n } = useTranslation();
  const location = usePrayer((s) => s.location);
  const method = usePrayer((s) => s.method);
  const madhab = usePrayer((s) => s.madhab);
  const adhanEnabled = usePrayer((s) => s.adhanEnabled);
  const adhanPrayers = usePrayer((s) => s.adhanPrayers);
  const language = i18n.language;

  useEffect(() => {
    if (!adhanEnabled || !location) {
      void cancelAdhanNotifications().catch(() => undefined);
      return;
    }
    void scheduleAdhanNotifications({
      location,
      prefs: { method, madhab },
      enabledPrayers: adhanPrayers,
      channelName: t('adhanChannelName'),
      title: (prayer) => t('adhanTitle', { prayer: t(prayer) }),
      body: (prayer, time) =>
        t('adhanBody', { prayer: t(prayer), time: formatTime(time, language) }),
    }).catch(() => undefined);
  }, [adhanEnabled, location, method, madhab, adhanPrayers, language, t]);
}
