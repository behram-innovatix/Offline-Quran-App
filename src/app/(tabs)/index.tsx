import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Card, raised } from '@/components/card';
import { DailyQuestion } from '@/components/daily-question';
import { HijriDateText } from '@/components/hijri-date-text';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { QuickActions } from '@/components/quick-actions';
import { ReadingHistory } from '@/components/reading-history';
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
  const today = new Date().toLocaleDateString(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.bleed}>
        <QuickActions />
      </View>
      <Animated.View entering={FadeInDown.springify().damping(18)} style={styles.greetingBlock}>
        <Text style={[styles.greeting, { color: colors.text }]}>{t('greeting')}</Text>
        <View style={styles.pills}>
          <View style={[styles.pill, { backgroundColor: colors.chip }]}>
            <HijriDateText style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }} />
          </View>
          <View
            style={[
              styles.pill,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: 13 }}>
              {today}
            </Text>
          </View>
        </View>
      </Animated.View>

      <View style={styles.tiles}>
        <NextPrayerTile />
        <ContinueTile />
      </View>

      <View style={styles.bleed}>
        <ReadingHistory layout="row" limit={10} />
      </View>
      <DailyQuestion index={3} />
      <AyahOfTheDayCard />
    </ScrollView>
  );
}

/** Half-width tile: the next prayer and a live countdown. */
function NextPrayerTile() {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const location = usePrayer((s) => s.location);
  const method = usePrayer((s) => s.method);
  const madhab = usePrayer((s) => s.madhab);
  const now = useNow();
  const next = location ? nextPrayer(location, now, { method, madhab }) : null;

  return (
    <Animated.View entering={FadeInDown.delay(60).springify().damping(18)} style={styles.tileWrap}>
      <PressableScale
        accessibilityRole="button"
        onPress={() => router.push('/prayer')}
        style={[styles.tile, { backgroundColor: colors.accent }, raised(colors.shadow)]}
      >
        <View style={styles.tileHead}>
          <Icon name="prayer" color={colors.accentText} size={18} />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.tileLabel, { color: colors.accentText }]}
          >
            {t('nextPrayer')}
          </Text>
        </View>
        {next ? (
          <>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[styles.tileBig, { color: colors.accentText }]}
            >
              {t(next.prayer)}
            </Text>
            <Text style={[styles.tileValue, { color: colors.accentText }]}>
              {formatTime(next.time, i18n.language)}
            </Text>
            <Text style={{ color: colors.accentText, opacity: 0.85, fontSize: 12 }}>
              {t('inTime', timeUntil(next.time, now))}
            </Text>
          </>
        ) : (
          <Text style={{ color: colors.accentText, fontWeight: '600', marginTop: 6 }}>
            {t('setLocation')}
          </Text>
        )}
      </PressableScale>
    </Animated.View>
  );
}

/** Half-width tile: continue where the user stopped. */
function ContinueTile() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const lastRead = useSettings((s) => s.lastRead);
  const surah = useQuery(
    (db) => (lastRead ? getSurah(db, lastRead.surah) : Promise.resolve(null)),
    [lastRead?.surah],
  );
  const s = surah.status === 'ready' ? surah.data : null;

  return (
    <Animated.View entering={FadeInDown.delay(120).springify().damping(18)} style={styles.tileWrap}>
      <PressableScale
        accessibilityRole="button"
        onPress={() => (lastRead ? openSurah(lastRead.surah, lastRead.ayah) : openSurah(1))}
        style={[
          styles.tile,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: StyleSheet.hairlineWidth,
          },
          raised(colors.shadow),
        ]}
      >
        <View style={styles.tileHead}>
          <Icon name="quran" color={colors.accent} size={18} />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.tileLabel, { color: colors.accent }]}
          >
            {lastRead ? t('continueReading') : t('startReading')}
          </Text>
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[styles.tileBig, { color: colors.text }]}
        >
          {s ? s.nameTransliterated : t('quran')}
        </Text>
        {s ? (
          <Text numberOfLines={1} style={[styles.arabicName, { color: colors.text }]}>
            {s.nameArabic}
          </Text>
        ) : null}
        {lastRead ? (
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {t('surahAyah', { surah: lastRead.surah, ayah: lastRead.ayah })}
          </Text>
        ) : null}
      </PressableScale>
    </Animated.View>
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
    <Card title={t('ayahOfTheDay')} onPress={() => openSurah(a.surah, a.ayah)} index={4}>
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
      <View style={[styles.refPill, { backgroundColor: colors.chip }]}>
        <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>
          {t('surahAyah', { surah: a.surah, ayah: a.ayah })}
        </Text>
      </View>
    </Card>
  );
}

const PAD = 12;

const styles = StyleSheet.create({
  content: { paddingHorizontal: PAD, paddingTop: 8, gap: 16, paddingBottom: 32 },
  /** Horizontal scrollers run edge to edge so nothing is cut off by the page padding. */
  bleed: { marginHorizontal: -PAD },
  greetingBlock: { gap: 10 },
  greeting: { fontSize: 28, fontWeight: '800', letterSpacing: -0.3 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  tiles: { flexDirection: 'row', gap: 12 },
  tileWrap: { flex: 1 },
  tile: {
    flex: 1,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 3,
    minHeight: 140,
  },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  tileLabel: { flex: 1, fontSize: 12, fontWeight: '700' },
  tileBig: { fontSize: 18, fontWeight: '800' },
  tileValue: { fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  arabicName: { fontSize: 16, writingDirection: 'rtl', textAlign: 'left' },
  arabic: { fontSize: 26, lineHeight: 50, writingDirection: 'rtl', textAlign: 'right' },
  refPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
