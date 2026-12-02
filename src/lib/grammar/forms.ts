// Korean particle and ending forms chosen by the shape of the preceding word.
// The single place where 받침-dependent forms are decided – used by the particle helper,
// the exercise generators and their tests. Never hardcode these forms elsewhere.

import { compose, decompose, hasBatchim } from '../pronunciation/jamo.ts';

/** Particles / endings whose form depends on whether the word ends in a consonant (받침). */
export const PARTICLES = {
  topic: { consonant: '은', vowel: '는' },
  subject: { consonant: '이', vowel: '가' },
  object: { consonant: '을', vowel: '를' },
  and: { consonant: '과', vowel: '와' },
  copula: { consonant: '이에요', vowel: '예요' },
} as const;

export type ParticleKind = keyof typeof PARTICLES;

/** Words that merge with the subject particle 이/가 into one form. */
export const CONTRACTED_SUBJECT: Record<string, string> = {
  저: '제가',
  나: '내가',
  누구: '누가',
  이거: '이게',
  그거: '그게',
  저거: '저게',
};

/** Question words – as a subject they never take the topic particle in a neutral question. */
export const QUESTION_WORDS = ['누구', '누가', '뭐', '무엇', '어디'];

/** The correct form of a particle for `word` (empty when the two contract, see `attach`). */
export function particle(word: string, kind: ParticleKind): string {
  if (kind === 'subject' && word in CONTRACTED_SUBJECT) return '';
  const p = PARTICLES[kind];
  return hasBatchim(word) ? p.consonant : p.vowel;
}

/** The form for the opposite word ending – the typical "consonant/vowel swap" mistake. */
export function swappedParticle(word: string, kind: ParticleKind): string {
  const p = PARTICLES[kind];
  return hasBatchim(word) ? p.vowel : p.consonant;
}

/** Word + particle written together (저 + 이/가 → 제가, 누구 + 가 → 누가). */
export function attach(word: string, kind: ParticleKind): string {
  if (kind === 'subject' && word in CONTRACTED_SUBJECT) return CONTRACTED_SUBJECT[word];
  return word + particle(word, kind);
}

/** Formal copula: always 입니다 / 입니까 (no 받침 distinction). */
export const formalCopula = (question: boolean) => (question ? '입니까' : '입니다');

// ---------------------------------------------------------------------------
// Demonstratives 이것 / 그것 / 저것 and their spoken contractions

export type Distance = 'near' | 'listener' | 'far';
export const DEMONSTRATIVE_PREFIX: Record<Distance, string> = { near: '이', listener: '그', far: '저' };

/** How the demonstrative is used in the sentence. */
export type DemonstrativeRole = 'alone' | 'subject' | 'topic' | 'object';

/** Full and spoken (contracted) forms, e.g. near + subject → 이것이 / 이게. */
export function demonstrative(distance: Distance, role: DemonstrativeRole): { full: string; short: string; shortAlt?: string } {
  const d = DEMONSTRATIVE_PREFIX[distance];
  switch (role) {
    case 'alone':
      return { full: `${d}것`, short: `${d}거` };
    case 'subject':
      return { full: `${d}것이`, short: `${d}게` };
    case 'topic':
      return { full: `${d}것은`, short: `${d}건`, shortAlt: `${d}거는` };
    case 'object':
      return { full: `${d}것을`, short: `${d}걸`, shortAlt: `${d}거를` };
  }
}

/** Forms shown by the particle picker: the usual form first, then alternatives. Empty = not used. */
export function pickerForms(word: string, kind: 'topic' | 'subject' | 'object'): string[] {
  const dem = /^([이그저])(것|거)$/.exec(word);
  if (dem) {
    const distance = (Object.keys(DEMONSTRATIVE_PREFIX) as Distance[]).find((d) => DEMONSTRATIVE_PREFIX[d] === dem[1])!;
    const f = demonstrative(distance, kind);
    return dem[2] === '것' ? [f.full, f.short] : [f.short, ...(f.shortAlt ? [f.shortAlt] : [])];
  }
  if (kind === 'topic' && QUESTION_WORDS.includes(word)) return [];
  return [attach(word, kind)];
}

// ---------------------------------------------------------------------------
// Verbs: polite present (아요 / 어요 / 해요) and formal present (ㅂ니다 / 습니다)

/** Stem of a dictionary form: 먹다 → 먹. */
export function verbStem(dictionary: string): string {
  if (!dictionary.endsWith('다')) throw new Error(`Not a dictionary form: ${dictionary}`);
  return dictionary.slice(0, -1);
}

const swapLast = (stem: string, syl: string) => stem.slice(0, -1) + syl;

/** Polite present tense (해요체): 가다 → 가요, 보다 → 봐요, 먹다 → 먹어요, 공부하다 → 공부해요. */
export function politePresent(dictionary: string): string {
  const stem = verbStem(dictionary);
  // 있다 / 없다 are regular: 있어요, 없어요
  const last = decompose(stem.slice(-1));
  if (!last) throw new Error(`Not Hangul: ${dictionary}`);
  if (stem.endsWith('하')) return swapLast(stem, '해') + '요';
  const bright = last.vow === 'ㅏ' || last.vow === 'ㅗ';
  if (last.fin) return stem + (bright ? '아요' : '어요');
  // stem ends in a vowel: contractions
  switch (last.vow) {
    case 'ㅏ':
    case 'ㅓ':
    case 'ㅐ':
    case 'ㅔ':
    case 'ㅕ':
      return stem + '요';
    case 'ㅗ':
      return swapLast(stem, compose({ ...last, vow: 'ㅘ' })) + '요';
    case 'ㅜ':
      return swapLast(stem, compose({ ...last, vow: 'ㅝ' })) + '요';
    case 'ㅣ':
      return swapLast(stem, compose({ ...last, vow: 'ㅕ' })) + '요';
    default:
      // ㅟ, ㅢ, ㅡ … – no contraction taught yet (쉬다 → 쉬어요)
      return stem + '어요';
  }
}

/** The typical wrong ending: 아요 where 어요 belongs and vice versa (먹다 → ✗ 먹아요). Null when no plausible swap. */
export function wrongPolitePresent(dictionary: string): string | null {
  const stem = verbStem(dictionary);
  const last = decompose(stem.slice(-1));
  if (!last) return null;
  if (stem.endsWith('하')) return stem + '요'; // ✗ 공부하요
  if (!last.fin) return null; // contractions – no single plausible swap
  const bright = last.vow === 'ㅏ' || last.vow === 'ㅗ';
  return stem + (bright ? '어요' : '아요');
}

/** Formal present (합쇼체): 먹다 → 먹습니다, 가다 → 갑니다, 공부하다 → 공부합니다. Question: …습니까 / …ㅂ니까. */
export function formalPresent(dictionary: string, question = false): string {
  const stem = verbStem(dictionary);
  const last = decompose(stem.slice(-1));
  if (!last) throw new Error(`Not Hangul: ${dictionary}`);
  const end = question ? '니까' : '니다';
  // ㄹ-stems drop ㄹ before ㅂ니다: 살다 → 삽니다
  if (last.fin === 'ㄹ') return swapLast(stem, compose({ ...last, fin: 'ㅂ' })) + end;
  if (last.fin) return `${stem}습${end}`;
  return swapLast(stem, compose({ ...last, fin: 'ㅂ' })) + end;
}

/** 아니다 in both registers. */
export const negativeCopula = (formal: boolean, question = false) => (formal ? (question ? '아닙니까' : '아닙니다') : '아니에요');
