// Keeps exercise items within „Prebraté po lekciu“: an item whose words, topic or grammar come later is left out,
// and wrong options that test untaught grammar are removed (a learner cannot be expected to spot them).

import { TRAPS } from '../../data/exercises/traps.ts';
import { mergeNeeds, needsTaught, segNeeds } from '../grammar/needs.ts';
import { isTopicTaught, type Level } from '../level.ts';
import type { ContrastItem, Item, Seg, Sentence, Slot, TrapId, VerbItem } from './types.ts';

type AnyItem = Item | ContrastItem | VerbItem;

/** The Korean sentences an item shows or expects (not its wrong options). */
export function itemSegLists(item: AnyItem): Seg[][] {
  switch (item.kind) {
    case 'sentence':
      return [item.sentence.segs, item.context?.segs ?? []];
    case 'answer':
      return [item.question.segs, item.answer.segs];
    case 'transform':
      return [item.from.segs, item.target.segs];
    case 'contrast':
      return item.pair.map((p) => p.segs);
    case 'verb':
      return [];
  }
}

/** Is a trap about something the learner has covered? (Spelling traps have no topic.) */
export const trapTaught = (trap: TrapId | undefined, level: Level) => !trap || isTopicTaught(TRAPS[trap]?.topicId, level);

/** Wrong options of a sentence that test only taught grammar. */
export function limitSlots(sentence: Sentence, level: Level): Sentence {
  const slots: Slot[] = sentence.slots
    .map((sl) => ({ ...sl, alts: sl.alts.filter((a) => trapTaught(a.trap, level) && needsTaught(segNeeds(a.segs), level)) }))
    .filter((sl) => sl.alts.length > 0);
  return slots.length === sentence.slots.length && slots.every((sl, i) => sl.alts.length === sentence.slots[i].alts.length) ? sentence : { ...sentence, slots };
}

/** The item at the level (wrong options trimmed), or null when its words, topic or grammar are not taught yet. */
export function limitItem<T extends AnyItem>(item: T, level: Level): T | null {
  if (!isTopicTaught(item.topicId, level)) return null;
  if (item.lessonIds.some((l) => l > level.knownLesson)) return null;
  if (item.particle && item.particle.minLesson > level.knownLesson) return null;
  if (!needsTaught(mergeNeeds(itemSegLists(item).map((s) => segNeeds(s))), level)) return null;
  switch (item.kind) {
    case 'sentence':
      return { ...item, sentence: limitSlots(item.sentence, level) };
    case 'answer':
      return { ...item, answer: limitSlots(item.answer, level) };
    case 'transform':
      return { ...item, target: limitSlots(item.target, level) };
    default:
      return item;
  }
}
