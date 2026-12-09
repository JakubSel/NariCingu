// One playthrough of a scene: casting, optional jokes, variables, the picture, resolved turns,
// answer options / tiles, checking and the sympathy meter. Pure – the UI keeps the state and records
// statistics.

import { CHARACTERS, castScene, type Cast, type CharacterId } from '../../data/scenes/characters.ts';
import { LAYOUTS } from '../../data/pictures/layouts.ts';
import { TRAPS } from '../../data/exercises/traps.ts';
import { wrongVariants } from '../exercises/questions.ts';
import { normalize, render } from '../exercises/segments.ts';
import { COMPREHENSION, type AnswerResult, type Choice, type End, type Seg, type Tile, type TrapId } from '../exercises/types.ts';
import { isInPicture, placeItems } from '../pictures/place.ts';
import { miniSceneFor } from '../pictures/mini.ts';
import { PICTURE_TOPIC, pictureQuestionFor } from '../pictures/questions.ts';
import type { PictureQuestion, Placement } from '../pictures/types.ts';
import { seeded, shuffle } from '../utils.ts';
import { fillKo, fillSk, type FillContext } from './fill.ts';
import { FULL_LEVEL, type Level } from '../level.ts';
import { withFullForms } from '../grammar/dropped.ts';
import { formalGloss, lessonsAfter, limitAsk, MIN_SCENE_ASKS, sceneExchanges, turnTaught } from './level.ts';
import type { AboutMe } from './store.ts';
import type { AskTurn, Condition, PicTurn, Prop, RAsk, RLine, RoleRef, RTurn, RWrong, SceneDef, VarOption } from './types.ts';

export const START_HEARTS = 2;
export const MAX_HEARTS = 5;

export interface Playthrough {
  scene: SceneDef;
  about: AboutMe;
  cast: Cast;
  /** Roles of the scene in order (partner resolved). */
  roles: CharacterId[];
  /** Optional jokes included in this playthrough. */
  jokes: string[];
  vars: Record<string, VarOption>;
  placement?: Placement;
  turns: RTurn[];
}

export interface StartOptions {
  about: AboutMe;
  /** TWICE setting: TWICE members play the roles of scenes A–G. */
  twice: boolean;
  rnd: () => number;
  /** Tests: include every joke or none (default: each with probability ½). */
  jokes?: 'all' | 'none';
  /** „Prebraté po lekciu“: exchanges with untaught grammar are left out (default: everything). */
  level?: Level;
}

const resolveRole = (r: RoleRef | string, about: AboutMe): CharacterId => (r === 'partner' ? (about.partner === 'm' ? 'partner-m' : 'partner-f') : (r as CharacterId));

/** Joke ids of a scene in order. */
export const sceneJokes = (scene: SceneDef) => [...new Set(scene.turns.flatMap((t) => (t.joke ? [t.joke] : [])))];

/** Random values of the scene variables; variables sharing a pool differ, personal data is never repeated. */
function pickVars(scene: SceneDef, about: AboutMe, rnd: () => number): Record<string, VarOption> {
  const used = new Map<readonly VarOption[], Set<string>>();
  const personal = new Set([about.name, about.country, about.job, about.city]);
  const out: Record<string, VarOption> = {};
  for (const [name, pool] of Object.entries(scene.vars ?? {})) {
    const taken = used.get(pool) ?? new Set<string>();
    const free = pool.filter((v) => !taken.has(v.ko) && !personal.has(v.ko));
    const v = free[Math.floor(rnd() * free.length)];
    if (!v) throw new Error(`Scene ${scene.id}: no value left for {${name}}`);
    taken.add(v.ko);
    used.set(pool, taken);
    out[name] = v;
  }
  return out;
}

type Static = { jokes: Set<string>; cast: Cast; placement?: Placement; about: AboutMe; vars: Record<string, VarOption>; coins: Record<string, boolean> };

/** Conditions known when the playthrough starts; flags (set by answers) stay for later. */
function splitConditions(when: Condition[] = [], who: CharacterId, s: Static): { ok: boolean; runtime: Condition[] } {
  const runtime: Condition[] = [];
  for (const c of when) {
    const neg = c.startsWith('!');
    const body = neg ? c.slice(1) : c;
    let v: boolean | null = null;
    if (body === 'twice') v = !!s.cast[who]?.twice;
    else if (body.startsWith('joke:')) v = s.jokes.has(body.slice(5));
    else if (body.startsWith('pic:')) v = !!s.placement && isInPicture(s.placement, body.slice(4));
    else if (body.startsWith('job:')) v = s.about.job === body.slice(4);
    else if (body === 'samecountry') v = s.cast[who]?.country === s.about.country;
    else if (body.startsWith('var:')) {
      const [, name, value] = body.split(':');
      v = s.vars[name]?.ko === value;
    } else if (body.startsWith('coin:')) v = s.coins[body.slice(5)];
    if (v === null) runtime.push(c);
    else if (v === neg) return { ok: false, runtime };
  }
  return { ok: true, runtime };
}

function picQuestion(t: PicTurn, p: Placement, rnd: () => number): PictureQuestion | null {
  for (let i = 0; i < 6; i++) {
    const q = pictureQuestionFor(t.type, p, rnd, t.target);
    if (q) return q;
  }
  return null;
}

/** A placement in which every picture turn can be asked. */
function placementFor(scene: SceneDef, rnd: () => number, ok: (p: Placement) => boolean): Placement | undefined {
  const pic = scene.picture;
  if (!pic) return undefined;
  let last: Placement | undefined;
  for (let i = 0; i < 80; i++) {
    last = placeItems(LAYOUTS[pic.layout], rnd, { require: pic.require, exclude: pic.exclude });
    if (ok(last)) return last;
  }
  throw new Error(`Scene ${scene.id}: no placement fits the picture turns`);
}

function resolveAsk(t: AskTurn, key: string, who: CharacterId, ctx: FillContext, when: Condition[], register: RAsk['register']): RAsk {
  const ko = (s: string) => fillKo(s, ctx);
  return {
    kind: 'ask',
    key,
    id: t.id,
    who,
    task: fillSk(t.task, ctx),
    hint: t.hint ? fillKo(t.hint, ctx).segs : [],
    topics: t.topics,
    answers: t.answers.map((a) => {
      const main = ko(a.ko);
      return {
        segs: main.segs,
        end: main.end,
        variants: (a.variants ?? []).map((v) => ko(v).segs),
        noted: (a.noted ?? []).map((n) => ({ segs: ko(n.ko).segs, note: fillSk(n.note, ctx) })),
        sk: fillSk(a.sk, ctx),
        ...(a.intent ? { intent: fillSk(a.intent, ctx) } : {}),
        ...(a.set ? { set: a.set } : {}),
        ...(a.note ? { note: fillSk(a.note, ctx) } : {}),
      };
    }),
    wrong: t.wrong.map((x) => {
      const f = ko(x.ko);
      return {
        segs: f.segs,
        end: f.end,
        ...(x.sk ? { sk: fillSk(x.sk, ctx) } : {}),
        ...(x.trap ? { trap: x.trap } : {}),
        ...(x.misread ? { misread: true as const } : {}),
        ...(x.note ? { note: fillSk(x.note, ctx) } : {}),
        ...(x.for !== undefined ? { for: x.for } : {}),
      };
    }),
    register: t.register ?? register,
    when,
  };
}

function resolvePic(t: PicTurn, key: string, who: CharacterId, q: PictureQuestion, ctx: FillContext, when: Condition[]): [RLine, RAsk] {
  const s = q.item.sentence;
  const scene = miniSceneFor(q);
  const line: RLine = { kind: 'line', key: `${key}-q`, who, segs: q.prompt.segs, end: q.prompt.end, sk: q.promptSk, prop: { kind: 'picture', scene }, when };
  const ask: RAsk = {
    kind: 'ask',
    key,
    id: t.id,
    who,
    task: fillSk(t.task, ctx),
    hint: [],
    topics: [PICTURE_TOPIC[t.type]],
    answers: [{ segs: s.segs, end: s.end, variants: s.variants ?? [], noted: [], sk: q.item.sk }],
    wrong: wrongVariants(s).map((v) => ({ segs: v.segs, end: s.end, trap: v.trap, ...(v.alt.sk ? { sk: v.alt.sk } : {}), ...(v.note ? { note: v.note } : {}) })),
    register: q.item.register,
    highlight: q.highlight,
    scene,
    why: q.item.why,
    when,
  };
  return [line, ask];
}

/** A line with a formal verb form gets its gloss. */
function glossed(line: RLine): RLine {
  const gloss = formalGloss(line);
  return gloss ? { ...line, note: line.note ? `${gloss} ${line.note}` : gloss } : line;
}

/** Props may name a variable ({f3}, {far}). */
function resolveProp(prop: Prop, ctx: FillContext): Prop {
  if (prop.kind === 'people') return { ...prop, far: fillKo(prop.far, ctx).segs[0].t };
  if (prop.kind === 'thing') return { ...prop, word: fillKo(prop.word, ctx).segs[0].t };
  return prop;
}

export function startScene(scene: SceneDef, opts: StartOptions): Playthrough {
  const { about, rnd } = opts;
  const roles = scene.roles.map((r) => resolveRole(r, about));
  const cast = castScene(roles, opts.twice, rnd);
  const jokeIds = sceneJokes(scene);
  const jokes = new Set(jokeIds.filter(() => (opts.jokes === 'all' ? true : opts.jokes === 'none' ? false : rnd() < 0.5)));
  const vars = pickVars(scene, about, rnd);
  const role = (name: string) => resolveRole(name, about);
  const ctxFor = (speaker: CharacterId): FillContext => ({ about, cast, speaker, role, vars });

  const coinNames = [...new Set(scene.turns.flatMap((t) => (t.when ?? []).filter((c) => c.replace(/^!/, '').startsWith('coin:')).map((c) => c.replace(/^!?coin:/, ''))))];
  const coins = Object.fromEntries(coinNames.map((c) => [c, rnd() < 0.5]));
  const active = (p?: Placement) =>
    scene.turns.map((t) => {
      const who = resolveRole(t.who, about);
      const c = splitConditions(t.when, who, { jokes, cast, placement: p, about, vars, coins });
      // turns of a joke happen only when the joke is part of the playthrough
      return { t, who, ...c, ok: c.ok && (!t.joke || jokes.has(t.joke)) };
    });
  const picOk = (p: Placement) => active(p).every(({ t, ok }) => !ok || t.kind !== 'pic' || !!picQuestion(t, p, rnd));
  const placement = placementFor(scene, rnd, picOk);

  const level = opts.level ?? FULL_LEVEL;
  const byTurn: RTurn[][] = scene.turns.map(() => []);
  const taught: boolean[] = scene.turns.map(() => true);
  active(placement).forEach(({ t, who, ok, runtime }, i) => {
    if (!ok) return;
    const key = `${scene.id}-${i}`;
    const ctx = ctxFor(who);
    const turns = byTurn[i];
    if (t.kind === 'line') {
      const f = fillKo(t.ko, ctx);
      turns.push({
        kind: 'line',
        key,
        who,
        segs: f.segs,
        end: f.end,
        sk: fillSk(t.sk, ctx),
        when: runtime,
        ...(t.mood ? { mood: t.mood } : {}),
        ...(t.reply ? { reply: true } : {}),
        ...(t.prop ? { prop: resolveProp(t.prop, ctx) } : {}),
        ...(t.note ? { note: fillSk(t.note, ctx) } : {}),
      });
    } else if (t.kind === 'ask') {
      turns.push(resolveAsk(t, key, who, ctx, runtime, scene.register));
    } else {
      const q = picQuestion(t, placement!, rnd);
      if (q) turns.push(...resolvePic(t, key, who, q, ctx, runtime));
    }
    taught[i] = turns.every((r) => turnTaught(r, level, t.kind === 'pic' ? t.type : undefined));
  });
  // an exchange with untaught grammar is left out as a whole
  const turns: RTurn[] = sceneExchanges(scene.turns)
    .filter((ex) => ex.every((i) => taught[i]))
    .flatMap((ex) => ex.flatMap((i) => byTurn[i]))
    .map((r) => (r.kind === 'ask' ? limitAsk(r, level) : glossed(r)));
  return { scene, about, cast, roles, jokes: [...jokes], vars, placement, turns };
}

/** Does the turn happen with the flags set so far? */
export function isActive(turn: RTurn, flags: readonly string[]): boolean {
  return turn.when.every((c) => (c.startsWith('!') ? !flags.includes(c.slice(1)) : flags.includes(c)));
}

/** Index of the next turn that happens after `from` (turns.length at the end). */
export function nextIndex(play: Playthrough, from: number, flags: readonly string[]): number {
  let i = from + 1;
  while (i < play.turns.length && !isActive(play.turns[i], flags)) i++;
  return i;
}

// ---------------------------------------------------------------------------
// answers

const textOf = (segs: readonly Seg[], end: End = '') => normalize(render(segs, end));

/** Every accepted text of every answer (main form, variants, noted forms). */
function acceptedOf(ask: RAsk): Map<string, { answer: number; note?: string }> {
  const out = new Map<string, { answer: number; note?: string }>();
  ask.answers.forEach((a, i) => {
    for (const v of withFullForms([a.segs, ...a.variants])) if (!out.has(textOf(v))) out.set(textOf(v), { answer: i, ...(a.note ? { note: a.note } : {}) });
    for (const n of a.noted) if (!out.has(textOf(n.segs))) out.set(textOf(n.segs), { answer: i, note: n.note });
  });
  return out;
}

/** Wrong options usable with the answer (any answer when undefined): never an accepted text, one per text. */
function wrongsFor(ask: RAsk, answer?: number) {
  const accepted = acceptedOf(ask);
  const seen = new Set<string>();
  return ask.wrong.filter((x) => {
    const t = textOf(x.segs);
    if ((answer !== undefined && x.for !== undefined && x.for !== answer) || accepted.has(t) || seen.has(t)) return false;
    seen.add(t);
    return true;
  });
}

/** An option of "Vyber odpoveď" with its Slovak meaning (shown with „Zobraziť preklad“). */
export interface AskChoice extends Choice {
  sk: string;
  misread?: true;
}

/** "Vyber odpoveď": exactly one correct option (the chosen answer) and up to three trap options. */
export function askChoices(ask: RAsk, answer: number, rnd: () => number): AskChoice[] {
  const a = ask.answers[answer];
  const wrongs = shuffle(wrongsFor(ask, answer), rnd);
  const byTrap = new Map<TrapId | undefined, (typeof wrongs)[number]>();
  for (const x of wrongs) if (!byTrap.has(x.trap)) byTrap.set(x.trap, x);
  const chosen = [...byTrap.values(), ...wrongs.filter((x) => byTrap.get(x.trap) !== x)].slice(0, 3);
  const wrong = (x: RWrong): AskChoice => ({
    segs: x.segs,
    end: a.end,
    correct: false,
    sk: x.sk ?? a.sk,
    ...(x.trap ? { trap: x.trap } : {}),
    ...(x.misread ? { misread: true as const } : {}),
    ...(x.note ? { note: x.note } : {}),
  });
  return shuffle([{ segs: a.segs, end: a.end, correct: true, sk: a.sk }, ...chosen.map(wrong)], rnd);
}

/** "Poskladaj odpoveď": the tiles of every answer (open turns) plus up to three trap tiles. */
export function askTiles(ask: RAsk, rnd: () => number): Tile[] {
  const count = new Map<string, { seg: Seg; n: number }>();
  for (const a of ask.answers) {
    const here = new Map<string, number>();
    for (const seg of a.segs) if (seg.t) here.set(seg.t, (here.get(seg.t) ?? 0) + 1);
    for (const [t, n] of here) {
      const seg = a.segs.find((x) => x.t === t)!;
      if ((count.get(t)?.n ?? 0) < n) count.set(t, { seg, n });
    }
  }
  const tiles: Tile[] = [...count.values()].flatMap(({ seg, n }) => Array.from({ length: n }, (_, k) => ({ key: `c-${seg.t}-${k}`, seg })));
  const used = new Set(count.keys());
  const extra: Tile[] = [];
  for (const x of shuffle(wrongsFor(ask), rnd)) {
    const novel = x.segs.filter((s) => s.t && !used.has(s.t));
    if (novel.length !== 1 || extra.length >= 3) continue;
    used.add(novel[0].t);
    extra.push({ key: `d-${novel[0].t}`, seg: novel[0], ...(x.trap ? { trap: x.trap } : {}), ...(x.note ? { note: x.note } : {}) });
  }
  return shuffle([...tiles, ...extra], rnd);
}

export interface AskResult extends AnswerResult {
  /** The answer given (open turns: decides the next lines). */
  answer?: number;
  /** The learner misread the situation (believed a joke): counts under „Porozumenie“, not under a grammar trap. */
  misread?: true;
}

export function checkAskChoice(ask: RAsk, choice: AskChoice, answer: number): AskResult {
  if (!choice.correct) return { correct: false, trap: choice.trap, ...(choice.misread ? { misread: true } : {}), ...(choice.note ? { note: choice.note } : {}) };
  const note = ask.answers[answer].note;
  return { correct: true, answer, ...(note ? { note } : {}) };
}

export function checkAskBuild(ask: RAsk, tiles: readonly Tile[]): AskResult {
  const text = textOf(tiles.map((t) => t.seg));
  const hit = acceptedOf(ask).get(text);
  if (hit) return { correct: true, answer: hit.answer, ...(hit.note ? { note: hit.note } : {}) };
  const wrong = ask.wrong.find((x) => textOf(x.segs) === text);
  if (wrong) return { correct: false, ...(wrong.trap ? { trap: wrong.trap } : {}), ...(wrong.misread ? { misread: true } : {}), ...(wrong.note ? { note: wrong.note } : {}) };
  const accepted = [...acceptedOf(ask).keys()];
  if (text && accepted.some((a) => a.startsWith(text))) return { correct: false, incomplete: true };
  const trapTile = tiles.find((t) => t.trap);
  if (trapTile) return { correct: false, trap: trapTile.trap, ...(trapTile.note ? { note: trapTile.note } : {}) };
  // a tile that only a misreading option has (없어요 after "농담이에요"): a comprehension mistake
  const misreadTile = tiles.find((t) => t.key.startsWith('d-') && misreadWords(ask).has(t.seg.t));
  if (misreadTile) return { correct: false, misread: true, ...(misreadTile.note ? { note: misreadTile.note } : {}) };
  return { correct: false, trap: 'word-order' };
}

/** Words of the misreading options that no answer uses. */
function misreadWords(ask: RAsk): Set<string> {
  const used = new Set(ask.answers.flatMap((a) => a.segs.map((s) => s.t)));
  return new Set(ask.wrong.filter((x) => x.misread).flatMap((x) => x.segs.map((s) => s.t).filter((t) => !used.has(t))));
}

// ---------------------------------------------------------------------------
// state

export interface SceneMistake {
  askKey: string;
  task: string;
  trap?: TrapId;
  note?: string;
  /** What was answered (options / tiles). */
  given: { segs: Seg[]; end: End };
  correct: { segs: Seg[]; end: End };
}

export interface PlayState {
  /** Index of the current turn (turns.length = finished). */
  index: number;
  hearts: number;
  /** 1 = first try, 2 = retry. */
  attempt: 1 | 2;
  flags: string[];
  mistakes: SceneMistake[];
}

export function initialState(play: Playthrough): PlayState {
  return { index: nextIndex(play, -1, []), hearts: START_HEARTS, attempt: 1, flags: [], mistakes: [] };
}

export const isFinished = (play: Playthrough, s: PlayState) => s.index >= play.turns.length;

/** Moves past a character line. */
export function advance(play: Playthrough, s: PlayState): PlayState {
  return { ...s, index: nextIndex(play, s.index, s.flags) };
}

export type Outcome = 'correct' | 'retry' | 'reveal';

/**
 * Applies an answer to the current ask: correct on the first try +1 heart (max 5), on the second try
 * +0; a wrong first try gives a retry; a wrong second try reveals the answer and the scene goes on.
 * `answer` = the answer the learner aimed at (open turns in Ľahšie: the chosen intent).
 */
export function applyAnswer(play: Playthrough, s: PlayState, result: AskResult, given: { segs: Seg[]; end: End }, answer = 0): { state: PlayState; outcome: Outcome } {
  const ask = play.turns[s.index] as RAsk;
  if (result.correct) {
    const a = ask.answers[result.answer ?? answer];
    const flags = a.set ? [...s.flags, a.set] : s.flags;
    const hearts = Math.min(MAX_HEARTS, s.hearts + (s.attempt === 1 ? 1 : 0));
    return { state: { ...s, hearts, flags, attempt: 1, index: nextIndex(play, s.index, flags) }, outcome: 'correct' };
  }
  if (result.incomplete) return { state: s, outcome: 'retry' };
  const a = ask.answers[answer] ?? ask.answers[0];
  const mistake: SceneMistake = { askKey: ask.key, task: ask.task, given, correct: { segs: a.segs, end: a.end }, ...(result.trap ? { trap: result.trap } : {}), ...(result.note ? { note: result.note } : {}) };
  const mistakes = [...s.mistakes, mistake];
  if (s.attempt === 1) return { state: { ...s, attempt: 2, mistakes }, outcome: 'retry' };
  const flags = a.set ? [...s.flags, a.set] : s.flags;
  return { state: { ...s, attempt: 1, mistakes, flags, index: nextIndex(play, s.index, flags) }, outcome: 'reveal' };
}

// ---------------------------------------------------------------------------
// reactions and statistics

export interface Reaction {
  segs: Seg[];
  end: End;
  sk: string;
  emoji?: string;
}

const CORRECT_REACTIONS: [string, string][] = [
  ['좋아요!', 'Super!'],
  ['아,_그래요?', 'Aha, naozaj?'],
  ['와!', 'Wau!'],
  ['네, 맞아요!', 'Áno, presne tak!'],
];
const WRONG_REACTIONS: [string, string, string?][] = [
  ['네?', 'Prosím?', '🤔'],
  ['음…', 'Hm…'],
];

/** A short glossed reaction of the character (varied). */
export function reaction(kind: 'correct' | 'wrong', rnd: () => number): Reaction {
  const list = kind === 'correct' ? CORRECT_REACTIONS : WRONG_REACTIONS;
  const [ko, sk, emoji] = list[Math.floor(rnd() * list.length)];
  const f = fillKo(ko);
  return { ...f, sk, ...(emoji ? { emoji } : {}) };
}

export const reactionTexts = () => [...CORRECT_REACTIONS, ...WRONG_REACTIONS].map(([ko]) => ko);

/** Statistics id of an ask turn. */
export const sceneItemId = (sceneId: string, askId: string) => `s:${sceneId}:${askId}`;

/**
 * The topic a mistake counts under: „Porozumenie“ (`COMPREHENSION`) for a misreading, the trap's own topic when the
 * turn practises it, else the main topic.
 */
export function mistakeTopic(ask: RAsk, trap?: TrapId, misread?: boolean): string {
  if (misread) return COMPREHENSION;
  const own = trap ? TRAPS[trap]?.topicId : undefined;
  return own && ask.topics.includes(own) ? own : ask.topics[0];
}

/** Slovak caption of a role (for the list of characters of a scene). */
export const roleSk = (id: CharacterId) => CHARACTERS[id].role;

// ---------------------------------------------------------------------------
// locking

const SAMPLE_ABOUT: AboutMe = { name: '지수', country: '슬로바키아', job: '학생', city: '브라티슬라바', partner: 'f' };
const lockCache = new Map<string, number>();

/** Number of questions a scene asks at the level (without the optional jokes). */
export function sceneAskCount(scene: SceneDef, level: Level): number {
  const key = `${scene.id}:${level.knownLesson}:${level.extraParticles}`;
  let n = lockCache.get(key);
  if (n === undefined) {
    const play = startScene(scene, { about: SAMPLE_ABOUT, twice: false, jokes: 'none', level, rnd: seeded(`lock-${scene.id}`) });
    n = new Set(play.turns.flatMap((t) => (t.kind === 'ask' ? [t.id] : []))).size;
    lockCache.set(key, n);
  }
  return n;
}

/**
 * Is the scene locked at the level? `unlock` = the first lesson with enough questions, 'extra' when only the extra
 * particles switch helps, null when it is open.
 */
export function sceneLock(scene: SceneDef, level: Level): { unlock: number | 'extra' } | null {
  if (sceneAskCount(scene, level) >= MIN_SCENE_ASKS) return null;
  for (const l of lessonsAfter(level.knownLesson)) if (sceneAskCount(scene, { ...level, knownLesson: l }) >= MIN_SCENE_ASKS) return { unlock: l };
  return { unlock: 'extra' };
}

