// Import the course word list into src/data/vocabulary.json.
//
//   npm run import-vocabulary                       # finds the single .txt in content/
//   npm run import-vocabulary -- path/to/list.txt   # explicit path
//
// Slovak meanings come from src/data/vocabulary.sk.json (keyed by the Korean word),
// pronunciations from the engine in src/lib/pronunciation (+ src/data/pronunciation-overrides.json).
// Runs directly with Node >= 22.18 (built-in TypeScript type stripping).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Overrides } from '../src/lib/pronunciation/engine.ts';
import { buildVocabulary, parseVocabularyText, type SlovakTranslations } from '../src/lib/vocabulary/build.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;

function findSource(): string {
  const arg = process.argv[2];
  if (arg) return resolve(arg);
  const dir = join(root, 'content');
  let txt: string[] = [];
  try {
    txt = readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.txt'));
  } catch {
    /* handled below */
  }
  if (txt.length !== 1) {
    console.error(`Expected exactly one .txt file in ${dir}, found ${txt.length}. Pass the path as an argument.`);
    process.exit(1);
  }
  return join(dir, txt[0]);
}

const source = findSource();
const { entries: raw, warnings } = parseVocabularyText(readFileSync(source, 'utf8'));
const sk = readJson<SlovakTranslations>(join(root, 'src/data/vocabulary.sk.json'));
const overrides = readJson<Overrides>(join(root, 'src/data/pronunciation-overrides.json'));
const { entries, missingTranslations, unusedTranslations } = buildVocabulary(raw, sk, overrides);

const out = join(root, 'src/data/vocabulary.json');
writeFileSync(out, JSON.stringify({ entries }, null, 2) + '\n');

const lessons = [...new Set(entries.map((e) => e.lesson))].sort((a, b) => a - b);
console.log(`✔ ${entries.length} words in ${lessons.length} lessons (${lessons.join(', ')}) -> ${out}`);
for (const w of warnings) console.warn(`⚠ ${w}`);
if (missingTranslations.length) {
  console.warn(`\n⚠ ${missingTranslations.length} word(s) without a Slovak translation in src/data/vocabulary.sk.json`);
  console.warn('  (the Czech meaning is used until you add one):');
  for (const k of missingTranslations) console.warn(`  - ${k}`);
}
if (unusedTranslations.length) {
  console.warn(`\nℹ ${unusedTranslations.length} Slovak translation(s) not used by any word: ${unusedTranslations.join(', ')}`);
}
