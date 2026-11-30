// Turns compact hand-written item specs (src/data/exercises/items.ts) into exercise items.

import type { TrapId } from '../../data/exercises/traps.ts';
import { lexByKorean } from './context.ts';
import { dropUnknownSlots, lessonsOf } from './generators.ts';
import { parseSegs } from './segments.ts';
import type { End, Register, Seg, SentenceItem, Slot } from './types.ts';

/** [segment index, wrong form in compact notation, trap, replaced segment count?, note?] */
export type SlotSpec = [number, string, TrapId, number?, string?];

export interface HandSpec {
  topicId: string;
  /** Number within the topic – part of the stable id, never renumber. */
  n: number;
  register: Register;
  /** Slovak meaning. */
  sk: string;
  /** Korean sentence in compact notation, see parseSegs (`+` joins, `_` keeps a space inside a tile). */
  ko: string;
  end: End;
  variants?: string[];
  slots?: SlotSpec[];
  why: string;
  noteId?: string;
  /** Shown above the task, e.g. ['Odpoveď:', '의사 +예요', '.']. */
  context?: [string, string, End];
}

/** Attach word references (course or extra words) to segments that are whole words. */
function withRefs(segs: Seg[]): Seg[] {
  return segs.map((s) => {
    if (s.join || s.ref) return s;
    const l = lexByKorean(s.t);
    return l ? { ...s, ref: l.ref } : s;
  });
}

export function handItem(spec: HandSpec): SentenceItem {
  const segs = withRefs(parseSegs(spec.ko));
  const slots: Slot[] = (spec.slots ?? []).map(([at, alt, trap, len, note]) => ({
    at,
    ...(len && len !== 1 ? { len } : {}),
    alts: [{ segs: withRefs(parseSegs(alt)), trap, ...(note ? { note } : {}) }],
  }));
  const sentence = dropUnknownSlots({
    segs,
    end: spec.end,
    slots,
    ...(spec.variants?.length ? { variants: spec.variants.map((v) => withRefs(parseSegs(v))) } : {}),
  });
  const context = spec.context ? { label: spec.context[0], segs: withRefs(parseSegs(spec.context[1])), end: spec.context[2] } : undefined;
  return {
    kind: 'sentence',
    id: `h:${spec.topicId}:${spec.n}`,
    topicId: spec.topicId,
    lessonIds: lessonsOf(spec.topicId, [segs, context?.segs ?? []]),
    register: spec.register,
    why: spec.why,
    ...(spec.noteId ? { noteId: spec.noteId } : {}),
    source: 'hand',
    sk: spec.sk,
    sentence,
    ...(context ? { context } : {}),
  };
}
