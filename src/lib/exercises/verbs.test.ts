import { describe, expect, it } from 'vitest';
import extraWords from '../../data/extra-words.json';
import { PRACTICE_VERBS } from '../../data/exercises/practice-verbs.ts';
import { TRAP_IDS } from '../../data/exercises/traps.ts';
import { grammarTopic } from '../../data/grammar/topics.ts';
import { seeded } from '../utils.ts';
import { acceptedForms, conjugate } from '../verbs/conjugate.ts';
import { COURSE_LESSONS, makeContext, type ExerciseSetup } from './context.ts';
import { correctSentence, isVerbItemQuestion } from './questions.ts';
import { render, w } from './segments.ts';
import { buildSession } from './session.ts';
import { EXERCISE_TYPES, PARTICLE_TYPES, VERB_TYPES, type Question, type Tile, type VerbItem } from './types.ts';
import { checkVerbBuild, decisiveRule, makeVerbQuestion, PRACTICE_SHARE, VERB_SHARE, verbPool, verbTypes, verbWhy, type VerbPoolItem } from './verbs.ts';

const ALL = [...COURSE_LESSONS];
const ctx = (opts: { lessons?: number[]; formal?: boolean; seed?: string } = {}) =>
  makeContext({ setup: { lessons: opts.lessons ?? ALL, scope: 'all' }, names: 'textbook', unknownWords: true, formalVerbs: opts.formal ?? false, rnd: seeded(opts.seed ?? 'v') });
const pool = (opts: Parameters<typeof ctx>[0] = {}, practice = true) => {
  const p = verbPool(ctx(opts), { practice });
  return [...p.course, ...p.practice];
};
const verbItems = (items: VerbPoolItem[]) => items.filter((i): i is VerbItem => i.kind === 'verb');

describe('verb pool', () => {
  it('needs the lesson of 아요 / 어요', () => {
    expect(pool({ lessons: [1, 2, 3, 4, 5, 6] })).toEqual([]);
    expect(pool({ lessons: [7] }).length).toBeGreaterThan(0);
  });

  it('uses course verbs in scope; practice verbs only in the drill', () => {
    const p = verbPool(ctx(), { practice: false });
    expect(p.practice).toEqual([]);
    const heads = new Set(verbItems(p.course).map((i) => i.verb.dictionary));
    for (const h of ['먹다', '마시다', '공부하다', '가르치다', '쉬다']) expect(heads.has(h), h).toBe(true);
    const drill = verbPool(ctx(), { practice: true });
    expect(verbItems(drill.practice).every((i) => i.verb.practice && PRACTICE_VERBS.includes(i.verb.dictionary))).toBe(true);
  });

  it('every practice verb has a Slovak meaning for the word popover', () => {
    const extra = new Set(extraWords.entries.map((e) => e.korean));
    for (const v of PRACTICE_VERBS) expect(extra.has(v), v).toBe(true);
  });

  it('has only polite items while the formal setting is off', () => {
    expect(pool().every((i) => i.register === 'polite')).toBe(true);
    const formal = pool({ formal: true });
    expect(formal.some((i) => i.register === 'formal')).toBe(true);
  });

  it('keeps irregular or untaught conjugations out (알다 has no formal items)', () => {
    const items = verbItems(pool({ formal: true }));
    expect(conjugate('알다', 'formal').taught).toBe(false);
    // 알다 is course vocabulary from lesson 8 on.
    if (items.some((i) => i.verb.dictionary === '알다')) {
      expect(items.some((i) => i.verb.dictionary === '알다' && i.verb.form === 'polite')).toBe(true);
      expect(items.some((i) => i.verb.dictionary === '알다' && i.verb.form !== 'polite')).toBe(false);
    }
    for (const i of items) expect(conjugate(i.verb.dictionary, i.verb.form).taught, i.id).toBe(true);
  });

  it('uses existing topics and trap ids', () => {
    for (const i of pool({ formal: true })) {
      expect(grammarTopic(i.topicId), i.id).toBeTruthy();
      for (const s of i.kind === 'sentence' ? i.sentence.slots : []) for (const a of s.alts) expect(TRAP_IDS).toContain(a.trap);
    }
  });
});

describe('verb questions', () => {
  const all = pool({ formal: true, seed: 'q' });
  const rnd = seeded('questions');

  it('every item supports some type and every question can be built', () => {
    let n = 0;
    for (const item of all) {
      const types = verbTypes(item);
      expect(types.length, item.id).toBeGreaterThan(0);
      for (const t of types) {
        expect(makeVerbQuestion(item, t, rnd, all), `${item.id} ${t}`).not.toBeNull();
        n++;
      }
    }
    expect(n).toBeGreaterThan(100);
  });

  it('Vytvor tvar: one correct option, wrong options are real traps and never accepted forms', () => {
    for (const item of verbItems(all)) {
      const q = makeVerbQuestion(item, 'v-form', rnd, all) as Extract<Question, { type: 'v-form' }>;
      const c = conjugate(item.verb.dictionary, item.verb.form);
      const ok = acceptedForms(c);
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.segs[0].t)).size, item.id).toBe(q.options.length);
      for (const o of q.options.filter((x) => !x.correct)) {
        expect(o.trap, item.id).toBeTruthy();
        expect(ok, `${item.id}: ${o.segs[0].t}`).not.toContain(o.segs[0].t.replace(/\?$/, ''));
      }
    }
  });

  it('never offers 보아요, 마시어요 or 배우어요 as wrong', () => {
    const texts = verbItems(all).flatMap((item) => (makeVerbQuestion(item, 'v-form', rnd, all) as Extract<Question, { type: 'v-form' }>).options.filter((o) => !o.correct).map((o) => o.segs[0].t));
    for (const u of ['보아요', '마시어요', '배우어요', '공부하여요']) expect(texts).not.toContain(u);
  });

  it('Doplň do vety: the gap options make one correct sentence, the context sets the register', () => {
    for (const item of all) {
      if (item.kind !== 'sentence') continue;
      const q = makeVerbQuestion(item, 'v-fill', rnd, all) as Extract<Question, { gapAt: number }>;
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      if (item.context) {
        const ask = render(item.context.segs);
        expect(item.register === 'formal' ? ask.endsWith('합니까') : ask.endsWith('해요'), item.id).toBe(true);
      } else expect(item.sentence.slots.flatMap((s) => s.alts).some((a) => a.trap === 'register-mismatch'), item.id).toBe(false);
      for (const o of q.options.filter((x) => !x.correct)) expect(acceptedForms(conjugate(item.verb!.dictionary, item.verb!.form))).not.toContain(o.segs[0].t);
    }
  });

  it('Ktoré pravidlo?: exactly one correct rule', () => {
    for (const item of verbItems(all)) {
      const q = makeVerbQuestion(item, 'v-rule', rnd, all) as Extract<Question, { type: 'v-rule' }>;
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.rule)).size).toBe(q.options.length);
    }
    expect(decisiveRule(conjugate('가다', 'polite'))).toBe('merge-same');
    expect(decisiveRule(conjugate('먹다', 'polite'))).toBe('ending-eo');
    expect(decisiveRule(conjugate('공부하다', 'polite'))).toBe('ending-hae');
    expect(decisiveRule(conjugate('마시다', 'polite'))).toBe('merge-yeo');
    expect(decisiveRule(conjugate('읽다', 'formal'))).toBe('formal-seumnida');
  });

  it('Späť na slovník: one correct dictionary form, distinct options', () => {
    for (const item of verbItems(all)) {
      const q = makeVerbQuestion(item, 'v-back', rnd, all) as Extract<Question, { type: 'v-back' }>;
      expect(q.options.filter((o) => o.correct).map((o) => o.segs[0].t)).toEqual([item.verb.dictionary]);
      expect(new Set(q.options.map((o) => o.segs[0].t)).size).toBe(q.options.length);
    }
  });

  it('the feedback answer is the form (or the dictionary form for Späť na slovník)', () => {
    const item = verbItems(all).find((i) => i.verb.dictionary === '보다' && i.verb.form === 'polite')!;
    expect(render(correctSentence(makeVerbQuestion(item, 'v-form', rnd, all)!).segs)).toBe('봐요');
    const back = makeVerbQuestion(item, 'v-back', rnd, all)!;
    expect(isVerbItemQuestion(back)).toBe(true);
    expect(render(correctSentence(back).segs)).toBe('보다');
  });
});

describe('Poskladaj tvar', () => {
  const item = (dictionary: string, form: VerbItem['verb']['form'] = 'polite'): VerbItem => ({
    kind: 'verb', id: 't', topicId: 'present-ayo-eoyo', lessonIds: [7], register: 'polite', why: '', source: 'gen', meaning: '', ref: 'x:t',
    verb: { dictionary, form, practice: false },
  });
  const build = (dictionary: string, pieces: string[], form?: VerbItem['verb']['form']) => {
    const q = makeVerbQuestion(item(dictionary, form), 'v-build', seeded('b'))! as Extract<Question, { type: 'v-build' }>;
    const order = pieces.map((p, i) => q.tiles.find((t) => t.seg.t === p) ?? ({ key: `x${i}`, seg: i ? { t: p, join: true } : w(p) } as Tile));
    for (const p of pieces) expect(q.tiles.map((t) => t.seg.t), `${dictionary}: tile ${p}`).toContain(p);
    return checkVerbBuild(q, order);
  };

  it('accepts the standard form', () => {
    expect(build('먹다', ['먹', '어요'])).toEqual({ correct: true });
    expect(build('마시다', ['마셔', '요'])).toEqual({ correct: true });
    expect(build('가다', ['가', '요'])).toEqual({ correct: true });
    expect(build('공부하다', ['공부해', '요'])).toEqual({ correct: true });
    expect(build('가다', ['갑', '니다'], 'formal')).toEqual({ correct: true });
    expect(build('먹다', ['먹', '습니까'], 'formalQuestion')).toEqual({ correct: true });
  });

  it('accepts an unusual but correct form with a note', () => {
    const r = build('마시다', ['마시', '어요']);
    expect(r.correct).toBe(true);
    expect(r.note).toContain('마셔요');
  });

  it('reports the trap of a wrong form', () => {
    expect(build('먹다', ['먹', '아요'])).toMatchObject({ correct: false, trap: 'ayo-eoyo' });
    expect(build('가다', ['가', '아요'])).toMatchObject({ correct: false, trap: 'verb-missing-contraction' });
    expect(build('공부하다', ['공부하', '아요'])).toMatchObject({ correct: false, trap: 'verb-haeyo' });
    expect(build('가다', ['가', '습니다'], 'formal')).toMatchObject({ correct: false, trap: 'verb-formal-batchim' });
    expect(build('먹다', ['먹', 'ㅂ니다'], 'formal')).toMatchObject({ correct: false, trap: 'verb-formal-batchim' });
  });
});

describe('verb sessions', () => {
  const base: ExerciseSetup = {
    lessons: ALL, supplement: true, scope: 'all', types: [...EXERCISE_TYPES], particles: false, particleTypes: [], verbs: false, verbTypes: [...VERB_TYPES], length: 20,
  };
  const session = (s: ExerciseSetup, seed: string, formal = false) =>
    buildSession({ setup: s, ctx: makeContext({ setup: s, names: 'textbook', unknownWords: true, formalVerbs: formal, rnd: seeded(seed) }), stats: { traps: {}, items: {} } });
  const isVerbQ = (q: Question) => q.type.startsWith('v-');

  it('the drill has only verb questions, practice verbs at most their share', () => {
    for (const seed of ['a', 'b', 'c']) {
      const qs = session({ ...base, verbs: true }, seed);
      expect(qs.length).toBe(20);
      expect(qs.every(isVerbQ)).toBe(true);
      const practice = qs.filter((q) => q.item.verb?.practice);
      expect(practice.length).toBeLessThanOrEqual(Math.floor(20 * PRACTICE_SHARE));
    }
  });

  it('drill with particles: both halves', () => {
    const qs = session({ ...base, verbs: true, particles: true, particleTypes: [...PARTICLE_TYPES] }, 'mix');
    expect(qs.filter(isVerbQ).length).toBe(10);
    expect(qs.filter((q) => q.type.startsWith('p-')).length).toBe(10);
  });

  it('lesson sessions: verb items at most 30 % (25 % next to particles), none before lesson 7', () => {
    for (const length of [10, 15, 20] as const) {
      const qs = session({ ...base, lessons: [7], length }, `l${length}`);
      expect(qs.filter(isVerbQ).length).toBeGreaterThan(0);
      expect(qs.filter(isVerbQ).length).toBeLessThanOrEqual(Math.floor(length * VERB_SHARE));
      const mixed = session({ ...base, lessons: [7], length, particleTypes: [...PARTICLE_TYPES] }, `m${length}`);
      expect(mixed.filter(isVerbQ).length).toBeLessThanOrEqual(Math.floor(length * 0.25));
      expect(mixed.filter((q) => q.type.startsWith('p-')).length).toBeLessThanOrEqual(Math.floor(length * 0.25));
    }
    expect(session({ ...base, lessons: [3, 4, 5] }, 'early').filter(isVerbQ)).toEqual([]);
  });

  it('with the formal setting off, no formal verb drilling anywhere (입니다 / 있습니다 items stay)', () => {
    for (const seed of ['f1', 'f2', 'f3']) {
      const qs = [...session({ ...base, verbs: true }, seed), ...session({ ...base, lessons: [5, 6, 7] }, seed)];
      for (const q of qs) {
        if (q.item.verb) expect(q.item.register, q.item.id).toBe('polite');
        if (q.item.topicId === 'present-ayo-eoyo') expect(q.item.register, q.item.id).toBe('polite');
      }
    }
    const formal = session({ ...base, lessons: [5] }, 'itda');
    expect(formal.some((q) => q.item.register === 'formal')).toBe(true);
  });

  it('explains the steps in "why"', () => {
    expect(verbWhy(conjugate('먹다', 'polite'))).toBe('먹다 → kmeň 먹 → ㅓ → 어요 → 먹어요');
    expect(verbWhy(conjugate('공부하다', 'polite'))).toBe('공부하다 → kmeň 공부하 → 하 → 해요 → 공부해요');
  });
});
