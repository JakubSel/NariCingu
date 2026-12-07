// Side-effect module: must be the first import in main.tsx, so the migration runs
// before any store reads localStorage.
import vocabulary from '../../data/vocabulary.json';
import { convertLessonSetup, isLessonSetup } from '../exercises/setup-migration.ts';
import { migrateStorage } from './migrate.ts';

let storage: Storage | null = null;
try {
  storage = window.localStorage;
} catch {
  /* storage blocked (e.g. privacy settings) – nothing to migrate */
}
if (storage) migrateStorage(storage, vocabulary.entries, { convertSetup: (s) => (isLessonSetup(s) ? convertLessonSetup(s) : null) });
