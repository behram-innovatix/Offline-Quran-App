import * as Location from 'expo-location';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { LocationPicker } from '@/components/location-picker';
import { useThemeColors } from '@/components/theme';
import { hasLocationPermission } from '@/prayer/location';
import { isFacingQibla, qiblaBearing, turnAngle } from '@/prayer/qibla';
import { usePrayer } from '@/store/prayer-store';

const DIAL = 280;

interface Heading {
  degrees: number;
  /** Android: 0 (unreliable) to 3 (high). iOS: accuracy in degrees. */
  accuracy: number;
}

export default function QiblaScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const location = usePrayer((s) => s.location);
  const focused = useIsFocused();
  const [permitted, setPermitted] = useState<boolean | null>(null);
  const [heading, setHeading] = useState<Heading | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    void hasLocationPermission().then(setPermitted);
  }, []);

  // Watch the compass only while this tab is visible, to save battery.
  useEffect(() => {
    if (!focused || !permitted || !location) return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    Location.watchHeadingAsync(
      (h) => {
        const degrees = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        setHeading({ degrees, accuracy: h.accuracy });
      },
      () => setUnavailable(true),
    )
      .then((s) => {
        if (cancelled) s.remove();
        else sub = s;
      })
      .catch(() => setUnavailable(true));
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [focused, permitted, location]);

  const startCompass = async () => {
    const res = await Location.requestForegroundPermissionsAsync();
    setPermitted(res.status === Location.PermissionStatus.GRANTED);
  };

  if (!location) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.message, { color: colors.text }]}>{t('qiblaNeedsLocation')}</Text>
        <LocationPicker />
      </ScrollView>
    );
  }

  const bearing = qiblaBearing(location);
  const facing = heading ? isFacingQibla(heading.degrees, bearing) : false;
  const turn = heading ? turnAngle(heading.degrees, bearing) : 0;
  const lowAccuracy = heading ? heading.accuracy >= 0 && heading.accuracy < 2 : false;
  const ringColor = facing ? colors.accent : colors.border;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.bearing, { color: colors.text }]}>
        {t('degreesFromNorth', { degrees: Math.round(bearing) })}
      </Text>

      <View style={styles.dialWrap}>
        {/* Fixed pointer: the direction the top of the phone points to. */}
        <View
          style={[styles.pointer, { borderBottomColor: facing ? colors.accent : colors.text }]}
        />
        <View
          style={[
            styles.dial,
            {
              borderColor: ringColor,
              backgroundColor: colors.card,
              transform: [{ rotate: `${-(heading?.degrees ?? 0)}deg` }],
            },
          ]}
        >
          {/* North marker */}
          <View style={StyleSheet.absoluteFill}>
            <Text style={[styles.north, { color: colors.textMuted }]}>{t('north')}</Text>
          </View>
          {/* Qibla marker, placed at the Qibla bearing on the dial. */}
          <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${bearing}deg` }] }]}>
            <View style={[styles.kaaba, { backgroundColor: colors.accent }]}>
              <View style={[styles.kaabaBand, { backgroundColor: colors.accentText }]} />
            </View>
            <View style={[styles.qiblaLine, { backgroundColor: colors.accent }]} />
          </View>
        </View>
      </View>

      {!permitted ? (
        <Card>
          <Text style={{ color: colors.text, lineHeight: 22 }}>{t('compassPermission')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void startCompass()}
            style={[styles.button, { backgroundColor: colors.accent }]}
          >
            <Text style={{ color: colors.accentText, fontWeight: '600' }}>{t('startCompass')}</Text>
          </Pressable>
        </Card>
      ) : unavailable ? (
        <Text style={[styles.message, { color: colors.text }]}>{t('compassUnavailable')}</Text>
      ) : heading ? (
        <Text style={[styles.status, { color: facing ? colors.accent : colors.text }]}>
          {facing
            ? t('facingQibla')
            : turn > 0
              ? t('turnRight', { degrees: Math.round(turn) })
              : t('turnLeft', { degrees: Math.round(-turn) })}
        </Text>
      ) : (
        <Text style={[styles.message, { color: colors.textMuted }]}>{t('loading')}</Text>
      )}

      {lowAccuracy ? (
        <Text style={[styles.message, { color: colors.danger }]}>{t('calibrate')}</Text>
      ) : null}
      <Text style={[styles.message, { color: colors.textMuted }]}>{t('holdFlat')}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, alignItems: 'stretch' },
  bearing: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  dialWrap: { alignItems: 'center', justifyContent: 'center', paddingTop: 18 },
  pointer: {
    position: 'absolute',
    top: 0,
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 18,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    zIndex: 2,
  },
  dial: {
    width: DIAL,
    height: DIAL,
    borderRadius: DIAL / 2,
    borderWidth: 6,
  },
  north: { textAlign: 'center', fontSize: 18, fontWeight: '700', marginTop: 10 },
  kaaba: {
    alignSelf: 'center',
    marginTop: 34,
    width: 34,
    height: 34,
    borderRadius: 4,
    justifyContent: 'flex-start',
    paddingTop: 8,
  },
  kaabaBand: { height: 4 },
  qiblaLine: { alignSelf: 'center', width: 4, height: DIAL / 2 - 34 - 34 - 6, borderRadius: 2 },
  status: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  message: { textAlign: 'center', lineHeight: 22 },
  button: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
});
