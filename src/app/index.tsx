import { FlashList } from '@shopify/flash-list';
import { Link, Stack, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import type { Surah } from '@/content/types';
import { getSurahs } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { useSettings } from '@/store/settings-store';

/** Home: the list of 114 surahs, with a "Continue reading" card when there is a last-read position. */
export default function SurahListScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const surahs = useQuery(getSurahs, []);
  const lastRead = useSettings((s) => s.lastRead);

  const header = (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Link href="/settings" asChild>
            <Pressable accessibilityRole="button" hitSlop={10}>
              <Text style={{ color: colors.accent, fontSize: 16 }}>{t('settings')}</Text>
            </Pressable>
          </Link>
        ),
      }}
    />
  );

  if (surahs.status === 'loading') {
    return (
      <>
        {header}
        <StatusView loading message={t('loading')} />
      </>
    );
  }
  if (surahs.status === 'error') {
    return (
      <>
        {header}
        <StatusView message={t('loadError')} />
      </>
    );
  }

  const lastReadSurah = lastRead ? surahs.data.find((s) => s.number === lastRead.surah) : undefined;

  const openSurah = (surah: number, ayah?: number) =>
    router.push({
      pathname: '/surah/[number]',
      params: ayah ? { number: String(surah), ayah: String(ayah) } : { number: String(surah) },
    });

  return (
    <>
      {header}
      <FlashList
        data={surahs.data}
        keyExtractor={(s) => String(s.number)}
        ListHeaderComponent={
          lastRead && lastReadSurah ? (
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
          ) : null
        }
        renderItem={({ item }) => <SurahRow surah={item} onPress={() => openSurah(item.number)} />}
      />
    </>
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
