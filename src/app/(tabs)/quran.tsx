import { FlashList } from '@shopify/flash-list';
import { router, useNavigation } from 'expo-router';
import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ReadingHistory } from '@/components/reading-history';
import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import { openSurah } from '@/content/navigation';
import type { Surah } from '@/content/types';
import { getSurahs } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { useSettings } from '@/store/settings-store';

/** The list of 114 surahs, with a "Continue reading" card when there is a last-read position. */
export default function SurahListScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const navigation = useNavigation();
  const surahs = useQuery(getSurahs, []);
  const lastRead = useSettings((s) => s.lastRead);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerButtons}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('search')}
            hitSlop={10}
            onPress={() => router.push('/search')}
          >
            <Icon name="search" color={colors.accent} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('bookmarks')}
            hitSlop={10}
            onPress={() => router.push('/bookmarks')}
          >
            <Icon name="bookmark" color={colors.accent} />
          </Pressable>
        </View>
      ),
    });
  }, [navigation, colors.accent, t]);

  if (surahs.status === 'loading') return <StatusView loading message={t('loading')} />;
  if (surahs.status === 'error') return <StatusView message={t('loadError')} />;

  const lastReadSurah = lastRead ? surahs.data.find((s) => s.number === lastRead.surah) : undefined;

  return (
    <FlashList
      data={surahs.data}
      keyExtractor={(s) => String(s.number)}
      ListHeaderComponent={
        <>
          <ReadingHistory layout="row" limit={10} />
          {lastRead && lastReadSurah ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => openSurah(lastRead.surah, lastRead.ayah)}
              style={[styles.continueCard, { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.continueTitle, { color: colors.accentText }]}>
                {t('continueReading')}
              </Text>
              <Text style={{ color: colors.accentText }}>
                {lastReadSurah.nameTransliterated} ·{' '}
                {t('surahAyah', { surah: lastRead.surah, ayah: lastRead.ayah })}
              </Text>
            </Pressable>
          ) : null}
        </>
      }
      renderItem={({ item }) => <SurahRow surah={item} onPress={() => openSurah(item.number)} />}
    />
  );
}

function SurahRow({ surah, onPress }: { surah: Surah; onPress: () => void }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.row, { borderBottomColor: colors.border }]}
    >
      <View style={[styles.number, { backgroundColor: colors.chip }]}>
        <Text style={{ color: colors.text, fontWeight: '600' }}>{surah.number}</Text>
      </View>
      <View style={styles.names}>
        <Text style={[styles.transliterated, { color: colors.text }]}>
          {surah.nameTransliterated}
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          {surah.nameEnglish} · {t(surah.revelationType === 'Meccan' ? 'meccan' : 'medinan')} ·{' '}
          {t('ayahCount', { count: surah.ayahCount })}
        </Text>
      </View>
      <Text style={[styles.arabicName, { color: colors.text }]}>{surah.nameArabic}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerButtons: { flexDirection: 'row', gap: 18, marginHorizontal: 16 },
  continueCard: {
    margin: 16,
    padding: 16,
    borderRadius: 14,
    gap: 4,
  },
  continueTitle: { fontSize: 17, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  number: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  names: { flex: 1, gap: 2 },
  transliterated: { fontSize: 16, fontWeight: '600' },
  arabicName: { fontSize: 20, writingDirection: 'rtl' },
});
