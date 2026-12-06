// Per-device storage of the exercises: last setup and mistake statistics (per trap and per item).

import { COURSE_LESSONS, SESSION_LENGTHS, type ExerciseSetup } from './context.ts';
import type { ExerciseStats } from './session.ts';
import { EXERCISE_TYPES, PARTICLE_TYPES, VERB_TYPES, type ExerciseType, type ParticleType, type TrapId, type VerbType } from './types.ts';
import { EXERCISES_KEY } from '../storage/migrate.ts';
import { createStore } from '../store';

export interface ExerciseData extends ExerciseStats {
  v: 1;
  setup: ExerciseSetup;
  /** Finished sessions. */
  sessions: number;
}

export const DEFAULT_SETUP: ExerciseSetup = {
  lessons: [...COURSE_LESSONS],
  supplement: true,
  scope: 'all',
  types: [...EXERCISE_TYPES],
  particles: false,
  particleTypes: [...PARTICLE_TYPES],
  verbs: false,
  verbTypes: [...VERB_TYPES],
  length: 10,
};

const empty = (): ExerciseData => ({ v: 1, setup: { ...DEFAULT_SETUP }, traps: {}, items: {}, sessions: 0 });

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Saved setup validated against the current data (lessons and types may change between versions). */
export function sanitizeSetup(saved: unknown): ExerciseSetup {
  const s = isObj(saved) ? saved : {};
  const lessons = Array.isArray(s.lessons) ? s.lessons.filter((l): l is number => COURSE_LESSONS.includes(l as number)) : DEFAULT_SETUP.lessons;
  const types = Array.isArray(s.types) ? s.types.filter((t): t is ExerciseType => EXERCISE_TYPES.includes(t as ExerciseType)) : DEFAULT_SETUP.types;
  const particleTypes = Array.isArray(s.particleTypes)
    ? s.particleTypes.filter((t): t is ParticleType => PARTICLE_TYPES.includes(t as ParticleType))
    : DEFAULT_SETUP.particleTypes;
  const verbTypes = Array.isArray(s.verbTypes)
    ? s.verbTypes.filter((t): t is VerbType => VERB_TYPES.includes(t as VerbType))
    : DEFAULT_SETUP.verbTypes;
  return {
    lessons,
    supplement: typeof s.supplement === 'boolean' ? s.supplement : DEFAULT_SETUP.supplement,
    scope: s.scope === 'all' || s.scope === 'upTo' || s.scope === 'only' ? s.scope : DEFAULT_SETUP.scope,
    types: types.length ? types : DEFAULT_SETUP.types,
    particles: typeof s.particles === 'boolean' ? s.particles : DEFAULT_SETUP.particles,
    particleTypes,
    verbs: typeof s.verbs === 'boolean' ? s.verbs : DEFAULT_SETUP.verbs,
    verbTypes,
    length: SESSION_LENGTHS.includes(s.length as never) ? (s.length as ExerciseSetup['length']) : DEFAULT_SETUP.length,
  };
}

export function mergeExerciseData(defaults: ExerciseData, saved: Partial<ExerciseData>): ExerciseData {
  return {
    v: 1,
    setup: sanitizeSetup(saved.setup),
    traps: isObj(saved.traps) ? (saved.traps as ExerciseData['traps']) : defaults.traps,
    items: isObj(saved.items) ? (saved.items as ExerciseData['items']) : defaults.items,
    sessions: typeof saved.sessions === 'number' ? saved.sessions : 0,
  };
}

export const exerciseStore = createStore<ExerciseData>(EXERCISES_KEY, empty, mergeExerciseData);
export const useExerciseData = exerciseStore.use;

export function saveSetup(setup: ExerciseSetup) {
  exerciseStore.set((d) => ({ ...d, setup }));
}

export function recordExerciseAnswer(itemId: string, correct: boolean, trap?: TrapId) {
  exerciseStore.set((d) => {
    const it = d.items[itemId];
    const next: ExerciseData = { ...d, items: { ...d.items, [itemId]: { c: (it?.c ?? 0) + (correct ? 1 : 0), t: (it?.t ?? 0) + 1 } } };
    if (!correct && trap) next.traps = { ...d.traps, [trap]: { n: (d.traps[trap]?.n ?? 0) + 1, at: Date.now() } };
    return next;
  });
}

export function recordExerciseSession() {
  exerciseStore.set((d) => ({ ...d, sessions: d.sessions + 1 }));
}

/** Clears the mistake statistics, keeps the setup. */
export function resetExerciseStats() {
  exerciseStore.set((d) => ({ ...d, traps: {}, items: {}, sessions: 0 }));
}

export function topTraps(stats: Pick<ExerciseStats, 'traps'>, limit = 5): { id: TrapId; n: number }[] {
  return Object.entries(stats.traps)
    .map(([id, t]) => ({ id: id as TrapId, n: t.n }))
    .filter((t) => t.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit);
}
