// Building a session: topics from the setup, item pool (hand-written + generated), weighted by weak traps.

import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { GRAMMAR_TOPICS } from '../../data/grammar/topics.ts';
import type { ExerciseSetup, GenContext } from './context.ts';
import { generateItems, registerAllowed } from './generators.ts';
import { itemTraps, makeQuestion, supportedTypes } from './questions.ts';
import { makeParticleQuestion, particlePool, particleTypes } from './particles.ts';
import type { AnyExerciseType, ContrastItem, Item, Question, VerbItem, VerbType } from './types.ts';
import { makeVerbQuestion, PRACTICE_SHARE, VERB_LESSON, VERB_SHARE, verbPool, verbTypes, type VerbPoolItem } from './verbs.ts';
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
  const hand = HAND_ITEMS.filter((i) => topics.has(i.topicId) && (ctx.unknownWords || !usesExtraWord(i)) && registerAllowed(i.topicId, i.register, ctx));
  const generated = [...topics].flatMap((t) => generateItems(t, ctx, perTopic));
  return [...hand, ...generated];
}

/** Weight: weak traps (recent mistakes) and items answered wrongly come more often. */
export function itemWeight(item: DrawItem, stats: ExerciseStats): number {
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
/** Share of particle items and of verb items when a lesson session gets both. */
export const EXTRA_SHARE_BOTH = 0.25;

type DrawItem = Item | ContrastItem | VerbItem;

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
 * Mixed-type session.
 * - Drills: with "Častice" and/or "Slovesá" on, only drill items (both on: half and half).
 * - Lesson sessions: items of the selected topics, plus particle items (introduced by then, see particleLesson) and
 *   verb items (from lesson VERB_LESSON on), each at most PARTICLE_SHARE / VERB_SHARE of the session; when both
 *   are added, at most EXTRA_SHARE_BOTH each.
 */
export function buildSession(opts: { setup: ExerciseSetup; ctx: GenContext; stats: ExerciseStats; pool?: Item[] }): Question[] {
  const { setup, ctx, stats } = opts;
  const rnd = ctx.rnd;
  const particles = (count: number, c: GenContext = ctx) =>
    count === 0
      ? []
      : draw({ pool: particlePool(c), types: setup.particleTypes, count, typesOf: particleTypes, make: (i, t) => makeParticleQuestion(i, t, rnd), stats, rnd });
  const verbs = (count: number, c: GenContext, drill: boolean) => {
    if (count === 0 || !setup.verbTypes.length) return [];
    const pool = verbPool(c, { practice: drill });
    const all = [...pool.course, ...pool.practice];
    const make = (i: VerbPoolItem, t: VerbType) => makeVerbQuestion(i, t, rnd, all);
    const course = draw({ pool: pool.course, types: setup.verbTypes, count: count - Math.floor(count * PRACTICE_SHARE), typesOf: verbTypes, make, stats, rnd });
    // practice verbs fill up, but never above their share (course verbs first)
    const practice = draw({ pool: pool.practice, types: setup.verbTypes, count: Math.min(count - course.length, Math.floor(count * PRACTICE_SHARE)), typesOf: verbTypes, make, stats, rnd });
    return shuffle([...course, ...practice], rnd);
  };

  if (setup.particles || setup.verbs) {
    if (!setup.particles) return verbs(setup.length, ctx, true);
    if (!setup.verbs) return particles(setup.length);
    const v = verbs(Math.ceil(setup.length / 2), ctx, true);
    return shuffle([...v, ...particles(setup.length - v.length)], rnd);
  }

  const known = particleLesson(setup);
  const verbCtx = { ...ctx, knownLesson: known };
  const withVerbs = known >= VERB_LESSON && setup.verbTypes.length > 0 && verbPool(verbCtx, { practice: false }).course.length > 0;
  const withParticles = known > 0 && setup.particleTypes.length > 0;
  const both = withVerbs && withParticles;
  const pShare = both ? EXTRA_SHARE_BOTH : PARTICLE_SHARE;
  const vShare = both ? EXTRA_SHARE_BOTH : VERB_SHARE;
  const extraP = withParticles ? particles(Math.floor(setup.length * pShare), { ...ctx, knownLesson: known }) : [];
  const extraV = withVerbs ? verbs(Math.floor(setup.length * vShare), verbCtx, false) : [];
  const main = draw({
    pool: opts.pool ?? itemPool(setup, ctx),
    types: setup.types,
    count: setup.length - extraP.length - extraV.length,
    typesOf: supportedTypes,
    make: (i, t) => makeQuestion(i, t, rnd),
    stats,
    rnd,
  });
  // keep the shares also when there are too few lesson items
  const rest = 1 - (withParticles ? pShare : 0) - (withVerbs ? vShare : 0);
  const cap = (share: number) => Math.floor((main.length * share) / rest + 1e-9);
  const extra = [...extraP.slice(0, cap(pShare)), ...extraV.slice(0, cap(vShare))];
  return extra.length ? shuffle([...main, ...extra], rnd) : main;
}
