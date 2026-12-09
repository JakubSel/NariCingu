import type { Choice, End, Seg, SentenceItem, Tile, TrapId } from '../exercises/types.ts';

// "Čo je na obrázku": data model of the drawn pictures.
//
// A layout is data: fixed objects (furniture, buildings) with boxes, and slots where small items can be
// put, each slot defined by the object it relates to and a position word. `placeItems` fills the slots
// randomly, so every answer is computed from what is actually drawn.

export type LayoutId = 'room' | 'classroom' | 'street' | 'cafe';

/** Position words used in slots. 아래 is accepted wherever 밑 is (both mean "under"). */
export type Pos = '위' | '밑' | '앞' | '뒤' | '옆';
export const POS_LIST: Pos[] = ['위', '밑', '앞', '뒤', '옆'];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What fits into a slot: small things, the café toilet door, things on the street. */
export type SlotKind = 'item' | 'door' | 'street';

export interface PicObject {
  id: string;
  /** Korean word of the object. Lots (street buildings) get one of `words` per placement instead. */
  word?: string;
  words?: string[];
  /** Drawing used for the object (src/features/pictures/shapes.tsx). */
  shape: string;
  box: Box;
  /** May be missing from the picture (decided per placement). */
  optional?: boolean;
  /** Decoration: drawn and listed, never used as a reference in answers (e.g. the students' desks). */
  decor?: boolean;
  /** Classroom: near the teacher (이것) or far away (저것). */
  zone?: 'near' | 'far';
  /** Where "Ukázať popisky" puts the word (default: under the object). */
  labelAt?: { x: number; y: number };
}

export interface PicSlot {
  id: string;
  /** Object the position relates to. */
  ref: string;
  pos: Pos;
  /** Centre of the placed thing. */
  at: { x: number; y: number };
  kind: SlotKind;
  zone?: 'near' | 'far';
  /** Only these words may be put here (an umbrella leaning behind the wardrobe). */
  only?: string[];
  /** Always filled (the classroom needs a thing on the teacher's desk). */
  required?: boolean;
}

export interface Layout {
  id: LayoutId;
  /** Korean word of the whole place: "방에 뭐가 있어요?". */
  place: string;
  width: number;
  height: number;
  objects: PicObject[];
  slots: PicSlot[];
  /** Words that can be placed, per slot kind. */
  items: Partial<Record<SlotKind, string[]>>;
  /** How many things of each kind are placed: [min, max]. */
  count: Partial<Record<SlotKind, [number, number]>>;
  /** Positions an item may take (default: any) – a drink stands on something, not under it. */
  itemPositions?: Record<string, Pos[]>;
  /** Glossed new words that answers about this picture may use (책상, 테이블). */
  newWords?: string[];
  /** Where the speaker stands (classroom: the teacher). */
  speaker?: { x: number; y: number };
  /** Question types this picture is used for. */
  types: PictureType[];
}

export const PICTURE_TYPES = ['pic-where', 'pic-what', 'pic-has', 'pic-two', 'pic-true', 'pic-tap', 'pic-describe', 'pic-this', 'pic-say'] as const;
export type PictureType = (typeof PICTURE_TYPES)[number];

/** One picture question (also a member of the exercise Question union). */
export interface PictureQuestion {
  type: PictureType;
  item: SentenceItem;
  placement: Placement;
  /** The Korean question or statement shown with the picture. */
  prompt: { segs: Seg[]; end: End };
  /** Slovak meaning of the prompt. */
  promptSk: string;
  options?: Choice[];
  tiles?: Tile[];
  /** pic-true: is the statement true? A false statement carries its trap. */
  isTrue?: boolean;
  trap?: TrapId;
  /** pic-tap: the word to tap. */
  target?: string;
  /** The one word marked during the question (pic-describe: the thing to describe; pic-this / pic-say: the thing pointed at). */
  mark: string[];
  /** Words highlighted after answering (the correct thing). */
  highlight: string[];
  /** Slovak sentence naming the situation („Učiteľka ukazuje na vec ďaleko od seba.“). */
  situation?: string;
  /** pic-this / pic-say: who stands where and what the teacher points at. */
  stage?: Stage;
}

/**
 * The classroom stage of 이것 / 그것 / 저것: the teacher (speaker) on the left with a thing right next to her, the
 * student (listener, pic-say only) on the right with a thing next to him, and a thing far from both on the back wall.
 */
export interface Stage {
  near: string;
  /** Next to the listener (그것); only with a listener. */
  listener?: string;
  far: string;
  target: 'near' | 'listener' | 'far';
}

/** The word a stage points at. */
export const stageTarget = (s: Stage): string => (s.target === 'near' ? s.near : s.target === 'far' ? s.far : s.listener!);

export interface PlacedItem {
  word: string;
  slot: string;
}

export interface Placement {
  layout: LayoutId;
  /** Present objects: object id → word (optional objects that are missing are not listed). */
  objects: Record<string, string>;
  items: PlacedItem[];
}

/** Where something is: next to / on / under … a reference word. */
export interface Location {
  ref: string;
  pos: Pos;
}
