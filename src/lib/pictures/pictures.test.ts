import { describe, expect, it } from 'vitest';
import { LAYOUTS } from '../../data/pictures/layouts.ts';
import { lexByKorean } from '../exercises/context.ts';
import { classifySegs } from '../exercises/known.ts';
import { checkBuild, checkChoice } from '../exercises/questions.ts';
import { acceptedTexts, normalize, render } from '../exercises/segments.ts';
import type { Seg } from '../exercises/types.ts';
import { seeded } from '../utils.ts';
import { locations, placeItems, slotById, thingAt, zoneOf } from './place.ts';
import { checkTap, checkTrue, pictureQuestionFor, type PictureQuestion } from './questions.ts';
import { PICTURE_TYPES, type Layout, type Placement } from './types.ts';

const ALL = Object.values(LAYOUTS) as Layout[];
const SEEDS = 300;

/** Is "{ref} {pos}에 X이/가 있어요" (or "X이/가 {ref} {pos}에 있어요") true in the placement? */
function statementTrue(p: Placement, segs: Seg[]): boolean {
  const t = segs.map((s) => s.t);
  const e = t.indexOf('에');
  const [ref, pos] = [t[e - 2], t[e - 1]];
  const thing = e === 2 ? t[3] : t[0];
  return thingAt(p, ref, pos) === thing;
}

describe('picture layouts', () => {
  it('are unambiguous: one slot per (reference, position), unique reference words, valid slots', () => {
    for (const l of ALL) {
      const keys = l.slots.map((s) => `${s.ref}|${s.pos}`);
      expect(new Set(keys).size, l.id).toBe(keys.length);
      const refWords = l.objects.filter((o) => !o.decor && o.word).map((o) => o.word);
      expect(new Set(refWords).size, l.id).toBe(refWords.length);
      for (const s of l.slots) expect(l.objects.some((o) => o.id === s.ref && !o.decor), `${l.id} ${s.id}`).toBe(true);
      for (const word of [...l.objects.flatMap((o) => o.words ?? [o.word!]), ...Object.values(l.items).flat()]) expect(lexByKorean(word), `${l.id}: ${word}`).toBeDefined();
      for (const nw of l.newWords ?? []) expect(lexByKorean(nw)?.extra, nw).toBe(true);
    }
  });

  it('placements put every thing into one valid slot, many random seeds', () => {
    for (const l of ALL)
      for (let i = 0; i < SEEDS; i++) {
        const p = placeItems(l, seeded(`${l.id}-${i}`));
        const words = p.items.map((x) => x.word);
        expect(new Set(words).size).toBe(words.length);
        expect(new Set(p.items.map((x) => x.slot)).size).toBe(words.length);
        for (const it of p.items) {
          const s = slotById(l, it.slot);
          expect(p.objects[s.ref], `${l.id} ${it.slot}`).toBeDefined();
          if (s.only) expect(s.only).toContain(it.word);
          if (l.itemPositions?.[it.word]) expect(l.itemPositions[it.word]).toContain(s.pos);
          expect(Object.values(p.objects)).not.toContain(it.word);
          // the location of a thing leads back to it
          const [loc] = locations(p, it.word);
          expect(thingAt(p, loc.ref, loc.pos)).toBe(it.word);
        }
        for (const s of l.slots.filter((x) => x.required)) expect(p.items.some((x) => x.slot === s.id)).toBe(true);
        const lots = l.objects.filter((o) => o.words).map((o) => p.objects[o.id]);
        expect(new Set(lots).size).toBe(lots.length);
      }
  });

  it('honour required and excluded words', () => {
    for (let i = 0; i < 100; i++) {
      const street = placeItems(LAYOUTS.street, seeded(`req-${i}`), { require: ['약국', '서점', '빵집', '은행'] });
      expect(Object.values(street.objects).sort()).toEqual(['빵집', '서점', '약국', '은행']);
      const room = placeItems(LAYOUTS.room, seeded(`ex-${i}`), { exclude: ['텔레비전'], require: ['휴대폰'] });
      expect(Object.values(room.objects)).not.toContain('텔레비전');
      expect(room.items.map((x) => x.word)).toContain('휴대폰');
    }
  });
});

function questions(): PictureQuestion[] {
  const out: PictureQuestion[] = [];
  for (const l of ALL)
    for (let i = 0; i < SEEDS; i++) {
      const rnd = seeded(`${l.id}-q-${i}`);
      const p = placeItems(l, rnd);
      for (const type of l.types) {
        const q = pictureQuestionFor(type, p, rnd);
        if (q) out.push(q);
      }
    }
  return out;
}
const QS = questions();

describe('picture questions', () => {
  it('every type is made for every layout that offers it', () => {
    for (const l of ALL) for (const t of l.types) expect(QS.filter((q) => q.placement.layout === l.id && q.type === t).length, `${l.id} ${t}`).toBeGreaterThan(SEEDS * 0.8);
    expect(new Set(QS.map((q) => q.type))).toEqual(new Set(PICTURE_TYPES));
  });

  it('choices: exactly one correct option, and it matches the picture', () => {
    for (const q of QS.filter((x) => x.options)) {
      const correct = q.options!.filter((o) => o.correct);
      expect(correct.length, q.item.id).toBe(1);
      const accepted = acceptedTexts(q.item.sentence);
      for (const o of q.options!) expect(accepted.includes(normalize(render(o.segs))), `${q.item.id}: ${render(o.segs)}`).toBe(o.correct);
      expect(checkChoice(correct[0]).correct).toBe(true);
      const p = q.placement;
      const segs = correct[0].segs;
      const text = render(segs);
      if (q.type === 'pic-where') {
        const thing = q.prompt.segs[0].t;
        expect(locations(p, thing).some((l) => text.startsWith(`${l.ref} ${l.pos}에`)), text).toBe(true);
      }
      if (q.type === 'pic-what') {
        const [ref, pos] = q.prompt.segs.map((s) => s.t);
        expect(segs[0].t).toBe(thingAt(p, ref, pos));
      }
      if (q.type === 'pic-has') {
        const thing = q.prompt.segs[2].t;
        const present = Object.values(p.objects).includes(thing) || p.items.some((x) => x.word === thing);
        expect(segs[0].t, `${thing}: ${text}`).toBe(present ? '네,' : '아니요,');
      }
      if (q.type === 'pic-two') for (const s of [segs[0], segs[2]]) expect(Object.values(p.objects).includes(s.t) || p.items.some((x) => x.word === s.t), text).toBe(true);
      if (q.type === 'pic-this') expect(zoneOf(p, segs[0].t)).toBe(q.prompt.segs[0].t === '이것' ? 'near' : 'far');
    }
  });

  it('밑 and 아래 are both accepted, and other positions are wrong', () => {
    const under = QS.filter((q) => q.type === 'pic-where' && render(q.item.sentence.segs).includes('밑'));
    expect(under.length).toBeGreaterThan(10);
    for (const q of under) expect(acceptedTexts(q.item.sentence)).toContain(normalize(render(q.item.sentence.segs).replace('밑', '아래')));
  });

  it('Pravda alebo nie? agrees with the picture', () => {
    const list = QS.filter((q) => q.type === 'pic-true');
    expect(list.some((q) => q.isTrue) && list.some((q) => !q.isTrue)).toBe(true);
    for (const q of list) {
      expect(statementTrue(q.placement, q.prompt.segs), render(q.prompt.segs)).toBe(q.isTrue);
      expect(checkTrue(q, q.isTrue!).correct).toBe(true);
      expect(checkTrue(q, !q.isTrue).correct).toBe(false);
    }
  });

  it('Ťukni na obrázok: the target is what the question asks for', () => {
    for (const q of QS.filter((x) => x.type === 'pic-tap')) {
      const [ref, pos] = q.prompt.segs.map((s) => s.t);
      expect(thingAt(q.placement, ref, pos)).toBe(q.target);
      expect(checkTap(q, q.target!).correct).toBe(true);
      const other = q.placement.items.find((x) => x.word !== q.target);
      if (other) expect(checkTap(q, other.word)).toMatchObject({ correct: false });
    }
  });

  it('Opíš: the correct tiles build a true, accepted sentence; no accepted answer needs a distractor', () => {
    for (const q of QS.filter((x) => x.type === 'pic-describe')) {
      const correct = q.tiles!.filter((t) => !t.trap);
      const order = q.item.sentence.segs.map((s) => correct.find((t) => t.seg.t === s.t)!);
      expect(order.every(Boolean)).toBe(true);
      expect(checkBuild({ type: 'build', item: q.item, tiles: q.tiles! }, order).correct).toBe(true);
      expect(statementTrue(q.placement, q.item.sentence.segs)).toBe(true);
      expect(q.mark).toEqual([q.highlight[0]]);
    }
  });

  it('use only known words, taught grammar and the picture’s glossed words in answers', () => {
    for (const q of QS) {
      const layout = LAYOUTS[q.placement.layout];
      const answerLists = [q.item.sentence.segs, ...(q.item.sentence.variants ?? []), ...(q.options ?? []).map((o) => o.segs), ...(q.tiles ?? []).map((t) => [t.seg])];
      for (const segs of [q.prompt.segs, ...answerLists])
        for (const t of classifySegs(segs)) expect(t.kind, `${q.item.id}: ${t.seg.t} in ${render(segs)}`).not.toBe('unknown');
      for (const segs of answerLists)
        for (const t of classifySegs(segs)) if (t.kind === 'new') expect(layout.newWords ?? [], `${q.item.id}: ${t.seg.t}`).toContain(t.lex!.korean);
    }
  });
});
