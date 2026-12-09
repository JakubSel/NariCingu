// Exercise setup, word groups and the word pool the generators draw from.

import extraWords from '../../data/extra-words.json';
import { WORD_TAGS, type WordTag } from '../../data/exercises/lexicon.ts';
import { NAME_SETS, type NameSet, type Person } from '../../data/exercises/names.ts';
import { TAUGHT_WORDS } from '../../data/taught.ts';
import vocabulary from '../../data/vocabulary.json';
import { FULL_LEVEL, isTopicTaught, type Level } from '../level.ts';
import { currentLevel } from '../settings.ts';
import type { ExerciseType, ParticleType, PictureType, Seg, SyllableLevel, VerbType } from './types.ts';

export const SESSION_LENGTHS = [10, 15, 20] as const;
export type SessionLength = (typeof SESSION_LENGTHS)[number];

/** Word groups of the "Ktoré slovíčka" setup, derived from the vocabulary type and the lexicon tags. */
export const WORD_CATEGORIES = ['places', 'things', 'food', 'people', 'countries', 'verbs', 'other'] as const;
export type WordCategory = (typeof WORD_CATEGORIES)[number];

/** "Moje slovíčka": all words, only the ones I know, only the ones I do not know yet (flashcard progress). */
export const KNOWN_FILTERS = ['all', 'known', 'unknown'] as const;
export type KnownFilter = (typeof KNOWN_FILTERS)[number];

export interface WordChoice {
  lessons: number[];
  categories: WordCategory[];
  known: KnownFilter;
}

export interface ExerciseSetup {
  /** Selected grammar topic ids ("Čo chcem precvičiť"). */
  topics: string[];
  /** Selected course words ("Ktoré slovíčka"). */
  words: WordChoice;
  types: ExerciseType[];
  /** Particle exercise types (used for items of particle topics). */
  particleTypes: ParticleType[];
  /** Verb exercise types (used for items of verb topics). */
  verbTypes: VerbType[];
  /** "Čo je na obrázku" types (used for the topics of picture questions). */
  pictureTypes: PictureType[];
  length: SessionLength;
  /** First step of "Skladaj zo slabík". */
  startLevel: SyllableLevel;
}

/** A word usable in exercise sentences. */
export interface Lex {
  korean: string;
  meaning: string;
  /** `v:<vocab id>` for course words, `x:<korean>` for extra words. */
  ref: string;
  /** Course lesson, null for extra words. */
  lesson: number | null;
  extra: boolean;
  tags: WordTag[];
  /** Verbs: conjugated head in dictionary form (옷을 사다 → 사다). */
  head?: string;
  /** Extra word taught on a grammar page (position words, 가다): known everywhere, never underlined. */
  taught?: string;
  /** Course phrase (greetings): known everywhere, whatever words are selected. */
  phrase?: boolean;
  /** Other surface forms of the word (살다 → 살아요). */
  forms?: string[];
}

interface VocabRow {
  id: string;
  lesson: number;
  korean: string;
  meaning: string;
  type: string;
  head?: string;
}

/** Course words (all lessons). */
export const COURSE: Lex[] = (vocabulary.entries as VocabRow[]).map(
  (e): Lex => ({
    korean: e.korean,
    meaning: e.meaning,
    ref: `v:${e.id}`,
    lesson: e.lesson,
    extra: false,
    tags: [...(WORD_TAGS[e.korean] ?? []), ...(e.type === 'verb' ? (['verb'] as const) : [])],
    ...(e.head ? { head: e.head } : {}),
    ...(e.type === 'phrase' ? { phrase: true } : {}),
  }),
);
const courseKoreans = new Set(COURSE.map((e) => e.korean));
const TAUGHT = new Map(TAUGHT_WORDS.map((w) => [w.korean, w]));
const EXTRA = (extraWords.entries as { korean: string; meaning: string; forms?: string[] }[])
  .filter((e) => !courseKoreans.has(e.korean))
  .map((e): Lex => {
    const taught = TAUGHT.get(e.korean);
    const forms = [...(e.forms ?? []), ...(taught?.forms ?? [])];
    return {
      korean: e.korean,
      meaning: e.meaning,
      ref: `x:${e.korean}`,
      lesson: null,
      extra: true,
      tags: WORD_TAGS[e.korean] ?? [],
      ...(taught ? { taught: taught.topicId } : {}),
      ...(forms.length ? { forms } : {}),
    };
  });

/** Course words (first occurrence wins) and extra words. */
export const LEXICON: Lex[] = [...COURSE, ...EXTRA];
const byRef = new Map(LEXICON.map((l) => [l.ref, l]));
const byKorean = new Map<string, Lex>();
for (const l of LEXICON) if (!byKorean.has(l.korean)) byKorean.set(l.korean, l);

const byForm = new Map<string, Lex>();
for (const l of LEXICON) for (const f of l.forms ?? []) if (!byForm.has(f)) byForm.set(f, l);

export const lexByRef = (ref: string) => byRef.get(ref);
export const lexByKorean = (korean: string) => byKorean.get(korean);
/** A word by its dictionary form or one of its listed surface forms (살아요 → 살다). */
export const lexByForm = (text: string) => byKorean.get(text) ?? byForm.get(text);
/** An extra word the learner does not know yet (not taught on a grammar page). */
export const isNewWord = (l: Lex) => l.extra && !l.taught;
/** Attach word references (course or extra words) to segments that are whole words. */
export function withRefs(segs: Seg[]): Seg[] {
  return segs.map((s) => {
    if (s.join || s.ref) return s;
    const l = lexByKorean(s.t);
    return l ? { ...s, ref: l.ref } : s;
  });
}

export const COURSE_LESSONS = [...new Set(COURSE.map((e) => e.lesson as number))].sort((a, b) => a - b);

const TYPE_OF = new Map((vocabulary.entries as VocabRow[]).map((e) => [`v:${e.id}`, e.type]));

/** Word group of a course word. Tags decide first, so the groups always match what the generators can use. */
export function wordCategory(l: Lex): WordCategory {
  const type = TYPE_OF.get(l.ref);
  const has = (...tags: WordTag[]) => tags.some((t) => l.tags.includes(t));
  if (type === 'verb' || type === 'adjective' || has('verb')) return 'verbs';
  if (type === 'country' || has('country')) return 'countries';
  if (type === 'profession' || has('job', 'person')) return 'people';
  if (has('food')) return 'food';
  if (has('place', 'room', 'city')) return 'places';
  if (has('thing', 'furniture', 'wallet')) return 'things';
  return 'other';
}

/** Words that decide whether an item fits the word choice: course words with a semantic tag (or verbs). */
export const isContentWord = (l: Lex) => !l.extra && l.tags.length > 0;

/** Selected course words as a set of refs (`v:<vocab id>`). */
export type WordScope = ReadonlySet<string>;
export const ALL_COURSE_WORDS: WordScope = new Set(COURSE.map((l) => l.ref));

/** Is a word taught on a grammar page known at the level (위, 앞 … only after Pozície)? */
export const taughtAt = (l: Lex, level: Level) => !!l.taught && isTopicTaught(l.taught, level);

/** Is the word outside the chosen vocabulary (extra word, course word that is not selected, or not taught yet)? */
export function isOutOfScope(ref: string | undefined, words: WordScope, level: Level = currentLevel()): boolean {
  if (!ref) return false;
  const l = lexByRef(ref);
  if (!l || taughtAt(l, level) || l.phrase) return false;
  return l.extra || !words.has(ref) || (l.lesson !== null && l.lesson > level.knownLesson);
}

export interface GenContext {
  rnd: () => number;
  people: Person[];
  unknownWords: boolean;
  /** Selected course words: generators pick only these. */
  words: WordScope;
  /** Highest lesson the learner is assumed to know (grammar of earlier lessons may appear in sentences). */
  knownLesson: number;
  /** What the learner has covered: only taught grammar and taught words are used. */
  level: Level;
  /** Setting "Formálne tvary slovies": formal verb forms (-ㅂ니다 / -습니다) in verb exercises. */
  formalVerbs: boolean;
}

export function makeContext(opts: { words?: WordScope; names: NameSet; unknownWords: boolean; formalVerbs?: boolean; level?: Level; knownLesson?: number; rnd?: () => number }): GenContext {
  // `knownLesson` alone (tests): that lesson with everything else unlocked
  const level = opts.level ?? (opts.knownLesson !== undefined ? { ...FULL_LEVEL, knownLesson: opts.knownLesson } : FULL_LEVEL);
  return {
    rnd: opts.rnd ?? Math.random,
    people: NAME_SETS[opts.names],
    unknownWords: opts.unknownWords,
    words: opts.words ?? ALL_COURSE_WORDS,
    // the setup is chosen by topic and words; „Prebraté po lekciu“ limits grammar and words
    knownLesson: level.knownLesson,
    level,
    formalVerbs: opts.formalVerbs ?? false,
  };
}

const pickOne = <T>(arr: readonly T[], rnd: () => number): T | undefined => (arr.length ? arr[Math.floor(rnd() * arr.length)] : undefined);

/** Probability of using an extra word when one may be used. */
const EXTRA_CHANCE = 0.2;

/**
 * Picks words for one sentence: course words in scope, at most one extra word (when allowed),
 * never the same word twice.
 */
export class Picker {
  private used = new Set<string>();
  private extraUsed = false;
  constructor(private ctx: GenContext) {}

  /** A word with `tag` (null = any tag) that passes `filter`. */
  word(tag: WordTag | null, filter: (l: Lex) => boolean = () => true, opts: { allowExtra?: boolean } = {}): Lex | undefined {
    const ok = (l: Lex) => (tag === null || l.tags.includes(tag)) && !this.used.has(l.korean) && filter(l) && (!l.taught || taughtAt(l, this.ctx.level));
    const course = COURSE.filter((l) => ok(l) && this.ctx.words.has(l.ref) && (l.lesson ?? 0) <= this.ctx.knownLesson);
    const extraAllowed = (opts.allowExtra ?? true) && this.ctx.unknownWords && !this.extraUsed;
    const extra = extraAllowed ? EXTRA.filter(ok) : [];
    const useExtra = extra.length > 0 && (course.length === 0 || this.ctx.rnd() < EXTRA_CHANCE);
    const l = useExtra ? pickOne(extra, this.ctx.rnd) : pickOne(course, this.ctx.rnd);
    if (!l) return undefined;
    this.used.add(l.korean);
    if (l.extra) this.extraUsed = true;
    return l;
  }

  person(filter: (p: Person) => boolean = () => true): Person | undefined {
    const p = pickOne(
      this.ctx.people.filter((x) => !this.used.has(x.name) && filter(x)),
      this.ctx.rnd,
    );
    if (p) this.used.add(p.name);
    return p;
  }

  chance(p: number) {
    return this.ctx.rnd() < p;
  }

  oneOf<T>(arr: readonly T[]): T {
    return pickOne(arr, this.ctx.rnd) as T;
  }
}
