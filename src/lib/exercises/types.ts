// Data model of the sentence exercises ("Cvičenia").
//
// Every exercise is derived from an item. An item holds a correct sentence split into segments
// (words, particles, endings) plus "slots": positions where a plausible wrong form can be put,
// each wrong form tagged with a trap id. The same item can be asked as several exercise types.

import type { TrapId } from '../../data/exercises/traps.ts';
import type { NameSet } from '../../data/exercises/names.ts';
import type { Chunk } from '../grammar/breakdown.ts';
import type { Distance } from '../grammar/forms.ts';
import type { VerbForm, VerbRuleId } from '../verbs/conjugate.ts';
import type { RuleId } from '../pronunciation/engine.ts';
import type { PictureQuestion, PictureType } from '../pictures/types.ts';

export type { PictureQuestion, PictureType };

export type { TrapId };

export const EXERCISE_TYPES = ['judge', 'fill', 'translate', 'meaning', 'distance', 'build', 'error', 'answer', 'transform', 'syllables'] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** Particle exercises ("Častice") – same item model, separate type list. */
export const PARTICLE_TYPES = ['p-fill', 'p-situation', 'p-contrast', 'p-roles', 'p-judge', 'p-build'] as const;
export type ParticleType = (typeof PARTICLE_TYPES)[number];

/** Verb exercises ("Slovesá"). v-fill and v-error are sentence items, the others are VerbItems. */
export const VERB_TYPES = ['v-form', 'v-build', 'v-rule', 'v-back', 'v-fill', 'v-error'] as const;
export type VerbType = (typeof VERB_TYPES)[number];
export type AnyExerciseType = ExerciseType | ParticleType | VerbType | PictureType;

/** Steps of "Skladaj zo slabík": word from syllables → word + ending → short phrase → sentence from words → sentence from syllables. */
export const SYLLABLE_LEVELS = [1, 2, 3, 4, 5] as const;
export type SyllableLevel = (typeof SYLLABLE_LEVELS)[number];

export type ParticleRole = 'topic' | 'subject' | 'object';

/** Present on particle items only. */
export interface ParticleData {
  roles: ParticleRole[];
  /** Traps the item can test (derived from its slots). */
  trapIds: TrapId[];
  minLesson: number;
  /** Only with this name set (facts about real people). */
  names?: NameSet;
}

/** 해요체 (polite, -어요) or 합쇼체 (formal, -ㅂ니다). */
export type Register = 'polite' | 'formal';

/** One segment of a sentence – also one tile in "Poskladaj vetu" and one tappable part in "Nájdi chybu". */
export interface Seg {
  t: string;
  /** Written together with the previous segment (particles, endings). */
  join?: boolean;
  /** Word reference for popovers and scope checks: `v:<vocab id>` (course word) or `x:<korean>` (extra word). */
  ref?: string;
  /** A name (of a character) or the learner's own data ("O mne"): never a new word. */
  tag?: 'name' | 'personal';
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
  /** Slovak meaning of the sentence with this alternative, when it says something else (scenes: „Zobraziť preklad“). */
  sk?: string;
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
  particle?: ParticleData;
  /** Verb items: the verb and the form that is practised (feedback shows the conjugation steps). */
  verb?: VerbData;
}

export interface VerbData {
  /** Dictionary form of the conjugated head (마시다). */
  dictionary: string;
  form: VerbForm;
  /** Practice-only verb from the handout (not course vocabulary). */
  practice: boolean;
}

/** A verb on its own (Vytvor tvar, Poskladaj tvar, Ktoré pravidlo?, Späť na slovník). */
export interface VerbItem extends ItemBase {
  kind: 'verb';
  verb: VerbData;
  /** Slovak meaning of the verb. */
  meaning: string;
  /** Word reference for the popover (`v:<vocab id>` or `x:<korean>`). */
  ref: string;
}

export interface RuleChoice {
  rule: VerbRuleId;
  correct: boolean;
  trap?: TrapId;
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
  /** "Podľa situácie": Slovak context that makes exactly one form at segment `gap` fit. */
  situation?: string;
  gap?: number;
  /** „Čo znamená veta?“: what the sentence does not mean – Slovak translations that differ in one point. */
  meanings?: Meaning[];
}

/**
 * A wrong translation of „Čo znamená veta?“. A grammar difference (있어요 / 없어요, 에 / 에서, 이 / 저, 안) carries
 * its trap; a different word or person counts under „Porozumenie“ (topicId COMPREHENSION).
 */
export interface Meaning {
  sk: string;
  trap?: TrapId;
  /** Topic the mistake counts under: the trap's topic, or COMPREHENSION for vocabulary. */
  topicId: string;
  note?: string;
}

/** An option of „Čo znamená veta?“. */
export interface MeaningChoice {
  sk: string;
  correct: boolean;
  trap?: TrapId;
  topicId?: string;
  note?: string;
}

/** "Čo sa zmení?" – two sentences that differ only in the particle, each with its meaning. */
export interface ContrastItem extends ItemBase {
  kind: 'contrast';
  pair: [ContrastSide, ContrastSide];
}
export interface ContrastSide {
  segs: Seg[];
  end: End;
  sk: string;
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
  /** Item-specific explanation of the distractor. */
  note?: string;
}

export interface JudgeQuestion {
  type: 'judge' | 'p-judge';
  item: SentenceItem;
  shown: Seg[];
  isCorrect: boolean;
  trap?: TrapId;
  note?: string;
}
export interface ErrorQuestion {
  type: 'error' | 'v-error';
  item: SentenceItem;
  shown: Seg[];
  wrongAt: number;
  trap: TrapId;
  note?: string;
}
/** One concrete "Skladaj zo slabík" task, made from a sentence item for one step. */
export interface SyllableTask {
  level: SyllableLevel;
  /** Slovak meaning to build (word meaning on step 1, sentence meaning otherwise). */
  sk: string;
  /** Word with a picture (step 1). */
  picture?: string;
  /** Sentence shown with a gap (steps 2 and 3): the target replaces segments [from, to). */
  frame?: { segs: Seg[]; from: number; to: number; end: End };
  /** The correct answer as segments (feedback, pronunciation). */
  target: Seg[];
  end: End;
  tiles: Tile[];
  /** Tiles are syllables; answers are compared without spaces (steps 1 and 5). */
  syllables: boolean;
  /** Step 5: the learner may insert spaces. */
  spaces: boolean;
  /** Accepted answers: tile texts in order (several for other word orders and nuance forms). */
  accepted: { tiles: string[]; text: string; note?: string }[];
  /** Syllable steps: words of the main answer whose pronunciation is written differently (우산이 → 우사니). */
  sound?: SoundWord[];
}

/** A word that sounds different from how it is written, aligned syllable by syllable. */
export interface SoundWord {
  /** Index of the word's first syllable in the main answer. */
  from: number;
  written: string[];
  spoken: string[];
  /** The written word (우산이) and its transcription (u-sa-ni). */
  text: string;
  latin: string;
  /** Rules that change the sound (no voicing). */
  rules: RuleId[];
}

export interface BuildQuestion {
  type: 'build' | 'p-build';
  item: SentenceItem;
  tiles: Tile[];
}

export type Question =
  | JudgeQuestion
  | BuildQuestion
  | { type: 'p-roles'; item: SentenceItem; chunks: Chunk[] }
  | { type: 'p-contrast'; item: ContrastItem; /** Order of the sentences and of the meanings (indexes into `pair`). */ shown: number[]; meanings: number[] }
  | { type: 'fill' | 'distance' | 'p-fill' | 'p-situation' | 'v-fill'; item: SentenceItem; gapAt: number; options: Choice[] }
  | { type: 'translate'; item: SentenceItem; options: Choice[] }
  | { type: 'meaning'; item: SentenceItem; options: MeaningChoice[] }
  | { type: 'answer'; item: AnswerItem; options: Choice[] }
  | { type: 'transform'; item: TransformItem; options: Choice[] }
  | ErrorQuestion
  | { type: 'v-form'; item: VerbItem; options: Choice[] }
  | { type: 'v-back'; item: VerbItem; options: Choice[] }
  | { type: 'v-rule'; item: VerbItem; options: RuleChoice[] }
  | { type: 'v-build'; item: VerbItem; tiles: Tile[] }
  /** "Skladaj zo slabík": the task is made when the question is shown, for the current step. */
  | { type: 'syllables'; item: SentenceItem; task?: SyllableTask }
  /** "Čo je na obrázku" (src/lib/pictures). */
  | PictureQuestion;

/** Result of one answered question. */
/**
 * Statistics category „Porozumenie“: the learner misread the situation (believed a joke in a scene). Kept apart from
 * the grammar traps.
 */
export const COMPREHENSION = 'comprehension';

export interface AnswerResult {
  correct: boolean;
  /** Trap the learner fell into (if known). */
  trap?: TrapId;
  note?: string;
  /** "Skladaj zo slabík", step 5: correct, but the spaces differ – the correctly spaced sentence (not a mistake). */
  spacing?: string;
  /** Tile tasks: a correct beginning of the answer, the rest is missing (no trap). */
  incomplete?: boolean;
  /** The topic the mistake counts under when it is not the item's (meaning: the topic of the difference). */
  topicId?: string;
  /** The learner's answer as text, for „Nahlásiť problém“. */
  given?: string;
  /** Trap syllable-sound: the words written as they sound, and the rules behind it. */
  sound?: { written: string; spoken: string }[];
  rules?: RuleId[];
}
