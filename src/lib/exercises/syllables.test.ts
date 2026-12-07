import { describe, expect, it } from 'vitest';
import { menuTopics } from '../../data/exercises/topic-menu.ts';
import { seeded } from '../utils.ts';
import { ALL_COURSE_WORDS, makeContext, withRefs } from './context.ts';
import { itemNuanceNote } from './nuance.ts';
import { acceptedTexts, normalize, parseSegs, render } from './segments.ts';
import { drawQuestions, stepSource, topicPool } from './session.ts';
import {
  advance,
  allows,
  checkSyllables,
  makeSyllableTask,
  resolveSyllables,
  safeDistractors,
  similarSyllables,
  SPACE,
  startState,
  syllableLevels,
  soundWords,
  syllablesOf,
} from './syllables.ts';
import { ruleSection } from '../../data/pronunciation-rules.ts';
import { SYLLABLE_LEVELS, type Seg, type SentenceItem, type SyllableTask, type Tile } from './types.ts';

const opts = (seed: string) => ({ words: ALL_COURSE_WORDS, rnd: seeded(seed) });
const sentence = (id: string, ko: string, sk: string, extra: Partial<SentenceItem['sentence']> = {}): SentenceItem => ({
  kind: 'sentence',
  id,
  topicId: 'itda-eopda',
  lessonIds: [3, 5],
  register: 'polite',
  why: '',
  source: 'hand',
  sk,
  sentence: { segs: withRefs(parseSegs(ko)), end: '.', slots: [], ...extra },
});

const POOL = (['a', 'b'] as const).flatMap((seed) =>
  topicPool(menuTopics(true), makeContext({ names: 'textbook', unknownWords: true, formalVerbs: true, rnd: seeded(seed) })),
);
const SENTENCES = POOL.map((e) => e.item).filter((i): i is SentenceItem => i.kind === 'sentence');

/** Picks the tiles of an answer (correct tiles first) in order; null when the tiles do not allow it. */
function pick(task: SyllableTask, answer: string[]): Tile[] | null {
  const left = [...task.tiles].sort((a, b) => Number(!!a.trap) - Number(!!b.trap));
  const out: Tile[] = [];
  for (const t of answer) {
    const i = left.findIndex((x) => x.seg.t === t);
    if (i < 0) return null;
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}
const correctTiles = (task: SyllableTask) => task.tiles.filter((t) => !t.trap).map((t) => t.seg.t);

describe('syllables', () => {
  it('splits text into Hangul syllables', () => {
    expect(syllablesOf('우산이 있어요.')).toEqual(['우', '산', '이', '있', '어', '요']);
    expect(syllablesOf('스포츠 센터')).toEqual(['스', '포', '츠', '센', '터']);
  });

  it('look-alike syllables: with / without 받침 and a similar vowel', () => {
    const r = seeded('x');
    const sa = similarSyllables('사', r);
    expect(sa.find((c) => c.trap === 'syllable-batchim')?.t).toMatch(/^[산상살삭삼]$/);
    expect(sa.find((c) => c.trap === 'syllable-vowel')?.t).toBe('서');
    expect(similarSyllables('산', r).find((c) => c.trap === 'syllable-batchim')?.t).toBe('사');
  });

  it('drops a distractor that would allow another accepted answer', () => {
    // 휴대폰 / 핸드폰: 핸 + 드 must never both be offered
    const answers = [syllablesOf('휴대폰'), syllablesOf('핸드폰')];
    const got = safeDistractors(syllablesOf('휴대폰'), answers, [
      { t: '핸', trap: 'syllable-wrong' },
      { t: '드', trap: 'syllable-wrong' },
      { t: '후', trap: 'syllable-vowel' },
    ], 3);
    expect(got.map((c) => c.t)).toEqual(['핸', '후']);
    expect(allows(['a', 'a', 'b'], ['a', 'a'])).toBe(true);
    expect(allows(['a', 'b'], ['a', 'a'])).toBe(false);
  });
});

describe('tasks from the item pool', () => {
  it('every item offers steps 4 and 5 and most offer all five', () => {
    expect(SENTENCES.length).toBeGreaterThan(300);
    for (const i of SENTENCES) {
      const levels = syllableLevels(i);
      expect(levels, i.id).toContain(5);
    }
    const full = SENTENCES.filter((i) => syllableLevels(i).length === 5).length;
    expect(full / SENTENCES.length).toBeGreaterThan(0.4);
    for (const l of SYLLABLE_LEVELS) expect(SENTENCES.some((i) => syllableLevels(i).includes(l)), `level ${l}`).toBe(true);
  });

  it('the correct tiles build an accepted answer; no accepted answer needs a distractor', () => {
    let n = 0;
    for (const item of SENTENCES)
      for (const level of syllableLevels(item)) {
        const task = makeSyllableTask(item, level, opts(`${item.id}${level}`));
        expect(task, `${item.id} ${level}`).not.toBeNull();
        if (!task) continue;
        n++;
        expect(task.level).toBe(level);
        const all = task.tiles.map((t) => t.seg.t);
        const correct = correctTiles(task);
        expect(allows(correct, task.accepted[0].tiles), `${item.id} ${level}`).toBe(true);
        for (const a of task.accepted) if (allows(all, a.tiles)) expect(allows(correct, a.tiles), `${item.id} ${level}: ${a.text}`).toBe(true);
        expect(new Set(task.tiles.map((t) => t.key)).size).toBe(task.tiles.length);
        const built = pick(task, task.accepted[0].tiles)!;
        expect(checkSyllables(task, built).correct, `${item.id} ${level}`).toBe(true);
      }
    expect(n).toBeGreaterThan(1000);
  });

  it('a word-tile distractor in place of a correct tile never makes a correct sentence', () => {
    for (const item of SENTENCES)
      for (const level of [3, 4] as const) {
        if (!syllableLevels(item).includes(level)) continue;
        const task = makeSyllableTask(item, level, opts(`sub${item.id}${level}`))!;
        const prefix = item.sentence.segs.slice(0, item.sentence.segs.length - task.target.length);
        for (const d of task.tiles.filter((t) => t.trap))
          task.target.forEach((seg, i) => {
            if (!!seg.join !== !!d.seg.join) return;
            const segs: Seg[] = [...prefix, ...task.target.map((x, k) => (k === i ? { ...x, t: d.seg.t } : x))];
            const ok = acceptedTexts(item.sentence).includes(normalize(render(segs))) || !!itemNuanceNote(item, segs);
            expect(ok, `${item.id} ${level}: ${render(segs)}`).toBe(false);
          });
      }
  });

  it('step 2 distractors are wrong forms of the ending', () => {
    let n = 0;
    for (const item of SENTENCES.filter((i) => syllableLevels(i).includes(2)).slice(0, 200)) {
      const task = makeSyllableTask(item, 2, opts(item.id))!;
      expect(task.tiles.filter((t) => !t.trap)).toHaveLength(2);
      for (const d of task.tiles.filter((t) => t.trap)) {
        n++;
        const built = pick(task, [task.accepted[0].tiles[0], d.seg.t])!;
        expect(checkSyllables(task, built)).toMatchObject({ correct: false, trap: d.trap });
      }
    }
    expect(n).toBeGreaterThan(100);
  });
});

describe('checking', () => {
  const item = sentence('t:umbrella', '우산 +이 있어요', 'Mám dáždnik.');
  const task = makeSyllableTask(item, 5, opts('s5'))!;
  const space = (k: number): Tile => ({ key: `sp${k}`, seg: { t: SPACE } });

  it('step 5 ignores spaces and shows the right spacing as a note, not a mistake', () => {
    const plain = pick(task, syllablesOf('우산이있어요'))!;
    expect(checkSyllables(task, plain)).toEqual({ correct: true, spacing: '우산이 있어요' });
    const spaced = [...plain.slice(0, 3), space(0), ...plain.slice(3)];
    expect(checkSyllables(task, spaced)).toEqual({ correct: true });
    const odd = [...plain.slice(0, 2), space(0), ...plain.slice(2)];
    expect(checkSyllables(task, odd)).toMatchObject({ correct: true, spacing: '우산이 있어요' });
  });

  it('wrong order and wrong syllables are mistakes with their trap', () => {
    const tiles = pick(task, syllablesOf('우산이있어요'))!;
    expect(checkSyllables(task, [tiles[1], tiles[0], ...tiles.slice(2)])).toMatchObject({ correct: false, trap: 'syllable-order' });
    const d = task.tiles.find((t) => t.trap);
    if (d) expect(checkSyllables(task, [d, ...tiles.slice(1)])).toMatchObject({ correct: false, trap: d.trap });
  });

  it('an answer with correct tiles that is not finished is incomplete, without a trap', () => {
    const tiles = pick(task, syllablesOf('우산이있어요'))!;
    expect(checkSyllables(task, tiles.slice(0, 3))).toEqual({ correct: false, incomplete: true });
    expect(checkSyllables(task, [tiles[1], tiles[0]])).not.toHaveProperty('incomplete');
  });

  it('duplicate syllables work (two identical tiles)', () => {
    const banana = sentence('t:banana', '바나나 주세요', 'Banán, prosím.');
    const t1 = makeSyllableTask(banana, 1, opts('b'))!;
    expect(t1.tiles.filter((t) => t.seg.t === '나')).toHaveLength(2);
    expect(checkSyllables(t1, pick(t1, ['바', '나', '나'])!).correct).toBe(true);
    const t5 = makeSyllableTask(sentence('t:two', '이것 +은 이 우산 +이에요', 'Toto je tento dáždnik.'), 5, opts('d'))!;
    expect(t5.tiles.filter((t) => t.seg.t === '이').length).toBeGreaterThanOrEqual(3);
    expect(checkSyllables(t5, pick(t5, syllablesOf('이것은이우산이에요'))!).correct).toBe(true);
  });

  it('step 1 accepts a synonym only when its tiles are offered, and never offers them as distractors', () => {
    const phone = sentence('t:phone', '휴대폰 +이 있어요', 'Mám mobil.');
    for (let k = 0; k < 30; k++) {
      const t = makeSyllableTask(phone, 1, opts(`p${k}`))!;
      expect(t.accepted.map((a) => a.text)).toContain('핸드폰');
      expect(allows(t.tiles.map((x) => x.seg.t), syllablesOf('핸드폰'))).toBe(false);
    }
  });

  it('resolves a question for the nearest possible step', () => {
    const short = sentence('t:short', '네', 'Áno.');
    const q = resolveSyllables({ type: 'syllables', item: sentence('t:u', '우산 +이 있어요', 'Mám dáždnik.') }, 3, opts('r'));
    expect(q.type === 'syllables' && q.task?.level).toBe(3);
    expect(syllableLevels(short)).toEqual([]);
  });
});

describe('written as it sounds', () => {
  const item = sentence('t:umbrella-sound', '우산 +이 있어요', 'Je tu dáždnik.');
  const tilesOf = (text: string) => syllablesOf(text).map((t, i) => ({ key: `x${i}`, seg: { t } }));

  it('knows which words sound different from their spelling', () => {
    const [umbrella, have] = soundWords('우산이 있어요');
    expect(umbrella).toMatchObject({ from: 0, written: ['우', '산', '이'], spoken: ['우', '사', '니'], text: '우산이', latin: 'u-sa-ni' });
    expect(umbrella.rules).toContain('liaison');
    expect(have).toMatchObject({ from: 3, text: '있어요', spoken: ['이', '써', '요'] });
    expect(soundWords('사과 주세요')).toEqual([]);
  });

  it('우사니 for 우산이 is the trap "napísané tak, ako to počuť" with the liaison rule', () => {
    const task = makeSyllableTask(item, 5, opts('sound'))!;
    expect(task.tiles.some((t) => t.trap === 'syllable-sound')).toBe(true);
    const r = checkSyllables(task, tilesOf('우사니 있어요'));
    expect(r).toEqual({ correct: false, trap: 'syllable-sound', sound: [{ written: '우산이', spoken: 'u-sa-ni' }], rules: ['liaison'] });
    expect(ruleSection('liaison')).toBeDefined();
    // both words as they sound
    expect(checkSyllables(task, tilesOf('우사니 이써요')).sound?.map((s) => s.written)).toEqual(['우산이', '있어요']);
    // a different mistake is not "as it sounds"
    expect(checkSyllables(task, tilesOf('우산이 있아요')).trap).not.toBe('syllable-sound');
  });

  it('step 1 offers a spoken syllable too (독일 → 도길)', () => {
    const word = sentence('t:de', '독일 +에서 왔어요', 'Som z Nemecka.');
    const task = makeSyllableTask(word, 1, opts('w'))!;
    expect(task.target[0].t).toBe('독일');
    expect(task.tiles.map((t) => t.seg.t)).toContain('길');
    expect(checkSyllables(task, tilesOf('도길'))).toMatchObject({ correct: false, trap: 'syllable-sound', sound: [{ written: '독일' }], rules: ['liaison'] });
  });
});

describe('progression', () => {
  it('three correct in a row go one step up; a mistake keeps the step', () => {
    let s = startState(1);
    s = advance(s, true);
    s = advance(s, true);
    expect(s).toEqual({ level: 1, streak: 2, done: false });
    s = advance(s, false);
    expect(s).toEqual({ level: 1, streak: 0, done: false });
    for (let i = 0; i < 3; i++) s = advance(s, true);
    expect(s).toEqual({ level: 2, streak: 0, done: false });
    s = advance(s, false);
    expect(s.level).toBe(2);
  });

  it('three correct in a row on step 5 finish the session', () => {
    let s = startState(5);
    for (let i = 0; i < 2; i++) s = advance(s, true);
    expect(s.done).toBe(false);
    s = advance(s, true);
    expect(s).toEqual({ level: 5, streak: 3, done: true });
  });

  it('the step source makes questions for the requested step from the selected topics', () => {
    const ctx = makeContext({ names: 'textbook', unknownWords: true, rnd: seeded('st') });
    const src = stepSource({ pool: topicPool(['itda-eopda', 'juseyo'], ctx), stats: { traps: {}, items: {} }, rnd: seeded('st2') });
    for (const level of SYLLABLE_LEVELS)
      for (let k = 0; k < 10; k++) {
        const q = src.next(level)!;
        expect(['itda-eopda', 'juseyo']).toContain(q.item.topicId);
        const r = resolveSyllables(q, level, opts(`${level}${k}`));
        expect(r.type === 'syllables' && r.task?.level, `${q.item.id}`).toBe(level);
      }
  });

  it('mixed sessions can contain "Skladaj zo slabík"', () => {
    const ctx = makeContext({ names: 'textbook', unknownWords: true, rnd: seeded('mx') });
    const qs = drawQuestions({
      pool: topicPool(['itda-eopda'], ctx),
      setup: { types: ['syllables', 'judge'], particleTypes: [], verbTypes: [], pictureTypes: [] },
      count: 10,
      stats: { traps: {}, items: {} },
      rnd: seeded('mx2'),
    });
    expect(qs.filter((q) => q.type === 'syllables').length).toBeGreaterThanOrEqual(4);
  });
});
