// Versioned browser-storage schema and the one-time migration to the course-based structure.
//
// Schema 1 (implicit, no version key): progress / settings / stories as before the restructure.
// Schema 2: old routes in "recent" rewritten, vocabulary progress mapped to stable course ids
//           (`vocab:lesson-<n>:<korean>`), data that cannot be mapped moved to LEGACY_KEY.
// Schema 3: settings gain the exercise options (names, unknown words); the exercise store
//           (EXERCISES_KEY) is new and starts empty. Existing data is kept as it is.
// Schema 4: the exercise setup gains the particle options; statistics and choices are kept.
// Schema 5: the exercise setup gains the verb options ("Slovesá"), settings gain "formalVerbs" (off).
// Schema 6: the exercise setup is chosen by topic and words instead of lessons; the lesson-based setup is
//           converted (topics of those lessons + words of those lessons, see exercises/setup-migration.ts).
//           Statistics are kept as they are.
// Schema 7: the exercise setup gains the picture question types ("Čo je na obrázku", all on); the scenes store
//           (SCENES_KEY: "O mne", best hearts, scene preferences) is new and starts empty.
// Schema 8: the question types added since („Čo znamená veta?“, „Čo povie učiteľka?“) are switched on in a saved
//           setup; the rest of the choice is kept.
// Migrations run step by step (1→2→…→8); the version is written after each successful step.
// Nothing is ever deleted: snapshots of the touched keys are stored first.

import { redirectPath } from '../routes.ts';

export const SCHEMA_KEY = 'naricingu:schemaVersion';
export const CURRENT_SCHEMA = 8;
export const PROGRESS_KEY = 'naricingu:progress:v1';
export const SETTINGS_KEY = 'naricingu:settings';
export const EXERCISES_KEY = 'naricingu:exercises:v1';
export const SCENES_KEY = 'naricingu:scenes:v1';
export const LEGACY_KEY = 'naricingu:legacy';
export const SNAPSHOT_KEY = 'naricingu:backup:pre-v2';
export const SNAPSHOT_V4_KEY = 'naricingu:backup:pre-v4';
export const SNAPSHOT_V3_KEY = 'naricingu:backup:pre-v3';
export const SNAPSHOT_V5_KEY = 'naricingu:backup:pre-v5';
export const SNAPSHOT_V6_KEY = 'naricingu:backup:pre-v6';
export const SNAPSHOT_V7_KEY = 'naricingu:backup:pre-v7';
export const SNAPSHOT_V8_KEY = 'naricingu:backup:pre-v8';
const SNAPSHOT_KEYS = [PROGRESS_KEY, SETTINGS_KEY, 'naricingu:stories:v1'];

/** Settings fields added in schema 3, with their defaults. */
export const SETTINGS_V3_DEFAULTS = { exerciseNames: 'textbook', unknownWords: true } as const;

/** Exercise setup fields added in schema 4, with their defaults. */
export const SETUP_V4_DEFAULTS = {
  particles: false,
  particleTypes: ['p-fill', 'p-situation', 'p-contrast', 'p-roles', 'p-judge', 'p-build'],
} as const;

/** Exercise setup fields added in schema 5, with their defaults. */
export const SETUP_V5_DEFAULTS = {
  verbs: false,
  verbTypes: ['v-form', 'v-build', 'v-rule', 'v-back', 'v-fill', 'v-error'],
} as const;

/** Exercise setup fields added in schema 7, with their defaults (every picture type on, also the ones added later). */
export const SETUP_V7_DEFAULTS = {
  pictureTypes: ['pic-where', 'pic-what', 'pic-has', 'pic-two', 'pic-true', 'pic-tap', 'pic-describe', 'pic-this', 'pic-say'],
} as const;

/** Question types added in schema 8: switched on in a saved setup, next to the types already chosen. */
export const SETUP_V8_ADDED = { types: ['meaning'], pictureTypes: ['pic-say'] } as const;

/** Settings fields added in schema 5: formal verb forms are a class addition, off by default. */
export const SETTINGS_V5_DEFAULTS = { formalVerbs: false } as const;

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

function snapshot(storage: StorageLike, key: string, keys: string[], version: number) {
  // best effort: may fail when storage is full
  try {
    if (storage.getItem(key) !== null) return;
    const data: Record<string, string | null> = {};
    for (const k of keys) data[k] = storage.getItem(k);
    storage.setItem(key, JSON.stringify({ at: Date.now(), schema: version, data }));
  } catch {
    /* continue without snapshot */
  }
}

/** 1 → 2: course-based progress (see migrateProgress). */
function toV2(storage: StorageLike, vocab: readonly VocabRef[], version: number) {
  snapshot(storage, SNAPSHOT_KEY, SNAPSHOT_KEYS, version);
  // legacy is written before the progress that no longer contains it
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
}

/** 2 → 3: exercise settings get their defaults (only missing fields are added). */
function toV3(storage: StorageLike, version: number) {
  snapshot(storage, SNAPSHOT_V3_KEY, [SETTINGS_KEY], version);
  const settings = readJson(storage, SETTINGS_KEY);
  if (!settings.ok && settings.raw !== null) {
    // malformed settings: keep the raw text in legacy, the app uses default settings
    storage.setItem(LEGACY_KEY, JSON.stringify(mergeLegacy(readLegacy(storage), { raw: { [SETTINGS_KEY]: settings.raw } })));
  } else if (isObj(settings.value)) {
    storage.setItem(SETTINGS_KEY, JSON.stringify({ ...SETTINGS_V3_DEFAULTS, ...settings.value }));
  }
}

/** 3 → 4: particle options in the exercise setup (only missing fields are added). */
function toV4(storage: StorageLike, version: number) {
  snapshot(storage, SNAPSHOT_V4_KEY, [EXERCISES_KEY], version);
  const ex = readJson(storage, EXERCISES_KEY);
  if (!ex.ok && ex.raw !== null) {
    storage.setItem(LEGACY_KEY, JSON.stringify(mergeLegacy(readLegacy(storage), { raw: { [EXERCISES_KEY]: ex.raw } })));
  } else if (isObj(ex.value) && isObj(ex.value.setup)) {
    storage.setItem(EXERCISES_KEY, JSON.stringify({ ...ex.value, setup: { ...SETUP_V4_DEFAULTS, ...ex.value.setup } }));
  }
}

/** 4 → 5: verb options in the exercise setup and the "formal verb forms" setting (only missing fields are added). */
function toV5(storage: StorageLike, version: number) {
  snapshot(storage, SNAPSHOT_V5_KEY, [EXERCISES_KEY, SETTINGS_KEY], version);
  const raw: Record<string, string> = {};
  const ex = readJson(storage, EXERCISES_KEY);
  if (!ex.ok && ex.raw !== null) raw[EXERCISES_KEY] = ex.raw;
  else if (isObj(ex.value) && isObj(ex.value.setup))
    storage.setItem(EXERCISES_KEY, JSON.stringify({ ...ex.value, setup: { ...SETUP_V5_DEFAULTS, ...ex.value.setup } }));
  const settings = readJson(storage, SETTINGS_KEY);
  if (!settings.ok && settings.raw !== null) raw[SETTINGS_KEY] = settings.raw;
  else if (isObj(settings.value)) storage.setItem(SETTINGS_KEY, JSON.stringify({ ...SETTINGS_V5_DEFAULTS, ...settings.value }));
  if (Object.keys(raw).length) storage.setItem(LEGACY_KEY, JSON.stringify(mergeLegacy(readLegacy(storage), { raw })));
}

/** Converts an old lesson-based exercise setup (injected, so this module stays free of course data). */
export type SetupConverter = (setup: Json) => Json | null;

/** 5 → 6: the lesson-based exercise setup becomes topics + words (converter returns null when nothing to convert). */
function toV6(storage: StorageLike, version: number, convert?: SetupConverter) {
  snapshot(storage, SNAPSHOT_V6_KEY, [EXERCISES_KEY], version);
  const ex = readJson(storage, EXERCISES_KEY);
  if (!ex.ok && ex.raw !== null) {
    storage.setItem(LEGACY_KEY, JSON.stringify(mergeLegacy(readLegacy(storage), { raw: { [EXERCISES_KEY]: ex.raw } })));
  } else if (convert && isObj(ex.value) && isObj(ex.value.setup)) {
    const setup = convert(ex.value.setup);
    if (setup) storage.setItem(EXERCISES_KEY, JSON.stringify({ ...ex.value, setup }));
  }
}

/** 6 → 7: picture question types in the exercise setup (only missing fields are added). */
function toV7(storage: StorageLike, version: number) {
  snapshot(storage, SNAPSHOT_V7_KEY, [EXERCISES_KEY], version);
  const ex = readJson(storage, EXERCISES_KEY);
  if (!ex.ok && ex.raw !== null) {
    storage.setItem(LEGACY_KEY, JSON.stringify(mergeLegacy(readLegacy(storage), { raw: { [EXERCISES_KEY]: ex.raw } })));
  } else if (isObj(ex.value) && isObj(ex.value.setup) && !('pictureTypes' in ex.value.setup)) {
    storage.setItem(EXERCISES_KEY, JSON.stringify({ ...ex.value, setup: { ...SETUP_V7_DEFAULTS, ...ex.value.setup } }));
  }
}

/** 7 → 8: the new question types are added to the saved type lists (lists that are missing stay missing). */
function toV8(storage: StorageLike, version: number) {
  snapshot(storage, SNAPSHOT_V8_KEY, [EXERCISES_KEY], version);
  const ex = readJson(storage, EXERCISES_KEY);
  if (!ex.ok && ex.raw !== null) {
    storage.setItem(LEGACY_KEY, JSON.stringify(mergeLegacy(readLegacy(storage), { raw: { [EXERCISES_KEY]: ex.raw } })));
  } else if (isObj(ex.value) && isObj(ex.value.setup)) {
    const setup = { ...ex.value.setup };
    for (const [key, added] of Object.entries(SETUP_V8_ADDED)) {
      const list = setup[key];
      if (Array.isArray(list)) setup[key] = [...list, ...added.filter((t) => !list.includes(t))];
    }
    storage.setItem(EXERCISES_KEY, JSON.stringify({ ...ex.value, setup }));
  }
}

/**
 * Bring browser storage to CURRENT_SCHEMA. Each step runs once (its version is written only on success),
 * never throws, never deletes user data.
 */
export function migrateStorage(storage: StorageLike, vocab: readonly VocabRef[], opts: { convertSetup?: SetupConverter } = {}): MigrationResult {
  try {
    const stored = Number(storage.getItem(SCHEMA_KEY) ?? 1);
    const version = Number.isFinite(stored) ? stored : 1;
    if (version >= CURRENT_SCHEMA) return 'current';
    if (version < 2) {
      toV2(storage, vocab, version);
      storage.setItem(SCHEMA_KEY, '2');
    }
    if (version < 3) {
      toV3(storage, version);
      storage.setItem(SCHEMA_KEY, '3');
    }
    if (version < 4) {
      toV4(storage, version);
      storage.setItem(SCHEMA_KEY, '4');
    }
    if (version < 5) {
      toV5(storage, version);
      storage.setItem(SCHEMA_KEY, '5');
    }
    if (version < 6) {
      toV6(storage, version, opts.convertSetup);
      storage.setItem(SCHEMA_KEY, '6');
    }
    if (version < 7) {
      toV7(storage, version);
      storage.setItem(SCHEMA_KEY, '7');
    }
    if (version < 8) {
      toV8(storage, version);
      storage.setItem(SCHEMA_KEY, '8');
    }
    return 'migrated';
  } catch {
    // storage blocked or full: the app still works, the remaining steps are retried next time
    return 'failed';
  }
}
