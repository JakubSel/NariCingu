// "Ktoré slovíčka": which course words the exercises may use (lessons × word groups × flashcard progress).

import { COURSE, COURSE_LESSONS, WORD_CATEGORIES, wordCategory, type KnownFilter, type Lex, type WordCategory, type WordChoice, type WordScope } from './context.ts';

/** Answer counter of a word (flashcards and vocabulary quizzes in Slovná zásoba). */
export interface WordProgress {
  c: number;
  t: number;
  /** 1 / 0: was the most recent answer correct? */
  l?: 0 | 1;
}

/** Progress key of a course word, the same as `vocabItemKey` in lib/vocabulary. */
export const wordProgressKey = (l: Lex) => `vocab:${l.ref.slice(2)}`;

/** "Viem": answered at least twice with at least 80 % correct, and the most recent answer was not wrong. */
export function isKnownWord(p: WordProgress | undefined): boolean {
  if (!p || p.t < 2 || p.c / p.t < 0.8) return false;
  return p.l !== 0;
}

export const ALL_WORDS_CHOICE: WordChoice = { lessons: [...COURSE_LESSONS], categories: [...WORD_CATEGORIES], known: 'all' };

const CATEGORY = new Map(COURSE.map((l) => [l.ref, wordCategory(l)]));
export const categoryOf = (l: Lex): WordCategory => CATEGORY.get(l.ref) ?? wordCategory(l);

/** Course words (first occurrence of each Korean word) – the ones the setup counts and selects. */
const SELECTABLE: Lex[] = (() => {
  const seen = new Set<string>();
  return COURSE.filter((l) => !seen.has(l.korean) && seen.add(l.korean));
})();

export function selectedWords(choice: WordChoice, progress: Record<string, WordProgress | undefined> = {}): Lex[] {
  const lessons = new Set(choice.lessons);
  const categories = new Set(choice.categories);
  const knownOk = (l: Lex) => choice.known === 'all' || isKnownWord(progress[wordProgressKey(l)]) === (choice.known === 'known');
  return SELECTABLE.filter((l) => lessons.has(l.lesson as number) && categories.has(categoryOf(l)) && knownOk(l));
}

export const wordScope = (words: readonly Lex[]): WordScope => new Set(words.map((l) => l.ref));

/** Up to `n` sample words of a lesson (shown on the lesson chips), preferring words with a picture-like meaning. */
export function lessonSamples(lesson: number, n = 3): string[] {
  const words = SELECTABLE.filter((l) => l.lesson === lesson);
  const content = words.filter((l) => categoryOf(l) !== 'other' && categoryOf(l) !== 'verbs' && !l.korean.includes(' '));
  return [...content, ...words.filter((l) => !content.includes(l))].slice(0, n).map((l) => l.korean);
}

/** Number of course words per word group in the given lessons. */
export function categoryCounts(lessons: readonly number[]): Record<WordCategory, number> {
  const out = Object.fromEntries(WORD_CATEGORIES.map((c) => [c, 0])) as Record<WordCategory, number>;
  const set = new Set(lessons);
  for (const l of SELECTABLE) if (set.has(l.lesson as number)) out[categoryOf(l)]++;
  return out;
}

/** Lessons that have words in any of the groups. */
export const lessonsWith = (categories: readonly WordCategory[]) =>
  COURSE_LESSONS.filter((n) => SELECTABLE.some((l) => l.lesson === n && categories.includes(categoryOf(l))));

/**
 * Smallest change of the word choice that makes `covered` true (used by "Doplniť potrebné slovíčka"):
 * 1. add the needed groups, 2. … also in all lessons that have them, 3. add all groups, 4. all groups in all lessons.
 * The known filter is relaxed to "all" when nothing else helps. Returns null when even that does not help.
 */
export function fillWords(choice: WordChoice, needs: readonly WordCategory[], covered: (c: WordChoice) => boolean): WordChoice | null {
  const union = <T,>(a: readonly T[], b: readonly T[]) => [...new Set([...a, ...b])];
  const sortLessons = (l: number[]) => [...l].sort((a, b) => a - b);
  const withNeeds = { ...choice, categories: union(choice.categories, needs) };
  const candidates: WordChoice[] = [
    withNeeds,
    { ...withNeeds, lessons: sortLessons(union(choice.lessons, lessonsWith(needs))) },
    { ...choice, categories: [...WORD_CATEGORIES] },
    { ...choice, lessons: [...COURSE_LESSONS], categories: [...WORD_CATEGORIES] },
  ];
  for (const known of choice.known === 'all' ? ['all' as KnownFilter] : [choice.known, 'all' as KnownFilter])
    for (const c of candidates) {
      const next = { ...c, known, categories: WORD_CATEGORIES.filter((x) => c.categories.includes(x)) };
      if (covered(next)) return next;
    }
  return null;
}
