import { useAudioPlayerStatus } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { downloadKey, OfflineError, useDownloads, VerificationError } from '@/audio/downloads';
import { getReciter } from '@/audio/manifest';
import { getPlayer, usePlayer } from '@/audio/player';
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

/** Download / play controls for one surah (shown in the reader). */
export function AudioBar({ surah, surahName }: { surah: number; surahName: string }) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const reciterId = useSettings((s) => s.reciterId);
  const rate = useSettings((s) => s.playbackRate);
  const setPlaybackRate = useSettings((s) => s.setPlaybackRate);
  const reciter = getReciter(reciterId);
  const key = downloadKey(reciterId, surah);
  const status = useDownloads((s) => s.statuses[key]) ?? { state: 'none' as const };
  const start = useDownloads((s) => s.start);
  const pause = useDownloads((s) => s.pause);
  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const playSurah = usePlayer((s) => s.playSurah);
  const toggle = usePlayer((s) => s.toggle);
  const stop = usePlayer((s) => s.stop);
  const setRate = usePlayer((s) => s.setRate);
  const playerStatus = useAudioPlayerStatus(getPlayer());
  const [message, setMessage] = useState<string | null>(null);

  const isThisSurah = nowPlaying?.reciterId === reciterId && nowPlaying.surah === surah;

  useEffect(() => {
    if (isThisSurah && playerStatus.didJustFinish) stop();
  }, [isThisSurah, playerStatus.didJustFinish, stop]);

  if (!reciter) return null;
  const reciterName = i18n.language === 'ar' ? reciter.nameArabic : reciter.nameEnglish;

  const download = async () => {
    setMessage(null);
    try {
      await start(reciterId, surah);
    } catch (err) {
      if (err instanceof OfflineError) setMessage(t('offlineDownloadMessage'));
      else if (err instanceof VerificationError) setMessage(t('verifyFailed'));
      else setMessage(t('downloadFailed'));
    }
  };

  const cycleRate = () => {
    const i = PLAYBACK_RATES.indexOf(rate);
    const next = PLAYBACK_RATES[(i + 1) % PLAYBACK_RATES.length] ?? 1;
    setPlaybackRate(next);
    if (isThisSurah) setRate(next);
  };

  let controls: React.ReactNode;
  if (status.state === 'done') {
    const playing = isThisSurah && playerStatus.playing;
    controls = (
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playing ? t('pause') : t('play')}
          onPress={() =>
            isThisSurah ? toggle() : void playSurah(reciterId, surah, surahName, rate)
          }
          style={[styles.round, { backgroundColor: colors.accent }]}
        >
          <Icon name={playing ? 'pause' : 'play'} color={colors.accentText} />
        </Pressable>
        {isThisSurah ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('stop')} onPress={stop}>
            <Icon name="stop" color={colors.text} />
          </Pressable>
        ) : null}
        <Text style={[styles.clock, { color: colors.textMuted }]}>
          {isThisSurah
            ? `${formatClock(playerStatus.currentTime)} / ${formatClock(playerStatus.duration)}`
            : t('downloaded')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('speed')}
          onPress={cycleRate}
          style={[styles.chip, { backgroundColor: colors.chip }]}
        >
          <Text style={{ color: colors.text, fontWeight: '600' }}>{rate}×</Text>
        </Pressable>
      </View>
    );
  } else if (status.state === 'downloading' || status.state === 'verifying') {
    controls = (
      <View style={styles.row}>
        <ActivityIndicator color={colors.accent} />
        <Text style={[styles.clock, { color: colors.text }]}>
          {status.state === 'verifying'
            ? t('verifying')
            : t('downloading', { percent: Math.round(status.progress * 100) })}
        </Text>
        {status.state === 'downloading' ? (
          <Pressable accessibilityRole="button" onPress={() => void pause(reciterId, surah)}>
            <Icon name="pause" color={colors.text} />
          </Pressable>
        ) : null}
      </View>
    );
  } else {
    controls = (
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void download()}
          style={[styles.pill, { backgroundColor: colors.accent }]}
        >
          <Icon name="download" color={colors.accentText} size={18} />
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>
            {status.state === 'paused'
              ? `${t('download')} (${Math.round(status.progress * 100)}%)`
              : t('download')}
          </Text>
        </Pressable>
        <Text style={[styles.hint, { color: colors.textMuted }]}>{t('audioNotDownloaded')}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.bar, { borderColor: colors.border, backgroundColor: colors.card }]}>
      <Pressable accessibilityRole="button" onPress={() => router.push('/recitations')}>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          {t('reciter')}: <Text style={{ color: colors.accent }}>{reciterName}</Text>
        </Text>
      </Pressable>
      {controls}
      {message ? <Text style={{ color: colors.accent, lineHeight: 20 }}>{message}</Text> : null}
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clock: { flex: 1, fontVariant: ['tabular-nums'] },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  hint: { flex: 1, fontSize: 12, lineHeight: 18 },
});
