// Helpers for sentences made of segments: building, rendering, comparing and applying wrong forms.

import { withFullForms } from '../grammar/dropped.ts';
import type { Alternative, End, Seg, Sentence, Slot } from './types.ts';

/** A free-standing word. */
export const w = (t: string, ref?: string): Seg => (ref ? { t, ref } : { t });
/** A particle / ending written together with the previous segment. */
export const j = (t: string): Seg => ({ t, join: true });

/** Sentence text: segments joined by spaces unless `join`, plus the final punctuation. */
export function render(segs: readonly Seg[], end: End = ''): string {
  let out = '';
  for (const s of segs) {
    if (!s.t) continue;
    out += out && !s.join ? ` ${s.t}` : s.t;
  }
  return out + end;
}

/** Comparison key: whitespace collapsed, no space before a comma, final punctuation ignored. */
export function normalize(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/\s+,/g, ',')
    .trim()
    .replace(/[.?!。]+$/u, '')
    .trim();
}

export const sameText = (a: string, b: string) => normalize(a) === normalize(b);

/** All accepted renderings of a sentence (main form + variants + the full form of a dropped particle), normalized. */
export function acceptedTexts(s: Sentence): string[] {
  return withFullForms([s.segs, ...(s.variants ?? [])]).map((v) => normalize(render(v)));
}

export function isAccepted(s: Sentence, text: string): boolean {
  return acceptedTexts(s).includes(normalize(text));
}

/** Segments with one slot replaced by an alternative. */
export function applyAlt(segs: readonly Seg[], slot: Slot, alt: Alternative): Seg[] {
  const len = slot.len ?? 1;
  return [...segs.slice(0, slot.at), ...alt.segs, ...segs.slice(slot.at + len)];
}

/** A wrong form that changes exactly one tappable segment (usable in "Nájdi chybu" and "Doplň"). */
export function isSingleSegment(slot: Slot, alt: Alternative): boolean {
  return (slot.len ?? 1) === 1 && alt.segs.length === 1 && alt.segs[0].t !== '';
}

/**
 * Parse the compact notation used by hand-written items:
 * tokens separated by spaces, `+` = written together with the previous token, `_` = space inside one tile.
 * Example: "미나_씨 +는 우산 +이 있어요" → 미나 씨 | 는 | 우산 | 이 | 있어요.
 */
export function parseSegs(text: string): Seg[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const join = tok.startsWith('+');
      const t = (join ? tok.slice(1) : tok).replace(/_/g, ' ');
      return join ? { t, join: true } : { t };
    });
}
