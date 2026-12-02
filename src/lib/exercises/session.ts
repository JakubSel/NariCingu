// Building a session: topics from the setup, item pool (hand-written + generated), weighted by weak traps.

import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { GRAMMAR_TOPICS } from '../../data/grammar/topics.ts';
import type { ExerciseSetup, GenContext } from './context.ts';
import { generateItems } from './generators.ts';
import { itemTraps, makeQuestion, supportedTypes } from './questions.ts';
import { makeParticleQuestion, particlePool, particleTypes } from './particles.ts';
import type { AnyExerciseType, ContrastItem, Item, Question } from './types.ts';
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
export function itemWeight(item: Item | ContrastItem, stats: ExerciseStats): number {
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

/** Share of particle items in a lesson session. */
export const PARTICLE_SHARE = 0.3;

type DrawItem = Item | ContrastItem;

/** Draws up to `count` questions: types rotate (shuffled), items never repeat and are weighted. */
function draw<T extends AnyExerciseType, I extends DrawItem>(opts: {
  pool: I[];
  types: readonly T[];
  count: number;
  typesOf: (i: I) => T[];
  make: (i: I, t: T) => Question | null;
  stats: ExerciseStats;
  rnd: () => number;
}): Question[] {
  const { pool, types, count, stats, rnd } = opts;
  const byType = new Map<T, I[]>();
  for (const item of pool) for (const t of opts.typesOf(item)) if (types.includes(t)) byType.set(t, [...(byType.get(t) ?? []), item]);

  const usedItems = new Set<string>();
  const out: Question[] = [];
  let order: T[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 20) {
    const available = [...byType.keys()].filter((t) => byType.get(t)!.some((i) => !usedItems.has(i.id)));
    if (!available.length) break;
    if (!order.length) order = shuffle(available, rnd);
    const type = order.shift()!;
    if (!available.includes(type)) continue;
    const candidates = byType.get(type)!.filter((i) => !usedItems.has(i.id));
    const item = weightedPick(candidates, (i) => itemWeight(i, stats), rnd);
    if (!item) continue;
    const q = opts.make(item, type);
    if (!q) {
      byType.set(type, byType.get(type)!.filter((i) => i !== item));
      continue;
    }
    usedItems.add(item.id);
    out.push(q);
  }
  return out;
}

/**
 * Lesson that limits the particles of a session: the latest selected lesson, or for notes-only sessions
 * the latest lesson the notes topics assume. 0 = no particle items.
 */
export function particleLesson(setup: Pick<ExerciseSetup, 'lessons' | 'supplement'>): number {
  if (setup.lessons.length) return Math.max(...setup.lessons);
  return Math.max(0, ...sessionTopics(setup).map((t) => t.knownFrom ?? 0));
}

/**
 * Mixed-type session. With "Častice" on, only particle items. Otherwise items of the selected topics, plus up to
 * PARTICLE_SHARE particle items (limited to the particles introduced by then, see particleLesson).
 */
export function buildSession(opts: { setup: ExerciseSetup; ctx: GenContext; stats: ExerciseStats; pool?: Item[] }): Question[] {
  const { setup, ctx, stats } = opts;
  const rnd = ctx.rnd;
  const particles = (count: number, c: GenContext = ctx) =>
    count === 0
      ? []
      : draw({ pool: particlePool(c), types: setup.particleTypes, count, typesOf: particleTypes, make: (i, t) => makeParticleQuestion(i, t, rnd), stats, rnd });
  if (setup.particles) return particles(setup.length);

  const known = particleLesson(setup);
  const extra = known ? particles(Math.floor(setup.length * PARTICLE_SHARE), { ...ctx, knownLesson: known }) : [];
  const main = draw({
    pool: opts.pool ?? itemPool(setup, ctx),
    types: setup.types,
    count: setup.length - extra.length,
    typesOf: supportedTypes,
    make: (i, t) => makeQuestion(i, t, rnd),
    stats,
    rnd,
  });
  // keep the share also when there are too few lesson items
  const max = Math.floor((main.length * PARTICLE_SHARE) / (1 - PARTICLE_SHARE) + 1e-9);
  return extra.length ? shuffle([...main, ...extra.slice(0, max)], rnd) : main;
}
