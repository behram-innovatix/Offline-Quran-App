import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import { openSurah } from '@/content/navigation';
import { getSurahs } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { useUserData } from '@/db/user-db';
import { useBottomPad } from '@/components/safe-area';

interface Entry {
  ayahId: number;
  surah: number;
  ayah: number;
  bookmarked: boolean;
  note: string | null;
  sortTime: number;
}

/** All bookmarks and notes, newest first. */
export default function BookmarksScreen() {
  const { t } = useTranslation();
  const bottomPad = useBottomPad(16);
  const colors = useThemeColors();
  const bookmarks = useUserData((s) => s.bookmarks);
  const notes = useUserData((s) => s.notes);
  const surahs = useQuery(getSurahs, []);

  const byId = new Map<number, Entry>();
  for (const b of bookmarks.values()) {
    byId.set(b.ayahId, { ...b, bookmarked: true, note: null, sortTime: b.createdAt });
  }
  for (const n of notes.values()) {
    const existing = byId.get(n.ayahId);
    byId.set(n.ayahId, {
      ayahId: n.ayahId,
      surah: n.surah,
      ayah: n.ayah,
      bookmarked: existing?.bookmarked ?? false,
      note: n.text,
      sortTime: Math.max(existing?.sortTime ?? 0, n.updatedAt),
    });
  }
  const entries = [...byId.values()].sort((a, b) => b.sortTime - a.sortTime);

  if (entries.length === 0) return <StatusView message={t('noBookmarks')} />;
  const surahName = (n: number) =>
    surahs.status === 'ready' ? (surahs.data[n - 1]?.nameTransliterated ?? '') : '';

  return (
    <FlashList
      contentContainerStyle={{ paddingBottom: bottomPad }}
      data={entries}
      keyExtractor={(e) => String(e.ayahId)}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => openSurah(item.surah, item.ayah)}
          style={[styles.row, { borderBottomColor: colors.border }]}
        >
          <View style={styles.titleRow}>
            {item.bookmarked ? <Icon name="bookmark" color={colors.accent} size={18} /> : null}
            {item.note ? <Icon name="note" color={colors.accent} size={18} /> : null}
            <Text style={[styles.title, { color: colors.text }]}>
              {surahName(item.surah)} {item.surah}:{item.ayah}
            </Text>
          </View>
          {item.note ? (
            <Text numberOfLines={3} style={{ color: colors.textMuted, lineHeight: 21 }}>
              {item.note}
            </Text>
          ) : null}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '600' },
});
