import { FlashList } from '@shopify/flash-list';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { raised } from '@/components/card';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { QURAN_FONT_FAMILY, useThemeColors } from '@/components/theme';
import { openSurah } from '@/content/navigation';
import { TRANSLATION_DIRECTION } from '@/content/translations';
import { SEARCH_LIMIT, searchQuran, splitMatches, type SearchResult } from '@/db/search';
import { useQuery } from '@/db/use-query';
import { useSettings } from '@/store/settings-store';
import { useBottomPad } from '@/components/safe-area';

/**
 * Search in the language you type: English searches the English translation,
 * Arabic searches the Quran text (and the Urdu translation), Hindi/Bengali their
 * translations.
 */
export default function SearchScreen() {
  const { t } = useTranslation();
  const bottomPad = useBottomPad(24);
  const colors = useThemeColors();
  const [input, setInput] = useState('');
  const query = useDeferredValue(input);
  const translation = useSettings((s) => s.translation);
  const edition = translation === 'off' ? null : translation;
  const results = useQuery((db) => searchQuran(db, query, edition), [query, edition]);
  const count = results.status === 'ready' ? results.data.length : 0;

  return (
    <View style={{ flex: 1 }}>
      <View
        style={[
          styles.inputWrap,
          { backgroundColor: colors.card, borderColor: colors.border },
          raised(colors.shadow),
        ]}
      >
        <Icon name="search" color={colors.textMuted} size={20} />
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor={colors.textMuted}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          style={[styles.input, { color: colors.text }]}
        />
      </View>
      <Text style={[styles.info, { color: colors.textMuted }]}>
        {query.trim().length < 2
          ? t('searchHint')
          : count === 0
            ? results.status === 'ready'
              ? t('noResults')
              : ''
            : count >= SEARCH_LIMIT
              ? t('resultsLimited', { count })
              : t('resultsCount', { count })}
      </Text>
      <FlashList
        data={results.status === 'ready' ? results.data : []}
        keyExtractor={(r) => String(r.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: bottomPad }}
        renderItem={({ item }) => <ResultRow item={item} query={query} />}
      />
    </View>
  );
}

function ResultRow({ item, query }: { item: SearchResult; query: string }) {
  const colors = useThemeColors();
  const dir = item.translationEdition ? TRANSLATION_DIRECTION[item.translationEdition] : 'ltr';
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => openSurah(item.surah, item.ayah)}
      scaleTo={0.98}
      style={[
        styles.row,
        { backgroundColor: colors.card, borderColor: colors.border },
        raised(colors.shadow),
      ]}
    >
      <View style={[styles.ref, { backgroundColor: colors.chip }]}>
        <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>
          {item.surahName} {item.surah}:{item.ayah}
        </Text>
      </View>
      <Text
        numberOfLines={item.matchedInTranslation ? 2 : 3}
        style={[
          styles.arabic,
          {
            color: colors.text,
            fontFamily: QURAN_FONT_FAMILY,
            fontSize: item.matchedInTranslation ? 18 : 22,
          },
        ]}
      >
        {item.textUthmani}
      </Text>
      {item.translation ? (
        <Text
          numberOfLines={4}
          style={{
            color: item.matchedInTranslation ? colors.text : colors.textMuted,
            lineHeight: 22,
            writingDirection: dir,
            textAlign: dir === 'rtl' ? 'right' : 'left',
          }}
        >
          {item.matchedInTranslation
            ? splitMatches(item.translation, query).map((part, i) =>
                part.match ? (
                  <Text
                    key={i}
                    style={{ backgroundColor: colors.highlight, color: colors.highlightText }}
                  >
                    {part.text}
                  </Text>
                ) : (
                  part.text
                ),
              )
            : item.translation}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 12,
    marginTop: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, paddingVertical: 12, fontSize: 16 },
  info: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 13 },
  row: {
    marginHorizontal: 12,
    marginVertical: 5,
    padding: 14,
    gap: 8,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ref: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  arabic: { lineHeight: 40, writingDirection: 'rtl', textAlign: 'right' },
});
