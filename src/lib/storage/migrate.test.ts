import { describe, expect, it } from 'vitest';
import { redirectPath } from '../routes.ts';
import {
  CURRENT_SCHEMA,
  LEGACY_KEY,
  migrateProgress,
  migrateStorage,
  PROGRESS_KEY,
  SCHEMA_KEY,
  SNAPSHOT_KEY,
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

  it('leaves settings and stories as they were and keeps a snapshot', () => {
    expect(s.json('naricingu:settings')).toEqual(OLD_SETTINGS);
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
