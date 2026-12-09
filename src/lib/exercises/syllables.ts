// "Skladaj zo slabík": building a word, a word with its ending, a short phrase and a whole sentence from tiles,
// step by step. Every task is made from one sentence item, so topics and words follow the setup.
//
// Distractor safety: a distractor tile is kept only when no accepted answer (other word orders, grammatical
// nuance forms, synonyms) can be built with it. Answers are token lists; a tile set "allows" an answer when the
// answer's tokens are a sub-multiset of the tiles.

import { withFullForms } from '../grammar/dropped.ts';
import { PICTURES, SYNONYMS } from '../../data/exercises/lexicon.ts';
import type { TrapId } from '../../data/exercises/traps.ts';
import { breakdown } from '../grammar/breakdown.ts';
import { pronounce } from '../pronunciation/index.ts';
import { compose, decompose, isSyllable } from '../pronunciation/jamo.ts';
import { acceptedForms, conjugate } from '../verbs/conjugate.ts';
import { COURSE, isContentWord, LEXICON, lexByRef, type Lex, type WordScope } from './context.ts';
import { itemNuanceNote, topicSubjectSwaps } from './nuance.ts';
import { acceptedTexts, applyAlt, normalize, render } from './segments.ts';
import type { AnswerResult, End, Question, Seg, SentenceItem, SoundWord, SyllableLevel, SyllableTask, Tile } from './types.ts';
import { SYLLABLE_LEVELS } from './types.ts';
import { shuffle } from '../utils.ts';

// ---------------------------------------------------------------------------
// syllables and tiles

/** Hangul syllables of a text (spaces and punctuation dropped). */
export const syllablesOf = (text: string): string[] => [...text].filter(isSyllable);
const noSpaces = (text: string) => normalize(text).replace(/\s+/g, '');

const count = (tokens: readonly string[]) => {
  const m = new Map<string, number>();
  for (const t of tokens) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
};
/** Can `answer` be built from `tiles` (as a sub-multiset)? */
export function allows(tiles: readonly string[], answer: readonly string[]): boolean {
  const have = count(tiles);
  for (const [t, n] of count(answer)) if ((have.get(t) ?? 0) < n) return false;
  return true;
}

export interface Candidate {
  t: string;
  trap: TrapId;
  note?: string;
  /** Word tiles: written together with the previous tile (particles, endings). */
  join?: boolean;
}

/**
 * Picks up to `max` distractors from `candidates` (in order): a candidate is dropped when it repeats a tile, or
 * when together with the tiles so far it allows an answer that the correct tiles alone do not allow.
 */
export function safeDistractors(correct: readonly string[], answers: readonly (readonly string[])[], candidates: readonly Candidate[], max: number): Candidate[] {
  const chosen: Candidate[] = [];
  const seen = new Set(correct);
  const needsExtra = answers.filter((a) => !allows(correct, a));
  for (const c of candidates) {
    if (chosen.length >= max) break;
    if (!c.t || seen.has(c.t)) continue;
    const tiles = [...correct, ...chosen.map((x) => x.t), c.t];
    if (needsExtra.some((a) => allows(tiles, a))) continue;
    seen.add(c.t);
    chosen.push(c);
  }
  return chosen;
}

const VOWEL_PAIRS: Record<string, string> = { ㅏ: 'ㅓ', ㅓ: 'ㅗ', ㅗ: 'ㅜ', ㅜ: 'ㅡ', ㅡ: 'ㅜ', ㅐ: 'ㅔ', ㅔ: 'ㅐ', ㅑ: 'ㅕ', ㅕ: 'ㅑ', ㅛ: 'ㅠ', ㅠ: 'ㅛ' };
const FINALS_TO_ADD = ['ㄴ', 'ㅇ', 'ㄹ', 'ㄱ', 'ㅁ'];

/** Look-alike syllables: with / without 받침 (사 / 산) and with a similar vowel (사 / 서). */
export function similarSyllables(syl: string, rnd: () => number): Candidate[] {
  const d = decompose(syl);
  if (!d) return [];
  const out: Candidate[] = [];
  const fin = d.fin ? '' : FINALS_TO_ADD[Math.floor(rnd() * FINALS_TO_ADD.length)];
  out.push({ t: compose({ ...d, fin }), trap: 'syllable-batchim' });
  const vow = VOWEL_PAIRS[d.vow];
  if (vow) out.push({ t: compose({ ...d, vow }), trap: 'syllable-vowel' });
  return out;
}

/** Syllables of other selected words (never of the answer's own words). */
function otherWordSyllables(words: WordScope, exclude: ReadonlySet<string>, rnd: () => number): Candidate[] {
  const pool = COURSE.filter((l) => words.has(l.ref) && !exclude.has(l.korean));
  return shuffle(pool, rnd)
    .slice(0, 6)
    .flatMap((l) => syllablesOf(l.korean))
    .map((t) => ({ t, trap: 'syllable-wrong' as const }));
}

/** Words with the same meaning (휴대폰 / 핸드폰) – also correct answers on step 1. */
const synonyms = (l: Lex) => [
  ...new Set([
    ...LEXICON.filter((x) => x.meaning === l.meaning && x.korean !== l.korean).map((x) => x.korean),
    ...SYNONYMS.filter((g) => g.includes(l.korean)).flatMap((g) => g.filter((k) => k !== l.korean)),
  ]),
];

// ---------------------------------------------------------------------------
// what a sentence offers for each step

/** Course words of the sentence written in dictionary form (step 1). */
function wordSpots(item: SentenceItem): { at: number; lex: Lex }[] {
  return item.sentence.segs.flatMap((s, at) => {
    const l = !s.join && s.ref ? lexByRef(s.ref) : undefined;
    return l && !l.extra && isContentWord(l) && s.t === l.korean && syllablesOf(l.korean).length > 0 ? [{ at, lex: l }] : [];
  });
}

interface EndingSpot {
  /** Replaced segments [from, to). */
  from: number;
  to: number;
  /** The two chunks: word / stem and ending. */
  parts: [string, string];
  target: Seg[];
  wrong: Candidate[];
}

const ENDINGS = ['아요', '어요', '해요'];
const sentenceOk = (item: SentenceItem, segs: Seg[]) => acceptedTexts(item.sentence).includes(normalize(render(segs))) || !!itemNuanceNote(item, segs);

/** Word + particle / ending pairs (step 2): 우산 + 이, 학생 + 이에요, 먹 + 어요. */
function endingSpots(item: SentenceItem): EndingSpot[] {
  const segs = item.sentence.segs;
  const out: EndingSpot[] = [];
  segs.forEach((s, at) => {
    const next = segs[at + 1];
    // noun (course word or name) + particle / copula
    if (!s.join && s.t && next?.join && next.t && !s.ref?.startsWith('x:') && !s.t.includes(' ')) {
      const wrong = item.sentence.slots
        .filter((sl) => sl.at === at + 1 && (sl.len ?? 1) === 1)
        .flatMap((sl) => sl.alts)
        .filter((a) => a.segs.length === 1 && a.segs[0].join && a.segs[0].t && a.segs[0].t !== next.t)
        .filter((a) => !sentenceOk(item, applyAlt(segs, { at: at + 1, alts: [] }, a)))
        .map((a): Candidate => ({ t: a.segs[0].t, trap: a.trap, note: a.note, join: true }));
      if (wrong.length) out.push({ from: at, to: at + 2, parts: [s.t, next.t], target: [s, next], wrong });
    }
    // conjugated verb split into stem + ending (먹어요 = 먹 + 어요); contracted forms (가요, 봐요) cannot be split
    const l = s.ref ? lexByRef(s.ref) : undefined;
    if (!s.join && l?.head && !l.extra) {
      let c: ReturnType<typeof conjugate>;
      try {
        c = conjugate(l.head, 'polite');
      } catch {
        return;
      }
      const ending = ENDINGS.find((e) => c.result === s.t && s.t.endsWith(e) && s.t.length > e.length);
      if (!ending) return;
      const stem = s.t.slice(0, -ending.length);
      const ok = new Set(acceptedForms(c));
      const wrong = ENDINGS.filter((e) => e !== ending && !ok.has(stem + e)).map((e): Candidate => ({ t: e, trap: e === '해요' || ending === '해요' ? 'verb-haeyo' : 'ayo-eoyo', join: true }));
      if (wrong.length) out.push({ from: at, to: at + 1, parts: [stem, ending], target: [s], wrong });
    }
  });
  return out;
}

/** The last two phrases of the sentence (step 3): 우산이 있어요, 도서관에 가요. Needs at least 3 tiles. */
function phraseRange(item: SentenceItem): { from: number; to: number } | null {
  const segs = item.sentence.segs;
  const chunks = breakdown(segs);
  if (chunks.length < 2) return null;
  const first = chunks[chunks.length - 2].segs[0];
  const from = segs.indexOf(first);
  const to = segs.length;
  if (from < 0 || segs.slice(from, to).filter((s) => s.t).length < 3) return null;
  // a sentence of two sentences (있어요. … 없어요) is not a short phrase
  if (segs.slice(from, to - 1).some((s) => /[.?!]$/.test(s.t))) return null;
  return { from, to };
}

const tokenCount = (item: SentenceItem) => item.sentence.segs.filter((s) => s.t).length;

/** Steps a sentence item can be asked on. */
export function syllableLevels(item: SentenceItem): SyllableLevel[] {
  const out: SyllableLevel[] = [];
  if (wordSpots(item).length) out.push(1);
  if (endingSpots(item).length) out.push(2);
  if (phraseRange(item)) out.push(3);
  if (tokenCount(item) >= 2) out.push(4);
  if (syllablesOf(render(item.sentence.segs)).length >= 2) out.push(5);
  return out;
}

// ---------------------------------------------------------------------------
// pronunciation vs spelling

/** Words of `text` whose pronunciation is written with other syllables (우산이 → 우사니, 한국말 → 한궁말). */
export function soundWords(text: string): SoundWord[] {
  const out: SoundWord[] = [];
  let from = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const written = syllablesOf(word);
    const p = pronounce(written.join(''));
    const spoken = syllablesOf(p.hangul);
    if (spoken.length === written.length && spoken.some((t, i) => t !== written[i]))
      out.push({ from, written, spoken, text: written.join(''), latin: p.pronunciation, rules: p.rules.filter((r) => r !== 'voicing') });
    from += written.length;
  }
  return out;
}

/** Spoken syllables as distractors (사, 니 for 우산이): the trap "napísané tak, ako to počuť". */
const soundCandidates = (words: readonly SoundWord[], rnd: () => number, max = 2): Candidate[] =>
  shuffle(
    words.flatMap((w) => w.spoken.filter((t, i) => t !== w.written[i]).map((t): Candidate => ({ t, trap: 'syllable-sound' }))),
    rnd,
  ).slice(0, max);

// ---------------------------------------------------------------------------
// tasks

export interface TaskOptions {
  /** Selected words (distractor syllables of other words). */
  words: WordScope;
  rnd: () => number;
}

const tileList = (level: SyllableLevel, correct: Seg[], distractors: Candidate[], rnd: () => number): Tile[] =>
  shuffle(
    [
      ...correct.map((seg, i): Tile => ({ key: `${level}c${i}`, seg })),
      ...distractors.map((d, i): Tile => ({ key: `${level}d${i}`, seg: d.join ? { t: d.t, join: true } : { t: d.t }, trap: d.trap, ...(d.note ? { note: d.note } : {}) })),
    ],
    rnd,
  );

/** Grammatical variants of the sentence with another topic / subject particle (accepted with a note). */
function nuanceForms(item: SentenceItem): { segs: Seg[]; note: string }[] {
  const out: { segs: Seg[]; note: string }[] = [];
  for (const changed of topicSubjectSwaps(item.sentence.segs)) {
    const note = itemNuanceNote(item, changed);
    if (note) out.push({ segs: changed, note });
  }
  return out;
}

const tokens = (segs: readonly Seg[]) => segs.filter((s) => s.t).map((s) => s.t);

function wordTask(item: SentenceItem, o: TaskOptions): SyllableTask | null {
  const spots = wordSpots(item);
  if (!spots.length) return null;
  const longer = spots.filter((s) => syllablesOf(s.lex.korean).length >= 2);
  const selected = (longer.length ? longer : spots).filter((s) => o.words.has(s.lex.ref));
  const pool = selected.length ? selected : longer.length ? longer : spots;
  const { lex } = pool[Math.floor(o.rnd() * pool.length)];
  const correct = syllablesOf(lex.korean);
  const answers = [lex.korean, ...synonyms(lex)].map(syllablesOf);
  const sound = soundWords(lex.korean);
  const candidates = [
    ...soundCandidates(sound, o.rnd),
    ...shuffle(correct.flatMap((s) => similarSyllables(s, o.rnd)), o.rnd),
    ...otherWordSyllables(o.words, new Set([lex.korean]), o.rnd),
  ];
  const distractors = safeDistractors(correct, answers, candidates, Math.min(4, Math.max(2, correct.length + 1)));
  return {
    level: 1,
    sk: lex.meaning,
    ...(PICTURES[lex.korean] ? { picture: lex.korean } : {}),
    target: [{ t: lex.korean, ref: lex.ref }],
    end: '',
    tiles: tileList(1, correct.map((t) => ({ t })), distractors, o.rnd),
    syllables: true,
    spaces: false,
    accepted: [lex.korean, ...synonyms(lex)].map((k) => ({ tiles: syllablesOf(k), text: k })),
    ...(sound.length ? { sound } : {}),
  };
}

function endingTask(item: SentenceItem, o: TaskOptions): SyllableTask | null {
  const spots = endingSpots(item);
  if (!spots.length) return null;
  const spot = spots[Math.floor(o.rnd() * spots.length)];
  const [word, ending] = spot.parts;
  const correct = [word, ending];
  const distractors = safeDistractors(correct, [], shuffle(spot.wrong, o.rnd), 3);
  return {
    level: 2,
    sk: item.sk,
    frame: { segs: item.sentence.segs, from: spot.from, to: spot.to, end: item.sentence.end },
    target: spot.target,
    end: '',
    tiles: tileList(2, [{ t: word }, { t: ending, join: true }], distractors, o.rnd),
    syllables: false,
    spaces: false,
    accepted: [{ tiles: correct, text: word + ending }],
  };
}

/** Single-segment wrong forms inside [from, to) that keep the sentence wrong. */
function slotDistractors(item: SentenceItem, from: number, to: number): Candidate[] {
  const segs = item.sentence.segs;
  return item.sentence.slots
    .filter((sl) => sl.at >= from && sl.at < to && (sl.len ?? 1) === 1)
    .flatMap((sl) => sl.alts.map((a) => ({ sl, a })))
    .filter(({ a }) => a.segs.length === 1 && a.segs[0].t)
    .filter(({ sl, a }) => !sentenceOk(item, applyAlt(segs, sl, a)))
    .map(({ a }): Candidate => ({ t: a.segs[0].t, trap: a.trap, note: a.note, join: !!a.segs[0].join }));
}

/** All accepted forms of the sentence: main form, other word orders, nuance forms (with their note). */
function sentenceForms(item: SentenceItem): { segs: Seg[]; note?: string }[] {
  return [...withFullForms([item.sentence.segs, ...(item.sentence.variants ?? [])]).map((segs) => ({ segs })), ...nuanceForms(item)];
}

/**
 * Accepted answers for the segments from `from` to the end: the same tail of every accepted form whose beginning
 * is the same as in the main form (so other word orders of the tail are accepted too).
 */
function tailAnswers(item: SentenceItem, from: number): { segs: Seg[]; note?: string }[] {
  const segs = item.sentence.segs;
  const head = render(segs.slice(0, from));
  const out: { segs: Seg[]; note?: string }[] = [];
  for (const f of sentenceForms(item)) {
    if (f.segs.length !== segs.length || render(f.segs.slice(0, from)) !== head) continue;
    const tail = f.segs.slice(from);
    if (!out.some((x) => render(x.segs) === render(tail))) out.push({ segs: tail, ...(f.note ? { note: f.note } : {}) });
  }
  return out;
}

function phraseTask(item: SentenceItem, level: 3 | 4, o: TaskOptions): SyllableTask | null {
  const range = level === 3 ? phraseRange(item) : tokenCount(item) >= 2 ? { from: 0, to: item.sentence.segs.length } : null;
  if (!range) return null;
  const segs = item.sentence.segs.slice(range.from, range.to).filter((s) => s.t);
  const answers = tailAnswers(item, range.from);
  const correct = tokens(segs);
  const distractors = safeDistractors(correct, answers.map((a) => tokens(a.segs)), shuffle(slotDistractors(item, range.from, range.to), o.rnd), 3);
  const whole = range.from === 0 && range.to === item.sentence.segs.length;
  return {
    level,
    sk: item.sk,
    ...(whole ? {} : { frame: { segs: item.sentence.segs, from: range.from, to: range.to, end: item.sentence.end } }),
    target: segs,
    end: whole ? item.sentence.end : '',
    tiles: tileList(level, segs, distractors, o.rnd),
    syllables: false,
    spaces: false,
    accepted: answers.map((a) => ({ tiles: tokens(a.segs), text: render(a.segs), ...(a.note ? { note: a.note } : {}) })),
  };
}

function sentenceSyllableTask(item: SentenceItem, o: TaskOptions): SyllableTask | null {
  const s = item.sentence;
  const correct = syllablesOf(render(s.segs));
  if (correct.length < 2) return null;
  const accepted = sentenceForms(item).map((f) => ({ tiles: syllablesOf(render(f.segs)), text: render(f.segs), ...(f.note ? { note: f.note } : {}) }));
  // grammar traps first (에 → 에서, 을 → 를 …), then syllables as they sound (우사니), look-alikes and other words
  const grammar = shuffle(
    slotDistractors(item, 0, s.segs.length).flatMap((c) => syllablesOf(c.t).filter((t) => !correct.includes(t)).map((t) => ({ ...c, t }))),
    o.rnd,
  );
  const sound = soundWords(render(s.segs));
  const look = shuffle(shuffle(correct, o.rnd).slice(0, 3).flatMap((t) => similarSyllables(t, o.rnd)), o.rnd);
  const words = new Set(s.segs.map((x) => x.t));
  const candidates = [...grammar.slice(0, 2), ...soundCandidates(sound, o.rnd), ...grammar.slice(2), ...look, ...otherWordSyllables(o.words, words, o.rnd)];
  const distractors = safeDistractors(correct, accepted.map((a) => a.tiles), candidates, 4);
  return {
    level: 5,
    sk: item.sk,
    target: s.segs,
    end: s.end,
    tiles: tileList(5, correct.map((t) => ({ t })), distractors, o.rnd),
    syllables: true,
    spaces: true,
    accepted,
    ...(sound.length ? { sound } : {}),
  };
}

export function makeSyllableTask(item: SentenceItem, level: SyllableLevel, o: TaskOptions): SyllableTask | null {
  switch (level) {
    case 1:
      return wordTask(item, o);
    case 2:
      return endingTask(item, o);
    case 3:
    case 4:
      return phraseTask(item, level, o);
    case 5:
      return sentenceSyllableTask(item, o);
  }
}

/** Gives a "syllables" question its task for the step: the step itself, else the nearest lower, else higher step. */
export function resolveSyllables(q: Question, level: SyllableLevel, o: TaskOptions): Question {
  if (q.type !== 'syllables' || q.task) return q;
  const order = [level, ...SYLLABLE_LEVELS.filter((l) => l < level).reverse(), ...SYLLABLE_LEVELS.filter((l) => l > level)];
  for (const l of order) {
    const task = makeSyllableTask(q.item, l, o);
    if (task) return { ...q, task };
  }
  return q;
}

// ---------------------------------------------------------------------------
// checking

/** Tile that stands for a space (step 5). */
export const SPACE = ' ';

/** Text of the built answer: syllable tiles are written together, word tiles with spaces (particles joined). */
export function builtText(task: SyllableTask, picked: readonly Tile[]): string {
  if (task.syllables) return picked.map((t) => t.seg.t).join('');
  return render(picked.map((t) => t.seg));
}

/** The answer is the main form with some words written as they sound (우사니 for 우산이). */
function writtenAsSpoken(task: SyllableTask, used: readonly string[]): AnswerResult | undefined {
  const main = task.accepted[0]?.tiles ?? [];
  if (!task.sound?.length || used.length !== main.length) return undefined;
  const hit = new Set<SoundWord>();
  for (let i = 0; i < used.length; i++) {
    if (used[i] === main[i]) continue;
    const w = task.sound.find((x) => i >= x.from && i < x.from + x.written.length);
    if (!w || w.spoken[i - w.from] !== used[i]) return undefined;
    hit.add(w);
  }
  if (!hit.size) return undefined;
  const words = [...hit];
  return { correct: false, trap: 'syllable-sound', sound: words.map((w) => ({ written: w.text, spoken: w.latin })), rules: [...new Set(words.flatMap((w) => w.rules))] };
}

export function checkSyllables(task: SyllableTask, picked: readonly Tile[]): AnswerResult {
  const text = builtText(task, picked);
  const match = task.syllables
    ? task.accepted.find((a) => noSpaces(text) === a.tiles.join(''))
    : task.accepted.find((a) => normalize(text) === normalize(a.text));
  if (match) {
    const res: AnswerResult = { correct: true, ...(match.note ? { note: match.note } : {}) };
    if (task.spaces && normalize(text) !== normalize(match.text)) res.spacing = normalize(match.text);
    return res;
  }
  const used = picked.filter((t) => t.seg.t !== SPACE).map((t) => t.seg.t);
  const sound = task.syllables ? writtenAsSpoken(task, used) : undefined;
  if (sound) return sound;
  const trapTile = picked.find((t) => t.trap);
  if (trapTile) return { correct: false, trap: trapTile.trap, ...(trapTile.note ? { note: trapTile.note } : {}) };
  // a correct beginning of an accepted answer: not a mistake of any kind, just unfinished
  if (task.accepted.some((a) => used.length < a.tiles.length && used.every((t, i) => a.tiles[i] === t))) return { correct: false, incomplete: true };
  const sameTiles = task.accepted.some((a) => allows(a.tiles, used) && allows(used, a.tiles));
  return { correct: false, trap: task.syllables ? (sameTiles ? 'syllable-order' : 'syllable-wrong') : 'word-order' };
}

// ---------------------------------------------------------------------------
// progression

export const STREAK_TO_ADVANCE = 3;
export const LAST_LEVEL: SyllableLevel = 5;

export interface StepState {
  level: SyllableLevel;
  /** Correct answers in a row on this step. */
  streak: number;
  /** Three in a row on the last step. */
  done: boolean;
}

export const startState = (level: SyllableLevel): StepState => ({ level, streak: 0, done: false });

/** Three correct in a row → next step; a mistake keeps the step and starts the count again (never drops). */
export function advance(s: StepState, correct: boolean): StepState {
  if (!correct) return { ...s, streak: 0 };
  const streak = s.streak + 1;
  if (streak < STREAK_TO_ADVANCE) return { ...s, streak };
  if (s.level === LAST_LEVEL) return { level: LAST_LEVEL, streak, done: true };
  return { level: (s.level + 1) as SyllableLevel, streak: 0, done: false };
}

/** Correct target of a task as one text (feedback). */
export const taskText = (task: SyllableTask, end: End = task.end) => render(task.target, end);
