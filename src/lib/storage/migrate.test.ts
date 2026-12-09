import { describe, expect, it } from 'vitest';
import { EXERCISE_TYPES, PARTICLE_TYPES, VERB_TYPES } from '../exercises/types.ts';
import { PICTURE_TYPES } from '../pictures/types.ts';
import { redirectPath } from '../routes.ts';
import { convertLessonSetup, isLessonSetup } from '../exercises/setup-migration.ts';
import { sanitizeSetup } from '../exercises/store.ts';
import {
  CURRENT_SCHEMA,
  EXERCISES_KEY,
  LEGACY_KEY,
  migrateProgress,
  migrateStorage,
  PROGRESS_KEY,
  SCHEMA_KEY,
  SETTINGS_KEY,
  SETTINGS_V3_DEFAULTS,
  SETUP_V4_DEFAULTS,
  SETUP_V5_DEFAULTS,
  SETUP_V7_DEFAULTS,
  SETUP_V8_ADDED,
  SNAPSHOT_V7_KEY,
  SNAPSHOT_V8_KEY,
  SETTINGS_V5_DEFAULTS,
  SNAPSHOT_V5_KEY,
  SNAPSHOT_V6_KEY,
  SNAPSHOT_KEY,
  SNAPSHOT_V3_KEY,
  SNAPSHOT_V4_KEY,
  type StorageLike,
} from './migrate.ts';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  failWrites = false;
  constructor(init: Record<string, string> = {}) {
    Object.entries(init).forEach(([k, v]) => this.data.set(k, v));
  }
  getItem(k: string) {
    return this.data.has(k) ? this.data.get(k)! : null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new Error('QuotaExceededError');
    this.data.set(k, v);
  }
  json(k: string) {
    return JSON.parse(this.data.get(k)!);
  }
}

const VOCAB = [
  { id: 'lesson-5:사과', korean: '사과' },
  { id: 'lesson-5:커피', korean: '커피' },
  { id: 'lesson-7:고기', korean: '고기' },
];

// Fixture: progress as saved by the app before the restructure (schema 1).
const OLD_PROGRESS = {
  v: 1,
  sounds: { ㄱ: { c: 3, t: 5 } },
  confusions: { 'ㄱ>ㄲ': 2 },
  areas: { vocabulary: { c: 4, t: 6 }, listening: { c: 1, t: 2 } },
  items: {
    'word:사과': { c: 2, t: 3 },
    'word:커피': { c: 1, t: 1 },
    'word:김치': { c: 0, t: 2 },
    'pair:달': { c: 1, t: 1 },
    'assim:국물': { c: 1, t: 2 },
  },
  sessions: {
    'vocab:food': { title: 'Jedlo', best: 80, last: 70, attempts: 2, lastAt: 1 },
    'lesson:k': { title: 'Kvíz ㄱㄲㅋ', best: 90, last: 90, attempts: 1, lastAt: 1 },
    'assim:nasalization': { title: 'Nazalizácia', best: 60, last: 60, attempts: 1, lastAt: 1 },
    'listen:words:beginner': { title: 'Slová', best: 75, last: 75, attempts: 1, lastAt: 1 },
  },
  recent: [
    { key: 'lesson:k', title: 'ㄱㄲㅋ', path: '/trener/k', at: 5 },
    { key: 'vocab:food', title: '🍚 Jedlo', path: '/slovicka/food', at: 4 },
    { key: 'assim:tensification', title: 'Tenzifikácia', path: '/asimilacia/tensification', at: 3 },
    { key: 'listen:words', title: 'Slová', path: '/pocuvanie/words?level=beginner', at: 2 },
    { key: 'writing', title: 'Písanie', path: '/pisanie?mode=phonetic&cat=food', at: 1 },
    { key: 'story:story001', title: 'Príbeh', path: '/pribehy/story001', at: 0 },
  ],
  days: { '2026-11-01': 12 },
  seen: { 'hangul:ㄱ': 1, 'write:사과': 2 },
};
const OLD_SETTINGS = { theme: 'dark', rate: 0.8, voiceURI: '', autoplay: true, level: 'beginner', showHints: false };
const OLD_STORIES = { favorites: ['story001'], progress: {}, prefs: { showTranslation: true, showPronunciation: false, rate: 1 } };

function oldStorage() {
  return new MemoryStorage({
    [PROGRESS_KEY]: JSON.stringify(OLD_PROGRESS),
    'naricingu:settings': JSON.stringify(OLD_SETTINGS),
    'naricingu:stories:v1': JSON.stringify(OLD_STORIES),
  });
}

describe('migrateStorage with the old storage format', () => {
  const s = oldStorage();
  const result = migrateStorage(s, VOCAB);
  const p = s.json(PROGRESS_KEY);
  const legacy = s.json(LEGACY_KEY);

  it('migrates and sets the schema version', () => {
    expect(result).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe(String(CURRENT_SCHEMA));
  });

  it('keeps all general progress untouched', () => {
    for (const k of ['v', 'sounds', 'confusions', 'areas', 'days', 'seen'] as const) expect(p[k]).toEqual(OLD_PROGRESS[k]);
    expect(p.items['pair:달']).toEqual({ c: 1, t: 1 });
    expect(p.items['assim:국물']).toEqual({ c: 1, t: 2 });
    expect(p.sessions['lesson:k'].best).toBe(90);
    expect(p.sessions['assim:nasalization'].best).toBe(60);
    expect(p.sessions['listen:words:beginner'].best).toBe(75);
  });

  it('maps vocabulary progress to course ids by Korean word', () => {
    expect(p.items['vocab:lesson-5:사과']).toEqual({ c: 2, t: 3 });
    expect(p.items['vocab:lesson-5:커피']).toEqual({ c: 1, t: 1 });
    expect(p.items['word:사과']).toEqual({ c: 2, t: 3 }); // still used by listening quizzes
  });

  it('moves unmappable data to legacy instead of deleting it', () => {
    expect(p.items['word:김치']).toBeUndefined();
    expect(legacy.items['word:김치']).toEqual({ c: 0, t: 2 });
    expect(p.sessions['vocab:food']).toBeUndefined();
    expect(legacy.sessions['vocab:food'].best).toBe(80);
    expect(legacy.recent).toEqual([OLD_PROGRESS.recent[1]]);
  });

  it('rewrites saved links to the new routes', () => {
    expect(p.recent.map((r: { path: string }) => r.path)).toEqual([
      '/precvicovanie/vyslovnost/k',
      '/pravidla/tensing',
      '/precvicovanie/pocuvanie/words?level=beginner',
      '/precvicovanie/pisanie?mode=phonetic',
      '/pribehy/story001',
    ]);
  });

  it('keeps settings (adding only the new exercise options) and stories, and keeps a snapshot', () => {
    expect(s.json('naricingu:settings')).toEqual({ ...OLD_SETTINGS, ...SETTINGS_V3_DEFAULTS, ...SETTINGS_V5_DEFAULTS });
    expect(s.json('naricingu:stories:v1')).toEqual(OLD_STORIES);
    const snap = s.json(SNAPSHOT_KEY);
    expect(JSON.parse(snap.data[PROGRESS_KEY])).toEqual(OLD_PROGRESS);
  });

  it('runs only once', () => {
    const before = s.getItem(PROGRESS_KEY);
    expect(migrateStorage(s, VOCAB)).toBe('current');
    expect(s.getItem(PROGRESS_KEY)).toBe(before);
  });
});

describe('migrateStorage from schema 2 (course restructure) to 3 (exercises)', () => {
  const V2_PROGRESS = { ...OLD_PROGRESS, items: { 'vocab:lesson-5:사과': { c: 2, t: 3 } }, sessions: {}, recent: [] };
  const v2Settings = { ...OLD_SETTINGS, rate: 0.8 };
  const v2 = () =>
    new MemoryStorage({
      [SCHEMA_KEY]: '2',
      [PROGRESS_KEY]: JSON.stringify(V2_PROGRESS),
      [SETTINGS_KEY]: JSON.stringify(v2Settings),
      [LEGACY_KEY]: JSON.stringify({ items: { 'word:김치': { c: 0, t: 2 } } }),
      'naricingu:stories:v1': JSON.stringify(OLD_STORIES),
    });

  it('adds the exercise settings and keeps everything else unchanged', () => {
    const s = v2();
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe(String(CURRENT_SCHEMA));
    expect(s.json(SETTINGS_KEY)).toEqual({ ...v2Settings, exerciseNames: 'textbook', unknownWords: true, formalVerbs: false });
    expect(s.json(PROGRESS_KEY)).toEqual(V2_PROGRESS);
    expect(s.json(LEGACY_KEY)).toEqual({ items: { 'word:김치': { c: 0, t: 2 } } });
    expect(s.json('naricingu:stories:v1')).toEqual(OLD_STORIES);
    expect(JSON.parse(s.json(SNAPSHOT_V3_KEY).data[SETTINGS_KEY])).toEqual(v2Settings);
    expect(s.getItem(SNAPSHOT_KEY)).toBeNull(); // the 1 → 2 step did not run again
  });

  it('never overwrites options the user already has', () => {
    const s = new MemoryStorage({ [SCHEMA_KEY]: '2', [SETTINGS_KEY]: JSON.stringify({ ...v2Settings, exerciseNames: 'twice', unknownWords: false }) });
    migrateStorage(s, VOCAB);
    expect(s.json(SETTINGS_KEY)).toMatchObject({ exerciseNames: 'twice', unknownWords: false, rate: 0.8 });
  });

  it('keeps malformed settings in legacy', () => {
    const s = new MemoryStorage({ [SCHEMA_KEY]: '2', [SETTINGS_KEY]: '{bad' });
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(SETTINGS_KEY)).toBe('{bad');
    expect(s.json(LEGACY_KEY).raw[SETTINGS_KEY]).toBe('{bad');
  });

  it('runs only once and is current afterwards', () => {
    const s = v2();
    migrateStorage(s, VOCAB);
    const before = s.getItem(SETTINGS_KEY);
    expect(migrateStorage(s, VOCAB)).toBe('current');
    expect(s.getItem(SETTINGS_KEY)).toBe(before);
  });

  it('a schema-1 store goes through both steps in one run', () => {
    const s = oldStorage();
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe(String(CURRENT_SCHEMA));
    expect(s.json(PROGRESS_KEY).items['vocab:lesson-5:사과']).toEqual({ c: 2, t: 3 });
    expect(s.json(SETTINGS_KEY).unknownWords).toBe(true);
  });

  it('retries only the failed step', () => {
    const s = v2();
    s.failWrites = true;
    expect(migrateStorage(s, VOCAB)).toBe('failed');
    expect(s.getItem(SCHEMA_KEY)).toBe('2');
    s.failWrites = false;
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.json(PROGRESS_KEY)).toEqual(V2_PROGRESS);
  });
});

describe('migrateStorage from schema 3 to 4 (particles)', () => {
  const V3 = {
    v: 1,
    setup: { lessons: [5], supplement: false, scope: 'only', types: ['judge'], length: 20 },
    traps: { 'je-subject': { n: 3, at: 1 }, 'topic-vs-subject': { n: 2, at: 2 } },
    items: { 'h:itda-eopda:1': { c: 1, t: 2 } },
    sessions: 4,
  };
  const v3 = (raw = JSON.stringify(V3)) => new MemoryStorage({ [SCHEMA_KEY]: '3', [PROGRESS_KEY]: JSON.stringify(OLD_PROGRESS), [EXERCISES_KEY]: raw });

  it('adds the particle options and keeps choices, statistics and progress', () => {
    const s = v3();
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe(String(CURRENT_SCHEMA));
    expect(s.json(EXERCISES_KEY)).toEqual({ ...V3, setup: { ...V3.setup, ...SETUP_V4_DEFAULTS, ...SETUP_V5_DEFAULTS, ...SETUP_V7_DEFAULTS, types: ['judge', 'meaning'] } });
    expect(s.json(PROGRESS_KEY)).toEqual(OLD_PROGRESS);
    expect(JSON.parse(s.json(SNAPSHOT_V4_KEY).data[EXERCISES_KEY])).toEqual(V3);
    expect(SETUP_V4_DEFAULTS.particleTypes).toEqual(PARTICLE_TYPES);
  });

  it('runs only once', () => {
    const s = v3();
    migrateStorage(s, VOCAB);
    const before = s.getItem(EXERCISES_KEY);
    expect(migrateStorage(s, VOCAB)).toBe('current');
    expect(s.getItem(EXERCISES_KEY)).toBe(before);
  });

  it('keeps malformed data in legacy and works without exercise data', () => {
    const s = v3('{bad');
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.json(LEGACY_KEY).raw[EXERCISES_KEY]).toBe('{bad');
    const empty = new MemoryStorage({ [SCHEMA_KEY]: '3' });
    expect(migrateStorage(empty, VOCAB)).toBe('migrated');
    expect(empty.getItem(EXERCISES_KEY)).toBeNull();
  });
});

describe('migrateStorage from schema 4 to 5 (verbs)', () => {
  const V4 = {
    v: 1,
    setup: { lessons: [6, 7], supplement: true, scope: 'upTo', types: ['fill'], particles: true, particleTypes: ['p-fill'], length: 15 },
    traps: { 'ayo-eoyo': { n: 4, at: 3 } },
    items: { 'h:present-ayo-eoyo:1': { c: 2, t: 3 } },
    sessions: 7,
  };
  const SETTINGS = { theme: 'dark', rate: 1, voiceURI: '', autoplay: false, level: 'beginner', showHints: true, exerciseNames: 'twice', unknownWords: false };
  const v4 = (ex = JSON.stringify(V4), settings = JSON.stringify(SETTINGS)) =>
    new MemoryStorage({ [SCHEMA_KEY]: '4', [PROGRESS_KEY]: JSON.stringify(OLD_PROGRESS), [EXERCISES_KEY]: ex, [SETTINGS_KEY]: settings });

  it('adds the verb options (off) and keeps setup, statistics, settings and progress', () => {
    const s = v4();
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe(String(CURRENT_SCHEMA));
    expect(s.json(EXERCISES_KEY)).toEqual({ ...V4, setup: { ...V4.setup, ...SETUP_V5_DEFAULTS, ...SETUP_V7_DEFAULTS, types: ['fill', 'meaning'] } });
    expect(s.json(EXERCISES_KEY).setup.verbs).toBe(false);
    expect(s.json(SETTINGS_KEY)).toEqual({ ...SETTINGS, formalVerbs: false });
    expect(s.json(PROGRESS_KEY)).toEqual(OLD_PROGRESS);
    const snap = s.json(SNAPSHOT_V5_KEY);
    expect(JSON.parse(snap.data[EXERCISES_KEY])).toEqual(V4);
    expect(JSON.parse(snap.data[SETTINGS_KEY])).toEqual(SETTINGS);
    expect(SETUP_V5_DEFAULTS.verbTypes).toEqual(VERB_TYPES);
    expect(SETTINGS_V5_DEFAULTS.formalVerbs).toBe(false);
  });

  it('never overrides values that are already set', () => {
    const s = v4(JSON.stringify({ ...V4, setup: { ...V4.setup, verbs: true, verbTypes: ['v-form'] } }), JSON.stringify({ ...SETTINGS, formalVerbs: true }));
    migrateStorage(s, VOCAB);
    expect(s.json(EXERCISES_KEY).setup).toMatchObject({ verbs: true, verbTypes: ['v-form'] });
    expect(s.json(SETTINGS_KEY).formalVerbs).toBe(true);
  });

  it('runs only once', () => {
    const s = v4();
    migrateStorage(s, VOCAB);
    const before = [s.getItem(EXERCISES_KEY), s.getItem(SETTINGS_KEY)];
    expect(migrateStorage(s, VOCAB)).toBe('current');
    expect([s.getItem(EXERCISES_KEY), s.getItem(SETTINGS_KEY)]).toEqual(before);
  });

  it('keeps malformed data in legacy', () => {
    const s = v4('{bad', '{worse');
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.json(LEGACY_KEY).raw).toEqual({ [EXERCISES_KEY]: '{bad', [SETTINGS_KEY]: '{worse' });
    expect(s.getItem(EXERCISES_KEY)).toBe('{bad');
  });
});

describe('migrateStorage from schema 6 to 7 (pictures, scenes)', () => {
  const V6 = { v: 1, setup: { topics: ['juseyo'], types: ['judge'], particleTypes: [], verbTypes: ['v-form'], length: 15, startLevel: 2 }, traps: { 'ending-and': { n: 2, at: 5 } }, items: {}, sessions: 1 };
  const v6 = (ex = JSON.stringify(V6)) => new MemoryStorage({ [SCHEMA_KEY]: '6', [PROGRESS_KEY]: JSON.stringify(OLD_PROGRESS), [EXERCISES_KEY]: ex });

  it('adds the picture types (all on), keeps the setup and statistics, takes a snapshot', () => {
    const s = v6();
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe(String(CURRENT_SCHEMA));
    expect(s.json(EXERCISES_KEY)).toEqual({ ...V6, setup: { ...V6.setup, ...SETUP_V7_DEFAULTS, types: ['judge', 'meaning'] } });
    expect(SETUP_V7_DEFAULTS.pictureTypes).toEqual(PICTURE_TYPES);
    expect(JSON.parse(s.json(SNAPSHOT_V7_KEY).data[EXERCISES_KEY])).toEqual(V6);
    expect(s.json(PROGRESS_KEY)).toEqual(OLD_PROGRESS);
  });

  it('keeps a saved choice of picture types and malformed data', () => {
    const chosen = { ...V6, setup: { ...V6.setup, pictureTypes: ['pic-tap'] } };
    const s = v6(JSON.stringify(chosen));
    migrateStorage(s, VOCAB);
    // schema 8 adds only the types that are new since
    expect(s.json(EXERCISES_KEY)).toEqual({ ...chosen, setup: { ...chosen.setup, types: ['judge', 'meaning'], pictureTypes: ['pic-tap', 'pic-say'] } });
    const bad = v6('{bad');
    expect(migrateStorage(bad, VOCAB)).toBe('migrated');
    expect(bad.json(LEGACY_KEY).raw).toEqual({ [EXERCISES_KEY]: '{bad' });
    expect(bad.getItem(EXERCISES_KEY)).toBe('{bad');
  });
});

describe('migrateStorage from schema 7 to 8 (new question types)', () => {
  const V7 = { v: 1, setup: { topics: ['juseyo'], types: ['judge', 'fill'], pictureTypes: ['pic-tap'], length: 15 }, traps: { 'ending-and': { n: 2, at: 5 } }, items: {}, sessions: 1 };
  const v7 = (ex = JSON.stringify(V7)) => new MemoryStorage({ [SCHEMA_KEY]: '7', [EXERCISES_KEY]: ex });

  it('switches on Čo znamená veta? and Čo povie učiteľka? next to the saved choice, with a snapshot', () => {
    const s = v7();
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe('8');
    expect(s.json(EXERCISES_KEY)).toEqual({ ...V7, setup: { ...V7.setup, types: ['judge', 'fill', 'meaning'], pictureTypes: ['pic-tap', 'pic-say'] } });
    expect(JSON.parse(s.json(SNAPSHOT_V8_KEY).data[EXERCISES_KEY])).toEqual(V7);
    expect(SETUP_V8_ADDED.types.every((t) => (EXERCISE_TYPES as readonly string[]).includes(t))).toBe(true);
    expect(SETUP_V8_ADDED.pictureTypes.every((t) => (PICTURE_TYPES as readonly string[]).includes(t))).toBe(true);
  });

  it('adds nothing twice, leaves missing lists missing and keeps malformed data', () => {
    const s = v7(JSON.stringify({ ...V7, setup: { topics: [], types: ['meaning'] } }));
    migrateStorage(s, VOCAB);
    expect(s.json(EXERCISES_KEY).setup).toEqual({ topics: [], types: ['meaning'] });
    expect(migrateStorage(s, VOCAB)).toBe('current');
    const bad = v7('{bad');
    expect(migrateStorage(bad, VOCAB)).toBe('migrated');
    expect(bad.json(LEGACY_KEY).raw).toEqual({ [EXERCISES_KEY]: '{bad' });
  });
});

describe('migrateStorage from schema 5 to 6 (setup by topics and words)', () => {
  const V5 = {
    v: 1,
    setup: { lessons: [5, 6], supplement: true, scope: 'only', types: ['judge', 'build'], particles: false, particleTypes: ['p-fill'], verbs: false, verbTypes: ['v-form'], length: 15 },
    traps: { 'ending-and': { n: 2, at: 5 } },
    items: { 'h:juseyo:1': { c: 1, t: 1 } },
    sessions: 3,
  };
  const convertSetup = (x: Record<string, unknown>) => (isLessonSetup(x) ? convertLessonSetup(x) : null);
  const v5 = (ex = JSON.stringify(V5)) => new MemoryStorage({ [SCHEMA_KEY]: '5', [PROGRESS_KEY]: JSON.stringify(OLD_PROGRESS), [EXERCISES_KEY]: ex });

  it('turns the lessons into their topics and words, keeps types, statistics and a snapshot', () => {
    const s = v5();
    expect(migrateStorage(s, VOCAB, { convertSetup })).toBe('migrated');
    expect(s.getItem(SCHEMA_KEY)).toBe(String(CURRENT_SCHEMA));
    const ex = s.json(EXERCISES_KEY);
    expect(ex.setup.topics.sort()).toEqual(['demonstratives', 'hago-wa-gwa', 'itda-eopda', 'juseyo', 'location-eodi-e', 'question-words']);
    expect(ex.setup.words).toEqual({ lessons: [5, 6], categories: ['places', 'things', 'food', 'people', 'countries', 'verbs', 'other'], known: 'all' });
    expect(ex.setup).toMatchObject({ types: ['judge', 'build', 'syllables', 'meaning'], particleTypes: ['p-fill'], verbTypes: ['v-form'], length: 15, startLevel: 1 });
    expect(ex.setup.lessons).toBeUndefined();
    expect({ traps: ex.traps, items: ex.items, sessions: ex.sessions }).toEqual({ traps: V5.traps, items: V5.items, sessions: 3 });
    expect(JSON.parse(s.json(SNAPSHOT_V6_KEY).data[EXERCISES_KEY])).toEqual(V5);
    // sanitizing only puts the types into menu order
    expect(sanitizeSetup(ex.setup)).toEqual({ ...ex.setup, types: EXERCISE_TYPES.filter((t) => ex.setup.types.includes(t)) });
  });

  it('maps the word range and the drills', () => {
    const upTo = convertLessonSetup({ ...V5.setup, lessons: [3, 5], scope: 'upTo', supplement: false });
    expect((upTo.words as { lessons: number[] }).lessons).toEqual([1, 2, 3, 4, 5]);
    const all = convertLessonSetup({ ...V5.setup, lessons: [3], scope: 'all', supplement: false });
    expect((all.words as { lessons: number[] }).lessons).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(all.topics).toEqual(['formal-imnida', 'introductions']);
    const drills = convertLessonSetup({ ...V5.setup, lessons: [], supplement: false, particles: true, verbs: true }).topics as string[];
    expect(drills).toContain('subject-i-ga');
    expect(drills).toContain('particle-ui');
    expect(drills).toContain('present-ayo-eoyo');
    expect(drills).toContain('verbs-formal');
  });

  it('converts old setups from backups too, and leaves new setups alone', () => {
    expect(sanitizeSetup(V5.setup).topics).toContain('juseyo');
    expect(sanitizeSetup({ lessons: [5], supplement: false, scope: 'only', types: ['fill'], length: 10 })).toMatchObject({
      topics: ['itda-eopda', 'location-eodi-e'],
      words: { lessons: [5] },
      types: ['fill', 'syllables'],
    });
    const setup = sanitizeSetup(V5.setup);
    const s = v5(JSON.stringify({ ...V5, setup }));
    migrateStorage(s, VOCAB, { convertSetup });
    // not converted again; schema 8 only adds the new type
    expect(s.json(EXERCISES_KEY)).toEqual({ ...V5, setup: { ...setup, types: [...setup.types, 'meaning'] } });
  });

  it('runs only once and keeps malformed data in legacy', () => {
    const s = v5();
    migrateStorage(s, VOCAB, { convertSetup });
    const before = s.getItem(EXERCISES_KEY);
    expect(migrateStorage(s, VOCAB, { convertSetup })).toBe('current');
    expect(s.getItem(EXERCISES_KEY)).toBe(before);
    const bad = v5('{bad');
    expect(migrateStorage(bad, VOCAB, { convertSetup })).toBe('migrated');
    expect(bad.json(LEGACY_KEY).raw[EXERCISES_KEY]).toBe('{bad');
  });
});

describe('migrateStorage edge cases', () => {
  it('handles empty storage', () => {
    const s = new MemoryStorage();
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(PROGRESS_KEY)).toBeNull();
    expect(s.getItem(LEGACY_KEY)).toBeNull();
  });

  it('keeps malformed JSON in legacy and does not overwrite it', () => {
    const s = new MemoryStorage({ [PROGRESS_KEY]: '{oops' });
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
    expect(s.getItem(PROGRESS_KEY)).toBe('{oops');
    expect(s.json(LEGACY_KEY).raw[PROGRESS_KEY]).toBe('{oops');
  });

  it('does not throw when storage is full and retries next time', () => {
    const s = oldStorage();
    s.failWrites = true;
    expect(migrateStorage(s, VOCAB)).toBe('failed');
    expect(s.getItem(SCHEMA_KEY)).toBeNull();
    expect(s.json(PROGRESS_KEY)).toEqual(OLD_PROGRESS);
    s.failWrites = false;
    expect(migrateStorage(s, VOCAB)).toBe('migrated');
  });

  it('does not throw when storage is blocked', () => {
    const blocked: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(migrateStorage(blocked, VOCAB)).toBe('failed');
  });
});

describe('migrateProgress', () => {
  it('is idempotent', () => {
    const once = migrateProgress(OLD_PROGRESS, VOCAB).progress;
    const twice = migrateProgress(once, VOCAB);
    expect(twice.progress).toEqual(once);
    expect(twice.legacy).toEqual({});
  });

  it('does not overwrite newer vocabulary progress', () => {
    const r = migrateProgress({ items: { 'word:사과': { c: 1, t: 1 }, 'vocab:lesson-5:사과': { c: 9, t: 9 } } }, VOCAB);
    expect((r.progress.items as Record<string, unknown>)['vocab:lesson-5:사과']).toEqual({ c: 9, t: 9 });
  });
});

describe('redirectPath', () => {
  it.each([
    ['/trener', '/precvicovanie/vyslovnost'],
    ['/trener/k?tab=quiz', '/precvicovanie/vyslovnost/k?tab=quiz'],
    ['/pocuvanie', '/precvicovanie/pocuvanie'],
    ['/pisanie', '/precvicovanie/pisanie'],
    ['/slovicka/food', '/slovna-zasoba'],
    ['/asimilacia', '/pravidla'],
    ['/asimilacia/batchim', '/pravidla/final-seven'],
    ['/asimilacia/spoken?tab=quiz', '/precvicovanie/pocuvanie/assimilation'],
  ])('%s -> %s', (from, to) => expect(redirectPath(from)).toBe(to));

  it('returns null for current paths', () => {
    expect(redirectPath('/pribehy/x')).toBeNull();
    expect(redirectPath('/')).toBeNull();
  });
});
