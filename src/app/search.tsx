import { FlashList } from '@shopify/flash-list';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { QURAN_FONT_FAMILY, useThemeColors } from '@/components/theme';
import { openSurah } from '@/content/navigation';
import { TRANSLATION_DIRECTION } from '@/content/translations';
import { SEARCH_LIMIT, searchQuran } from '@/db/search';
import { useQuery } from '@/db/use-query';
import { useSettings } from '@/store/settings-store';

/** Search the Quran: Arabic via the FTS5 index, other text in the selected translation. */
export default function SearchScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const [input, setInput] = useState('');
  const query = useDeferredValue(input);
  const translation = useSettings((s) => s.translation);
  const edition = translation === 'off' ? null : translation;
  const results = useQuery((db) => searchQuran(db, query, edition), [query, edition]);
  const dir = edition ? TRANSLATION_DIRECTION[edition] : 'ltr';
  const count = results.status === 'ready' ? results.data.length : 0;

  return (
    <View style={{ flex: 1 }}>
      <TextInput
        value={input}
        onChangeText={setInput}
        placeholder={t('searchPlaceholder')}
        placeholderTextColor={colors.textMuted}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
        ]}
      />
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
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => openSurah(item.surah, item.ayah)}
            style={[styles.row, { borderBottomColor: colors.border }]}
          >
            <Text style={{ color: colors.accent, fontWeight: '600' }}>
              {item.surahName} {item.surah}:{item.ayah}
            </Text>
            <Text
              numberOfLines={3}
              style={[styles.arabic, { color: colors.text, fontFamily: QURAN_FONT_FAMILY }]}
            >
              {item.textUthmani}
            </Text>
            {item.translation ? (
              <Text
                numberOfLines={3}
                style={{
                  color: colors.textMuted,
                  lineHeight: 22,
                  writingDirection: dir,
                  textAlign: dir === 'rtl' ? 'right' : 'left',
                }}
              >
                {item.translation}
              </Text>
            ) : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 16,
  },
  info: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 13 },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  arabic: { fontSize: 22, lineHeight: 42, writingDirection: 'rtl', textAlign: 'right' },
});
