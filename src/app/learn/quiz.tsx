import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import { buildQuizRound, makeRandom, type QuizQuestion } from '@/content/learn/quiz';
import { openSurah } from '@/content/navigation';
import { getSurahQuizData, type QuizSurah } from '@/db/learn';
import { useQuery } from '@/db/use-query';
import { storage } from '@/store/storage';
import { useBottomPad } from '@/components/safe-area';

const ROUND = 10;
const BEST_KEY = 'quiz-best-score';

export default function QuizScreen() {
  const { t } = useTranslation();
  const surahs = useQuery(getSurahQuizData, []);
  if (surahs.status === 'loading') return <StatusView loading message={t('loading')} />;
  if (surahs.status === 'error') return <StatusView message={t('loadError')} />;
  return <Quiz surahs={surahs.data} />;
}

function Quiz({ surahs }: { surahs: QuizSurah[] }) {
  const { t, i18n } = useTranslation();
  const bottomPad = useBottomPad(40);
  const colors = useThemeColors();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const newRound = () => buildQuizRound(surahs, lang, ROUND, makeRandom(Date.now() & 0x7fffffff));
  const [questions, setQuestions] = useState<QuizQuestion[]>(newRound);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [best, setBest] = useState(() => storage.getNumber(BEST_KEY) ?? 0);

  const restart = () => {
    setQuestions(newRound());
    setIndex(0);
    setChosen(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    const message = score >= 9 ? t('quizGreat') : score >= 6 ? t('quizGood') : t('quizKeepGoing');
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.score, { color: colors.accent }]}>
          {score} / {questions.length}
        </Text>
        <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
        <Text style={{ color: colors.textMuted }}>
          {t('bestScore', { best, total: questions.length })}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={restart}
          style={[styles.primary, { backgroundColor: colors.accent }]}
        >
          <Text style={{ color: colors.accentText, fontWeight: '700', fontSize: 16 }}>
            {t('playAgain')}
          </Text>
        </Pressable>
      </View>
    );
  }

  const q = questions[index];
  if (!q) return null;
  const answered = chosen !== null;

  const choose = (i: number) => {
    if (answered) return;
    setChosen(i);
    if (i === q.correctIndex) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      const finalScore = score;
      if (finalScore > best) {
        storage.set(BEST_KEY, finalScore);
        setBest(finalScore);
      }
      setFinished(true);
    } else {
      setIndex(index + 1);
      setChosen(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}>
      <View style={[styles.progress, { backgroundColor: colors.chip }]}>
        <View
          style={{
            width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%`,
            backgroundColor: colors.accent,
            height: 6,
          }}
        />
      </View>
      <Text style={{ color: colors.textMuted }}>
        {t('questionOf', { n: index + 1, total: questions.length })} ·{' '}
        {t('yourScore', { score, total: questions.length })}
      </Text>

      <View
        style={[styles.questionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <Text style={[styles.question, { color: colors.text }]}>{q.prompt}</Text>
        {q.promptArabic ? (
          <Text style={[styles.arabicPrompt, { color: colors.accent }]}>{q.promptArabic}</Text>
        ) : null}
      </View>

      {q.options.map((option, i) => {
        const isCorrect = i === q.correctIndex;
        const isChosen = i === chosen;
        const background = !answered
          ? colors.card
          : isCorrect
            ? colors.accent
            : isChosen
              ? colors.highlight
              : colors.card;
        const color = answered && isCorrect ? colors.accentText : colors.text;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            disabled={answered}
            onPress={() => choose(i)}
            style={[styles.option, { backgroundColor: background, borderColor: colors.border }]}
          >
            <Text
              style={{ color, fontSize: 16, fontWeight: answered && isCorrect ? '700' : '500' }}
            >
              {option}
            </Text>
          </Pressable>
        );
      })}

      {answered ? (
        <View
          style={[styles.feedback, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 16 }}>
            {chosen === q.correctIndex ? t('correct') : t('notQuite')}
          </Text>
          <Text style={{ color: colors.text, lineHeight: 22 }}>{q.explanation}</Text>
          {q.surah ? (
            <Pressable accessibilityRole="button" onPress={() => openSurah(q.surah!)}>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>{t('openThisSurah')}</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={next}
            style={[styles.primary, { backgroundColor: colors.accent }]}
          >
            <Text style={{ color: colors.accentText, fontWeight: '700' }}>
              {index + 1 >= questions.length ? t('seeResults') : t('next')}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 12, paddingBottom: 40 },
  progress: { height: 6, borderRadius: 3, overflow: 'hidden' },
  questionCard: { padding: 18, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, gap: 10 },
  question: { fontSize: 19, fontWeight: '700', lineHeight: 27 },
  arabicPrompt: { fontSize: 32, textAlign: 'center', writingDirection: 'rtl' },
  option: { padding: 16, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  feedback: { padding: 16, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, gap: 10 },
  primary: {
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  score: { fontSize: 56, fontWeight: '800' },
  message: { fontSize: 18, textAlign: 'center' },
});
