import { describe, expect, it } from 'vitest';
import { PARTICLE_TYPES, VERB_TYPES } from '../exercises/types.ts';
import { redirectPath } from '../routes.ts';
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
  SETTINGS_V5_DEFAULTS,
  SNAPSHOT_V5_KEY,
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
    expect(s.json(EXERCISES_KEY)).toEqual({ ...V3, setup: { ...V3.setup, ...SETUP_V4_DEFAULTS, ...SETUP_V5_DEFAULTS } });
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
    expect(s.getItem(SCHEMA_KEY)).toBe('5');
    expect(s.json(EXERCISES_KEY)).toEqual({ ...V4, setup: { ...V4.setup, ...SETUP_V5_DEFAULTS } });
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
