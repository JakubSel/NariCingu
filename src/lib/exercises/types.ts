// Data model of the sentence exercises ("Cvičenia").
//
// Every exercise is derived from an item. An item holds a correct sentence split into segments
// (words, particles, endings) plus "slots": positions where a plausible wrong form can be put,
// each wrong form tagged with a trap id. The same item can be asked as several exercise types.

import type { TrapId } from '../../data/exercises/traps.ts';
import type { Distance } from '../grammar/forms.ts';

export type { TrapId };

export const EXERCISE_TYPES = ['judge', 'fill', 'translate', 'distance', 'build', 'error', 'answer', 'transform'] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** 해요체 (polite, -어요) or 합쇼체 (formal, -ㅂ니다). */
export type Register = 'polite' | 'formal';

/** One segment of a sentence – also one tile in "Poskladaj vetu" and one tappable part in "Nájdi chybu". */
export interface Seg {
  t: string;
  /** Written together with the previous segment (particles, endings). */
  join?: boolean;
  /** Word reference for popovers and scope checks: `v:<vocab id>` (course word) or `x:<korean>` (extra word). */
  ref?: string;
}

export type End = '.' | '?' | '';

export interface Sentence {
  segs: Seg[];
  end: End;
  /** Other accepted forms (word orders, 이건 / 이것은, 뭐 / 무엇 …). */
  variants?: Seg[][];
  slots: Slot[];
}

/** A wrong form for a slot. Replaces `len` segments starting at the slot position. */
export interface Alternative {
  segs: Seg[];
  trap: TrapId;
  /** Item-specific explanation shown together with the trap explanation. */
  note?: string;
}

export interface Slot {
  at: number;
  /** Number of replaced segments (default 1). */
  len?: number;
  alts: Alternative[];
}

interface ItemBase {
  /** Stable id (statistics): `h:<topic>:<n>` hand-written, `g:<topic>:<template>:<sentence>` generated. */
  id: string;
  topicId: string;
  /** Course lessons the item needs (topic lesson + lessons of the course words used). */
  lessonIds: number[];
  register: Register;
  /** Slovak explanation of the correct sentence ("Prečo"). */
  why: string;
  noteId?: string;
  source: 'hand' | 'gen';
}

/** Distance scene: who stands where and where the object is. */
export interface Scene {
  distance: Distance;
  /** Korean word of the object (needs a picture). */
  object: string;
}

export interface SentenceItem extends ItemBase {
  kind: 'sentence';
  /** Slovak meaning of the sentence. */
  sk: string;
  sentence: Sentence;
  /** Extra Korean shown above the task (e.g. the answer when the task is to pick the question). */
  context?: { label: string; segs: Seg[]; end: End };
  /** Present for "Blízko alebo ďaleko" items; the slot at `sceneSlot` holds the demonstrative. */
  scene?: Scene;
  sceneSlot?: number;
}

/** Picture cue for "Prečítaj a odpovedz". */
export interface Cue {
  /** Korean word of the pictured thing or place. */
  picture: string;
  /** For possession / existence: does the person have it (✓) or not (✗)? Undefined for location cues. */
  has?: boolean;
}

export interface AnswerItem extends ItemBase {
  kind: 'answer';
  question: { segs: Seg[]; end: End };
  /** Slovak meaning of the question. */
  sk: string;
  cue: Cue;
  answer: Sentence;
}

export type TransformKind = 'to-formal' | 'to-question' | 'to-negative' | 'to-eopda';

export interface TransformItem extends ItemBase {
  kind: 'transform';
  instruction: TransformKind;
  /** The sentence to transform. */
  from: { segs: Seg[]; end: End };
  sk: string;
  target: Sentence;
}

export type Item = SentenceItem | AnswerItem | TransformItem;

/** One option of a multiple-choice exercise. */
export interface Choice {
  segs: Seg[];
  end: End;
  correct: boolean;
  trap?: TrapId;
  note?: string;
}

export interface Tile {
  key: string;
  seg: Seg;
  /** Distractor tiles carry the trap they test. */
  trap?: TrapId;
}

export type Question =
  | { type: 'judge'; item: SentenceItem; shown: Seg[]; isCorrect: boolean; trap?: TrapId; note?: string; wrongAt?: number }
  | { type: 'fill' | 'distance'; item: SentenceItem; gapAt: number; options: Choice[] }
  | { type: 'translate'; item: SentenceItem; options: Choice[] }
  | { type: 'answer'; item: AnswerItem; options: Choice[] }
  | { type: 'transform'; item: TransformItem; options: Choice[] }
  | { type: 'build'; item: SentenceItem; tiles: Tile[] }
  | { type: 'error'; item: SentenceItem; shown: Seg[]; wrongAt: number; trap: TrapId; note?: string };

/** Result of one answered question. */
export interface AnswerResult {
  correct: boolean;
  /** Trap the learner fell into (if known). */
  trap?: TrapId;
  note?: string;
}
