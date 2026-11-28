import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { buildQuizRound, makeRandom } from '@/content/learn/quiz';
import { getSurahQuizData } from '@/db/learn';
import { useQuery } from '@/db/use-query';
import { storage } from '@/store/storage';

import { Card } from './card';
import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { useThemeColors } from './theme';

/** Same seed for everyone on a given local date. */
export function daySeed(date: Date): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/** One quiz question per day, answered right on the Home screen. */
export function DailyQuestion({ index = 0 }: { index?: number }) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const surahs = useQuery(getSurahQuizData, []);
  const seed = daySeed(new Date());
  const key = `daily-question:${seed}:${i18n.language}`;
  const [chosen, setChosen] = useState<number | null>(() => storage.getNumber(key) ?? null);

  if (surahs.status !== 'ready') return null;
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const q = buildQuizRound(surahs.data, lang, 1, makeRandom(seed))[0];
  if (!q) return null;
  const answered = chosen !== null;

  const choose = (i: number) => {
    if (answered) return;
    storage.set(key, i);
    setChosen(i);
  };

  return (
    <Card index={index}>
      <View style={styles.header}>
        <Icon name="sparkle" color={colors.accent} size={18} />
        <Text style={[styles.label, { color: colors.accent }]}>{t('todaysQuestion')}</Text>
      </View>
      <Text style={[styles.question, { color: colors.text }]}>{q.prompt}</Text>
      {q.promptArabic ? (
        <Text style={[styles.arabic, { color: colors.accent }]}>{q.promptArabic}</Text>
      ) : null}
      <View style={styles.options}>
        {q.options.map((option, i) => {
          const isCorrect = i === q.correctIndex;
          const isChosen = i === chosen;
          const bg = !answered
            ? colors.chip
            : isCorrect
              ? colors.accent
              : isChosen
                ? colors.highlight
                : colors.chip;
          const fg = answered && isCorrect ? colors.accentText : colors.text;
          return (
            <PressableScale
              key={option}
              accessibilityRole="button"
              disabled={answered}
              onPress={() => choose(i)}
              style={[styles.option, { backgroundColor: bg }]}
            >
              <Text style={{ color: fg, fontWeight: '600' }}>{option}</Text>
            </PressableScale>
          );
        })}
      </View>
      {answered ? (
        <Animated.View entering={FadeIn.duration(250)} style={styles.feedback}>
          <Text style={{ color: colors.accent, fontWeight: '700' }}>
            {chosen === q.correctIndex ? t('correct') : t('notQuite')}
          </Text>
          <Text style={{ color: colors.text, lineHeight: 21 }}>{q.explanation}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t('comeBackTomorrow')}</Text>
          <PressableScale
            accessibilityRole="button"
            onPress={() => router.push('/learn/quiz')}
            style={[styles.more, { borderColor: colors.accent }]}
          >
            <Text style={{ color: colors.accent, fontWeight: '700' }}>{t('playFullQuiz')}</Text>
          </PressableScale>
        </Animated.View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  question: { fontSize: 17, fontWeight: '700', lineHeight: 24 },
  arabic: { fontSize: 28, textAlign: 'center', writingDirection: 'rtl' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  feedback: { gap: 6, marginTop: 4 },
  more: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 4,
  },
});
