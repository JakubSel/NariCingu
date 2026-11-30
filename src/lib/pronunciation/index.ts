// App entry point of the pronunciation engine: the engine bound to the hand-maintained overrides.
import overridesJson from '../../data/pronunciation-overrides.json';
import { pronounce as pronounceWith, type Overrides, type PronunciationResult } from './engine.ts';

export { RULE_ORDER, type Override, type Overrides, type PronunciationResult, type RuleId } from './engine.ts';
export { compose, decompose, hasBatchim, endsInRieul, type Syllable } from './jamo.ts';

export const overrides = overridesJson as Overrides;

const cache = new Map<string, PronunciationResult>();

/** Pronunciation of Korean text, using the overrides file. Results are memoized. */
export function pronounce(text: string): PronunciationResult {
  let r = cache.get(text);
  if (!r) {
    r = pronounceWith(text, overrides);
    cache.set(text, r);
  }
  return r;
}
