import { describe, expect, it } from 'vitest';
import { DEFAULT_SETUP, mergeExerciseData, sanitizeSetup, topTraps, type ExerciseData } from './store.ts';

describe('exercise store', () => {
  const defaults: ExerciseData = { v: 1, setup: DEFAULT_SETUP, traps: {}, items: {}, sessions: 0 };

  it('falls back to defaults for a missing or broken setup', () => {
    expect(sanitizeSetup(undefined)).toEqual(DEFAULT_SETUP);
    expect(sanitizeSetup({ topics: 'x', words: 3, types: ['judge', 'unknown'], length: 13, startLevel: 9 })).toEqual({ ...DEFAULT_SETUP, types: ['judge'] });
  });

  it('drops topics, lessons and types that no longer exist but keeps valid choices', () => {
    const s = sanitizeSetup({
      topics: ['itda-eopda', 'nope', 'particles-intro'],
      words: { lessons: [5, 99], categories: ['food', 'cars'], known: 'unknown' },
      types: [],
      particleTypes: ['p-fill', 'nope'],
      verbTypes: ['v-rule'],
      length: 20,
      startLevel: 3,
    });
    expect(s).toEqual({
      topics: ['itda-eopda'],
      words: { lessons: [5], categories: ['food'], known: 'unknown' },
      types: DEFAULT_SETUP.types,
      particleTypes: ['p-fill'],
      verbTypes: ['v-rule'],
      pictureTypes: DEFAULT_SETUP.pictureTypes,
      length: 20,
      startLevel: 3,
    });
    // an empty selection ("Vymazať výber") is kept
    expect(sanitizeSetup({ ...DEFAULT_SETUP, topics: [] }).topics).toEqual([]);
  });

  it('keeps saved statistics', () => {
    const saved = { setup: { ...DEFAULT_SETUP, topics: ['juseyo'] }, traps: { 'ending-topic': { n: 3, at: 1, topics: { juseyo: 2 } } }, items: { a: { c: 1, t: 2 } }, sessions: 4 };
    expect(mergeExerciseData(defaults, saved)).toEqual({ v: 1, ...saved });
  });

  it('lists the most frequent traps', () => {
    expect(topTraps({ traps: { 'ending-topic': { n: 3, at: 1 }, distance: { n: 5, at: 1 }, 'ending-and': { n: 0, at: 1 } } })).toEqual([
      { id: 'distance', n: 5, topics: [] },
      { id: 'ending-topic', n: 3, topics: [] },
    ]);
  });
});
