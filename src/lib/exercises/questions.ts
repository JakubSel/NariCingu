// Deriving concrete exercises (questions) from items, and checking answers.

import { shuffle } from '../utils.ts';
import { itemNuanceNote } from './nuance.ts';
import { acceptedTexts, applyAlt, isAccepted, isSingleSegment, normalize, render, w } from './segments.ts';
import { verbAnswer, verbItemTraps } from './verbs.ts';
import type { Alternative, AnswerResult, BuildQuestion, Choice, ContrastItem, ErrorQuestion, ExerciseType, Item, JudgeQuestion, Meaning, MeaningChoice, Question, Seg, Sentence, SentenceItem, Slot, Tile, TrapId, VerbItem } from './types.ts';

interface WrongVariant {
  segs: Seg[];
  slot: Slot;
  alt: Alternative;
  trap: TrapId;
  note?: string;
}

/** Every one-slot wrong version of a sentence whose text is not an accepted form. */
export function wrongVariants(s: Sentence): WrongVariant[] {
  const accepted = new Set(acceptedTexts(s));
  const seen = new Set<string>();
  const out: WrongVariant[] = [];
  for (const slot of s.slots)
    for (const alt of slot.alts) {
      const segs = applyAlt(s.segs, slot, alt);
      const key = normalize(render(segs, s.end));
      if (accepted.has(key) || seen.has(key)) continue;
      seen.add(key);
      out.push({ segs, slot, alt, trap: alt.trap, note: alt.note });
    }
  return out;
}

/** Wrong versions that differ in exactly one tappable segment. */
const singleSegmentWrongs = (s: Sentence) => wrongVariants(s).filter((v) => isSingleSegment(v.slot, v.alt));

/** Slots usable as a gap: single segment with at least one single-segment wrong form. */
export function gapSlots(s: Sentence): Slot[] {
  return s.slots.filter((sl) => (sl.len ?? 1) === 1 && sl.alts.some((a) => a.segs.length === 1 && a.segs[0].t !== ''));
}

export function supportedTypes(item: Item): ExerciseType[] {
  if (item.kind === 'answer') return wrongVariants(item.answer).length ? ['answer'] : [];
  if (item.kind === 'transform') return wrongVariants(item.target).length ? ['transform'] : [];
  const s = item.sentence;
  const wrongs = wrongVariants(s);
  const types: ExerciseType[] = [];
  if (wrongs.length) types.push('judge', 'translate');
  if (gapSlots(s).length) types.push('fill');
  if (singleSegmentWrongs(s).length) types.push('error');
  if (s.segs.filter((x) => x.t).length >= 2) types.push('build');
  if ((item.meanings?.length ?? 0) >= 2) types.push('meaning');
  if (item.scene && item.sceneSlot !== undefined && s.slots.some((sl) => sl.at === item.sceneSlot)) types.push('distance');
  return types;
}

const pick = <T>(arr: readonly T[], rnd: () => number) => arr[Math.floor(rnd() * arr.length)];

/** Whole-sentence options: the correct sentence + up to `max` - 1 distinct wrong versions. */
export function sentenceChoices(s: Sentence, rnd: () => number, max = 4): Choice[] {
  const wrongs = shuffle(wrongVariants(s), rnd);
  // prefer different traps
  const byTrap = new Map<string, WrongVariant>();
  for (const v of wrongs) if (!byTrap.has(v.trap)) byTrap.set(v.trap, v);
  const chosen = [...byTrap.values(), ...wrongs.filter((v) => byTrap.get(v.trap) !== v)].slice(0, max - 1);
  return shuffle(
    [{ segs: s.segs, end: s.end, correct: true }, ...chosen.map((v): Choice => ({ segs: v.segs, end: s.end, correct: false, trap: v.trap, note: v.note }))],
    rnd,
  );
}

/** Gap options for one slot: the correct segment + its single-segment wrong forms (max 4 in total). */
export function gapChoices(s: Sentence, slot: Slot, rnd: () => number): Choice[] {
  const correct = s.segs[slot.at];
  const seen = new Set([correct.t]);
  const wrong: Choice[] = [];
  for (const a of slot.alts) {
    if (a.segs.length !== 1 || !a.segs[0].t || seen.has(a.segs[0].t)) continue;
    // the gap form must make the sentence wrong
    if (isAccepted(s, render(applyAlt(s.segs, slot, a), s.end))) continue;
    seen.add(a.segs[0].t);
    wrong.push({ segs: a.segs, end: '', correct: false, trap: a.trap, note: a.note });
  }
  return shuffle([{ segs: [correct], end: '', correct: true }, ...shuffle(wrong, rnd).slice(0, 3)], rnd);
}

/** Merge all alternatives of slots at the same position (several slots may target one segment). */
export function mergedSlot(s: Sentence, at: number): Slot {
  return { at, alts: s.slots.filter((sl) => sl.at === at && (sl.len ?? 1) === 1).flatMap((sl) => sl.alts) };
}

export function judgeQuestion(item: SentenceItem, type: JudgeQuestion['type'], rnd: () => number): JudgeQuestion | null {
  const s = item.sentence;
  const wrongs = wrongVariants(s);
  if (!wrongs.length) return null;
  if (rnd() < 0.5) return { type, item, shown: s.segs, isCorrect: true };
  const v = pick(wrongs, rnd);
  return { type, item, shown: v.segs, isCorrect: false, trap: v.trap, note: v.note };
}

export function buildQuestion(item: SentenceItem, type: BuildQuestion['type'], rnd: () => number): BuildQuestion {
  const s = item.sentence;
  const tiles: Tile[] = s.segs.filter((x) => x.t).map((seg, i) => ({ key: `c${i}`, seg }));
  const used = new Set(tiles.map((t) => t.seg.t));
  const groups: Tile[][] = [];
  for (const slot of shuffle(s.slots, rnd))
    for (const a of shuffle(slot.alts, rnd)) {
      // particle items also offer wrong forms made of two tiles (누구 + 가 next to 누가)
      if ((type === 'build' && a.segs.length !== 1) || a.segs.some((x) => !x.t || used.has(x.t))) continue;
      a.segs.forEach((x) => used.add(x.t));
      groups.push(a.segs.map((seg) => ({ key: `d${used.size}-${seg.t}`, seg, trap: a.trap })));
    }
  return { type, item, tiles: shuffle([...tiles, ...shuffle(groups, rnd).slice(0, 3).flat()], rnd) };
}

export function makeQuestion(item: Item, type: ExerciseType, rnd: () => number = Math.random): Question | null {
  if (type === 'answer' && item.kind === 'answer') {
    const options = sentenceChoices(item.answer, rnd);
    return options.length > 1 ? { type, item, options } : null;
  }
  if (type === 'transform' && item.kind === 'transform') {
    const options = sentenceChoices(item.target, rnd);
    return options.length > 1 ? { type, item, options } : null;
  }
  if (item.kind !== 'sentence') return null;
  const s = item.sentence;
  switch (type) {
    case 'judge':
      return judgeQuestion(item, 'judge', rnd);
    case 'fill': {
      const slots = gapSlots(s);
      const slot = slots.length ? pick(slots, rnd) : undefined;
      if (!slot) return null;
      const options = gapChoices(s, mergedSlot(s, slot.at), rnd);
      return options.length > 1 ? { type, item, gapAt: slot.at, options } : null;
    }
    case 'distance': {
      if (!item.scene || item.sceneSlot === undefined) return null;
      const options = gapChoices(s, mergedSlot(s, item.sceneSlot), rnd);
      return options.length > 1 ? { type, item, gapAt: item.sceneSlot, options } : null;
    }
    case 'translate': {
      const options = sentenceChoices(s, rnd);
      return options.length > 1 ? { type, item, options } : null;
    }
    case 'meaning': {
      const options = meaningChoices(item, rnd);
      return options.length > 2 ? { type, item, options } : null;
    }
    case 'error': {
      const wrongs = singleSegmentWrongs(s);
      if (!wrongs.length) return null;
      const v = pick(wrongs, rnd);
      return { type, item, shown: v.segs, wrongAt: v.slot.at, trap: v.trap, note: v.note };
    }
    case 'build':
      return buildQuestion(item, 'build', rnd);
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// checking

export function checkJudge(q: JudgeQuestion, saysCorrect: boolean): AnswerResult {
  const correct = saysCorrect === q.isCorrect;
  return correct ? { correct } : { correct, trap: q.trap, note: q.note };
}

export function checkChoice(choice: Choice): AnswerResult {
  return choice.correct ? { correct: true } : { correct: false, trap: choice.trap, note: choice.note };
}

/** Built sentence: accepted if it matches the item or any accepted variant (word orders etc.), or when only the nuance differs. */
export function checkBuild(q: BuildQuestion, order: Tile[]): AnswerResult {
  const text = render(order.map((t) => t.seg));
  if (isAccepted(q.item.sentence, text)) return { correct: true };
  const note = itemNuanceNote(q.item, order.map((t) => t.seg));
  if (note) return { correct: true, note };
  const trapTile = order.find((t) => t.trap);
  return { correct: false, trap: trapTile?.trap ?? 'word-order' };
}

export function checkError(q: ErrorQuestion, tapped: number): AnswerResult {
  return tapped === q.wrongAt ? { correct: true } : { correct: false, trap: q.trap, note: q.note };
}

export type VerbItemQuestion = Extract<Question, { item: VerbItem }>;
export const isVerbItemQuestion = (q: Question): q is VerbItemQuestion => q.item.kind === 'verb';

/** The correct sentence of a question (shown in the feedback). */
export function correctSentence(q: Question): { segs: Seg[]; end: Sentence['end'] } {
  if (isVerbItemQuestion(q)) return { segs: [w(verbAnswer(q.item, q.type), q.item.ref)], end: '' };
  if (q.type === 'syllables' && q.task) return { segs: q.task.target, end: q.task.end };
  if (q.type === 'answer') return { segs: q.item.answer.segs, end: q.item.answer.end };
  if (q.type === 'transform') return { segs: q.item.target.segs, end: q.item.target.end };
  if (q.type === 'p-contrast') return q.item.pair[0];
  return { segs: q.item.sentence.segs, end: q.item.sentence.end };
}

/** Traps an item can test (for weighting by the learner's weak spots). */
export function itemTraps(item: Item | ContrastItem | VerbItem): TrapId[] {
  if (item.kind === 'contrast') return item.particle?.trapIds ?? [];
  if (item.kind === 'verb') return verbItemTraps(item);
  const s = item.kind === 'answer' ? item.answer : item.kind === 'transform' ? item.target : item.sentence;
  return [...new Set(s.slots.flatMap((sl) => sl.alts.map((a) => a.trap)))];
}

export type { SentenceItem };

/** „Čo znamená veta?“: the right translation and up to three wrong ones, different kinds of difference first. */
export function meaningChoices(item: SentenceItem, rnd: () => number, max = 4): MeaningChoice[] {
  const wrongs = shuffle((item.meanings ?? []).filter((m, i, all) => m.sk !== item.sk && all.findIndex((x) => x.sk === m.sk) === i), rnd);
  const byKind = new Map<string, Meaning>();
  for (const m of wrongs) if (!byKind.has(m.trap ?? m.topicId)) byKind.set(m.trap ?? m.topicId, m);
  const chosen = [...byKind.values(), ...wrongs.filter((m) => byKind.get(m.trap ?? m.topicId) !== m)].slice(0, max - 1);
  return shuffle([{ sk: item.sk, correct: true }, ...chosen.map((m): MeaningChoice => ({ sk: m.sk, correct: false, topicId: m.topicId, ...(m.trap ? { trap: m.trap } : {}), ...(m.note ? { note: m.note } : {}) }))], rnd);
}

export function checkMeaning(c: MeaningChoice): AnswerResult {
  return c.correct ? { correct: true } : { correct: false, ...(c.trap ? { trap: c.trap } : {}), ...(c.topicId ? { topicId: c.topicId } : {}), ...(c.note ? { note: c.note } : {}) };
}
