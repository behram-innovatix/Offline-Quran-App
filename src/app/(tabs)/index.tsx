import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { HijriDateText } from '@/components/hijri-date-text';
import { ReadingHistory } from '@/components/reading-history';
import { Icon, type IconName } from '@/components/icon';
import { QURAN_FONT_FAMILY, useThemeColors } from '@/components/theme';
import { openSurah } from '@/content/navigation';
import { TRANSLATION_DIRECTION } from '@/content/translations';
import { getAyahById, getSurah } from '@/db/content-db';
import { ayahOfTheDayId } from '@/db/search';
import { useQuery } from '@/db/use-query';
import { formatTime, nextPrayer, timeUntil } from '@/prayer/prayer-times';
import { usePrayer } from '@/store/prayer-store';
import { useSettings } from '@/store/settings-store';
import { useNow } from '@/utils/use-now';

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View>
        <Text style={[styles.greeting, { color: colors.text }]}>{t('greeting')}</Text>
        <HijriDateText
          style={{ color: colors.accent, fontSize: 16, fontWeight: '600', marginTop: 4 }}
        />
        <Text style={{ color: colors.textMuted, marginTop: 2 }}>
          {new Date().toLocaleDateString(i18n.language, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </Text>
      </View>
      <NextPrayerCard />
      <ContinueReadingCard />
      <ReadingHistory layout="list" limit={5} />
      <AyahOfTheDayCard />
      <Shortcuts />
    </ScrollView>
  );
}

function NextPrayerCard() {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const location = usePrayer((s) => s.location);
  const method = usePrayer((s) => s.method);
  const madhab = usePrayer((s) => s.madhab);
  const now = useNow();

  if (!location) {
    return (
      <Card title={t('nextPrayer')} onPress={() => router.push('/prayer')}>
        <Text style={{ color: colors.text }}>{t('setLocationPrompt')}</Text>
        <Text style={[styles.link, { color: colors.accent }]}>{t('setLocation')}</Text>
      </Card>
    );
  }

  const next = nextPrayer(location, now, { method, madhab });
  const remaining = timeUntil(next.time, now);
  return (
    <Card
      title={t('nextPrayer')}
      onPress={() => router.push('/prayer')}
      style={{ backgroundColor: colors.accent, borderColor: colors.accent }}
    >
      <View style={styles.prayerRow}>
        <Text style={[styles.prayerName, { color: colors.accentText }]}>{t(next.prayer)}</Text>
        <Text style={[styles.prayerTime, { color: colors.accentText }]}>
          {formatTime(next.time, i18n.language)}
        </Text>
      </View>
      <Text style={{ color: colors.accentText }}>{t('inTime', remaining)}</Text>
    </Card>
  );
}

function ContinueReadingCard() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const lastRead = useSettings((s) => s.lastRead);
  const surah = useQuery(
    (db) => (lastRead ? getSurah(db, lastRead.surah) : Promise.resolve(null)),
    [lastRead?.surah],
  );

  if (!lastRead) {
    return (
      <Card title={t('quran')} onPress={() => openSurah(1)}>
        <Text style={[styles.link, { color: colors.accent }]}>{t('startReading')}</Text>
      </Card>
    );
  }
  const name = surah.status === 'ready' && surah.data ? surah.data.nameTransliterated : '';
  return (
    <Card title={t('continueReading')} onPress={() => openSurah(lastRead.surah, lastRead.ayah)}>
      <Text style={[styles.cardMain, { color: colors.text }]}>{name}</Text>
      <Text style={{ color: colors.textMuted }}>
        {t('surahAyah', { surah: lastRead.surah, ayah: lastRead.ayah })}
      </Text>
    </Card>
  );
}

function AyahOfTheDayCard() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const translation = useSettings((s) => s.translation);
  const edition = translation === 'off' ? null : translation;
  const id = ayahOfTheDayId(new Date());
  const ayah = useQuery((db) => getAyahById(db, id, edition), [id, edition]);

  if (ayah.status !== 'ready' || !ayah.data) return null;
  const a = ayah.data;
  const dir = edition ? TRANSLATION_DIRECTION[edition] : 'ltr';
  return (
    <Card title={t('ayahOfTheDay')} onPress={() => openSurah(a.surah, a.ayah)}>
      <Text style={[styles.arabic, { color: colors.text, fontFamily: QURAN_FONT_FAMILY }]}>
        {a.textUthmani}
      </Text>
      {a.translation ? (
        <Text
          style={{
            color: colors.text,
            lineHeight: 24,
            writingDirection: dir,
            textAlign: dir === 'rtl' ? 'right' : 'left',
          }}
        >
          {a.translation}
        </Text>
      ) : null}
      <Text style={{ color: colors.textMuted }}>
        {t('surahAyah', { surah: a.surah, ayah: a.ayah })}
      </Text>
    </Card>
  );
}

function Shortcuts() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const items: { icon: IconName; label: string; go: () => void }[] = [
    { icon: 'search', label: t('search'), go: () => router.push('/search') },
    { icon: 'bookmark', label: t('bookmarks'), go: () => router.push('/bookmarks') },
    { icon: 'headphones', label: t('recitations'), go: () => router.push('/recitations') },
    { icon: 'qibla', label: t('qibla'), go: () => router.push('/qibla') },
  ];
  return (
    <Card title={t('shortcuts')}>
      <View style={styles.grid}>
        {items.map((it) => (
          <Pressable
            key={it.label}
            accessibilityRole="button"
            onPress={it.go}
            style={[styles.shortcut, { backgroundColor: colors.chip }]}
          >
            <Icon name={it.icon} color={colors.accent} size={26} />
            <Text style={{ color: colors.text, fontSize: 13 }}>{it.label}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  greeting: { fontSize: 22, fontWeight: '700' },
  link: { fontWeight: '600', fontSize: 15 },
  prayerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  prayerName: { fontSize: 26, fontWeight: '700' },
  prayerTime: { fontSize: 26, fontWeight: '700' },
  cardMain: { fontSize: 18, fontWeight: '600' },
  arabic: { fontSize: 26, lineHeight: 50, writingDirection: 'rtl', textAlign: 'right' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  shortcut: {
    flexBasis: '47%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
  },
});
