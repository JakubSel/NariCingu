import vocabulary from '../../data/vocabulary.json';
import { LEGACY_KEY, mergeLegacy, migrateProgress, readLegacy, type Legacy } from './migrate.ts';

/** localStorage, or null when it is blocked. */
export function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getLegacy(): Legacy {
  const s = safeStorage();
  return s ? readLegacy(s) : {};
}

export function addLegacy(extra: Legacy) {
  const s = safeStorage();
  if (!s || !Object.keys(extra).length) return;
  try {
    s.setItem(LEGACY_KEY, JSON.stringify(mergeLegacy(readLegacy(s), extra)));
  } catch {
    /* storage full – ignore */
  }
}

/** Bring a progress object from any older backup to the current structure. */
export function migrateImportedProgress<T extends object>(progress: T): T {
  const r = migrateProgress(progress as Record<string, unknown>, vocabulary.entries);
  addLegacy(r.legacy);
  return r.progress as T;
}
