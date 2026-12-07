import { describe, expect, it } from 'vitest';
import { PICTURE_TYPES } from '../pictures/types.ts';
import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { menuTopics } from '../../data/exercises/topic-menu.ts';
import { seeded } from '../utils.ts';
import { ALL_COURSE_WORDS, makeContext } from './context.ts';
import { contextDecides, nuanceNote, nuanceSwaps, withoutNuanceTraps } from './nuance.ts';
import { HAND_PARTICLE_ITEMS } from './particles.ts';
import { checkBuild } from './questions.ts';
import { applyAlt, parseSegs, render } from './segments.ts';
import { entryTypes, makeEntryQuestion, topicPool } from './session.ts';
import { checkSyllables, makeSyllableTask, syllablesOf } from './syllables.ts';
import { EXERCISE_TYPES, PARTICLE_TYPES, VERB_TYPES, type Question, type Seg, type SentenceItem, type Tile } from './types.ts';

const ALL_TYPES = { types: [...EXERCISE_TYPES], particleTypes: [...PARTICLE_TYPES], verbTypes: [...VERB_TYPES], pictureTypes: [...PICTURE_TYPES] };
const tiles = (segs: Seg[]): Tile[] => segs.map((seg, i) => ({ key: `t${i}`, seg }));
const build = (item: SentenceItem, ko: string) => checkBuild({ type: 'build', item, tiles: [] }, tiles(parseSegs(ko)));
const hand = (id: string) => [...HAND_ITEMS, ...HAND_PARTICLE_ITEMS].find((i) => i.id === id) as SentenceItem;

/** Full wrong sentences a choice question offers. */
function wrongSentences(q: Question): Seg[][] {
  if (q.item.kind !== 'sentence') return [];
  const segs = q.item.sentence.segs;
  if ('options' in q && q.options) {
    const wrong = (q.options as { segs?: Seg[]; correct: boolean }[]).filter((o): o is { segs: Seg[]; correct: boolean } => !o.correct && !!o.segs);
    return 'gapAt' in q ? wrong.map((o) => applyAlt(segs, { at: q.gapAt, alts: [] }, { segs: o.segs, trap: 'word-order' })) : wrong.map((o) => o.segs);
  }
  if ((q.type === 'judge' || q.type === 'p-judge') && !q.isCorrect) return [q.shown];
  if (q.type === 'error' || q.type === 'v-error') return [q.shown];
  return [];
}

describe('topic vs subject is a nuance, not a mistake', () => {
  it('no choice question offers a change of 은/는 ↔ 이/가 on the same word as wrong unless the shown context decides it', () => {
    let checked = 0;
    for (const names of ['textbook', 'twice'] as const)
      for (const seed of ['a', 'b', 'c']) {
        const ctx = makeContext({ words: ALL_COURSE_WORDS, names, unknownWords: true, formalVerbs: true, rnd: seeded(seed) });
        const rnd = seeded(`q${seed}`);
        for (const e of topicPool(menuTopics(true), ctx, 30)) {
          const item = e.item;
          if (item.kind !== 'sentence') continue;
          for (const type of entryTypes(e, ALL_TYPES)) {
            const q = makeEntryQuestion(e, type, rnd);
            if (!q) continue;
            for (const wrong of wrongSentences(q)) {
              checked++;
              if (!nuanceSwaps(item.sentence, wrong)) continue;
              // allowed only where the learner sees what decides it: a situation or a Korean question
              const shown = (type === 'p-situation' && !!item.situation) || item.context?.end === '?';
              expect(shown, `${item.id} ${type}: ${render(wrong)}`).toBe(true);
            }
          }
          if (!contextDecides(item)) for (const sl of item.sentence.slots) for (const a of sl.alts) expect(nuanceSwaps(item.sentence, applyAlt(item.sentence.segs, sl, a)), item.id).toBeUndefined();
        }
      }
    expect(checked).toBeGreaterThan(2000);
  });

  it('drops nuance-only wrong forms from items without a deciding context', () => {
    const intro = hand('p:sit-who-teacher'); // 지연 씨가 선생님이에요 with the question 누가 선생님이에요?
    expect(withoutNuanceTraps(intro)).toBe(intro);
    const bare: SentenceItem = { ...intro, situation: undefined, gap: undefined, context: undefined };
    const cleaned = withoutNuanceTraps(bare);
    expect(cleaned.sentence.slots.flatMap((s) => s.alts.map((a) => render(a.segs)))).not.toContain('는');
  });

  it('accepts 켈리가 기자예요 in tile building with a short note', () => {
    const kelly = hand('h:topic-eun-neun:2'); // 켈리는 기자예요
    expect(build(kelly, '켈리 +가 기자 +예요')).toEqual({
      correct: true,
      note: 'Gramaticky správne, ale 가 zdôrazňuje 켈리 – ako odpoveď na 누가…? Bežné konštatovanie je 켈리는.',
    });
    expect(build(kelly, '켈리 +이 기자 +예요').correct).toBe(false);
    // syllables: the whole sentence from syllables, too
    const task = makeSyllableTask(kelly, 5, { words: ALL_COURSE_WORDS, rnd: seeded('k') })!;
    const picked = syllablesOf('켈리가 기자예요').map((t, i) => ({ key: `s${i}`, seg: { t } }));
    expect(checkSyllables(task, picked)).toMatchObject({ correct: true, note: expect.stringContaining('누가') });
  });

  it('understands contractions: 제가 for 저는, 이게 for 이건', () => {
    const me = { segs: parseSegs('저 +는 학생 +이에요'), end: '.' as const, slots: [] };
    expect(nuanceNote(me, parseSegs('제가 학생 +이에요'))).toBe('Gramaticky správne, ale 제가 zdôrazňuje 저 – ako odpoveď na 누가…? Bežné konštatovanie je 저는.');
    expect(nuanceSwaps(me, parseSegs('저 +가 학생 +이에요'))).toBeUndefined();
    const thing = { segs: parseSegs('이건 책 +이에요'), end: '.' as const, slots: [] };
    expect(nuanceNote(thing, parseSegs('이게 책 +이에요'))).toContain('뭐가');
  });

  it('where the shown question decides, the other particle stays a mistake', () => {
    const who = hand('p:sit-who-teacher');
    expect(build(who, '지연_씨 +는 선생님 +이에요').correct).toBe(false);
    const task = makeSyllableTask(who, 5, { words: ALL_COURSE_WORDS, rnd: seeded('w') })!;
    const picked = syllablesOf('지연 씨는 선생님이에요').map((t, i) => ({ key: `s${i}`, seg: { t } }));
    expect(checkSyllables(task, picked).correct).toBe(false);
  });
});
