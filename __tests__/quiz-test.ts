import { HISTORY, HISTORY_QUESTIONS } from '@/content/learn/history';
import { buildQuizRound, makeRandom, shuffle } from '@/content/learn/quiz';
import type { QuizSurah } from '@/db/learn';

// Small synthetic data set (structure only; not real Quran data).
const surahs: QuizSurah[] = Array.from({ length: 20 }, (_, i) => ({
  number: i + 1,
  name: `Name${i + 1}`,
  nameArabic: `اسم${i + 1}`,
  nameEnglish: `English${i + 1}`,
  ayahs: 5 + i * 3,
  type: i % 3 === 0 ? 'Medinan' : 'Meccan',
  startJuz: Math.min(30, 1 + Math.floor(i * 1.5)),
}));

describe('buildQuizRound', () => {
  it.each(['en', 'ar'] as const)('builds 10 unique, well-formed questions (%s)', (lang) => {
    for (let seed = 1; seed <= 30; seed++) {
      const round = buildQuizRound(surahs, lang, 10, makeRandom(seed));
      expect(round).toHaveLength(10);
      expect(new Set(round.map((q) => q.id)).size).toBe(10);
      for (const q of round) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.prompt.length).toBeGreaterThan(0);
        expect(q.explanation.length).toBeGreaterThan(0);
      }
    }
  });

  it('marks the right answer for data questions', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const q of buildQuizRound(surahs, 'en', 10, makeRandom(seed))) {
        if (!q.surah) continue;
        const s = surahs[q.surah - 1]!;
        const answer = q.options[q.correctIndex];
        if (q.id.startsWith('ayahs-')) expect(answer).toBe(String(s.ayahs));
        if (q.id.startsWith('number-')) expect(answer).toBe(String(s.number));
        if (q.id.startsWith('name-')) expect(answer).toBe(s.name);
        if (q.id.startsWith('type-')) expect(answer).toBe(s.type);
        if (q.id.startsWith('juz-')) expect(answer).toBe(`Juz ${s.startJuz}`);
      }
    }
  });

  it('keeps the first history option as the correct answer', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const q of buildQuizRound(surahs, 'en', 10, makeRandom(seed))) {
        if (!q.id.startsWith('history-')) continue;
        const hq = HISTORY_QUESTIONS.find((h) => `history-${h.id}` === q.id)!;
        expect(q.options[q.correctIndex]).toBe(hq.options[0]!.en);
      }
    }
  });
});

describe('history content', () => {
  it('has English and Arabic text for every section and question', () => {
    for (const s of HISTORY) {
      for (const field of [s.when, s.title, s.body]) {
        expect(field.en.length).toBeGreaterThan(0);
        expect(field.ar.length).toBeGreaterThan(0);
      }
    }
    for (const q of HISTORY_QUESTIONS) {
      expect(q.options.length).toBe(4);
      expect(new Set(q.options.map((o) => o.en)).size).toBe(4);
    }
  });
});

describe('shuffle', () => {
  it('keeps every element', () => {
    expect(shuffle([1, 2, 3, 4, 5], makeRandom(7)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
