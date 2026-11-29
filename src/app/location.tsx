import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useThemeColors } from '@/components/theme';
import { searchCities } from '@/db/cities';
import { useQuery } from '@/db/use-query';
import { usePrayer } from '@/store/prayer-store';
import { useBottomPad } from '@/components/safe-area';

/** Manual location: search the bundled GeoNames city list (works offline). */
export default function LocationScreen() {
  const { t } = useTranslation();
  const bottomPad = useBottomPad(16);
  const colors = useThemeColors();
  const [query, setQuery] = useState('');
  const setLocation = usePrayer((s) => s.setLocation);
  const cities = useQuery((db) => searchCities(db, query), [query]);

  return (
    <View style={{ flex: 1 }}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('searchCityPlaceholder')}
        placeholderTextColor={colors.textMuted}
        autoFocus
        autoCorrect={false}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
        ]}
      />
      {cities.status === 'ready' && query.trim().length >= 2 && cities.data.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>{t('noCitiesFound')}</Text>
      ) : null}
      <FlashList
        contentContainerStyle={{ paddingBottom: bottomPad }}
        data={cities.status === 'ready' ? cities.data : []}
        keyExtractor={(c) => String(c.id)}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLocation({
                kind: 'city',
                cityId: item.id,
                name: item.name,
                country: item.countryName,
                latitude: item.latitude,
                longitude: item.longitude,
              });
              router.back();
            }}
            style={[styles.row, { borderBottomColor: colors.border }]}
          >
            <Text style={[styles.city, { color: colors.text }]}>{item.name}</Text>
            <Text style={{ color: colors.textMuted }}>{item.countryName}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    margin: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 16,
  },
  empty: { textAlign: 'center', padding: 16 },
  row: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  city: { fontSize: 16, fontWeight: '600' },
});
