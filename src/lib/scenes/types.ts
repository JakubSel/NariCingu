// Data model of the scenes ("Scénky"): chat dialogues between a character and the learner.
//
// Korean text uses the notation of `parseSegs` (`+` = written together, `_` = space inside one tile)
// plus placeholders that are filled per playthrough (see fill.ts):
//   {name} {country} {job} {city}  the learner's „O mne“ data (personal slots)
//   {@} {@barista}                 name of the speaking character / of a role
//   {@.country} {@friend.job}      true facts of a cast member (TWICE facts stay true)
//   {d1}                           a scene variable (random per playthrough)
//   +(이에요) +(은) +(이) +(을) +(과)  the ending that fits the previous word (forms.ts)
//   +(!이에요)                     the other form (for wrong options)
// Slovak text uses {name} {country} {country:g} {job} {city} {@} {@role} {@.country:g} {d1} {d1:a}.

import type { CharacterId } from '../../data/scenes/characters.ts';
import type { End, Register, Seg, TrapId } from '../exercises/types.ts';
import type { MiniScene } from '../pictures/mini.ts';
import type { LayoutId, PictureType } from '../pictures/types.ts';
import type { LineMood } from './expressions.ts';

/** A role in a scene; `partner` is 서준 or 하은 by the learner's choice in „O mne“. */
export type RoleRef = CharacterId | 'partner';

/** One value of a scene variable: Korean and Slovak forms (n = nominative, a = accusative …). */
export interface VarOption {
  ko: string;
  sk: Record<string, string> & { n: string };
}

/**
 * Condition of a turn:
 *   'flag' / '!flag'          set by an earlier answer (`set`)
 *   'twice' / '!twice'        the speaking role is played by a TWICE member
 *   'joke:id' / '!joke:id'    the joke `id` is part of this playthrough
 *   'pic:word' / '!pic:word'  the word is in the scene picture
 *   'job:학생'                 the learner's job („O mne“)
 *   'samecountry'             the learner and the speaking character come from the same country
 *   'var:far:의사'             a scene variable has this value
 *   'coin:leave'              a coin flipped once per playthrough
 */
export type Condition = string;

interface TurnBase {
  /** Part of the optional joke `id` (shown in about half of the playthroughs). */
  joke?: string;
  /** All conditions must hold. */
  when?: Condition[];
}

export interface LineTurn extends TurnBase {
  kind: 'line';
  who: RoleRef;
  ko: string;
  sk: string;
  mood?: LineMood;
  /** Reacts to the learner's answer: no generic reaction (좋아요!, 와!) before it. */
  reply?: boolean;
  /** Something drawn next to the character or in the bubble. */
  prop?: Prop;
  /** Cultural or grammar note shown under the line. */
  note?: string;
}

export type Prop =
  /** A thing with a picture (휴대폰) next to the character. */
  | { kind: 'thing'; word: string }
  /** An emoji in the bubble (🎁) with its Slovak description. */
  | { kind: 'emoji'; text: string; label: string }
  /** The scene picture; picture questions carry the mini-scene they show. */
  | { kind: 'picture'; scene: MiniScene }
  /** Two people: the teacher near the learner (그 사람) and someone far away (저 사람) with a job badge; `far` may be a placeholder ({far}). */
  | { kind: 'people'; far: string };

export interface AskAnswer {
  ko: string;
  sk: string;
  /** Other accepted forms. */
  variants?: string[];
  /** Accepted, with a note (에서 살아요 → the course pattern is 에 살아요). */
  noted?: { ko: string; note: string }[];
  /** Open turns: what the learner wants to say (Slovak), chosen before the options in Ľahšie. */
  intent?: string;
  /** Flag set when this answer is given (later turns react with `when`). */
  set?: string;
  /** Shown after a correct answer (cultural note …). */
  note?: string;
}

export interface AskWrong {
  ko: string;
  /**
   * Slovak meaning, shown under the option with „Zobraziť preklad“. Default: the meaning of the answer the option
   * aims at (a grammar slip says the same thing). Required when the option means something else (yes / no,
   * stay / go, believing a joke …) – checked by scenes.test.ts.
   */
  sk?: string;
  /** Grammar mistake (statistics per trap). None for options that only misread the situation. */
  trap?: TrapId;
  /**
   * The learner misread the situation (believed a joke): no grammar trap, the note explains the meaning
   * („Momo žartovala – v skutočnosti je Japonka.“) and the mistake counts under „Porozumenie“.
   */
  misread?: true;
  note?: string;
  /** Only with this answer (index) of an open turn. */
  for?: number;
}

export interface AskTurn extends TurnBase {
  kind: 'ask';
  /** Stable within the scene (statistics: `s:<scene>:<id>`). */
  id: string;
  /** The character the learner answers (its face reacts). */
  who: RoleRef;
  /** Slovak task. */
  task: string;
  /** Korean words for the answer that the learner may not know yet (shown as glossed chips). */
  hint?: string;
  /** Grammar topics of the turn; the first one is the main topic. */
  topics: string[];
  /** One answer, or several for an open turn. */
  answers: AskAnswer[];
  wrong: AskWrong[];
  register?: Register;
}

/** A question about the scene picture, made by the picture generators (answers always match the drawing). */
export interface PicTurn extends TurnBase {
  kind: 'pic';
  id: string;
  who: RoleRef;
  type: Extract<PictureType, 'pic-where' | 'pic-what' | 'pic-has' | 'pic-two' | 'pic-this'>;
  /** Thing (where / has), reference (what) or 'near' / 'far' (this). */
  target?: string;
  task: string;
}

export type SceneTurn = LineTurn | AskTurn | PicTurn;

export interface SceneDef {
  /** Stable id (best hearts, statistics). */
  id: string;
  title: string;
  /** One Slovak sentence about the situation. */
  intro: string;
  emoji: string;
  roles: RoleRef[];
  register: Register;
  picture?: { layout: LayoutId; require?: string[]; exclude?: string[] };
  /** Scene variables; variables sharing one pool get different values. */
  vars?: Record<string, readonly VarOption[]>;
  turns: SceneTurn[];
  /** K-drama style: title card, end card and rain. */
  drama?: { title: string; end: string };
}

// ---------------------------------------------------------------------------
// resolved turns (one playthrough)

export interface RLine {
  kind: 'line';
  key: string;
  who: CharacterId;
  segs: Seg[];
  end: End;
  sk: string;
  mood?: LineMood;
  reply?: boolean;
  prop?: Prop;
  note?: string;
  when: Condition[];
}

export interface RAnswer {
  segs: Seg[];
  end: End;
  variants: Seg[][];
  noted: { segs: Seg[]; note: string }[];
  sk: string;
  intent?: string;
  set?: string;
  note?: string;
}

export interface RWrong {
  segs: Seg[];
  end: End;
  /** Own Slovak meaning (else the meaning of the answer it aims at). */
  sk?: string;
  trap?: TrapId;
  misread?: true;
  note?: string;
  for?: number;
}

export interface RAsk {
  kind: 'ask';
  key: string;
  id: string;
  who: CharacterId;
  task: string;
  hint: Seg[];
  topics: string[];
  answers: RAnswer[];
  wrong: RWrong[];
  register: Register;
  /** Picture turns: things to highlight after answering, and why the answer is right. */
  highlight?: string[];
  /** Picture turns: the mini-scene of the question (shown again above the answer). */
  scene?: MiniScene;
  why?: string;
  when: Condition[];
}

export type RTurn = RLine | RAsk;
