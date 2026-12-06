// Verb exercises ("Slovesá"): items from course verbs (and practice-only handout verbs), questions and checks.
// Forms, steps and wrong forms come only from the conjugation engine (src/lib/verbs).

import { PRACTICE_VERBS } from '../../data/exercises/practice-verbs.ts';
import { VERB_SK } from '../../data/exercises/slovak.ts';
import type { TrapId } from '../../data/exercises/traps.ts';
import { particle } from '../grammar/forms.ts';
import { verbSk } from '../../strings/verbs.ts';
import { shuffle } from '../utils.ts';
import { acceptedForms, conjugate, isFormalForm, isQuestionForm, wrongForms, type Conjugation, type VerbForm, type VerbRuleId } from '../verbs/conjugate.ts';
import { LEXICON, lexByKorean, Picker, type GenContext, type Lex } from './context.ts';
import { gapChoices, gapSlots, mergedSlot, wrongVariants } from './questions.ts';
import { j, render, w } from './segments.ts';
import type { AnswerResult, Choice, Question, Register, RuleChoice, Seg, SentenceItem, Slot, Tile, VerbItem, VerbType } from './types.ts';

/** Lesson of the polite present (아요 / 어요): verb items need it. */
export const VERB_LESSON = 7;
/** Share of verb items in a lesson session, and of practice verbs among the verb items of the drill. */
export const VERB_SHARE = 0.3;
export const PRACTICE_SHARE = 0.3;

export type VerbPoolItem = VerbItem | SentenceItem;

const topicOf = (form: VerbForm) => (isFormalForm(form) ? 'verbs-formal' : 'present-ayo-eoyo');
const registerOf = (form: VerbForm): Register => (isFormalForm(form) ? 'formal' : 'polite');
const shownForm = (c: Conjugation) => c.result + (isQuestionForm(c.form) ? '?' : '');

/** Forms practised with the current setting. */
export const verbForms = (ctx: Pick<GenContext, 'formalVerbs'>): VerbForm[] => (ctx.formalVerbs ? ['polite', 'formal', 'formalQuestion'] : ['polite']);

/** A conjugation is drilled only when every rule is taught and the verb is certainly regular. */
const drillable = (c: Conjugation) => c.taught && !c.uncertain;

/** Short "why": 먹다 → kmeň 먹 → ㅓ → 어요 → 먹어요. */
export function verbWhy(c: Conjugation): string {
  const ending = c.steps.find((s) => s.kind === 'ending');
  const middle = ending?.rule === 'ending-hae' ? '하 → 해요' : ending?.vowel && ending.ending ? `${ending.vowel} → ${ending.ending}` : ending?.ending ?? '';
  return [c.dictionary, `kmeň ${c.stem}`, middle, c.result].filter(Boolean).join(' → ');
}

interface VerbSource {
  dictionary: string;
  meaning: string;
  ref: string;
  lesson: number | null;
  practice: boolean;
  /** Course phrase the verb comes from (커피를 마시다), for sentences. */
  phrase?: Lex;
}

/** Course verbs in scope (one per head) and the practice verbs. */
function verbSources(ctx: GenContext): { course: VerbSource[]; practice: VerbSource[] } {
  const course = new Map<string, VerbSource>();
  for (const l of LEXICON)
    if (!l.extra && l.head && ctx.scope.has(l.lesson as number) && !course.has(l.head))
      course.set(l.head, { dictionary: l.head, meaning: l.meaning, ref: l.ref, lesson: l.lesson, practice: false, phrase: l });
  const practice = PRACTICE_VERBS.filter((v) => !course.has(v)).flatMap((v) => {
    const l = lexByKorean(v);
    return l ? [{ dictionary: v, meaning: l.meaning, ref: l.ref, lesson: null, practice: true }] : [];
  });
  return { course: [...course.values()], practice };
}

function verbItem(src: VerbSource, form: VerbForm): VerbItem | null {
  const c = conjugate(src.dictionary, form);
  if (!drillable(c)) return null;
  const topicId = topicOf(form);
  return {
    kind: 'verb',
    id: `v:${form}:${src.dictionary}`,
    topicId,
    lessonIds: [...new Set([VERB_LESSON, ...(src.lesson ? [src.lesson] : [])])].sort((a, b) => a - b),
    register: registerOf(form),
    why: verbWhy(c),
    source: 'gen',
    verb: { dictionary: src.dictionary, form, practice: src.practice },
    meaning: src.meaning,
    ref: src.ref,
  };
}

// ---------------------------------------------------------------------------
// sentences (Doplň do vety, Nájdi chybu)

const QUESTION_SK: Record<Register, string> = { polite: 'Otázka:', formal: 'Otázka:' };

/** Wrong forms of the verb segment; register mixes only where a question sets the register. */
function verbSlot(at: number, dictionary: string, form: VerbForm, ref: string, withRegister: boolean): Slot {
  const alts = wrongForms(dictionary, form)
    .filter((x) => withRegister || x.trap !== 'register-mismatch')
    .map((x) => ({
      segs: [w(x.form, ref)],
      trap: x.trap,
      ...(x.trap === 'register-mismatch' ? { note: form === 'polite' ? 'Otázka je v 해요체, odpoveď tiež.' : 'Otázka je formálna, odpoveď tiež.' } : {}),
    }));
  return { at, alts };
}

/** "미나 씨는 커피를 마셔요." – optionally as the answer to "미나 씨는 지금 뭐 해요?". */
function verbSentence(src: VerbSource, form: VerbForm, ctx: GenContext, asAnswer: boolean): SentenceItem | null {
  const phrase = src.phrase;
  if (!phrase || !VERB_SK[phrase.korean]) return null;
  const c = conjugate(src.dictionary, form);
  if (!drillable(c)) return null;
  const pk = new Picker(ctx);
  const p = pk.person();
  if (!p) return null;
  const reg = registerOf(form);
  const name = w(`${p.name} 씨`);
  const words = phrase.korean.split(' ');
  const segs: Seg[] = asAnswer ? [] : [name, j(particle(name.t, 'topic'))];
  if (words.length === 2 && /[을를]$/.test(words[0])) {
    // 커피를 마시다: noun + object particle are part of the course phrase
    const noun = words[0].slice(0, -1);
    const l = lexByKorean(noun);
    segs.push(w(noun, l && !l.extra ? l.ref : undefined), j(words[0].slice(-1)));
  } else if (words.length === 2) segs.push(w(words[0])); // 잘 지내다
  const at = segs.length;
  segs.push(w(c.result.split(' ').pop()!, src.ref));
  const sentence = { segs, end: '.' as const, slots: [verbSlot(at, src.dictionary, form, src.ref, asAnswer)] };
  const doForm = conjugate('하다', form === 'polite' ? 'politeQuestion' : 'formalQuestion').result;
  const context = asAnswer ? { label: QUESTION_SK[reg], segs: [name, j(particle(name.t, 'topic')), w('지금'), w('뭐'), w(doForm)], end: '?' as const } : undefined;
  return {
    kind: 'sentence',
    id: `g:verb:${asAnswer ? 'answer' : 'say'}:${form}:${render(segs)}`,
    topicId: topicOf(form),
    lessonIds: [...new Set([VERB_LESSON, src.lesson ?? VERB_LESSON])].sort((a, b) => a - b),
    register: reg,
    why: verbWhy(c) + (asAnswer ? ` Odpoveď je v rovnakom registri ako otázka (${doForm}?).` : ''),
    source: 'gen',
    sk: `${p.sk} ${VERB_SK[phrase.korean]}.`,
    sentence,
    ...(context ? { context } : {}),
    verb: { dictionary: src.dictionary, form, practice: false },
  };
}

/** All verb items for a context. Practice verbs only in the drill (`practice`). */
export function verbPool(ctx: GenContext, opts: { practice: boolean }): { course: VerbPoolItem[]; practice: VerbPoolItem[] } {
  if (ctx.knownLesson < VERB_LESSON) return { course: [], practice: [] };
  const { course, practice } = verbSources(ctx);
  const forms = verbForms(ctx);
  const items = (srcs: VerbSource[], sentences: boolean): VerbPoolItem[] =>
    srcs.flatMap((s) =>
      forms.flatMap((f) => [verbItem(s, f), ...(sentences ? [verbSentence(s, f, ctx, false), verbSentence(s, f, ctx, true)] : [])].filter((x): x is VerbPoolItem => !!x)),
    );
  return { course: items(course, true), practice: opts.practice ? items(practice, false) : [] };
}

// ---------------------------------------------------------------------------
// questions

export function verbTypes(item: VerbPoolItem): VerbType[] {
  if (item.kind === 'sentence') {
    const s = item.sentence;
    return [...(gapSlots(s).length ? (['v-fill'] as const) : []), ...(wrongVariants(s).length ? (['v-error'] as const) : [])];
  }
  return ['v-form', 'v-build', 'v-rule', 'v-back'];
}

const formChoice = (text: string, correct: boolean, trap?: TrapId): Choice => ({ segs: [w(text)], end: '', correct, ...(trap ? { trap } : {}) });

/** The rule that explains the form: the contraction if there was one, otherwise the ending rule. */
export function decisiveRule(c: Conjugation): VerbRuleId {
  const contract = c.steps.find((s) => s.kind === 'contract' && s.rule !== 'ending-hae');
  if (contract) return contract.rule;
  return c.steps.find((s) => s.kind === 'ending')!.rule;
}

const RULE_TRAP: Partial<Record<VerbRuleId, TrapId>> = {
  'ending-a': 'ayo-eoyo',
  'ending-eo': 'ayo-eoyo',
  'ending-hae': 'verb-haeyo',
  'merge-same': 'verb-missing-contraction',
  'merge-ae': 'verb-missing-contraction',
  'merge-wa': 'verb-missing-contraction',
  'merge-wo': 'verb-missing-contraction',
  'merge-yeo': 'verb-missing-contraction',
  'formal-mnida': 'verb-formal-batchim',
  'formal-seumnida': 'verb-formal-batchim',
};

/** Rules offered next to the correct one (all of them false for this form). */
function ruleDistractors(c: Conjugation, correct: VerbRuleId): VerbRuleId[] {
  if (isFormalForm(c.form)) return [correct === 'formal-mnida' ? 'formal-seumnida' : 'formal-mnida', 'ending-a', 'ending-eo'];
  if (correct === 'ending-hae') return ['ending-a', 'ending-eo', 'merge-same'];
  if (correct === 'ending-a' || correct === 'ending-eo') return [correct === 'ending-a' ? 'ending-eo' : 'ending-a', 'ending-hae', 'merge-same'];
  // a contraction: other contractions, plus the wrong harmony
  const others = (['merge-same', 'merge-wa', 'merge-wo', 'merge-yeo', 'merge-ae'] as VerbRuleId[]).filter((r) => r !== correct);
  const wrongHarmony: VerbRuleId = c.steps.some((s) => s.rule === 'ending-a') ? 'ending-eo' : 'ending-a';
  return [wrongHarmony, ...others.slice(0, 2)];
}

/** Tiles for "Poskladaj tvar": the correct pieces plus stem / ending pieces that build wrong or unusual forms. */
function formTiles(c: Conjugation, rnd: () => number): Tile[] {
  const stem = c.stem;
  const tile = (t: string, join: boolean, key: string): Tile => ({ key, seg: join ? j(t) : w(t) });
  if (isFormalForm(c.form)) {
    const q = c.form === 'formalQuestion';
    const end = q ? '니까' : '니다';
    if (c.result.endsWith('습' + end)) {
      // 먹 + 습니다; distractors ㅂ니다 (먹ㅂ니다), 어요 (register)
      return shuffle([tile(stem, false, 'c0'), tile('습' + end, true, 'c1'), tile('ㅂ' + end, true, 'd0'), tile(conjugate(c.dictionary, 'polite').result.slice(stem.length), true, 'd1')], rnd);
    }
    // 갑 + 니다; distractors 가 + 습니다
    const head = c.result.slice(0, -end.length);
    return shuffle([tile(head, false, 'c0'), tile(end, true, 'c1'), tile(stem, false, 'd0'), tile('습' + end, true, 'd1')], rnd);
  }
  if (c.result.startsWith(stem) && c.result !== stem + '요') {
    // 먹 + 어요 (no contraction); distractor: the other harmony
    const ending = c.result.slice(stem.length);
    return shuffle([tile(stem, false, 'c0'), tile(ending, true, 'c1'), tile(ending === '아요' ? '어요' : '아요', true, 'd0')], rnd);
  }
  // contracted: 마셔 + 요; distractors 마시 + 아요 / 어요 (마시어요 is accepted as unusual)
  const head = c.result.slice(0, -1);
  const stemTile = head === stem ? [] : [tile(stem, false, 'd0')]; // 가 + 요: the stem tile is already there
  return shuffle([tile(head, false, 'c0'), tile('요', true, 'c1'), ...stemTile, tile('아요', true, 'd1'), tile('어요', true, 'd2')], rnd);
}

/** Wrong dictionary forms for "Späť na slovník": the ending cut badly, and other course verbs. */
function backDistractors(item: VerbItem, c: Conjugation, pool: readonly VerbPoolItem[], rnd: () => number): string[] {
  const bad = c.result.replace(/(요|ㅂ?니다|습니다|ㅂ?니까|습니까)$/, '') + '다';
  const others = shuffle(
    pool.filter((i): i is VerbItem => i.kind === 'verb' && i.verb.dictionary !== item.verb.dictionary).map((i) => i.verb.dictionary),
    rnd,
  );
  return [...new Set([bad, ...others])].filter((d) => d !== item.verb.dictionary).slice(0, 3);
}

export function makeVerbQuestion(item: VerbPoolItem, type: VerbType, rnd: () => number, pool: readonly VerbPoolItem[] = []): Question | null {
  if (!verbTypes(item).includes(type)) return null;
  if (item.kind === 'sentence') {
    const s = item.sentence;
    if (type === 'v-fill') {
      const at = gapSlots(s)[0].at;
      const options = gapChoices(s, mergedSlot(s, at), rnd);
      return options.length > 1 ? { type, item, gapAt: at, options } : null;
    }
    const wrongs = wrongVariants(s);
    if (!wrongs.length) return null;
    const v = wrongs[Math.floor(rnd() * wrongs.length)];
    return { type: 'v-error', item, shown: v.segs, wrongAt: v.slot.at, trap: v.trap, note: v.note };
  }
  const c = conjugate(item.verb.dictionary, item.verb.form);
  switch (type) {
    case 'v-form': {
      const wrong = shuffle(wrongForms(item.verb.dictionary, item.verb.form), rnd);
      // prefer different traps
      const byTrap = [...new Map(wrong.map((x) => [x.trap, x])).values()];
      const chosen = [...byTrap, ...wrong.filter((x) => !byTrap.includes(x))].slice(0, 3);
      const q = isQuestionForm(item.verb.form) ? '?' : '';
      return { type, item, options: shuffle([formChoice(c.result + q, true), ...chosen.map((x) => formChoice(x.form + q, false, x.trap))], rnd) };
    }
    case 'v-back':
      return { type, item, options: shuffle([formChoice(item.verb.dictionary, true), ...backDistractors(item, c, pool, rnd).map((d) => formChoice(d, false))], rnd) };
    case 'v-rule': {
      const correct = decisiveRule(c);
      const options: RuleChoice[] = [{ rule: correct, correct: true }, ...ruleDistractors(c, correct).map((r) => ({ rule: r, correct: false, trap: RULE_TRAP[r] ?? RULE_TRAP[correct] }))];
      return { type, item, options: shuffle(options, rnd) };
    }
    case 'v-build':
      return { type, item, tiles: formTiles(c, rnd) };
    default:
      return null;
  }
}

/** The form a learner built from tiles: correct, unusual-but-correct (accepted with a note), or a known trap. */
export function checkVerbBuild(q: Extract<Question, { type: 'v-build' }>, order: Tile[]): AnswerResult {
  const text = render(order.map((t) => t.seg));
  const c = conjugate(q.item.verb.dictionary, q.item.verb.form);
  if (text === c.result) return { correct: true };
  if (acceptedForms(c).includes(text)) return { correct: true, note: verbSk.unusual(c.result) };
  const wrong = wrongForms(q.item.verb.dictionary, q.item.verb.form).find((x) => x.form === text);
  return wrong ? { correct: false, trap: wrong.trap } : { correct: false };
}

export function checkRule(choice: RuleChoice): AnswerResult {
  return choice.correct ? { correct: true } : { correct: false, ...(choice.trap ? { trap: choice.trap } : {}) };
}

/** What the feedback shows as the correct answer. */
export function verbAnswer(item: VerbItem, type: VerbType): string {
  const c = conjugate(item.verb.dictionary, item.verb.form);
  return type === 'v-back' ? item.verb.dictionary : shownForm(c);
}

/** Traps a verb item can test (weighting by weak spots). */
export const verbItemTraps = (item: VerbItem): TrapId[] => [...new Set(wrongForms(item.verb.dictionary, item.verb.form).map((x) => x.trap))];
