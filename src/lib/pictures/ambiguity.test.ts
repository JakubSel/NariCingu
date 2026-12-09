// The ambiguity check: for many random placements, every picture question is read back from what is drawn
// (boxes and distances of the mini-scene, not the slot data that made the question). The correct option must be
// true, and every wrong option that changes the meaning (another thing, position, distance or yes / no) must be
// false. Grammar slips (에서, a wrong particle) say the same thing and are not checked here.

import { describe, expect, it } from 'vitest';
import { LAYOUTS } from '../../data/pictures/layouts.ts';
import { wrongVariants } from '../exercises/questions.ts';
import type { Seg, TrapId } from '../exercises/types.ts';
import { seeded } from '../utils.ts';
import { drawnOf, facts, HIT_PAD, miniSceneFor, relation, stageZone, type MiniScene } from './mini.ts';
import { makePictureQuestion } from './questions.ts';
import { PICTURE_TYPES, type LayoutId, type PictureQuestion, type Placement } from './types.ts';

const SEEDS = 120;
const MEANING: ReadonlySet<TrapId> = new Set<TrapId>(['cue-mismatch', 'position-word', 'distance', 'yes-no-polarity']);
const POS = ['위', '밑', '아래', '앞', '뒤', '옆'];
const words = (segs: readonly Seg[]) => segs.map((s) => s.t.replace(/[,.!?]+$/u, ''));

/** Is "{ref} {pos}에 … {thing}" true in the drawing? */
function placeTrue(scene: MiniScene, ts: string[], thing: string): boolean {
  const i = ts.findIndex((t) => POS.includes(t));
  if (i < 1) return false;
  const pos = ts[i] === '아래' ? '밑' : ts[i];
  return facts(scene).some((f) => f.word === thing && f.ref === ts[i - 1] && f.pos === pos);
}

const DEM_ZONE: Record<string, 'near' | 'listener' | 'far'> = { 이것: 'near', 그것: 'listener', 저것: 'far' };

/** What an option claims, evaluated against the drawing. */
function optionTrue(q: PictureQuestion, scene: MiniScene, segs: readonly Seg[]): boolean {
  const ts = words(segs);
  const drawn = new Set(scene.drawn.map((d) => d.word));
  switch (q.type) {
    case 'pic-where':
      return placeTrue(scene, ts, q.highlight[0]);
    case 'pic-what': {
      // "Y가 있어요" answers the prompt "{ref} {pos}에 뭐가 있어요?"; the full variant names the place itself
      const i = ts.findIndex((t) => POS.includes(t));
      return i >= 1 ? placeTrue(scene, ts, ts[i + 2]) : placeTrue(scene, words(q.prompt.segs).slice(0, 2), ts[0]);
    }
    case 'pic-has': {
      const present = drawn.has(words(q.prompt.segs)[2]);
      const yes = ts[0] === '네';
      const there = /^있/.test(ts[ts.length - 1]);
      return yes === there && there === present;
    }
    case 'pic-two':
      return drawn.has(ts[0]) && drawn.has(ts[2]);
    case 'pic-true':
    case 'pic-tap':
    case 'pic-describe': {
      const i = ts.findIndex((t) => POS.includes(t));
      // "{ref} {pos}에 X가 있어요" or "X가 {ref} {pos}에 있어요"
      const thing = i === 1 ? ts[3] : ts[0];
      return placeTrue(scene, ts, thing);
    }
    case 'pic-this': {
      const zone = DEM_ZONE[words(q.prompt.segs)[0]];
      return ts[0] === scene.pointer && stageZone(scene, ts[0]) === zone;
    }
    case 'pic-say':
      return ts[2] === scene.pointer && stageZone(scene, ts[2]) === DEM_ZONE[ts[0]];
  }
}

const questions = (): { q: PictureQuestion; where: string }[] => {
  const out: { q: PictureQuestion; where: string }[] = [];
  for (const layout of Object.keys(LAYOUTS) as LayoutId[])
    for (const type of LAYOUTS[layout].types)
      for (let k = 0; k < SEEDS; k++) {
        const q = makePictureQuestion(type, layout, seeded(`amb-${layout}-${type}-${k}`));
        if (q) out.push({ q, where: `${layout} ${type} #${k}` });
      }
  return out;
};

describe('pictures are unambiguous', () => {
  const all = questions();

  it('makes every type on every picture', () => {
    for (const type of PICTURE_TYPES) expect(all.some(({ q }) => q.type === type), type).toBe(true);
  });

  it('draws each slot so that its position can be read from the picture', () => {
    for (const layout of Object.values(LAYOUTS))
      for (const slot of layout.slots) {
        const ref = layout.objects.find((o) => o.id === slot.ref)!;
        const word = slot.only?.[0] ?? layout.items[slot.kind]![0];
        const refWord = ref.word ?? ref.words![0];
        const p: Placement = { layout: layout.id, objects: { [ref.id]: refWord }, items: [{ word, slot: slot.id }] };
        const [thing, obj] = drawnOf(p, [word, refWord]);
        expect(relation(thing, obj), `${layout.id} ${slot.id}`).toBe(slot.pos);
      }
  });

  it('marks at most one thing, and only the one the question is about', () => {
    for (const { q, where } of all) {
      const scene = miniSceneFor(q);
      expect(q.mark.length, where).toBeLessThanOrEqual(1);
      if (scene.focus) expect(q.highlight, where).toContain(scene.focus);
      // 1–3 things; the ones to tap are large enough on a phone (≥ 44 px at 360 px width)
      expect(scene.drawn.length, where).toBeGreaterThanOrEqual(1);
      expect(scene.drawn.filter((d) => d.kind !== 'object').length, where).toBeLessThanOrEqual(3);
      const scale = 360 / scene.view.w;
      if (q.type === 'pic-tap') for (const d of scene.drawn) expect((Math.min(d.box.w, d.box.h) + HIT_PAD * 2) * scale, `${where} ${d.word}`).toBeGreaterThanOrEqual(44);
    }
  });

  it('puts near and far things in clearly different places', () => {
    for (const { q, where } of all) {
      if (!q.stage) continue;
      const scene = miniSceneFor(q);
      const zones = scene.drawn.map((d) => stageZone(scene, d.word));
      expect(new Set(zones).size, where).toBe(zones.length);
      expect(zones, where).not.toContain(null);
      expect(stageZone(scene, scene.pointer!), where).toBe(q.stage.target);
    }
  });

  it('has exactly one true answer given what is drawn and marked', () => {
    for (const { q, where } of all) {
      const scene = miniSceneFor(q);
      const s = q.item.sentence;
      expect(optionTrue(q, scene, s.segs), `${where}: correct ${words(s.segs).join(' ')}`).toBe(true);
      for (const v of wrongVariants(s)) if (v.trap && MEANING.has(v.trap)) expect(optionTrue(q, scene, v.segs), `${where}: ${v.trap} ${words(v.segs).join(' ')}`).toBe(false);
      if (q.type === 'pic-true') {
        const claim = optionTrue(q, scene, q.prompt.segs);
        expect(claim, `${where}: statement ${words(q.prompt.segs).join(' ')}`).toBe(q.isTrue);
      }
      if (q.type === 'pic-tap') {
        // everything drawn can be tapped (also furniture and buildings)
        const hits = scene.drawn.filter((d) => optionTrue(q, scene, [...q.prompt.segs.slice(0, 3), { t: d.word }, { t: '가' }, { t: '있어요' }]));
        expect(hits.map((d) => d.word), where).toEqual([q.target]);
        expect(scene.drawn.length, where).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
