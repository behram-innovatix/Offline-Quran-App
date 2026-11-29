import { useAudioPlayerStatus } from 'expo-audio';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { getReciter } from '@/audio/manifest';
import { getPlayer, usePlayer } from '@/audio/player';
import { openSurah } from '@/content/navigation';

import { Icon } from './icon';
import { useBottomPad } from './safe-area';
import { useThemeColors } from './theme';

/**
 * Compact player that stays visible while audio plays, so the user never has to
 * scroll back up to pause or stop. `floating` positions it over the content.
 */
export function MiniPlayer({ floating = false, style }: { floating?: boolean; style?: ViewStyle }) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const toggle = usePlayer((s) => s.toggle);
  const stop = usePlayer((s) => s.stop);
  const status = useAudioPlayerStatus(getPlayer());
  const floatingBottom = useBottomPad(12);

  useEffect(() => {
    if (nowPlaying && status.didJustFinish) stop();
  }, [nowPlaying, status.didJustFinish, stop]);

  if (!nowPlaying) return null;
  const reciter = getReciter(nowPlaying.reciterId);
  const reciterName = reciter
    ? i18n.language === 'ar'
      ? reciter.nameArabic
      : reciter.nameEnglish
    : '';
  const progress = status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;

  return (
    <View
      style={[
        styles.bar,
        floating && [styles.floating, { bottom: floatingBottom }],
        { backgroundColor: colors.card, borderColor: colors.border, shadowColor: '#000' },
        style,
      ]}
    >
      <View style={[styles.track, { backgroundColor: colors.chip }]}>
        <View
          style={[styles.fill, { backgroundColor: colors.accent, width: `${progress * 100}%` }]}
        />
      </View>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          style={{ flex: 1 }}
          onPress={() => openSurah(nowPlaying.surah)}
        >
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            {nowPlaying.surah}. {nowPlaying.surahName}
          </Text>
          <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12 }}>
            {reciterName}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={status.playing ? t('pause') : t('play')}
          onPress={toggle}
          hitSlop={8}
          style={[styles.round, { backgroundColor: colors.accent }]}
        >
          <Icon name={status.playing ? 'pause' : 'play'} color={colors.accentText} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('stop')}
          onPress={stop}
          hitSlop={8}
        >
          <Icon name="stop" color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    marginHorizontal: 10,
    marginBottom: 8,
    overflow: 'hidden',
    elevation: 6,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 12 },
  track: { height: 3 },
  fill: { height: 3 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  title: { fontWeight: '700', fontSize: 15 },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
