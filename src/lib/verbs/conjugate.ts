// Korean verb / adjective conjugation from the dictionary form (-다). Pure, no app imports (also used by tests).
//
// Covered (course week 10 + class addition):
//   - stem: dictionary form minus 다
//   - polite present 해요체: 아요 / 어요 / 해요 by the last stem vowel, with vowel contraction
//   - formal 합쇼체: -ㅂ니다 / -습니다, questions -ㅂ니까 / -습니까
//   - 이다 (copula after a noun) and 아니다
// Irregular stems (ㅡ, ㄹ, ㅂ, ㄷ, ㅅ, 르) are implemented as rules but marked as not taught yet:
// exercise generators skip any conjugation whose `taught` is false. Lexically irregular verbs
// (ㅂ / ㄷ / ㅅ, where the stem shape does not decide) are listed in IRREGULAR_VERBS / REGULAR_VERBS.
// See README "Verbs" for how to add verbs and irregulars.

import { compose, decompose, type Syllable } from '../pronunciation/jamo.ts';

export const VERB_FORMS = ['polite', 'politeQuestion', 'formal', 'formalQuestion'] as const;
export type VerbForm = (typeof VERB_FORMS)[number];
export const isFormalForm = (f: VerbForm) => f === 'formal' || f === 'formalQuestion';
export const isQuestionForm = (f: VerbForm) => f === 'politeQuestion' || f === 'formalQuestion';

/** Stable rule ids (used by exercise items and the "Ktoré pravidlo?" exercise) – never rename. */
export type VerbRuleId =
  | 'stem' // drop 다
  | 'ending-a' // last stem vowel ㅏ / ㅗ → 아요
  | 'ending-eo' // any other vowel → 어요
  | 'ending-hae' // 하 → 해요 (하 + 여요)
  | 'merge-same' // 가 + 아요 → 가요, 서 + 어요 → 서요, 켜 + 어요 → 켜요 (obligatory)
  | 'merge-ae' // 보내 + 어요 → 보내요 (보내어요 also correct)
  | 'merge-wa' // 보 + 아요 → 봐요 (오다: obligatory 와요)
  | 'merge-wo' // 배우 + 어요 → 배워요
  | 'merge-yeo' // 마시 + 어요 → 마셔요
  | 'merge-wae' // 되 + 어요 → 돼요
  | 'question-intonation' // 해요체 question = same form + rising intonation
  | 'formal-mnida' // vowel-final stem + ㅂ니다 / ㅂ니까
  | 'formal-seumnida' // consonant-final stem + 습니다 / 습니까
  | 'copula' // N + 이에요 / 예요, 입니다
  | 'aniyeyo' // 아니다 → 아니에요
  | 'irregular-eu' // 쓰다 → 써요
  | 'irregular-l' // 알다 → 압니다
  | 'irregular-b' // 춥다 → 추워요
  | 'irregular-d' // 듣다 → 들어요
  | 'irregular-s' // 낫다 → 나아요
  | 'irregular-reu'; // 모르다 → 몰라요

/** Rules taught in class. Formal endings are a class addition, gated by a setting in the exercises. */
export const TAUGHT_RULES: ReadonlySet<VerbRuleId> = new Set<VerbRuleId>([
  'stem',
  'ending-a',
  'ending-eo',
  'ending-hae',
  'merge-same',
  'merge-ae',
  'merge-wa',
  'merge-wo',
  'merge-yeo',
  'question-intonation',
  'formal-mnida',
  'formal-seumnida',
  'copula',
  'aniyeyo',
]);

export type IrregularKind = 'eu' | 'l' | 'b' | 'd' | 's' | 'reu';

/**
 * Verbs whose stem shape does not decide regularity. Add irregular verbs here (dictionary form → kind);
 * ㅂ-irregulars with 와 (돕다 → 도와요) are listed in B_WA.
 */
export const IRREGULAR_VERBS: Record<string, IrregularKind> = {
  춥다: 'b', 덥다: 'b', 쉽다: 'b', 어렵다: 'b', 가깝다: 'b', 맵다: 'b', 귀엽다: 'b', 무겁다: 'b', 가볍다: 'b',
  고맙다: 'b', 반갑다: 'b', 즐겁다: 'b', 아름답다: 'b', 눕다: 'b', 굽다: 'b', 돕다: 'b', 곱다: 'b',
  듣다: 'd', 걷다: 'd', 묻다: 'd', 싣다: 'd', 깨닫다: 'd',
  낫다: 's', 짓다: 's', 붓다: 's', 잇다: 's', 긋다: 's',
};
const B_WA = new Set(['돕다', '곱다']);
/** Regular verbs ending in ㅂ / ㄷ / ㅅ / ㅎ (so the engine is sure about them). */
export const REGULAR_VERBS = new Set([
  '입다', '잡다', '좁다', '씹다', '뽑다', '접다', '업다',
  '받다', '닫다', '믿다', '얻다', '쏟다',
  '웃다', '씻다', '벗다', '빗다', '솟다',
  '좋다', '놓다', '넣다', '낳다', '많다', '괜찮다', '싫다', '않다',
]);
/** 르 stems that follow the ㅡ rule instead of the 르 rule. */
const REU_AS_EU = new Set(['따르다', '치르다', '들르다']);

export type StepKind = 'stem' | 'ending' | 'join' | 'contract' | 'irregular' | 'question';

export interface VerbStep {
  kind: StepKind;
  rule: VerbRuleId;
  /** Text before the step ("먹다", "마시 + 어요"). */
  from: string;
  /** Text after the step ("먹", "마셔요"). */
  to: string;
  /** Vowel the ending was chosen by (ending steps), e.g. "ㅓ". */
  vowel?: string;
  /** Ending added (ending steps), e.g. "어요", "습니다". */
  ending?: string;
}

export interface Conjugation {
  dictionary: string;
  stem: string;
  form: VerbForm;
  /** The standard form (without "?" for questions). */
  result: string;
  /** Correct but unusual alternatives (보아요, 마시어요, 하여요). Accepted, never used as wrong distractors. */
  unusual: string[];
  steps: VerbStep[];
  rules: VerbRuleId[];
  irregular?: IrregularKind;
  /** Every applied rule is taught in class (see TAUGHT_RULES). */
  taught: boolean;
  /** Stem ends in ㅂ / ㄷ / ㅅ / ㅎ and the verb is in neither list: it may be irregular. */
  uncertain: boolean;
}

export class VerbError extends Error {}

// ---------------------------------------------------------------------------
// Hangul helpers

const syl = (ch: string): Syllable => {
  const s = decompose(ch);
  if (!s) throw new VerbError(`Not a Hangul syllable: ${ch}`);
  return s;
};
const chars = (s: string) => [...s];
const lastChar = (s: string) => chars(s)[chars(s).length - 1];
const withoutLast = (s: string) => chars(s).slice(0, -1).join('');
const replaceLast = (s: string, ch: string) => withoutLast(s) + ch;

/** Stem of a dictionary form: 먹다 → 먹. Accepts phrases (옷을 사다) and conjugates the last word only. */
export function splitVerb(input: string): { prefix: string; dictionary: string } {
  const t = input.trim().replace(/\s+/g, ' ');
  const i = t.lastIndexOf(' ');
  const dictionary = t.slice(i + 1);
  if (!/^[가-힣]+다$/.test(dictionary) || dictionary.length < 2) throw new VerbError(`Not a dictionary form: ${input}`);
  return { prefix: i < 0 ? '' : t.slice(0, i + 1), dictionary };
}

export const stemOf = (dictionary: string) => withoutLast(splitVerb(dictionary).dictionary);

/** Vowel that decides 아요 / 어요 (ㅏ, ㅗ, ㅑ → 아). */
const brightVowel = (v: string) => v === 'ㅏ' || v === 'ㅗ' || v === 'ㅑ';

export function irregularKind(dictionary: string): IrregularKind | undefined {
  if (dictionary in IRREGULAR_VERBS) return IRREGULAR_VERBS[dictionary];
  const stem = withoutLast(dictionary);
  const last = syl(lastChar(stem));
  if (last.fin === 'ㄹ') return 'l';
  if (!last.fin && last.vow === 'ㅡ') {
    if (last.ini === 'ㄹ' && chars(stem).length > 1 && !REU_AS_EU.has(dictionary)) return 'reu';
    return 'eu';
  }
  return undefined;
}

const isUncertain = (dictionary: string, stem: string) =>
  !(dictionary in IRREGULAR_VERBS) && !REGULAR_VERBS.has(dictionary) && ['ㅂ', 'ㄷ', 'ㅅ', 'ㅎ'].includes(syl(lastChar(stem)).fin);

// ---------------------------------------------------------------------------
// Polite present (해요체)

interface PoliteParts {
  result: string;
  unusual: string[];
  steps: VerbStep[];
}

function polite(dictionary: string, stem: string, kind: IrregularKind | undefined): PoliteParts {
  const steps: VerbStep[] = [];
  let s = stem;
  let last = syl(lastChar(s));

  // 하다 (also N하다): 하 + 여요 → 해요
  if (lastChar(s) === '하') {
    steps.push({ kind: 'ending', rule: 'ending-hae', from: s, to: `${s} + 여요`, vowel: '하', ending: '여요' });
    const result = replaceLast(s, '해') + '요';
    steps.push({ kind: 'contract', rule: 'ending-hae', from: `${s} + 여요`, to: result });
    return { result, unusual: [s + '여요'], steps };
  }
  if (dictionary === '아니다') {
    steps.push({ kind: 'ending', rule: 'aniyeyo', from: s, to: '아니 + 에요', vowel: 'ㅣ', ending: '에요' });
    steps.push({ kind: 'join', rule: 'aniyeyo', from: '아니 + 에요', to: '아니에요' });
    return { result: '아니에요', unusual: [], steps };
  }

  // irregular stem changes before 아 / 어
  if (kind === 'eu') {
    const prev = chars(s).length > 1 ? syl(chars(s)[chars(s).length - 2]) : null;
    const bright = !!prev && brightVowel(prev.vow);
    const ch = compose({ ini: last.ini, vow: bright ? 'ㅏ' : 'ㅓ', fin: '' });
    const result = replaceLast(s, ch) + '요';
    steps.push({ kind: 'ending', rule: bright ? 'ending-a' : 'ending-eo', from: s, to: `${s} + ${bright ? '아요' : '어요'}`, vowel: prev?.vow ?? 'ㅡ', ending: bright ? '아요' : '어요' });
    steps.push({ kind: 'irregular', rule: 'irregular-eu', from: `${s} + ${bright ? '아요' : '어요'}`, to: result });
    return { result, unusual: [], steps };
  }
  if (kind === 'reu') {
    const prevCh = chars(s)[chars(s).length - 2];
    const prev = syl(prevCh);
    const bright = brightVowel(prev.vow);
    const base = chars(s).slice(0, -2).join('') + compose({ ...prev, fin: 'ㄹ' });
    const result = base + (bright ? '라요' : '러요');
    steps.push({ kind: 'ending', rule: bright ? 'ending-a' : 'ending-eo', from: s, to: `${s} + ${bright ? '아요' : '어요'}`, vowel: prev.vow, ending: bright ? '아요' : '어요' });
    steps.push({ kind: 'irregular', rule: 'irregular-reu', from: `${s} + ${bright ? '아요' : '어요'}`, to: result });
    return { result, unusual: [], steps };
  }

  let irregularStep: VerbStep | null = null;
  if (kind === 'b') {
    const before = s;
    s = replaceLast(s, compose({ ...last, fin: '' })) + (B_WA.has(dictionary) ? '오' : '우');
    irregularStep = { kind: 'irregular', rule: 'irregular-b', from: before, to: s };
  } else if (kind === 'd') {
    const before = s;
    s = replaceLast(s, compose({ ...last, fin: 'ㄹ' }));
    irregularStep = { kind: 'irregular', rule: 'irregular-d', from: before, to: s };
  } else if (kind === 's') {
    const before = s;
    s = replaceLast(s, compose({ ...last, fin: '' }));
    irregularStep = { kind: 'irregular', rule: 'irregular-s', from: before, to: s };
  }
  last = syl(lastChar(s));

  const bright = kind === 'b' && B_WA.has(dictionary) ? true : brightVowel(syl(lastChar(stem)).vow);
  const ending = bright ? '아요' : '어요';
  const endingRule: VerbRuleId = bright ? 'ending-a' : 'ending-eo';
  steps.push({ kind: 'ending', rule: endingRule, from: stem, to: `${stem} + ${ending}`, vowel: syl(lastChar(stem)).vow, ending });
  if (irregularStep) steps.push(irregularStep);

  const joined = `${s} + ${ending}`;
  const plain = s + ending; // uncontracted

  // ㅅ irregular: the vowels never merge (나아요)
  if (last.fin || kind === 's') {
    steps.push({ kind: 'join', rule: endingRule, from: joined, to: plain });
    return { result: plain, unusual: [], steps };
  }

  const merged = contract(s, last, bright, dictionary);
  if (!merged) {
    steps.push({ kind: 'join', rule: endingRule, from: joined, to: plain });
    return { result: plain, unusual: [], steps };
  }
  steps.push({ kind: 'contract', rule: merged.rule, from: joined, to: merged.form });
  return { result: merged.form, unusual: merged.obligatory || kind === 'b' ? [] : [plain], steps };
}

/** Contraction of a vowel-final stem with 아 / 어. Null when the vowels stay apart (쉬어요). */
function contract(stem: string, last: Syllable, bright: boolean, dictionary: string): { form: string; rule: VerbRuleId; obligatory: boolean } | null {
  const put = (vow: string) => replaceLast(stem, compose({ ini: last.ini, vow, fin: '' })) + '요';
  switch (last.vow) {
    case 'ㅏ':
    case 'ㅑ':
      return bright ? { form: stem + '요', rule: 'merge-same', obligatory: true } : null;
    case 'ㅓ':
    case 'ㅕ':
      return { form: stem + '요', rule: 'merge-same', obligatory: true };
    case 'ㅐ':
    case 'ㅔ':
      return { form: stem + '요', rule: 'merge-ae', obligatory: false };
    case 'ㅗ':
      // 오다 and its compounds (들어오다, 나오다) only have 와요
      return { form: put('ㅘ'), rule: 'merge-wa', obligatory: dictionary.endsWith('오다') && last.ini === 'ㅇ' };
    case 'ㅜ':
      return { form: put('ㅝ'), rule: 'merge-wo', obligatory: false };
    case 'ㅣ':
      return { form: put('ㅕ'), rule: 'merge-yeo', obligatory: false };
    case 'ㅚ':
      return { form: put('ㅙ'), rule: 'merge-wae', obligatory: false };
    default:
      return null; // ㅟ, ㅢ, … stay apart: 쉬어요
  }
}

// ---------------------------------------------------------------------------
// Formal (합쇼체)

function formal(stem: string, question: boolean, kind: IrregularKind | undefined): { result: string; steps: VerbStep[] } {
  const steps: VerbStep[] = [];
  let s = stem;
  let last = syl(lastChar(s));
  if (kind === 'l') {
    const before = s;
    s = replaceLast(s, compose({ ...last, fin: '' }));
    last = syl(lastChar(s));
    steps.push({ kind: 'irregular', rule: 'irregular-l', from: before, to: s });
  }
  if (last.fin) {
    const ending = question ? '습니까' : '습니다';
    steps.push({ kind: 'ending', rule: 'formal-seumnida', from: s, to: `${s} + ${ending}`, vowel: last.fin, ending });
    steps.push({ kind: 'join', rule: 'formal-seumnida', from: `${s} + ${ending}`, to: s + ending });
    return { result: s + ending, steps };
  }
  const ending = question ? 'ㅂ니까' : 'ㅂ니다';
  const result = replaceLast(s, compose({ ...last, fin: 'ㅂ' })) + ending.slice(1);
  steps.push({ kind: 'ending', rule: 'formal-mnida', from: s, to: `${s} + ${ending}`, ending });
  steps.push({ kind: 'join', rule: 'formal-mnida', from: `${s} + ${ending}`, to: result });
  return { result, steps };
}

// ---------------------------------------------------------------------------

/** Conjugate a dictionary form (or phrase like 옷을 사다; the prefix is kept). */
export function conjugate(input: string, form: VerbForm): Conjugation {
  const { prefix, dictionary } = splitVerb(input);
  const stem = withoutLast(dictionary);
  if (dictionary === '이다') return copula(prefix, form);
  const kind = irregularKind(dictionary);
  const steps: VerbStep[] = [{ kind: 'stem', rule: 'stem', from: dictionary, to: stem }];
  let result: string;
  let unusual: string[] = [];
  if (isFormalForm(form)) {
    const f = formal(stem, form === 'formalQuestion', kind);
    steps.push(...f.steps);
    result = f.result;
  } else {
    const p = polite(dictionary, stem, kind);
    steps.push(...p.steps);
    result = p.result;
    unusual = p.unusual;
    if (form === 'politeQuestion') steps.push({ kind: 'question', rule: 'question-intonation', from: result, to: result + '?' });
  }
  const rules = [...new Set(steps.map((s) => s.rule))];
  const irregular = rules.some((r) => r.startsWith('irregular-')) ? kind : undefined;
  return {
    dictionary,
    stem,
    form,
    result: prefix + result,
    unusual: unusual.map((u) => prefix + u),
    steps,
    rules,
    ...(irregular ? { irregular } : {}),
    taught: rules.every((r) => TAUGHT_RULES.has(r)),
    uncertain: isUncertain(dictionary, stem),
  };
}

/** 이다 after a noun: prefix is the noun ("학생 이다" or "학생이다" → 학생이에요 / 의사예요). */
function copula(prefix: string, form: VerbForm): Conjugation {
  const noun = prefix.trim();
  const hasFinal = noun ? !!syl(lastChar(noun)).fin : true;
  const ending = isFormalForm(form) ? (form === 'formalQuestion' ? '입니까' : '입니다') : hasFinal ? '이에요' : '예요';
  const result = noun + ending;
  const steps: VerbStep[] = [
    { kind: 'stem', rule: 'stem', from: '이다', to: '이' },
    { kind: 'ending', rule: 'copula', from: noun || 'N', to: `${noun || 'N'} + ${ending}`, ending },
  ];
  if (form === 'politeQuestion') steps.push({ kind: 'question', rule: 'question-intonation', from: result, to: result + '?' });
  return { dictionary: '이다', stem: '이', form, result, unusual: [], steps, rules: [...new Set(steps.map((s) => s.rule))], taught: true, uncertain: false };
}

/** All accepted written forms (standard + unusual), without the question mark. */
export const acceptedForms = (c: Conjugation) => [c.result, ...c.unusual];

// ---------------------------------------------------------------------------
// Wrong forms (distractors) with their trap ids

export type VerbTrapId =
  | 'ayo-eoyo'
  | 'verb-missing-contraction'
  | 'verb-haeyo'
  | 'verb-formal-batchim'
  | 'register-mismatch'
  | 'verb-dictionary-form';

export interface WrongForm {
  form: string;
  trap: VerbTrapId;
}

/**
 * Typical wrong forms for a target form. Never contains an accepted form (보아요 is correct, so it is not here).
 * Forms that do not exist: 먹아요 / 가어요 (harmony), 가아요 / 오아요 (missing obligatory contraction),
 * 하아요 / 하어요, 먹ㅂ니다 / 가습니다, 먹다 (dictionary form in a sentence).
 */
export function wrongForms(input: string, form: VerbForm): WrongForm[] {
  const c = conjugate(input, form);
  const { prefix, dictionary } = splitVerb(input);
  const stem = c.stem;
  const out: WrongForm[] = [];
  const add = (f: string, trap: VerbTrapId) => {
    const full = prefix + f;
    if (full !== c.result && !c.unusual.includes(full) && !out.some((o) => o.form === full)) out.push({ form: full, trap });
  };
  if (dictionary === '이다') return out;
  const last = syl(lastChar(stem));
  if (isFormalForm(form)) {
    const q = form === 'formalQuestion';
    if (last.fin) add(stem + 'ㅂ' + (q ? '니까' : '니다'), 'verb-formal-batchim');
    else add(stem + (q ? '습니까' : '습니다'), 'verb-formal-batchim');
    add(conjugate(dictionary, 'polite').result, 'register-mismatch');
  } else {
    if (lastChar(stem) === '하') {
      add(stem + '아요', 'verb-haeyo');
      add(stem + '어요', 'verb-haeyo');
    } else if (dictionary !== '아니다') {
      const bright = brightVowel(last.vow);
      // the other harmony: 먹아요, 가어요 / 마시아요
      const wrong = bright ? '어요' : '아요';
      add(stem + wrong, 'ayo-eoyo');
      if (!last.fin) {
        // missing obligatory contraction: 가아요, 서어요, 오아요
        const plain = stem + (bright ? '아요' : '어요');
        if (!c.unusual.includes(prefix + plain)) add(plain, 'verb-missing-contraction');
      }
    }
    add(c.form === 'politeQuestion' ? conjugate(dictionary, 'formalQuestion').result : conjugate(dictionary, 'formal').result, 'register-mismatch');
  }
  add(dictionary, 'verb-dictionary-form');
  return out;
}
