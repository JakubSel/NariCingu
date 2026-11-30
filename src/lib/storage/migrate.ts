// Versioned browser-storage schema and the one-time migration to the course-based structure.
//
// Schema 1 (implicit, no version key): progress / settings / stories as before the restructure.
// Schema 2: old routes in "recent" rewritten, vocabulary progress mapped to stable course ids
//           (`vocab:lesson-<n>:<korean>`), data that cannot be mapped moved to LEGACY_KEY.
// Nothing is ever deleted: a snapshot of all old keys is stored in SNAPSHOT_KEY first.

import { redirectPath } from '../routes.ts';

export const SCHEMA_KEY = 'naricingu:schemaVersion';
export const CURRENT_SCHEMA = 2;
export const PROGRESS_KEY = 'naricingu:progress:v1';
export const LEGACY_KEY = 'naricingu:legacy';
export const SNAPSHOT_KEY = 'naricingu:backup:pre-v2';
const SNAPSHOT_KEYS = [PROGRESS_KEY, 'naricingu:settings', 'naricingu:stories:v1'];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface VocabRef {
  id: string;
  korean: string;
}

type Counter = { c: number; t: number };
type Json = Record<string, unknown>;

/** Data that could not be mapped to the new structure. Shape is additive across migrations. */
export interface Legacy {
  items?: Record<string, Counter>;
  sessions?: Record<string, unknown>;
  recent?: unknown[];
  /** Unparseable raw values, keyed by storage key. */
  raw?: Record<string, string>;
}

export const vocabItemKey = (id: string) => `vocab:${id}`;

const isObj = (x: unknown): x is Json => !!x && typeof x === 'object' && !Array.isArray(x);
const isCounter = (x: unknown): x is Counter => isObj(x) && typeof x.c === 'number' && typeof x.t === 'number';

/**
 * Pure migration of the progress object (also used for imported backups). Idempotent.
 * Returns the new progress and what had to be moved to the legacy store.
 */
export function migrateProgress(progress: Json, vocab: readonly VocabRef[]): { progress: Json; legacy: Legacy } {
  const legacy: Legacy = {};
  const next: Json = { ...progress };

  // items: old vocabulary words -> course vocabulary ids
  if (isObj(progress.items)) {
    const items: Json = { ...progress.items };
    for (const [key, value] of Object.entries(progress.items)) {
      if (!key.startsWith('word:')) continue;
      const korean = key.slice('word:'.length);
      const matches = vocab.filter((v) => v.korean === korean);
      if (matches.length && isCounter(value)) {
        for (const m of matches) items[vocabItemKey(m.id)] ??= value;
      } else {
        (legacy.items ??= {})[key] = value as Counter;
        delete items[key];
      }
    }
    next.items = items;
  }

  // sessions: the old thematic vocabulary categories no longer exist
  if (isObj(progress.sessions)) {
    const sessions: Json = { ...progress.sessions };
    for (const [key, value] of Object.entries(progress.sessions)) {
      if (key.startsWith('vocab:')) {
        (legacy.sessions ??= {})[key] = value;
        delete sessions[key];
      }
    }
    next.sessions = sessions;
  }

  // recent: rewrite old routes; links to old vocabulary categories are kept only in legacy
  if (Array.isArray(progress.recent)) {
    const recent: unknown[] = [];
    for (const r of progress.recent) {
      if (!isObj(r) || typeof r.path !== 'string') {
        (legacy.recent ??= []).push(r);
        continue;
      }
      if (typeof r.key === 'string' && r.key.startsWith('vocab:') && r.path.startsWith('/slovicka/')) {
        (legacy.recent ??= []).push(r);
        continue;
      }
      recent.push({ ...r, path: redirectPath(r.path) ?? r.path });
    }
    next.recent = recent;
  }

  return { progress: next, legacy };
}

export function mergeLegacy(a: Legacy, b: Legacy): Legacy {
  const out: Legacy = { ...a };
  if (b.items) out.items = { ...a.items, ...b.items };
  if (b.sessions) out.sessions = { ...a.sessions, ...b.sessions };
  if (b.recent) out.recent = [...(a.recent ?? []), ...b.recent];
  if (b.raw) out.raw = { ...a.raw, ...b.raw };
  return out;
}

function readJson(storage: StorageLike, key: string): { raw: string | null; value: unknown; ok: boolean } {
  let raw: string | null = null;
  try {
    raw = storage.getItem(key);
    return { raw, value: raw === null ? null : JSON.parse(raw), ok: true };
  } catch {
    return { raw, value: null, ok: false };
  }
}

export function readLegacy(storage: StorageLike): Legacy {
  const { value } = readJson(storage, LEGACY_KEY);
  return isObj(value) ? (value as Legacy) : {};
}

export type MigrationResult = 'current' | 'migrated' | 'failed';

/**
 * Bring browser storage to CURRENT_SCHEMA. Runs once (the version key is written last, only on success),
 * never throws, never deletes user data.
 */
export function migrateStorage(storage: StorageLike, vocab: readonly VocabRef[]): MigrationResult {
  try {
    const version = Number(storage.getItem(SCHEMA_KEY) ?? 1);
    if (version >= CURRENT_SCHEMA) return 'current';

    // 1. snapshot of everything we might touch (best effort: may fail when storage is full)
    try {
      if (storage.getItem(SNAPSHOT_KEY) === null) {
        const snapshot: Record<string, string | null> = {};
        for (const k of SNAPSHOT_KEYS) snapshot[k] = storage.getItem(k);
        storage.setItem(SNAPSHOT_KEY, JSON.stringify({ at: Date.now(), schema: version, data: snapshot }));
      }
    } catch {
      /* continue without snapshot */
    }

    // 2. progress – legacy is written before the progress that no longer contains it
    let legacy = readLegacy(storage);
    let migrated: Json | null = null;
    const progress = readJson(storage, PROGRESS_KEY);
    if (!progress.ok && progress.raw !== null) {
      // malformed JSON: keep the raw text, the app starts with empty progress
      legacy = mergeLegacy(legacy, { raw: { [PROGRESS_KEY]: progress.raw } });
    } else if (isObj(progress.value)) {
      const r = migrateProgress(progress.value, vocab);
      migrated = r.progress;
      legacy = mergeLegacy(legacy, r.legacy);
    }
    if (Object.keys(legacy).length) storage.setItem(LEGACY_KEY, JSON.stringify(legacy));
    if (migrated) storage.setItem(PROGRESS_KEY, JSON.stringify(migrated));

    // 3. done
    storage.setItem(SCHEMA_KEY, String(CURRENT_SCHEMA));
    return 'migrated';
  } catch {
    // storage blocked or full: the app still works, the migration is retried next time
    return 'failed';
  }
}
