import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { useThemeColors } from '@/components/theme';
import { getQuranStats } from '@/db/learn';
import { useQuery } from '@/db/use-query';

/** Learn hub: facts, history and quiz. */
export default function LearnScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const stats = useQuery(getQuranStats, []);

  const sections: { icon: IconName; title: string; hint: string; go: () => void }[] = [
    {
      icon: 'khatm',
      title: t('khatm'),
      hint: t('khatmIntro'),
      go: () => router.push('/khatm'),
    },
    {
      icon: 'tasbeeh',
      title: t('tasbeeh'),
      hint: t('tasbeehHint'),
      go: () => router.push('/tasbeeh'),
    },
    {
      icon: 'chart',
      title: t('quranAtAGlance'),
      hint: t('quranAtAGlanceHint'),
      go: () => router.push('/learn/facts'),
    },
    {
      icon: 'history',
      title: t('historyOfQuran'),
      hint: t('historyHint'),
      go: () => router.push('/learn/history'),
    },
    {
      icon: 'quiz',
      title: t('quizTitle'),
      hint: t('quizHint'),
      go: () => router.push('/learn/quiz'),
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.intro, { color: colors.text }]}>{t('learnIntro')}</Text>

      {stats.status === 'ready' ? (
        <View style={styles.statsRow}>
          {[
            { n: stats.data.surahs, label: t('statSurahs') },
            { n: stats.data.ayahs, label: t('statAyahs') },
            { n: stats.data.juz, label: t('statJuz') },
          ].map((s) => (
            <Pressable
              key={s.label}
              accessibilityRole="button"
              onPress={() => router.push('/learn/facts')}
              style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.statNumber, { color: colors.accent }]}>
                {s.n.toLocaleString()}
              </Text>
              <Text style={{ color: colors.textMuted }}>{s.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {sections.map((s) => (
        <Pressable
          key={s.title}
          accessibilityRole="button"
          onPress={s.go}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={[styles.iconWrap, { backgroundColor: colors.chip }]}>
            <Icon name={s.icon} color={colors.accent} size={28} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.title, { color: colors.text }]}>{s.title}</Text>
            <Text style={{ color: colors.textMuted, lineHeight: 20 }}>{s.hint}</Text>
          </View>
          <Icon name="chevron" color={colors.textMuted} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 14 },
  intro: { fontSize: 16, lineHeight: 24 },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statNumber: { fontSize: 24, fontWeight: '800' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 17, fontWeight: '700' },
});
