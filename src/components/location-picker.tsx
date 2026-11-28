import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { getGpsPosition } from '@/prayer/location';
import { usePrayer } from '@/store/prayer-store';

import { Card } from './card';
import { Icon } from './icon';
import { useThemeColors } from './theme';

/**
 * Shows the saved location and lets the user use GPS (permission is asked only
 * when this button is pressed) or pick a city from the bundled list.
 */
export function LocationPicker() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const location = usePrayer((s) => s.location);
  const setLocation = usePrayer((s) => s.setLocation);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locateWithGps = async () => {
    setBusy(true);
    setError(null);
    const result = await getGpsPosition();
    setBusy(false);
    if (result.status === 'ok') {
      setLocation({ kind: 'gps', ...result.position, updatedAt: Date.now() });
    } else if (result.status === 'denied') {
      setError(t('locationDenied'));
    } else if (result.status === 'services-off') {
      setError(t('locationServicesOff'));
    } else {
      setError(t('locationError'));
    }
  };

  const label =
    location?.kind === 'city'
      ? `${location.name}, ${location.country}`
      : location?.kind === 'gps'
        ? `${t('currentLocationGps')} · ${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`
        : null;

  return (
    <Card title={t('location')}>
      {label ? <Text style={[styles.label, { color: colors.text }]}>{label}</Text> : null}
      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void locateWithGps()}
          disabled={busy}
          style={[styles.button, { backgroundColor: colors.accent }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.accentText} />
          ) : (
            <Icon name="location" color={colors.accentText} size={18} />
          )}
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>
            {location?.kind === 'gps' ? t('updateLocation') : t('useMyLocation')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/location')}
          style={[styles.button, { backgroundColor: colors.chip }]}
        >
          <Text style={{ color: colors.text, fontWeight: '600' }}>{t('chooseCity')}</Text>
        </Pressable>
      </View>
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t('locationPrivacy')}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '600' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
});
