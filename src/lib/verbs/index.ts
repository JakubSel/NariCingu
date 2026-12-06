// App entry point of the conjugation engine: conjugations with pronunciation from the pronunciation engine.

import { pronounce, type RuleId } from '../pronunciation/index.ts';
import { conjugate, type Conjugation, type VerbForm } from './conjugate.ts';

export * from './conjugate.ts';

export interface SpokenConjugation extends Conjugation {
  pronunciation: string;
  /** Pronunciation rules applied to the result (rule chips). */
  pronunciationRules: RuleId[];
}

export function conjugateSpoken(input: string, form: VerbForm): SpokenConjugation {
  const c = conjugate(input, form);
  const p = pronounce(c.result);
  return { ...c, pronunciation: p.pronunciation, pronunciationRules: p.rules };
}
