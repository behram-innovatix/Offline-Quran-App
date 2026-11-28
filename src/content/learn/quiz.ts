import type { QuizSurah } from '@/db/learn';

import { HISTORY_QUESTIONS } from './history';

/** A ready-to-show question. Text is already localized. */
export interface QuizQuestion {
  id: string;
  prompt: string;
  /** Shown in the Quran font when it is an Arabic surah name. */
  promptArabic?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** Surah to open from the answer screen, if any. */
  surah?: number;
}

export type Lang = 'en' | 'ar';

/** Small, seedable random generator so rounds are reproducible in tests. */
export function makeRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

function pickOther<T>(
  pool: readonly T[],
  exclude: (x: T) => boolean,
  n: number,
  rand: () => number,
): T[] {
  return shuffle(
    pool.filter((x) => !exclude(x)),
    rand,
  ).slice(0, n);
}

/** Puts the correct option among the distractors at a random position. */
function withOptions(correct: string, distractors: string[], rand: () => number) {
  const options = shuffle([correct, ...distractors], rand);
  return { options, correctIndex: options.indexOf(correct) };
}

type Texts = Record<string, string>;

const T: Record<Lang, Texts> = {
  en: {
    ayahCountQ: 'How many ayahs are in Surah {name}?',
    ayahCountA: 'Surah {name} has {n} ayahs.',
    typeQ: 'Is Surah {name} Meccan or Medinan?',
    typeA: 'Surah {name} is {type}.',
    numberQ: 'What is the number of Surah {name} in the mushaf?',
    numberA: 'Surah {name} is surah number {n}.',
    nameQ: 'Which surah is this?',
    nameA: 'This is Surah {name} ({english}), number {n}.',
    juzQ: 'In which juz does Surah {name} begin?',
    juzA: 'Surah {name} begins in juz {n}.',
    Meccan: 'Meccan',
    Medinan: 'Medinan',
    juz: 'Juz {n}',
  },
  ar: {
    ayahCountQ: 'كم عدد آيات سورة {name}؟',
    ayahCountA: 'عدد آيات سورة {name}: {n}.',
    typeQ: 'هل سورة {name} مكية أم مدنية؟',
    typeA: 'سورة {name} {type}.',
    numberQ: 'ما ترتيب سورة {name} في المصحف؟',
    numberA: 'ترتيب سورة {name} في المصحف: {n}.',
    nameQ: 'ما اسم هذه السورة؟',
    nameA: 'هذه سورة {name}، وترتيبها {n}.',
    juzQ: 'في أي جزء تبدأ سورة {name}؟',
    juzA: 'تبدأ سورة {name} في الجزء {n}.',
    Meccan: 'مكية',
    Medinan: 'مدنية',
    juz: 'الجزء {n}',
  },
};

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
}

/**
 * Builds one round: questions generated from the verified database (always correct)
 * mixed with history questions.
 */
export function buildQuizRound(
  surahs: readonly QuizSurah[],
  lang: Lang,
  count: number,
  rand: () => number,
): QuizQuestion[] {
  const t = T[lang];
  const name = (s: QuizSurah) => (lang === 'ar' ? s.nameArabic : s.name);
  const questions: QuizQuestion[] = [];

  const makers: (() => QuizQuestion | null)[] = [
    () => {
      const s = shuffle(surahs, rand)[0];
      if (!s) return null;
      const counts = [...new Set(surahs.map((x) => x.ayahs))].filter((n) => n !== s.ayahs);
      const distractors = shuffle(counts, rand).slice(0, 3).map(String);
      return {
        id: `ayahs-${s.number}`,
        prompt: fill(t.ayahCountQ!, { name: name(s) }),
        ...withOptions(String(s.ayahs), distractors, rand),
        explanation: fill(t.ayahCountA!, { name: name(s), n: s.ayahs }),
        surah: s.number,
      };
    },
    () => {
      const s = shuffle(surahs, rand)[0];
      if (!s) return null;
      const options = [t.Meccan!, t.Medinan!];
      return {
        id: `type-${s.number}`,
        prompt: fill(t.typeQ!, { name: name(s) }),
        options,
        correctIndex: s.type === 'Medinan' ? 1 : 0,
        explanation: fill(t.typeA!, { name: name(s), type: t[s.type] ?? s.type }),
        surah: s.number,
      };
    },
    () => {
      const s = shuffle(surahs, rand)[0];
      if (!s) return null;
      const distractors = pickOther(surahs, (x) => x.number === s.number, 3, rand).map((x) =>
        String(x.number),
      );
      return {
        id: `number-${s.number}`,
        prompt: fill(t.numberQ!, { name: name(s) }),
        ...withOptions(String(s.number), distractors, rand),
        explanation: fill(t.numberA!, { name: name(s), n: s.number }),
        surah: s.number,
      };
    },
    () => {
      const s = shuffle(surahs, rand)[0];
      if (!s) return null;
      const distractors = pickOther(surahs, (x) => x.number === s.number, 3, rand).map((x) =>
        lang === 'ar' ? x.nameArabic : x.name,
      );
      return {
        id: `name-${s.number}`,
        prompt: t.nameQ!,
        promptArabic: s.nameArabic,
        ...withOptions(lang === 'ar' ? s.nameArabic : s.name, distractors, rand),
        explanation: fill(t.nameA!, { name: name(s), english: s.nameEnglish, n: s.number }),
        surah: s.number,
      };
    },
    () => {
      const s = shuffle(surahs, rand)[0];
      if (!s) return null;
      const juzOptions = Array.from({ length: 30 }, (_, i) => i + 1).filter(
        (j) => j !== s.startJuz,
      );
      const distractors = shuffle(juzOptions, rand)
        .slice(0, 3)
        .map((j) => fill(t.juz!, { n: j }));
      return {
        id: `juz-${s.number}`,
        prompt: fill(t.juzQ!, { name: name(s) }),
        ...withOptions(fill(t.juz!, { n: s.startJuz }), distractors, rand),
        explanation: fill(t.juzA!, { name: name(s), n: s.startJuz }),
        surah: s.number,
      };
    },
  ];

  const history = shuffle(HISTORY_QUESTIONS, rand);
  let h = 0;
  const seen = new Set<string>();
  let guard = 0;
  while (questions.length < count && guard++ < count * 20) {
    // Roughly one in three questions is about history.
    let q: QuizQuestion | null;
    if (rand() < 0.34 && h < history.length) {
      const hq = history[h++]!;
      const correct = hq.options[0]![lang];
      q = {
        id: `history-${hq.id}`,
        prompt: hq.question[lang],
        ...withOptions(
          correct,
          hq.options.slice(1).map((o) => o[lang]),
          rand,
        ),
        explanation: hq.explanation[lang],
      };
    } else {
      q = makers[Math.floor(rand() * makers.length)]!();
    }
    if (q && !seen.has(q.id)) {
      seen.add(q.id);
      questions.push(q);
    }
  }
  return questions;
}
