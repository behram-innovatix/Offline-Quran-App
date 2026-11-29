import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { useHighlight } from '@/audio/timings';
import { AudioBar } from '@/components/audio-bar';
import { AyahActionsSheet } from '@/components/ayah-actions-sheet';
import { AyahRow, HighlightedText } from '@/components/ayah-row';
import { MiniPlayer } from '@/components/mini-player';
import { useBottomPad } from '@/components/safe-area';
import { StatusView } from '@/components/status-view';
import { QURAN_FONT_FAMILY, useThemeColors } from '@/components/theme';
import { TranslationPicker } from '@/components/translation-picker';
import { parseAyahNumber, parseSurahNumber } from '@/content/ayah-lookup';
import type { AyahWithTranslation, Surah, TranslationId } from '@/content/types';
import { getAyahs, getBasmala, getSurah, showsBasmalaHeader } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { useUserData } from '@/db/user-db';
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
  const bookmarks = useUserData((s) => s.bookmarks);
  const notes = useUserData((s) => s.notes);
  const toggleBookmark = useUserData((s) => s.toggleBookmark);
  const [selected, setSelected] = useState<AyahWithTranslation | null>(null);
  const edition: TranslationId | null = translation === 'off' ? null : translation;
  const bottomPad = useBottomPad(110);
  const listRef = useRef<FlashListRef<AyahWithTranslation>>(null);
  // The ayah being recited in this surah (0 = basmala), or null.
  const recitingAyah = useHighlight((s) =>
    s.current?.surah === surah.number ? s.current.ayah : null,
  );

  // Follow the recitation: keep the recited ayah in view.
  useEffect(() => {
    if (recitingAyah && recitingAyah > 0) {
      listRef.current?.scrollToIndex({
        index: recitingAyah - 1,
        animated: true,
        viewPosition: 0.15,
      });
    }
  }, [recitingAyah]);

  const ayahs = useQuery((db) => getAyahs(db, surah.number, edition), [surah.number, edition]);
  const basmala = useQuery(
    (db) => (showsBasmalaHeader(surah.number) ? getBasmala(db) : Promise.resolve(null)),
    [surah.number],
  );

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
        ref={listRef}
        data={ayahs.data}
        keyExtractor={(a) => String(a.id)}
        initialScrollIndex={startAyah ? startAyah - 1 : undefined}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={VIEWABILITY}
        contentContainerStyle={{ paddingBottom: bottomPad }}
        extraData={{ bookmarks, notes, fontSize }}
        ListHeaderComponent={
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.surahName, { color: colors.text }]}>{surah.nameArabic}</Text>
            <Text style={{ color: colors.textMuted, textAlign: 'center' }}>
              {surah.nameEnglish} · {t('ayahCount', { count: surah.ayahCount })}
            </Text>
            <AudioBar surah={surah.number} surahName={surah.nameTransliterated} />
            <View style={styles.picker}>
              <Text style={[styles.pickerLabel, { color: colors.textMuted }]}>
                {t('translation')}
              </Text>
              <TranslationPicker />
            </View>
            {basmala.status === 'ready' && basmala.data ? (
              <Text
                style={[
                  styles.basmala,
                  {
                    color: colors.text,
                    fontFamily: QURAN_FONT_FAMILY,
                    fontSize: fontSize * 0.9,
                    lineHeight: fontSize * 1.8,
                  },
                ]}
              >
                <HighlightedText text={basmala.data} surah={surah.number} ayah={0} />
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <AyahRow
            ayah={item}
            edition={edition}
            arabicFontSize={fontSize}
            bookmarked={bookmarks.has(item.id)}
            hasNote={notes.has(item.id)}
            onLongPress={setSelected}
            onOpenNote={setSelected}
            onToggleBookmark={(a) =>
              void toggleBookmark({ ayahId: a.id, surah: a.surah, ayah: a.ayah })
            }
          />
        )}
      />
      <MiniPlayer floating />
      <AyahActionsSheet ayah={selected} onClose={() => setSelected(null)} />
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
  basmala: { textAlign: 'center', writingDirection: 'rtl', marginTop: 16 },
});
