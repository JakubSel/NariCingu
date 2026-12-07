// Random placement of things into a layout's slots, and questions about the result
// ("where is X?", "what is at …?", "is there X?"). Answers always follow the placement.

import { LAYOUTS } from '../../data/pictures/layouts.ts';
import { shuffle } from '../utils.ts';
import type { Layout, LayoutId, Location, PicObject, PicSlot, Placement, Pos, SlotKind } from './types.ts';

export const layoutOf = (p: Placement | LayoutId): Layout => LAYOUTS[typeof p === 'string' ? p : p.layout];

export interface PlaceOptions {
  /** Words that must appear (as an object of a lot, an optional object or an item). */
  require?: string[];
  /** Words that must not appear (e.g. no TV for "텔레비전이 있어요? – 아니요"). */
  exclude?: string[];
}

const between = (rnd: () => number, [min, max]: [number, number]) => min + Math.floor(rnd() * (max - min + 1));

/** Fills the layout: optional objects (50 %), lot words, then items into free valid slots. */
export function placeItems(layout: Layout, rnd: () => number, opts: PlaceOptions = {}): Placement {
  const require = new Set(opts.require ?? []);
  const exclude = new Set(opts.exclude ?? []);
  const objects: Record<string, string> = {};

  // lots (street buildings): required words first, the rest at random, no word twice
  const lots = layout.objects.filter((o) => o.words);
  const lotWords = shuffle([
    ...shuffle(lots[0]?.words?.filter((w) => require.has(w)) ?? [], rnd),
    ...shuffle(lots[0]?.words?.filter((w) => !require.has(w) && !exclude.has(w)) ?? [], rnd),
  ].slice(0, lots.length), rnd);
  lots.forEach((o, i) => (objects[o.id] = lotWords[i]));

  for (const o of layout.objects) {
    if (o.words || !o.word) continue;
    if (exclude.has(o.word)) continue;
    if (o.optional && !require.has(o.word) && rnd() < 0.5) continue;
    objects[o.id] = o.word;
  }

  const items: Placement['items'] = [];
  const objectWords = new Set(Object.values(objects));
  for (const kind of Object.keys(layout.count) as SlotKind[]) {
    const words = (layout.items[kind] ?? []).filter((w) => !exclude.has(w) && !objectWords.has(w));
    const slots = layout.slots.filter((s) => s.kind === kind && objects[s.ref] !== undefined);
    const fits = (w: string, s: PicSlot) => (!s.only || s.only.includes(w)) && (layout.itemPositions?.[w]?.includes(s.pos) ?? true);
    const wanted = Math.max(between(rnd, layout.count[kind]!), words.filter((w) => require.has(w)).length);
    const order = [...shuffle(words.filter((w) => require.has(w)), rnd), ...shuffle(words.filter((w) => !require.has(w)), rnd)];
    // required slots first, then the others at random
    const slotOrder = [...shuffle(slots.filter((s) => s.required), rnd), ...shuffle(slots.filter((s) => !s.required), rnd)];
    let placed = 0;
    for (const slot of slotOrder) {
      if (placed >= wanted && !slot.required) continue;
      const word = order.find((w) => !items.some((i) => i.word === w) && fits(w, slot));
      if (!word) continue;
      items.push({ word, slot: slot.id });
      placed++;
    }
  }
  return { layout: layout.id, objects, items };
}

export const slotById = (layout: Layout, id: string) => layout.slots.find((s) => s.id === id)!;
export const objectById = (layout: Layout, id: string) => layout.objects.find((o) => o.id === id)!;

/** Word of a present object (lots: the building placed there). */
export const objectWord = (p: Placement, id: string): string | undefined => p.objects[id];

/** Present non-decor objects. */
export function refObjects(p: Placement): PicObject[] {
  const layout = layoutOf(p);
  return layout.objects.filter((o) => p.objects[o.id] !== undefined && !o.decor);
}

/** Every word you can see: objects (also decor) and placed things. */
export function wordsInPicture(p: Placement): string[] {
  return [...new Set([...Object.values(p.objects), ...p.items.map((i) => i.word)])];
}

export const isInPicture = (p: Placement, word: string) => wordsInPicture(p).includes(word);

/** Same position (밑 and 아래 both mean "under"). */
export const samePos = (a: string, b: string) => a === b || ((a === '밑' || a === '아래') && (b === '밑' || b === '아래'));

/**
 * Where a word is: a placed thing → its slot; a street building → next to each neighbouring building.
 * Empty when the word is not in the picture or has no location.
 */
export function locations(p: Placement, word: string): Location[] {
  const layout = layoutOf(p);
  const item = p.items.find((i) => i.word === word);
  if (item) {
    const s = slotById(layout, item.slot);
    return [{ ref: p.objects[s.ref], pos: s.pos }];
  }
  const lots = layout.objects.filter((o) => o.words);
  const at = lots.findIndex((o) => p.objects[o.id] === word);
  if (at < 0) return [];
  return [lots[at - 1], lots[at + 1]].filter((o): o is PicObject => !!o && p.objects[o.id] !== undefined).map((o) => ({ ref: p.objects[o.id], pos: '옆' as Pos }));
}

/** The thing at a reference word + position (null if nothing is there). */
export function thingAt(p: Placement, ref: string, pos: string): string | null {
  const layout = layoutOf(p);
  for (const i of p.items) {
    const s = slotById(layout, i.slot);
    if (p.objects[s.ref] === ref && samePos(s.pos, pos)) return i.word;
  }
  return null;
}

/** Occupied (reference, position) pairs. */
export function occupied(p: Placement): (Location & { word: string; slot: PicSlot })[] {
  const layout = layoutOf(p);
  return p.items.map((i) => {
    const slot = slotById(layout, i.slot);
    return { ref: p.objects[slot.ref], pos: slot.pos, word: i.word, slot };
  });
}

/** Zone of a word in the classroom (object or placed thing). */
export function zoneOf(p: Placement, word: string): 'near' | 'far' | undefined {
  const layout = layoutOf(p);
  const item = p.items.find((i) => i.word === word);
  if (item) return slotById(layout, item.slot).zone;
  return layout.objects.find((o) => p.objects[o.id] === word && !o.decor)?.zone;
}
