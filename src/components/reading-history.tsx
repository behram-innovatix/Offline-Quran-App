import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { openSurah } from '@/content/navigation';
import { getSurahs } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { useSettings } from '@/store/settings-store';
import { useNow } from '@/utils/use-now';

import { Card, raised } from './card';
import { PressableScale } from './pressable-scale';
import { useThemeColors } from './theme';

/** 'just now' / '5 min ago' / '3 h ago' / '2 d ago' as i18n key + count. */
export function timeAgo(
  at: number,
  now: number,
): { key: 'justNow' | 'minutesAgo' | 'hoursAgo' | 'daysAgo'; count: number } {
  const minutes = Math.max(0, Math.round((now - at) / 60000));
  if (minutes < 1) return { key: 'justNow', count: 0 };
  if (minutes < 60) return { key: 'minutesAgo', count: minutes };
  const hours = Math.round(minutes / 60);
  if (hours < 24) return { key: 'hoursAgo', count: hours };
  return { key: 'daysAgo', count: Math.round(hours / 24) };
}

/**
 * Surahs the user read before, each with the ayah where they stopped.
 * `layout="list"` for Home, `layout="row"` (horizontal) for the Quran tab.
 */
export function ReadingHistory({ layout, limit }: { layout: 'list' | 'row'; limit: number }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const history = useSettings((s) => s.readingHistory);
  const nowDate = useNow(60_000);
  const clearHistory = useSettings((s) => s.clearHistory);
  const surahs = useQuery(getSurahs, []);
  if (history.length === 0) return null;
  const name = (n: number) =>
    surahs.status === 'ready' ? (surahs.data[n - 1]?.nameTransliterated ?? '') : '';
  const arabic = (n: number) =>
    surahs.status === 'ready' ? (surahs.data[n - 1]?.nameArabic ?? '') : '';
  const now = nowDate.getTime();
  const items = history.slice(0, limit);

  if (layout === 'row') {
    return (
      <View style={styles.rowWrap}>
        <Text style={[styles.rowTitle, { color: colors.textMuted }]}>{t('recentlyRead')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {items.map((h) => (
            <PressableScale
              key={h.surah}
              accessibilityRole="button"
              onPress={() => openSurah(h.surah, h.ayah)}
              style={[
                styles.chip,
                { backgroundColor: colors.card, borderColor: colors.border },
                raised(colors.shadow),
              ]}
            >
              <Text style={{ color: colors.text, fontWeight: '600' }}>{name(h.surah)}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {t('surahAyah', { surah: h.surah, ayah: h.ayah })}
              </Text>
            </PressableScale>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <Card title={t('recentlyRead')}>
      {items.map((h) => (
        <Pressable
          key={h.surah}
          accessibilityRole="button"
          onPress={() => openSurah(h.surah, h.ayah)}
          style={[styles.listItem, { borderBottomColor: colors.border }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '600', fontSize: 16 }}>
              {h.surah}. {name(h.surah)}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              {t('stoppedAt', { ayah: h.ayah })} ·{' '}
              {t(timeAgo(h.at, now).key, { count: timeAgo(h.at, now).count })}
            </Text>
          </View>
          <Text style={{ color: colors.text, fontSize: 18, writingDirection: 'rtl' }}>
            {arabic(h.surah)}
          </Text>
        </Pressable>
      ))}
      <Pressable accessibilityRole="button" onPress={clearHistory} hitSlop={8}>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>{t('clearHistory')}</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  rowWrap: { gap: 8 },
  rowTitle: {
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  row: { gap: 10, paddingVertical: 6, paddingHorizontal: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
});
