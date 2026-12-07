// Parsing of the hand-made course word list and building of the app's vocabulary data.
// Pure functions: used by scripts/import-vocabulary.ts (Node) and by unit tests.

import { pronounce, type Overrides, type RuleId } from '../pronunciation/engine.ts';

export type WordType = 'noun' | 'verb' | 'adjective' | 'country' | 'profession' | 'phrase' | 'other';

/** Types whose dictionary form ends in 다 and can be conjugated (src/lib/verbs). */
export const CONJUGATED_TYPES: readonly WordType[] = ['verb', 'adjective'];

export interface RawEntry {
  lesson: number;
  korean: string;
  /** Meaning from the source list (Czech). */
  sourceMeaning: string;
  /** 1-based line of the Korean word in the source file (for messages). */
  line: number;
}

export interface VocabEntry {
  /** Stable id derived from content, e.g. "lesson-1:학생". Never from array position. */
  id: string;
  lesson: number;
  korean: string;
  /** Slovak meaning (falls back to the source meaning when the translation is missing). */
  meaning: string;
  sourceMeaning: string;
  type: WordType;
  pronunciation: string;
  pronunciationAlt?: string;
  rules: RuleId[];
  /**
   * Verbs and adjectives: the conjugated head in dictionary form, i.e. the last word of the entry
   * (옷을 사다 → 사다, 잘 지내다 → 지내다, 공부하다 → 공부하다). Fed to the conjugation engine.
   */
  head?: string;
}

export interface SlovakEntry {
  meaning: string;
  type?: WordType;
}

export type SlovakTranslations = Record<string, SlovakEntry>;

export interface ParseResult {
  entries: RawEntry[];
  warnings: string[];
}

const HANGUL = /[가-힣]/;
const LATIN = /[A-Za-zÀ-ɏ]/;
const SECTION = /^(\d+)\.?$/;
const RULE_LINE = /^=+$/;
const JUNK = /^[A-Za-z]+:\s/; // e.g. "Image: 지도"

export function vocabId(lesson: number, korean: string): string {
  return `lesson-${lesson}:${korean}`;
}

/**
 * Parse the course word list. Format (hand-made, parsed defensively):
 * - a section starts with a number line ("1", "2.") followed by a "=====" line; the number is the lesson,
 * - usually two lines per entry: Korean, then its meaning,
 * - or one line per entry: "백화점 obchodní dům" (Korean, space, meaning; leading spaces allowed),
 * - junk lines like "Image: 지도" are skipped.
 */
export function parseVocabularyText(text: string): ParseResult {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  const entries: RawEntry[] = [];
  const warnings: string[] = [];
  let lesson: number | null = null;
  let pending: { korean: string; line: number } | null = null;

  const nextNonEmpty = (i: number) => {
    for (let j = i + 1; j < lines.length; j++) if (lines[j].trim()) return lines[j].trim();
    return '';
  };
  const flushPending = () => {
    if (pending) warnings.push(`line ${pending.line}: "${pending.korean}" has no meaning – skipped`);
    pending = null;
  };
  const add = (korean: string, meaning: string, line: number) => {
    if (lesson === null) {
      warnings.push(`line ${line}: "${korean}" appears before the first section – skipped`);
      return;
    }
    const k = korean.replace(/\s+/g, ' ').trim();
    if (entries.some((e) => e.lesson === lesson && e.korean === k)) {
      warnings.push(`line ${line}: duplicate "${k}" in lesson ${lesson} – skipped`);
      return;
    }
    entries.push({ lesson, korean: k, sourceMeaning: meaning.replace(/\s+/g, ' ').trim(), line });
  };

  lines.forEach((raw, i) => {
    const line = raw.trim();
    const lineNo = i + 1;
    if (!line || RULE_LINE.test(line) || JUNK.test(line)) return;

    const section = SECTION.exec(line);
    if (section && RULE_LINE.test(nextNonEmpty(i))) {
      flushPending();
      lesson = Number(section[1]);
      return;
    }

    if (HANGUL.test(line)) {
      // one-line format: Korean part, then a meaning in Latin script
      const m = /^([\s가-힣]+?)\s+([^가-힣].*)$/.exec(line);
      if (m && LATIN.test(m[2])) {
        flushPending();
        add(m[1], m[2], lineNo);
      } else {
        flushPending();
        pending = { korean: line, line: lineNo };
      }
      return;
    }

    if (pending) {
      add(pending.korean, line, pending.line);
      pending = null;
    } else {
      warnings.push(`line ${lineNo}: meaning "${line}" without a Korean word – skipped`);
    }
  });
  flushPending();
  return { entries, warnings };
}

export function detectType(korean: string, sk?: SlovakEntry): WordType {
  if (sk?.type) return sk.type;
  return korean.endsWith('다') ? 'verb' : 'noun';
}

/** Conjugated head of a verb / adjective entry (last word, must end in 다). */
export function verbHead(korean: string, type: WordType): { head?: string } {
  if (!CONJUGATED_TYPES.includes(type)) return {};
  const words = korean.split(' ');
  const head = words[words.length - 1];
  return head.endsWith('다') ? { head } : {};
}

export interface BuildResult {
  entries: VocabEntry[];
  /** Korean words without a Slovak translation. */
  missingTranslations: string[];
  /** Slovak translations whose Korean word is not in the list (stale). */
  unusedTranslations: string[];
}

export function buildVocabulary(raw: RawEntry[], sk: SlovakTranslations, overrides: Overrides = {}): BuildResult {
  const missing: string[] = [];
  const entries = raw.map((r): VocabEntry => {
    const t = sk[r.korean];
    if (!t?.meaning) missing.push(r.korean);
    const p = pronounce(r.korean, overrides);
    return {
      id: vocabId(r.lesson, r.korean),
      lesson: r.lesson,
      korean: r.korean,
      meaning: t?.meaning || r.sourceMeaning,
      sourceMeaning: r.sourceMeaning,
      type: detectType(r.korean, t),
      pronunciation: p.pronunciation,
      ...(p.alt ? { pronunciationAlt: p.alt } : {}),
      rules: p.rules,
      ...verbHead(r.korean, detectType(r.korean, t)),
    };
  });
  const used = new Set(raw.map((r) => r.korean));
  return {
    entries,
    missingTranslations: [...new Set(missing)],
    unusedTranslations: Object.keys(sk).filter((k) => !used.has(k)),
  };
}
