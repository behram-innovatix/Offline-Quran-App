import { useAudioPlayerStatus } from 'expo-audio';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { downloadKey, OfflineError, useDownloads } from '@/audio/downloads';
import { getReciter } from '@/audio/manifest';
import { getPlayer, usePlayer } from '@/audio/player';
import { getSurahTimings } from '@/audio/timings';
import { PLAYBACK_RATES, useSettings } from '@/store/settings-store';

import { Icon } from './icon';
import { useThemeColors } from './theme';

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/**
 * Play controls for one surah (shown in the reader). Every surah is playable:
 * bundled and saved surahs play offline; others stream and save themselves.
 */
export function AudioBar({ surah, surahName }: { surah: number; surahName: string }) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const db = useSQLiteContext();
  const reciterId = useSettings((s) => s.reciterId);
  const rate = useSettings((s) => s.playbackRate);
  const setPlaybackRate = useSettings((s) => s.setPlaybackRate);
  const reciter = getReciter(reciterId);
  const status = useDownloads((s) => s.statuses[downloadKey(reciterId, surah)]) ?? {
    state: 'none' as const,
  };
  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const playSurah = usePlayer((s) => s.playSurah);
  const toggle = usePlayer((s) => s.toggle);
  const stop = usePlayer((s) => s.stop);
  const setRate = usePlayer((s) => s.setRate);
  const playerStatus = useAudioPlayerStatus(getPlayer());
  const [message, setMessage] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const isThisSurah = nowPlaying?.reciterId === reciterId && nowPlaying.surah === surah;

  useEffect(() => {
    if (isThisSurah && playerStatus.didJustFinish) stop();
  }, [isThisSurah, playerStatus.didJustFinish, stop]);

  if (!reciter) return null;
  const reciterName = i18n.language === 'ar' ? reciter.nameArabic : reciter.nameEnglish;

  const play = async () => {
    setMessage(null);
    setStarting(true);
    try {
      const timings = await getSurahTimings(db, reciterId, surah).catch(() => null);
      await playSurah(reciterId, surah, surahName, rate, timings);
    } catch (err) {
      setMessage(err instanceof OfflineError ? t('offlineDownloadMessage') : t('downloadFailed'));
    } finally {
      setStarting(false);
    }
  };

  const cycleRate = () => {
    const i = PLAYBACK_RATES.indexOf(rate);
    const next = PLAYBACK_RATES[(i + 1) % PLAYBACK_RATES.length] ?? 1;
    setPlaybackRate(next);
    if (isThisSurah) setRate(next);
  };

  const playing = isThisSurah && playerStatus.playing;
  const availability =
    status.state === 'bundled'
      ? t('includedInApp')
      : status.state === 'done'
        ? t('savedOffline')
        : status.state === 'downloading'
          ? t('savingOffline', { percent: Math.round(status.progress * 100) })
          : status.state === 'verifying'
            ? t('verifying')
            : t('streams');

  return (
    <View style={[styles.bar, { borderColor: colors.border, backgroundColor: colors.card }]}>
      <Pressable accessibilityRole="button" onPress={() => router.push('/recitations')}>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          {t('reciter')}: <Text style={{ color: colors.accent }}>{reciterName}</Text>
        </Text>
      </Pressable>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playing ? t('pause') : t('play')}
          disabled={starting}
          onPress={() => (isThisSurah ? toggle() : void play())}
          style={[styles.round, { backgroundColor: colors.accent, opacity: starting ? 0.6 : 1 }]}
        >
          <Icon name={playing ? 'pause' : 'play'} color={colors.accentText} />
        </Pressable>
        {isThisSurah ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('stop')} onPress={stop}>
            <Icon name="stop" color={colors.text} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.clock, { color: colors.text }]}>
            {isThisSurah
              ? `${formatClock(playerStatus.currentTime)} / ${formatClock(playerStatus.duration)}`
              : t('listen')}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {availability}
            {isThisSurah && nowPlaying.synced ? ` · ${t('followAlong')}` : ''}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('speed')}
          onPress={cycleRate}
          style={[styles.chip, { backgroundColor: colors.chip }]}
        >
          <Text style={{ color: colors.text, fontWeight: '600' }}>{rate}×</Text>
        </Pressable>
      </View>
      {message ? <Text style={{ color: colors.danger, lineHeight: 20 }}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clock: { fontVariant: ['tabular-nums'] },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
});
