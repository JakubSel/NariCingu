// Building a session: items of the selected topics (hand-written + generated, normal + particle + verb items)
// that fit the selected words, drawn evenly over the topics and weighted by weak traps.

import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { categoryOf } from './words.ts';
import { lexByRef, isContentWord, type ExerciseSetup, type GenContext, type WordCategory } from './context.ts';
import { generateItems, registerAllowed, templateNeeds, TOPIC_TEMPLATES } from './generators.ts';
import { itemTraps, makeQuestion, supportedTypes } from './questions.ts';
import { HAND_PARTICLE_ITEMS, makeParticleQuestion, particleNeeds, particlePool, particleTypes, PARTICLE_GENERATORS } from './particles.ts';
import { syllableLevels } from './syllables.ts';
import {
  EXERCISE_TYPES,
  PARTICLE_TYPES,
  VERB_TYPES,
  type AnyExerciseType,
  type ContrastItem,
  type ExerciseType,
  type Item,
  type ParticleType,
  type Question,
  type Seg,
  type SyllableLevel,
  type VerbItem,
  type VerbType,
} from './types.ts';
import { makeVerbQuestion, PRACTICE_SHARE, verbPool, verbTypes as verbTypesOf, type VerbPoolItem } from './verbs.ts';
import { shuffle } from '../utils.ts';
import { withoutNuanceTraps } from './nuance.ts';
import { layoutsFor, pictureTypeTaught, PICTURE_TOPIC, taughtPictureQuestion } from '../pictures/questions.ts';
import { limitItem } from './level-filter.ts';
import { FULL_LEVEL, type Level } from '../level.ts';
import { PICTURE_TYPES, type PictureType } from '../pictures/types.ts';

export interface ExerciseStats {
  /** Mistakes per trap id; `topics` counts the topics the mistakes happened in. */
  traps: Record<string, { n: number; at: number; topics?: Record<string, number> }>;
  /** Answers per item id. */
  items: Record<string, { c: number; t: number }>;
}

export type DrawItem = Item | ContrastItem | VerbItem;

/** Where an item comes from: its exercise types depend on it. `practice` = practice-only verbs, `picture` = Čo je na obrázku. */
export type Origin = 'main' | 'particle' | 'verb' | 'practice' | 'picture';

export interface PoolEntry {
  item: DrawItem;
  origin: Origin;
  /** Picture entries carry their ready question (made on a random placement). */
  question?: Question;
}

/** Topics that have picture questions. */
export const PICTURE_POOL_TOPICS = new Set(Object.values(PICTURE_TOPIC));

/** One picture question per (picture, type) of the selected topics; only types whose grammar is taught. */
export function picturePool(topics: ReadonlySet<string>, rnd: () => number, level: Level = FULL_LEVEL): PoolEntry[] {
  const out: PoolEntry[] = [];
  for (const type of PICTURE_TYPES as readonly PictureType[]) {
    if (!topics.has(PICTURE_TOPIC[type]) || !pictureTypeTaught(type, level)) continue;
    for (const layout of layoutsFor(type)) {
      const q = taughtPictureQuestion(type, layout, rnd, level);
      if (q) out.push({ item: q.item, origin: 'picture', question: q });
    }
  }
  return out;
}

/** Topics whose items are made by the verb pool. */
export const VERB_POOL_TOPICS = new Set(['present-ayo-eoyo', 'verbs-formal']);
/** Topics with particle items (hand-written or generated). */
export const PARTICLE_POOL_TOPICS = new Set([...HAND_PARTICLE_ITEMS.map((i) => i.topicId), ...Object.values(PARTICLE_GENERATORS).map((g) => g.topicId)]);

/** All segment lists of an item (sentence, context, question, sentence pair). */
function segListsOf(item: DrawItem): Seg[][] {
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
      return [[{ t: item.verb.dictionary, ref: item.ref }]];
  }
}

/**
 * Does a hand-written item fit the word choice? All its content words (course words with a tag, verbs) must be
 * selected; function words (저, 사람, 어디 …) never block. Extra words only with "Neznáme slová".
 */
export function fitsWords(item: DrawItem, ctx: Pick<GenContext, 'words' | 'unknownWords'>): boolean {
  for (const segs of segListsOf(item))
    for (const s of segs) {
      const l = s.ref ? lexByRef(s.ref) : undefined;
      if (!l) continue;
      if (l.extra) {
        if (!ctx.unknownWords && !l.taught) return false;
      } else if (isContentWord(l) && !ctx.words.has(l.ref)) return false;
    }
  return true;
}

/**
 * All items of the given topics. Generated items use only the selected words (the Picker draws from them);
 * hand-written items are kept only when they fit the words (fitsWords).
 */
export function topicPool(topics: readonly string[], ctx: GenContext, perTopic = 14): PoolEntry[] {
  const set = new Set(topics);
  const out: PoolEntry[] = [];
  const hand = (i: DrawItem) => i.source !== 'hand' || fitsWords(i, ctx);

  for (const i of HAND_ITEMS) if (set.has(i.topicId) && hand(i) && registerAllowed(i.topicId, i.register, ctx)) out.push({ item: i, origin: 'main' });
  for (const t of set) if (TOPIC_TEMPLATES[t]) for (const i of generateItems(t, ctx, perTopic)) out.push({ item: i, origin: 'main' });

  if ([...set].some((t) => PARTICLE_POOL_TOPICS.has(t)))
    for (const i of particlePool(ctx)) if (set.has(i.topicId) && hand(i)) out.push({ item: i, origin: 'particle' });

  if ([...set].some((t) => PICTURE_POOL_TOPICS.has(t))) out.push(...picturePool(set, ctx.rnd, ctx.level));

  if ([...set].some((t) => VERB_POOL_TOPICS.has(t))) {
    const pool = verbPool(ctx, { practice: true });
    for (const i of pool.course) if (set.has(i.topicId)) out.push({ item: i, origin: 'verb' });
    for (const i of pool.practice) if (set.has(i.topicId)) out.push({ item: i, origin: 'practice' });
  }
  // without a context that decides it, 은/는 ↔ 이/가 is a nuance, never a mistake (nuance.ts)
  const plain = out.map((e) => (e.item.kind === 'sentence' && e.origin !== 'picture' ? { ...e, item: withoutNuanceTraps(e.item) } : e));
  // „Prebraté po lekciu“: only items whose words and grammar are taught; untaught wrong options are dropped
  return plain.flatMap((e) => {
    if (e.origin === 'picture') return [e];
    const item = limitItem(e.item, ctx.level);
    return item ? [{ ...e, item }] : [];
  });
}

/** Selected topics that get no item from the selected words. */
export function missingTopics(topics: readonly string[], ctx: GenContext): string[] {
  const pool = topicPool(topics, ctx, 4);
  const covered = new Set(pool.map((e) => e.item.topicId));
  return topics.filter((t) => !covered.has(t));
}

/**
 * Word groups a topic needs: declared by its first generator (generators.ts, particles.ts); for topics with
 * hand-written items only, the groups of the item that needs the fewest.
 */
export function topicNeeds(topicId: string): WordCategory[] {
  const declared = templateNeeds(topicId) ?? particleNeeds(topicId) ?? (VERB_POOL_TOPICS.has(topicId) ? (['verbs'] as WordCategory[]) : undefined);
  if (declared) return declared;
  const hand = [...HAND_ITEMS, ...HAND_PARTICLE_ITEMS].filter((i) => i.topicId === topicId);
  const groups = hand.map((i) => [
    ...new Set(
      segListsOf(i)
        .flat()
        .map((s) => (s.ref ? lexByRef(s.ref) : undefined))
        .filter((l) => !!l && isContentWord(l))
        .map((l) => categoryOf(l!)),
    ),
  ]);
  groups.sort((a, b) => a.length - b.length);
  return groups[0] ?? [];
}

/** Exercise types of a pool entry allowed by the setup. */
export function entryTypes(e: PoolEntry, setup: Pick<ExerciseSetup, 'types' | 'particleTypes' | 'verbTypes' | 'pictureTypes'>): AnyExerciseType[] {
  if (e.origin === 'picture') return e.question && setup.pictureTypes.includes(e.question.type as PictureType) ? [e.question.type] : [];
  const syllables: AnyExerciseType[] = setup.types.includes('syllables') && e.item.kind === 'sentence' && syllableLevels(e.item).length ? ['syllables'] : [];
  const item = e.item;
  if (e.origin === 'main') {
    if (item.kind === 'contrast' || item.kind === 'verb') return syllables;
    return [...supportedTypes(item).filter((t) => setup.types.includes(t)), ...syllables];
  }
  if (e.origin === 'particle') {
    if (item.kind !== 'sentence' && item.kind !== 'contrast') return [];
    return [...particleTypes(item).filter((t) => setup.particleTypes.includes(t)), ...syllables];
  }
  return [...verbTypesOf(item as VerbPoolItem).filter((t) => setup.verbTypes.includes(t)), ...syllables];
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

const isExerciseType = (t: AnyExerciseType): t is ExerciseType => (EXERCISE_TYPES as readonly string[]).includes(t);
const isParticleType = (t: AnyExerciseType): t is ParticleType => (PARTICLE_TYPES as readonly string[]).includes(t);
const isVerbType = (t: AnyExerciseType): t is VerbType => (VERB_TYPES as readonly string[]).includes(t);
const isVerbOrigin = (e: PoolEntry) => e.origin === 'verb' || e.origin === 'practice';

/** A question of the given type from a pool entry (null when the item cannot make it). */
export function makeEntryQuestion(e: PoolEntry, type: AnyExerciseType, rnd: () => number, verbItems: readonly VerbPoolItem[] = []): Question | null {
  const item = e.item;
  if (e.origin === 'picture') return e.question?.type === type ? e.question : null;
  if (type === 'syllables') return item.kind === 'sentence' ? { type, item } : null;
  if (isVerbOrigin(e) && isVerbType(type)) return makeVerbQuestion(item as VerbPoolItem, type, rnd, verbItems);
  if (e.origin === 'particle' && isParticleType(type) && (item.kind === 'sentence' || item.kind === 'contrast')) return makeParticleQuestion(item, type, rnd);
  if (isExerciseType(type) && item.kind !== 'contrast' && item.kind !== 'verb') return makeQuestion(item, type, rnd);
  return null;
}

/**
 * Draws up to `count` questions: topics rotate (shuffled cycles, so every selected topic gets a fair share),
 * within a topic the least used exercise type comes first (ties: the type fewer topics offer), items never repeat
 * and are weighted by weak traps.
 * Practice-only verbs stay at most PRACTICE_SHARE of the verb items.
 */
export function drawQuestions(opts: { pool: PoolEntry[]; setup: Pick<ExerciseSetup, 'types' | 'particleTypes' | 'verbTypes' | 'pictureTypes'>; count: number; stats: ExerciseStats; rnd: () => number }): Question[] {
  const { count, stats, rnd } = opts;
  const types = new Map<PoolEntry, AnyExerciseType[]>();
  const byTopic = new Map<string, PoolEntry[]>();
  for (const e of opts.pool) {
    const t = entryTypes(e, opts.setup);
    if (!t.length) continue;
    types.set(e, t);
    byTopic.set(e.item.topicId, [...(byTopic.get(e.item.topicId) ?? []), e]);
  }
  const verbItems = opts.pool.filter(isVerbOrigin).map((e) => e.item as VerbPoolItem);
  // how many topics offer each type: rare types (Blízko alebo ďaleko, Čo sa zmení?) win ties
  const offeredBy = new Map<AnyExerciseType, number>();
  for (const list of byTopic.values()) for (const t of new Set(list.flatMap((e) => types.get(e)!))) offeredBy.set(t, (offeredBy.get(t) ?? 0) + 1);
  const used = new Set<string>();
  const typeUse = new Map<AnyExerciseType, number>();
  let verbCount = 0;
  let practiceCount = 0;
  const out: Question[] = [];
  let order: string[] = [];

  const candidatesOf = (topic: string) =>
    (byTopic.get(topic) ?? []).filter(
      (e) => !used.has(e.item.id) && types.get(e)!.length > 0 && (e.origin !== 'practice' || practiceCount + 1 <= PRACTICE_SHARE * (verbCount + 1) + 1e-9),
    );

  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const open = [...byTopic.keys()].filter((t) => candidatesOf(t).length > 0);
    if (!open.length) break;
    if (!order.length) order = shuffle(open, rnd);
    const topic = order.shift()!;
    const candidates = candidatesOf(topic);
    if (!candidates.length) continue;
    const available = [...new Set(candidates.flatMap((e) => types.get(e)!))];
    const least = Math.min(...available.map((t) => typeUse.get(t) ?? 0));
    const unused = available.filter((t) => (typeUse.get(t) ?? 0) === least);
    const rarest = Math.min(...unused.map((t) => offeredBy.get(t) ?? 0));
    const typeChoices = unused.filter((t) => (offeredBy.get(t) ?? 0) === rarest);
    const type = typeChoices[Math.floor(rnd() * typeChoices.length)];
    const entry = weightedPick(
      candidates.filter((e) => types.get(e)!.includes(type)),
      (e) => itemWeight(e.item, stats),
      rnd,
    );
    if (!entry) continue;
    const q = makeEntryQuestion(entry, type, rnd, verbItems);
    if (!q) {
      types.set(entry, types.get(entry)!.filter((t) => t !== type));
      continue;
    }
    used.add(entry.item.id);
    typeUse.set(type, (typeUse.get(type) ?? 0) + 1);
    if (isVerbOrigin(entry)) verbCount++;
    if (entry.origin === 'practice') practiceCount++;
    out.push(q);
  }
  return out;
}

/** A mixed session of `setup.length` questions from the selected topics and words. */
export function buildSession(opts: { setup: ExerciseSetup; ctx: GenContext; stats: ExerciseStats; pool?: PoolEntry[] }): Question[] {
  const { setup, ctx, stats } = opts;
  return drawQuestions({ pool: opts.pool ?? topicPool(setup.topics, ctx), setup, count: setup.length, stats, rnd: ctx.rnd });
}

/**
 * "Skladanie krok za krokom": questions are made one by one for the current step. Topics rotate; items repeat
 * only when all items for the step were used.
 */
export function stepSource(opts: { pool: PoolEntry[]; stats: ExerciseStats; rnd: () => number }) {
  const { stats, rnd } = opts;
  const entries = opts.pool.flatMap((e) => (e.origin !== 'picture' && e.item.kind === 'sentence' && syllableLevels(e.item).length > 0 ? [{ ...e, levels: syllableLevels(e.item) }] : []));
  const used = new Set<string>();
  let order: string[] = [];
  return {
    size: entries.length,
    next(level: SyllableLevel): Question | null {
      const fits = (e: (typeof entries)[number]) => e.levels.includes(level);
      let pool = entries.filter(fits);
      if (!pool.length) pool = entries;
      if (!pool.length) return null;
      if (pool.every((e) => used.has(e.item.id))) for (const e of pool) used.delete(e.item.id);
      const open = [...new Set(pool.filter((e) => !used.has(e.item.id)).map((e) => e.item.topicId))];
      order = order.filter((t) => open.includes(t));
      if (!order.length) order = shuffle(open, rnd);
      const topic = order.shift()!;
      const entry = weightedPick(
        pool.filter((e) => e.item.topicId === topic && !used.has(e.item.id)),
        (e) => itemWeight(e.item, stats),
        rnd,
      )!;
      used.add(entry.item.id);
      return makeEntryQuestion(entry, 'syllables', rnd);
    },
  };
}
