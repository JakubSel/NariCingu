// Mini-scenes: what one picture question draws. The placement keeps the whole room (scenes ask several questions
// about it and test `pic:` conditions); each question shows only the one to three things it is about, enlarged,
// so the relation is obvious. 이것 / 그것 / 저것 questions use a stage with the teacher (and a student) instead.
//
// `relation` and `stageZone` read the drawing back (boxes, distances); tests use them to check that exactly one
// option is true given what is drawn and marked.

import { layoutOf, locations, occupied, slotById } from './place.ts';
import { stageTarget, type Box, type LayoutId, type PictureQuestion, type Placement, type Pos, type Stage } from './types.ts';

/** Radius of a placed thing's badge (layout units). */
export const BADGE = 24;
/** Tap areas reach this far around a thing (layout units). */
export const HIT_PAD = 8;

/** Height of the surface things stand on, from the top of the drawing: a chair's seat, a bed's mattress. */
const SURFACE: Record<string, (h: number) => number> = { chair: (h) => h * 0.48, bed: () => 28 };

export interface Drawn {
  word: string;
  kind: 'object' | 'item' | 'door';
  box: Box;
  /** Objects: drawing in shapes.tsx. */
  shape?: string;
  /** Items behind their object (뒤): drawn first, partly hidden. */
  behind?: boolean;
  /** Objects: where things stand on it (y). */
  surface?: number;
}

export interface StagePerson {
  role: 'teacher' | 'student';
  box: Box;
}

export interface MiniScene {
  layout: LayoutId;
  /** Part of the layout (or the stage) that is shown: the viewBox. */
  view: Box;
  drawn: Drawn[];
  /** Stage questions: the teacher and the student. */
  people?: StagePerson[];
  /** Stage questions: the teacher points at this word (arrow). */
  pointer?: string;
  /** The one thing outlined during the question (pulsing). */
  focus?: string;
  stage?: Stage;
}

// ---------------------------------------------------------------------------
// layout-based mini-scenes

const itemBox = (at: { x: number; y: number }, door: boolean): Box =>
  door ? { x: at.x - 26, y: at.y - 58, w: 52, h: 116 } : { x: at.x - BADGE, y: at.y - BADGE, w: BADGE * 2, h: BADGE * 2 };

/** Drawn form of present words (items in their slots, objects in their boxes). */
export function drawnOf(p: Placement, words: readonly string[]): Drawn[] {
  const layout = layoutOf(p);
  const out: Drawn[] = [];
  for (const word of new Set(words)) {
    const item = p.items.find((i) => i.word === word);
    if (item) {
      const slot = slotById(layout, item.slot);
      out.push({ word, kind: slot.kind === 'door' ? 'door' : 'item', box: itemBox(slot.at, slot.kind === 'door'), ...(slot.pos === '뒤' ? { behind: true } : {}) });
      continue;
    }
    const o = layout.objects.find((x) => p.objects[x.id] === word && !x.decor);
    if (o) out.push({ word, kind: 'object', box: o.box, shape: o.shape, surface: o.box.y + (SURFACE[o.shape]?.(o.box.h) ?? 0) });
  }
  return out;
}

const union = (boxes: Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
};

/** The shown part: the drawn things with a margin, at least 240 × 160, roughly 3 : 2, inside the layout. */
function viewOf(drawn: Drawn[], width: number, height: number): Box {
  const u = union(drawn.map((d) => d.box));
  const margin = 26;
  let w = Math.max(240, u.w + margin * 2);
  let h = Math.max(160, u.h + margin * 2);
  if (w / h < 1.4) w = Math.min(width, h * 1.4);
  if (w / h > 2) h = Math.min(height, w / 2);
  w = Math.min(w, width);
  h = Math.min(h, height);
  const cx = u.x + u.w / 2;
  const cy = u.y + u.h / 2;
  const x = Math.min(Math.max(0, cx - w / 2), width - w);
  const y = Math.min(Math.max(0, cy - h / 2), height - h);
  return { x, y, w, h };
}

/** Is `word` the only drawn thing at (ref, pos) – read from the drawing? */
function onlyAt(p: Placement, words: string[], word: string, ref: string, pos: Pos): boolean {
  const scene: MiniScene = { layout: p.layout, view: { x: 0, y: 0, w: 1, h: 1 }, drawn: drawnOf(p, words) };
  const at = facts(scene).filter((f) => f.ref === ref && (f.pos === pos || (pos === '밑' && f.pos === '밑')));
  return at.length === 1 && at[0].word === word;
}

/** Other present references (objects that are not decoration). */
const refsAround = (p: Placement, not: string) => Object.values(p.objects).filter((w) => w !== not && drawnOf(p, [w]).length > 0);

/** Another thing at the same reference (a second position makes the position word matter). */
const neighbourAt = (p: Placement, ref: string, not: string) => occupied(p).find((o) => o.ref === ref && o.word !== not)?.word;

/** Words a question shows. */
function wordsFor(q: PictureQuestion): string[] {
  const p = q.placement;
  const refsOf = (x: string) => locations(p, x).map((l) => l.ref);
  const at = (x: string) => locations(p, x)[0];
  switch (q.type) {
    case 'pic-where': {
      const x = q.highlight[0];
      return [x, ...refsOf(x)];
    }
    case 'pic-what':
    case 'pic-describe': {
      const x = q.highlight[0];
      const l = at(x);
      if (!l) return [x];
      const second = neighbourAt(p, l.ref, x);
      return second && onlyAt(p, [l.ref, x, second], x, l.ref, l.pos) ? [l.ref, x, second] : [l.ref, x];
    }
    case 'pic-true': {
      const x = q.highlight[0];
      return [...refsOf(x).slice(0, 1), x];
    }
    case 'pic-has': {
      const thing = q.prompt.segs[2]?.t;
      if (q.highlight.length) return [thing, ...refsOf(thing).slice(0, 1)];
      // absent: the place with two other things in it
      return occupied(p)
        .filter((o) => o.word !== thing)
        .slice(0, 2)
        .flatMap((o) => [o.ref, o.word]);
    }
    case 'pic-two': {
      const [a, b] = q.highlight;
      return [a, b, ...refsOf(a).slice(0, 1), ...refsOf(b).slice(0, 1)];
    }
    case 'pic-tap': {
      const x = q.target!;
      const l = at(x);
      const all = occupied(p);
      const base = [l.ref, ...all.filter((o) => o.ref === l.ref).map((o) => o.word)];
      if (base.length > 2) return base;
      // something else to tap: the closest thing at another reference, or at least the closest reference
      const own = all.find((o) => o.word === x)!.slot.at;
      const away = (pt: { x: number; y: number }) => Math.hypot(pt.x - own.x, pt.y - own.y);
      const others = all.filter((o) => o.ref !== l.ref && away(o.slot.at) < 240).sort((a, b) => away(a.slot.at) - away(b.slot.at));
      for (const o of others) if (onlyAt(p, [...base, o.ref, o.word], x, l.ref, l.pos)) return [...base, o.ref, o.word];
      const refs = drawnOf(p, refsAround(p, l.ref)).sort((a, b) => away(centerOf(a.box)) - away(centerOf(b.box)));
      for (const r of refs) if (onlyAt(p, [...base, r.word], x, l.ref, l.pos)) return [...base, r.word];
      return base;
    }
    default:
      return q.highlight;
  }
}

// ---------------------------------------------------------------------------
// the stage (이것 / 그것 / 저것)

export const STAGE = { width: 520, height: 300 };
const R_NEAR = 40;
const R_FAR = 36;
const circleBox = (cx: number, cy: number, r: number): Box => ({ x: cx - r, y: cy - r, w: r * 2, h: r * 2 });

/** Positions on the stage: next to the teacher, next to the student, far from both on the back wall. */
export function stageLayout(stage: Stage): { people: StagePerson[]; drawn: Drawn[] } {
  const withListener = !!stage.listener;
  const people: StagePerson[] = [{ role: 'teacher', box: { x: 22, y: 146, w: 116, h: 116 } }];
  if (withListener) people.push({ role: 'student', box: { x: 382, y: 146, w: 116, h: 116 } });
  const drawn: Drawn[] = [{ word: stage.near, kind: 'item', box: circleBox(192, 206, R_NEAR) }];
  if (withListener) drawn.push({ word: stage.listener!, kind: 'item', box: circleBox(328, 206, R_NEAR) });
  drawn.push({ word: stage.far, kind: 'item', box: withListener ? circleBox(260, 58, R_FAR) : circleBox(448, 58, R_FAR) });
  return { people, drawn };
}

export const centerOf = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const dist = (a: Box, b: Box) => Math.hypot(centerOf(a).x - centerOf(b).x, centerOf(a).y - centerOf(b).y);

/** Where a drawn thing is on the stage, read from the drawing: next to the teacher, next to the student, or far. */
export function stageZone(scene: MiniScene, word: string): 'near' | 'listener' | 'far' | null {
  const d = scene.drawn.find((x) => x.word === word);
  if (!d || !scene.people) return null;
  const NEAR = 140;
  const close = scene.people.filter((p) => dist(p.box, d.box) < NEAR);
  if (close.length > 1) return null; // ambiguous: near both
  if (close.length === 1) return close[0].role === 'teacher' ? 'near' : 'listener';
  return 'far';
}

// ---------------------------------------------------------------------------

export function miniSceneFor(q: PictureQuestion): MiniScene {
  const layout = layoutOf(q.placement);
  if (q.stage) {
    const { people, drawn } = stageLayout(q.stage);
    const target = stageTarget(q.stage);
    return { layout: layout.id, view: { x: 0, y: 0, ...{ w: STAGE.width, h: STAGE.height } }, drawn, people, pointer: target, focus: target, stage: q.stage };
  }
  const drawn = drawnOf(q.placement, wordsFor(q));
  return { layout: layout.id, view: viewOf(drawn, layout.width, layout.height), drawn, ...(q.mark[0] ? { focus: q.mark[0] } : {}) };
}

/** A mini-scene of one word and its references (scene lines that show "the picture" without a question). */
export function miniSceneOf(p: Placement, words: readonly string[]): MiniScene {
  const layout = layoutOf(p);
  const drawn = drawnOf(p, words);
  return { layout: layout.id, view: viewOf(drawn, layout.width, layout.height), drawn };
}

// ---------------------------------------------------------------------------
// reading the drawing back

const overlapX = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
const overlapY = (a: Box, b: Box) => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);

/**
 * The position of a drawn thing relative to a drawn object, from the boxes alone: 뒤 when drawn behind it,
 * 위 when standing on its top, 밑 under its top board, 앞 on the floor before it, 옆 beside it with a small gap.
 */
export function relation(thing: Drawn, obj: Drawn): Pos | null {
  const t = thing.box;
  const o = obj.box;
  const c = centerOf(t);
  const inX = c.x >= o.x && c.x <= o.x + o.w;
  const top = obj.surface ?? o.y;
  if (thing.behind) return overlapX(t, o) > 0 && overlapY(t, o) > 0 ? '뒤' : null;
  if (inX && t.y + t.h <= top + 10) return '위';
  if (inX && c.y > top + 10 && c.y <= o.y + o.h) return '밑';
  if (inX && c.y > o.y + o.h) return '앞';
  const gap = t.x >= o.x + o.w ? t.x - (o.x + o.w) : o.x - (t.x + t.w);
  if (gap >= -2 && gap <= 44 && overlapY(t, o) > 0) return '옆';
  return null;
}

/** All (thing, reference, position) facts a mini-scene shows. */
export function facts(scene: MiniScene): { word: string; ref: string; pos: Pos }[] {
  const out: { word: string; ref: string; pos: Pos }[] = [];
  for (const t of scene.drawn)
    for (const o of scene.drawn) {
      if (t === o || o.kind !== 'object') continue;
      const pos = relation(t, o);
      if (pos) out.push({ word: t.word, ref: o.word, pos });
    }
  return out;
}
