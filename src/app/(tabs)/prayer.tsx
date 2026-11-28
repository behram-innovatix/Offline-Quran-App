import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { HijriDateText } from '@/components/hijri-date-text';
import { ChoiceChips } from '@/components/choice-chips';
import { LocationPicker } from '@/components/location-picker';
import { useThemeColors } from '@/components/theme';
import {
  hasExactAlarmPermission,
  requestExactAlarmPermission,
  requestNotificationPermission,
} from '@/prayer/adhan-notifications';
import {
  CALCULATION_METHODS,
  DAILY_PRAYERS,
  PRAYER_TIME_ORDER,
  formatTime,
  nextPrayer,
  prayerTimesFor,
  type AsrMadhab,
  type CalculationMethodKey,
} from '@/prayer/prayer-times';
import { usePrayer } from '@/store/prayer-store';
import { useNow } from '@/utils/use-now';

export default function PrayerScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <LocationPicker />
      <TodayTimes />
      <AdhanSettings />
      <CalculationSettings />
    </ScrollView>
  );
}

function TodayTimes() {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const location = usePrayer((s) => s.location);
  const method = usePrayer((s) => s.method);
  const madhab = usePrayer((s) => s.madhab);
  const now = useNow();
  if (!location) {
    return (
      <Card title={t('prayerTimes')}>
        <Text style={{ color: colors.text }}>{t('setLocationPrompt')}</Text>
      </Card>
    );
  }
  const prefs = { method, madhab };
  const times = prayerTimesFor(location, now, prefs);
  const next = nextPrayer(location, now, prefs);
  const dateLabel = now.toLocaleDateString(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <Card title={`${t('today')} · ${dateLabel}`}>
      <HijriDateText style={{ color: colors.accent, fontWeight: '600' }} />
      {PRAYER_TIME_ORDER.map((name) => {
        const isNext = name === next.prayer && next.time.getTime() === times[name].getTime();
        return (
          <View
            key={name}
            style={[
              styles.timeRow,
              isNext && { backgroundColor: colors.accent },
              { borderBottomColor: colors.border },
            ]}
          >
            <Text
              style={[
                styles.timeName,
                { color: isNext ? colors.accentText : colors.text },
                name === 'sunrise' && !isNext && { color: colors.textMuted },
              ]}
            >
              {t(name)}
            </Text>
            <Text style={[styles.timeValue, { color: isNext ? colors.accentText : colors.text }]}>
              {formatTime(times[name], i18n.language)}
            </Text>
          </View>
        );
      })}
    </Card>
  );
}

function AdhanSettings() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const adhanEnabled = usePrayer((s) => s.adhanEnabled);
  const setAdhanEnabled = usePrayer((s) => s.setAdhanEnabled);
  const adhanPrayers = usePrayer((s) => s.adhanPrayers);
  const setAdhanPrayer = usePrayer((s) => s.setAdhanPrayer);
  const [denied, setDenied] = useState(false);
  const [exact, setExact] = useState(true);

  // Re-check the exact-alarm permission when returning from the system settings screen.
  useEffect(() => {
    const check = () => void hasExactAlarmPermission().then(setExact);
    check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, []);

  const toggle = async (value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermission();
      setDenied(!granted);
      if (!granted) return;
    }
    setAdhanEnabled(value);
  };

  return (
    <Card title={t('adhanNotifications')}>
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: colors.text }]}>
          {t('adhanNotificationsHint')}
        </Text>
        <Switch
          value={adhanEnabled}
          onValueChange={(v) => void toggle(v)}
          trackColor={{ true: colors.accent }}
        />
      </View>
      {denied ? <Text style={{ color: colors.danger }}>{t('notificationsDenied')}</Text> : null}
      {adhanEnabled ? (
        <>
          {DAILY_PRAYERS.map((p) => (
            <View key={p} style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.text }]}>{t(p)}</Text>
              <Switch
                value={adhanPrayers[p]}
                onValueChange={(v) => setAdhanPrayer(p, v)}
                trackColor={{ true: colors.accent }}
              />
            </View>
          ))}
          {!exact ? (
            <View style={styles.exactBox}>
              <Text style={{ color: colors.textMuted, lineHeight: 20 }}>{t('exactAlarmHint')}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void requestExactAlarmPermission().then(setExact)}
              >
                <Text style={{ color: colors.accent, fontWeight: '600' }}>
                  {t('allowExactAlarms')}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

function CalculationSettings() {
  const { t } = useTranslation();
  const method = usePrayer((s) => s.method);
  const setMethod = usePrayer((s) => s.setMethod);
  const madhab = usePrayer((s) => s.madhab);
  const setMadhab = usePrayer((s) => s.setMadhab);
  return (
    <>
      <Card title={t('asrMethod')}>
        <ChoiceChips<AsrMadhab>
          accessibilityLabel={t('asrMethod')}
          choices={[
            { value: 'shafi', label: t('asrShafi') },
            { value: 'hanafi', label: t('asrHanafi') },
          ]}
          selected={madhab}
          onSelect={setMadhab}
        />
      </Card>
      <Card title={t('calculationMethod')}>
        <ChoiceChips<CalculationMethodKey>
          accessibilityLabel={t('calculationMethod')}
          choices={CALCULATION_METHODS.map((m) => ({ value: m, label: t(`method_${m}`) }))}
          selected={method}
          onSelect={setMethod}
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 16 },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
  },
  timeName: { fontSize: 17, fontWeight: '600' },
  timeValue: { fontSize: 17, fontVariant: ['tabular-nums'] },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchLabel: { flex: 1, fontSize: 15 },
  exactBox: { gap: 8, marginTop: 4 },
});
