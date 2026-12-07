// Per-device storage of the exercises: last setup and mistake statistics (per trap, with topics, and per item).

import { menuTopics, TOPIC_CHIPS } from '../../data/exercises/topic-menu.ts';
import { COURSE_LESSONS, KNOWN_FILTERS, SESSION_LENGTHS, WORD_CATEGORIES, type ExerciseSetup, type KnownFilter, type WordCategory } from './context.ts';
import type { ExerciseStats } from './session.ts';
import { convertLessonSetup, isLessonSetup } from './setup-migration.ts';
import { ALL_WORDS_CHOICE } from './words.ts';
import {
  COMPREHENSION,
  EXERCISE_TYPES,
  PARTICLE_TYPES,
  SYLLABLE_LEVELS,
  VERB_TYPES,
  type ExerciseType,
  type PictureType,
  type ParticleType,
  type SyllableLevel,
  type TrapId,
  type VerbType,
} from './types.ts';
import { EXERCISES_KEY } from '../storage/migrate.ts';
import { PICTURE_TYPES } from '../pictures/types.ts';
import { createStore } from '../store';

export interface ExerciseData extends ExerciseStats {
  v: 1;
  setup: ExerciseSetup;
  /** Finished sessions. */
  sessions: number;
  /** „Porozumenie“: misread situations in scenes (believing a joke) – not grammar, so not under a trap. */
  comprehension?: { n: number; at: number };
}

export const DEFAULT_SETUP: ExerciseSetup = {
  topics: menuTopics(false),
  words: ALL_WORDS_CHOICE,
  types: [...EXERCISE_TYPES],
  particleTypes: [...PARTICLE_TYPES],
  verbTypes: [...VERB_TYPES],
  pictureTypes: [...PICTURE_TYPES],
  length: 10,
  startLevel: 1,
};

const empty = (): ExerciseData => ({ v: 1, setup: { ...DEFAULT_SETUP }, traps: {}, items: {}, sessions: 0 });

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const MENU = new Set(TOPIC_CHIPS.map((c) => c.topicId));
const listOf = <T>(x: unknown, all: readonly T[], fallback: T[]): T[] => (Array.isArray(x) ? all.filter((v) => x.includes(v)) : fallback);

/**
 * Saved setup validated against the current data (topics, lessons and types may change between versions).
 * An old lesson-based setup (storage schema ≤ 5, backup ≤ 6) is converted to topics + words first.
 */
export function sanitizeSetup(saved: unknown): ExerciseSetup {
  const raw = isObj(saved) ? saved : {};
  const s = isLessonSetup(raw) ? convertLessonSetup(raw) : raw;
  const w = isObj(s.words) ? s.words : {};
  const types = listOf<ExerciseType>(s.types, EXERCISE_TYPES, DEFAULT_SETUP.types);
  return {
    topics: Array.isArray(s.topics) ? s.topics.filter((t): t is string => typeof t === 'string' && MENU.has(t)) : DEFAULT_SETUP.topics,
    words: {
      lessons: listOf<number>(w.lessons, COURSE_LESSONS, DEFAULT_SETUP.words.lessons),
      categories: listOf<WordCategory>(w.categories, WORD_CATEGORIES, DEFAULT_SETUP.words.categories),
      known: KNOWN_FILTERS.includes(w.known as KnownFilter) ? (w.known as KnownFilter) : 'all',
    },
    types: types.length ? types : DEFAULT_SETUP.types,
    particleTypes: listOf<ParticleType>(s.particleTypes, PARTICLE_TYPES, DEFAULT_SETUP.particleTypes),
    verbTypes: listOf<VerbType>(s.verbTypes, VERB_TYPES, DEFAULT_SETUP.verbTypes),
    pictureTypes: listOf<PictureType>(s.pictureTypes, PICTURE_TYPES, DEFAULT_SETUP.pictureTypes),
    length: SESSION_LENGTHS.includes(s.length as never) ? (s.length as ExerciseSetup['length']) : DEFAULT_SETUP.length,
    startLevel: SYLLABLE_LEVELS.includes(s.startLevel as SyllableLevel) ? (s.startLevel as SyllableLevel) : 1,
  };
}

export function mergeExerciseData(defaults: ExerciseData, saved: Partial<ExerciseData>): ExerciseData {
  return {
    v: 1,
    setup: sanitizeSetup(saved.setup),
    traps: isObj(saved.traps) ? (saved.traps as ExerciseData['traps']) : defaults.traps,
    items: isObj(saved.items) ? (saved.items as ExerciseData['items']) : defaults.items,
    sessions: typeof saved.sessions === 'number' ? saved.sessions : 0,
    ...(isObj(saved.comprehension) && typeof saved.comprehension.n === 'number' && saved.comprehension.n > 0
      ? { comprehension: { n: saved.comprehension.n, at: typeof saved.comprehension.at === 'number' ? saved.comprehension.at : 0 } }
      : {}),
  };
}

export const exerciseStore = createStore<ExerciseData>(EXERCISES_KEY, empty, mergeExerciseData);
export const useExerciseData = exerciseStore.use;

export function saveSetup(setup: ExerciseSetup) {
  exerciseStore.set((d) => ({ ...d, setup }));
}

/**
 * Records one answer; a mistake counts for its trap and for the topic it happened in. A misreading (topic
 * `COMPREHENSION`) counts under „Porozumenie“ and never under a grammar trap.
 */
export function recordExerciseAnswer(itemId: string, correct: boolean, trap?: TrapId, topicId?: string) {
  exerciseStore.set((d) => {
    const it = d.items[itemId];
    const next: ExerciseData = { ...d, items: { ...d.items, [itemId]: { c: (it?.c ?? 0) + (correct ? 1 : 0), t: (it?.t ?? 0) + 1 } } };
    if (!correct && topicId === COMPREHENSION) next.comprehension = { n: (d.comprehension?.n ?? 0) + 1, at: Date.now() };
    else if (!correct && trap) {
      const prev = d.traps[trap];
      const topics = topicId ? { ...(prev?.topics ?? {}), [topicId]: (prev?.topics?.[topicId] ?? 0) + 1 } : prev?.topics;
      next.traps = { ...d.traps, [trap]: { n: (prev?.n ?? 0) + 1, at: Date.now(), ...(topics ? { topics } : {}) } };
    }
    return next;
  });
}

export function recordExerciseSession() {
  exerciseStore.set((d) => ({ ...d, sessions: d.sessions + 1 }));
}

/** Clears the mistake statistics, keeps the setup. */
export function resetExerciseStats() {
  exerciseStore.set((d) => ({ ...d, traps: {}, items: {}, sessions: 0, comprehension: undefined }));
}

/** Topics a trap's mistakes happened in, most frequent first (empty for data recorded before topics were kept). */
export const trapTopics = (t: ExerciseStats['traps'][string] | undefined): string[] =>
  Object.entries(t?.topics ?? {})
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

export function topTraps(stats: Pick<ExerciseStats, 'traps'>, limit = 5): { id: TrapId; n: number; topics: string[] }[] {
  return Object.entries(stats.traps)
    .map(([id, t]) => ({ id: id as TrapId, n: t.n, topics: trapTopics(t) }))
    .filter((t) => t.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit);
}
