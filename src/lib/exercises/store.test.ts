import { describe, expect, it } from 'vitest';
import { DEFAULT_SETUP, mergeExerciseData, sanitizeSetup, topTraps, type ExerciseData } from './store.ts';

describe('exercise store', () => {
  const defaults: ExerciseData = { v: 1, setup: DEFAULT_SETUP, traps: {}, items: {}, sessions: 0 };

  it('falls back to defaults for a missing or broken setup', () => {
    expect(sanitizeSetup(undefined)).toEqual(DEFAULT_SETUP);
    expect(sanitizeSetup({ lessons: 'x', scope: 'nope', types: ['judge', 'unknown'], length: 13 })).toEqual({
      ...DEFAULT_SETUP,
      types: ['judge'],
    });
  });

  it('drops lessons and types that no longer exist but keeps valid choices', () => {
    expect(sanitizeSetup({ lessons: [5, 99], supplement: false, scope: 'only', types: [], length: 20 })).toEqual({
      lessons: [5],
      supplement: false,
      scope: 'only',
      types: DEFAULT_SETUP.types,
      particles: false,
      particleTypes: DEFAULT_SETUP.particleTypes,
      verbs: false,
      verbTypes: DEFAULT_SETUP.verbTypes,
      length: 20,
    });
  });

  it('keeps valid verb options', () => {
    expect(sanitizeSetup({ verbs: true, verbTypes: ['v-rule', 'nope'] })).toMatchObject({ verbs: true, verbTypes: ['v-rule'] });
    expect(sanitizeSetup({}).verbs).toBe(false);
  });

  it('keeps valid particle options', () => {
    expect(sanitizeSetup({ particles: true, particleTypes: ['p-fill', 'nope'] })).toMatchObject({ particles: true, particleTypes: ['p-fill'] });
  });

  it('keeps saved statistics', () => {
    const saved = { setup: { ...DEFAULT_SETUP, lessons: [7] }, traps: { 'ending-topic': { n: 3, at: 1 } }, items: { a: { c: 1, t: 2 } }, sessions: 4 };
    expect(mergeExerciseData(defaults, saved)).toEqual({ v: 1, ...saved });
  });

  it('lists the most frequent traps', () => {
    expect(topTraps({ traps: { 'ending-topic': { n: 3, at: 1 }, distance: { n: 5, at: 1 }, 'ending-and': { n: 0, at: 1 } } })).toEqual([
      { id: 'distance', n: 5 },
      { id: 'ending-topic', n: 3 },
    ]);
  });
});
