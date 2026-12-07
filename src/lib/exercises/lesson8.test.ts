import { describe, expect, it } from 'vitest';
import { seeded } from '../utils.ts';
import { makeContext } from './context.ts';
import { generateItems, negateSk } from './generators.ts';
import { render } from './segments.ts';
import type { Item, SentenceItem } from './types.ts';

const ctx = (lessons: number[], formalVerbs = true, seed = 'l8') =>
  makeContext({ knownLesson: Math.max(...lessons), names: 'textbook', unknownWords: true, formalVerbs, rnd: seeded(seed) });
const L8 = [1, 2, 3, 4, 5, 6, 7, 8];
const items = (topic: string, c = ctx(L8)) => generateItems(topic, c, 40) as SentenceItem[];
const text = (i: Item) => (i.kind === 'sentence' ? render(i.sentence.segs, i.sentence.end) : '');
const traps = (i: SentenceItem) => i.sentence.slots.flatMap((s) => s.alts.map((a) => a.trap));

describe('lesson 8 generators', () => {
  it('produce items for every lesson 8 topic, all tied to lesson 8', () => {
    for (const t of ['negation-an', 'place-eseo', 'destination-e-gayo', 'position-nouns']) {
      expect(items(t).length, t).toBeGreaterThan(5);
      for (const i of items(t)) expect(i.lessonIds, i.id).toContain(8);
    }
  });

  it('negation: 안 right before the verb, split 하다 verbs, never 안 있어요 / 안 이에요', () => {
    const all = items('negation-an');
    for (const i of all) {
      expect(text(i)).not.toMatch(/안 (있|이에요|입니다)/);
      expect(text(i), i.id).toMatch(/ 안 \S+[.?]$/);
      expect(traps(i).some((t) => t === 'an-position' || t === 'an-hada-split'), i.id).toBe(true);
    }
    const split = all.filter((i) => traps(i).includes('an-hada-split'));
    expect(split.length).toBeGreaterThan(0);
    for (const i of split) expect(text(i), i.id).toMatch(/(공부|운동|일|요리|쇼핑|구경|아르바이트) 안 (해요|합니다)\.$/);
    expect(all.some((i) => /공부 안 해요\.$/.test(text(i)) || !/공부/.test(text(i)))).toBe(true);
  });

  it('에서 marks the place of an action and has the 에 trap', () => {
    for (const i of items('place-eseo')) {
      expect(text(i), i.id).toMatch(/에서 /);
      expect(text(i)).not.toMatch(/에서 (있|없)/);
      expect(traps(i)).toContain('e-vs-eseo');
    }
  });

  it('에 가요 / 와요 marks the destination', () => {
    for (const i of items('destination-e-gayo')) {
      expect(text(i), i.id).toMatch(/에 (가요|와요|갑니다|옵니다)\.$/);
      expect(traps(i)).toContain('e-vs-eseo');
      expect(i.sk).toMatch(/ (ide|príde) (do|na) |domov/);
    }
  });

  it('position words follow the noun, and buildings only use 앞 / 뒤 / 옆', () => {
    const all = items('position-nouns');
    for (const i of all) {
      expect(text(i), i.id).toMatch(/ (위|아래|밑|앞|뒤|옆)에 (있어요|있습니다)\.$/);
      expect(text(i)).not.toMatch(/(은행|우체국|도서관|약국|빵집) (위|아래|밑)에/);
    }
    expect(all.some((i) => traps(i).includes('position-order'))).toBe(true);
  });

  it('formal verb forms only with the "Formálne tvary slovies" setting', () => {
    for (const t of ['negation-an', 'place-eseo', 'destination-e-gayo']) {
      expect(items(t, ctx(L8, false)).every((i) => i.register === 'polite'), t).toBe(true);
      expect(items(t).some((i) => i.register === 'formal'), t).toBe(true);
    }
  });

  it('negates the Slovak verb phrase', () => {
    expect(negateSk('číta knihu')).toBe('nečíta knihu');
    expect(negateSk('si prezerá okolie')).toBe('si neprezerá okolie');
    expect(negateSk('sa stretáva s kamarátom')).toBe('sa nestretáva s kamarátom');
  });
});
