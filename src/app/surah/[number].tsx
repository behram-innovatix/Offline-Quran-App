import { FlashList, type ViewToken } from '@shopify/flash-list';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { AyahRow } from '@/components/ayah-row';
import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import { TranslationPicker } from '@/components/translation-picker';
import { parseAyahNumber, parseSurahNumber } from '@/content/ayah-lookup';
import type { AyahWithTranslation, Surah, TranslationId } from '@/content/types';
import { getAyahs, getSurah } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { ARABIC_FONT_SIZES, useSettings } from '@/store/settings-store';

const VIEWABILITY = { itemVisiblePercentThreshold: 50 };

export default function SurahReaderScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ number: string; ayah?: string }>();
  const surahNumber = parseSurahNumber(params.number);

  const surah = useQuery(
    (db) => (surahNumber ? getSurah(db, surahNumber) : Promise.resolve(null)),
    [surahNumber],
  );

  if (surahNumber === null) return <StatusView message={t('surahNotFound')} />;
  if (surah.status === 'loading') return <StatusView loading message={t('loading')} />;
  if (surah.status === 'error') return <StatusView message={t('loadError')} />;
  if (!surah.data) return <StatusView message={t('surahNotFound')} />;

  return (
    <Reader surah={surah.data} startAyah={parseAyahNumber(params.ayah, surah.data.ayahCount)} />
  );
}

function Reader({ surah, startAyah }: { surah: Surah; startAyah: number | null }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const translation = useSettings((s) => s.translation);
  const fontSize = ARABIC_FONT_SIZES[useSettings((s) => s.arabicFontSize)];
  const setLastRead = useSettings((s) => s.setLastRead);
  const edition: TranslationId | null = translation === 'off' ? null : translation;

  const ayahs = useQuery((db) => getAyahs(db, surah.number, edition), [surah.number, edition]);

  // Remember the first ayah that is mostly on screen as the last-read position.
  const surahNumber = surah.number;
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<AyahWithTranslation>[] }) => {
      const first = viewableItems.find((v) => v.isViewable)?.item;
      if (first) setLastRead({ surah: surahNumber, ayah: first.ayah });
    },
    [surahNumber, setLastRead],
  );

  const title = (
    <Stack.Screen options={{ title: `${surah.number}. ${surah.nameTransliterated}` }} />
  );

  if (ayahs.status === 'loading') {
    return (
      <>
        {title}
        <StatusView loading message={t('loading')} />
      </>
    );
  }
  if (ayahs.status === 'error') {
    return (
      <>
        {title}
        <StatusView message={t('loadError')} />
      </>
    );
  }

  return (
    <>
      {title}
      <FlashList
        data={ayahs.data}
        keyExtractor={(a) => String(a.id)}
        initialScrollIndex={startAyah ? startAyah - 1 : undefined}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={VIEWABILITY}
        ListHeaderComponent={
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.surahName, { color: colors.text }]}>{surah.nameArabic}</Text>
            <Text style={{ color: colors.textMuted, textAlign: 'center' }}>
              {surah.nameEnglish} · {t('ayahCount', { count: surah.ayahCount })}
            </Text>
            <View style={styles.picker}>
              <Text style={[styles.pickerLabel, { color: colors.textMuted }]}>
                {t('translation')}
              </Text>
              <TranslationPicker />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <AyahRow ayah={item} edition={edition} arabicFontSize={fontSize} />
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 16,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  surahName: { fontSize: 28, textAlign: 'center', writingDirection: 'rtl' },
  picker: { marginTop: 12, gap: 8 },
  pickerLabel: { fontSize: 13 },
});
