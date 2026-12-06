// Exercise setup, vocabulary scope and the word pool the generators draw from.

import extraWords from '../../data/extra-words.json';
import { WORD_TAGS, type WordTag } from '../../data/exercises/lexicon.ts';
import { NAME_SETS, type NameSet, type Person } from '../../data/exercises/names.ts';
import vocabulary from '../../data/vocabulary.json';
import type { ExerciseType, ParticleType, Seg, VerbType } from './types.ts';

export type VocabScope = 'all' | 'upTo' | 'only';
export const SESSION_LENGTHS = [10, 15, 20] as const;
export type SessionLength = (typeof SESSION_LENGTHS)[number];

export interface ExerciseSetup {
  /** Selected course lessons. */
  lessons: number[];
  /** Include the "Doplnky z hodín" topics. */
  supplement: boolean;
  scope: VocabScope;
  types: ExerciseType[];
  /** "Častice": a session made only of particle items. */
  particles: boolean;
  /** Particle exercise types (drill, and the particle part of lesson sessions). */
  particleTypes: ParticleType[];
  /** "Slovesá": a session made only of verb items (with "Častice" too: both drills mixed). */
  verbs: boolean;
  /** Verb exercise types (drill, and the verb part of lesson sessions). */
  verbTypes: VerbType[];
  length: SessionLength;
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
}

interface VocabRow {
  id: string;
  lesson: number;
  korean: string;
  meaning: string;
  type: string;
  head?: string;
}

const COURSE = (vocabulary.entries as VocabRow[]).map(
  (e): Lex => ({
    korean: e.korean,
    meaning: e.meaning,
    ref: `v:${e.id}`,
    lesson: e.lesson,
    extra: false,
    tags: [...(WORD_TAGS[e.korean] ?? []), ...(e.type === 'verb' ? (['verb'] as const) : [])],
    ...(e.head ? { head: e.head } : {}),
  }),
);
const courseKoreans = new Set(COURSE.map((e) => e.korean));
const EXTRA = (extraWords.entries as { korean: string; meaning: string }[])
  .filter((e) => !courseKoreans.has(e.korean))
  .map((e): Lex => ({ korean: e.korean, meaning: e.meaning, ref: `x:${e.korean}`, lesson: null, extra: true, tags: WORD_TAGS[e.korean] ?? [] }));

/** Course words (first occurrence wins) and extra words. */
export const LEXICON: Lex[] = [...COURSE, ...EXTRA];
const byRef = new Map(LEXICON.map((l) => [l.ref, l]));
const byKorean = new Map<string, Lex>();
for (const l of LEXICON) if (!byKorean.has(l.korean)) byKorean.set(l.korean, l);

export const lexByRef = (ref: string) => byRef.get(ref);
export const lexByKorean = (korean: string) => byKorean.get(korean);
/** Attach word references (course or extra words) to segments that are whole words. */
export function withRefs(segs: Seg[]): Seg[] {
  return segs.map((s) => {
    if (s.join || s.ref) return s;
    const l = lexByKorean(s.t);
    return l ? { ...s, ref: l.ref } : s;
  });
}

export const COURSE_LESSONS = [...new Set(COURSE.map((e) => e.lesson as number))].sort((a, b) => a - b);

/** Lessons whose words are allowed by the vocabulary scope. */
export function scopeLessons(setup: Pick<ExerciseSetup, 'lessons' | 'scope'>): Set<number> {
  if (setup.scope === 'all' || setup.lessons.length === 0) return new Set(COURSE_LESSONS);
  if (setup.scope === 'only') return new Set(setup.lessons);
  const max = Math.max(...setup.lessons);
  return new Set(COURSE_LESSONS.filter((l) => l <= max));
}

/** Is the word outside the chosen vocabulary (extra word, or course word from another lesson)? */
export function isOutOfScope(ref: string | undefined, scope: Set<number>): boolean {
  if (!ref) return false;
  const l = lexByRef(ref);
  if (!l) return false;
  return l.extra || !scope.has(l.lesson as number);
}

export interface GenContext {
  rnd: () => number;
  people: Person[];
  unknownWords: boolean;
  scope: Set<number>;
  /** Highest lesson the learner is assumed to know (grammar of earlier lessons may appear in sentences). */
  knownLesson: number;
  /** Setting "Formálne tvary slovies": formal verb forms (-ㅂ니다 / -습니다) in verb exercises. */
  formalVerbs: boolean;
}

export function makeContext(opts: {
  setup: Pick<ExerciseSetup, 'lessons' | 'scope'>;
  names: NameSet;
  unknownWords: boolean;
  formalVerbs?: boolean;
  rnd?: () => number;
}): GenContext {
  return {
    rnd: opts.rnd ?? Math.random,
    people: NAME_SETS[opts.names],
    unknownWords: opts.unknownWords,
    scope: scopeLessons(opts.setup),
    knownLesson: opts.setup.lessons.length ? Math.max(...opts.setup.lessons) : Math.max(...COURSE_LESSONS),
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
    const ok = (l: Lex) => (tag === null || l.tags.includes(tag)) && !this.used.has(l.korean) && filter(l);
    const course = COURSE.filter((l) => ok(l) && this.ctx.scope.has(l.lesson as number));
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
