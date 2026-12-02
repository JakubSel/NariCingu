// Building a session: topics from the setup, item pool (hand-written + generated), weighted by weak traps.

import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { GRAMMAR_TOPICS } from '../../data/grammar/topics.ts';
import type { ExerciseSetup, GenContext } from './context.ts';
import { generateItems } from './generators.ts';
import { itemTraps, makeQuestion, supportedTypes } from './questions.ts';
import type { ExerciseType, Item, Question } from './types.ts';
import { shuffle } from '../utils.ts';

export interface ExerciseStats {
  /** Mistakes per trap id. */
  traps: Record<string, { n: number; at: number }>;
  /** Answers per item id. */
  items: Record<string, { c: number; t: number }>;
}

/** Grammar topics of the selected lessons (+ "Doplnky z hodín" when chosen). */
export function sessionTopics(setup: Pick<ExerciseSetup, 'lessons' | 'supplement'>) {
  return GRAMMAR_TOPICS.filter((t) => (t.lesson === null ? setup.supplement && !t.chapter : setup.lessons.includes(t.lesson)));
}

const usesExtraWord = (item: Item) => {
  const segs = item.kind === 'sentence' ? item.sentence.segs : item.kind === 'answer' ? item.answer.segs : item.target.segs;
  return segs.some((s) => s.ref?.startsWith('x:'));
};

/** All items available for the setup. */
export function itemPool(setup: ExerciseSetup, ctx: GenContext, perTopic = 14): Item[] {
  const topics = new Set(sessionTopics(setup).map((t) => t.id));
  const hand = HAND_ITEMS.filter((i) => topics.has(i.topicId) && (ctx.unknownWords || !usesExtraWord(i)));
  const generated = [...topics].flatMap((t) => generateItems(t, ctx, perTopic));
  return [...hand, ...generated];
}

/** Weight: weak traps (recent mistakes) and items answered wrongly come more often. */
export function itemWeight(item: Item, stats: ExerciseStats): number {
  const trapWeight = itemTraps(item).reduce((sum, t) => sum + Math.min(stats.traps[t]?.n ?? 0, 5), 0);
  const it = stats.items[item.id];
  const misses = it ? it.t - it.c : 0;
  return 1 + trapWeight + 2 * Math.min(misses, 3);
}

function weightedPick<T>(arr: readonly T[], weight: (x: T) => number, rnd: () => number): T | undefined {
  const total = arr.reduce((s, x) => s + weight(x), 0);
  let r = rnd() * total;
  for (const x of arr) {
    r -= weight(x);
    if (r <= 0) return x;
  }
  return arr[arr.length - 1];
}

/**
 * Mixed-type session: types rotate (shuffled) so every chosen type appears, items never repeat,
 * items are drawn with weights from `itemWeight`.
 */
export function buildSession(opts: { setup: ExerciseSetup; ctx: GenContext; stats: ExerciseStats; pool?: Item[] }): Question[] {
  const { setup, ctx, stats } = opts;
  const rnd = ctx.rnd;
  const pool = opts.pool ?? itemPool(setup, ctx);
  const byType = new Map<ExerciseType, Item[]>();
  for (const item of pool)
    for (const t of supportedTypes(item)) if (setup.types.includes(t)) byType.set(t, [...(byType.get(t) ?? []), item]);

  const usedItems = new Set<string>();
  const out: Question[] = [];
  let order: ExerciseType[] = [];
  let guard = 0;
  while (out.length < setup.length && guard++ < setup.length * 20) {
    const available = [...byType.keys()].filter((t) => byType.get(t)!.some((i) => !usedItems.has(i.id)));
    if (!available.length) break;
    if (!order.length) order = shuffle(available, rnd);
    const type = order.shift()!;
    if (!available.includes(type)) continue;
    const candidates = byType.get(type)!.filter((i) => !usedItems.has(i.id));
    const item = weightedPick(candidates, (i) => itemWeight(i, stats), rnd);
    if (!item) continue;
    const q = makeQuestion(item, type, rnd);
    if (!q) {
      byType.set(type, byType.get(type)!.filter((i) => i !== item));
      continue;
    }
    usedItems.add(item.id);
    out.push(q);
  }
  return out;
}
