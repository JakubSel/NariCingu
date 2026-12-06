import { describe, expect, it } from 'vitest';
import { CONTRAST_SPECS, PARTICLE_SPECS } from '../../data/exercises/particle-items.ts';
import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { NAME_SETS, type NameSet } from '../../data/exercises/names.ts';
import { TRAP_IDS } from '../../data/exercises/traps.ts';
import { chapterById } from '../../data/grammar/chapters.ts';
import { grammarTopic } from '../../data/grammar/topics.ts';
import { breakdown, particleRole } from '../grammar/breakdown.ts';
import { particle } from '../grammar/forms.ts';
import { seeded } from '../utils.ts';
import { makeContext, type ExerciseSetup } from './context.ts';
import { generateItems, TOPIC_TEMPLATES } from './generators.ts';
import { nuanceNote } from './nuance.ts';
import { checkContrast, checkRoles, HAND_PARTICLE_ITEMS, makeParticleQuestion, PARTICLE_LESSON, particlePool, particleTypes, type ParticleItem } from './particles.ts';
import { checkBuild, wrongVariants } from './questions.ts';
import { acceptedTexts, applyAlt, normalize, parseSegs, render } from './segments.ts';
import { buildSession, PARTICLE_SHARE, particleLesson, sessionTopics } from './session.ts';
import { EXERCISE_TYPES, PARTICLE_TYPES, type SentenceItem, type Seg, type Tile } from './types.ts';

const ALL = [1, 2, 3, 4, 5, 6, 7];
const pool = (names: NameSet, seed: string, lessons = ALL, unknownWords = true) =>
  particlePool(makeContext({ setup: { lessons, scope: 'all' }, names, unknownWords, rnd: seeded(seed) }), 30);

const ITEMS: ParticleItem[] = [...HAND_PARTICLE_ITEMS, ...['a', 'b', 'c'].flatMap((s) => [...pool('textbook', s), ...pool('twice', s)])];
const SENTENCES = ITEMS.filter((i): i is SentenceItem => i.kind === 'sentence');
const hand = (slug: string) => HAND_PARTICLE_ITEMS.find((i) => i.id === `p:${slug}`) as SentenceItem;
const asTiles = (segs: Seg[]): Tile[] => segs.map((seg, i) => ({ key: String(i), seg }));
const build = (item: SentenceItem, ko: string) => checkBuild({ type: 'p-build', item, tiles: [] }, asTiles(parseSegs(ko)));
const PARTICLE_OF: Record<string, 'topic' | 'subject' | 'object'> = { 은: 'topic', 는: 'topic', 이: 'subject', 가: 'subject', 을: 'object', 를: 'object' };

describe('particle items', () => {
  it('have stable unique ids, chapter topics and known traps', () => {
    const slugs = [...PARTICLE_SPECS, ...CONTRAST_SPECS].map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const i of ITEMS) {
      const topic = grammarTopic(i.topicId);
      expect(topic?.chapter && chapterById(topic.chapter), i.id).toBeTruthy();
      expect(i.particle!.roles.length + i.particle!.trapIds.length, i.id).toBeGreaterThan(0);
      for (const t of i.particle!.trapIds) expect(TRAP_IDS, i.id).toContain(t);
      expect(particleTypes(i).length, i.id).toBeGreaterThan(0);
    }
    expect(new Set(ITEMS.map((i) => i.id.replace(/:.*/, '')))).toEqual(new Set(['p', 'g']));
  });

  it('every type and every new trap is covered', () => {
    expect(new Set(ITEMS.flatMap(particleTypes))).toEqual(new Set(PARTICLE_TYPES));
    const traps = new Set(ITEMS.flatMap((i) => i.particle!.trapIds));
    for (const t of ['particle-role-object', 'slovak-accusative-with-iss', 'question-word-topic', 'contraction-nuga', 'je-subject', 'double-particle', 'topic-vs-subject', 'topic-vs-subject-answer', 'contrast-nuance', 'ending-topic', 'ending-subject', 'ending-object',
      'ui-order', 'do-man-replace', 'ending-euro', 'euro-rieul', 'company-vs-means', 'ending-and', 'ege-vs-e', 'kke-honorific', 'kkaji-from-to', 'boda-order', 'ending-vocative', 'vocative-polite'])
      expect(traps.has(t as never), t).toBe(true);
  });

  it('never mark 도 / 만 after 에 or 에서 as wrong', () => {
    for (const i of SENTENCES)
      for (const sl of i.sentence.slots)
        for (const a of sl.alts) expect(render(a.segs), i.id).not.toMatch(/에(서)?(도|만)$/);
    expect(render(hand('do-eseo').sentence.segs)).toBe('도서관에서도 공부해요');
  });

  it('practise 로 after ㄹ with course words (lesson 8), even with unknown words off', () => {
    const items = pool('textbook', 'off', [1, 2, 3, 4, 5, 6, 7, 8], false).filter((i) => i.kind === 'sentence' && i.particle!.trapIds.includes('euro-rieul'));
    expect(items.map((i) => i.id).sort()).toEqual(['p:euro-classroom', 'p:euro-salon', 'p:euro-toilet']);
  });

  it('use the correct particle form after every word', () => {
    for (const i of ITEMS)
      for (const segs of i.kind === 'contrast' ? i.pair.map((p) => p.segs) : [i.sentence.segs, ...(i.sentence.variants ?? []), ...(i.context ? [i.context.segs] : [])])
        segs.forEach((s, k) => {
          const kind = s.join ? PARTICLE_OF[s.t] : undefined;
          if (kind) expect(s.t, `${i.id}: ${segs[k - 1].t}`).toBe(particle(segs[k - 1].t, kind));
        });
  });

  it('breakdown covers the whole sentence, labels match the particles and the last phrase is the verb', () => {
    for (const i of SENTENCES) {
      const chunks = breakdown(i.sentence.segs);
      expect(chunks.flatMap((c) => c.segs), i.id).toEqual(i.sentence.segs.filter((s) => s.t));
      expect(chunks[chunks.length - 1].role, i.id).toBe('verb');
      for (const c of chunks) {
        const r = particleRole(c.segs[c.segs.length - 1]);
        if (r) expect(c.role === r || (r === 'subject' && c.role === 'complement'), i.id).toBe(true);
      }
    }
  });

  it('have at most one unknown word, none when switched off; the tested noun is never unknown', () => {
    for (const i of SENTENCES) {
      expect(i.sentence.segs.filter((s) => s.ref?.startsWith('x:')).length, i.id).toBeLessThanOrEqual(1);
      // Exception: no course noun ends in ㄹ and works as a means, so the 로-after-ㄹ item uses 지하철.
      for (const sl of i.sentence.slots)
        if (i.sentence.segs[sl.at].join && !sl.alts.some((a) => a.trap === 'euro-rieul')) expect(i.sentence.segs[sl.at - 1].ref?.startsWith('x:') ?? false, i.id).toBe(false);
    }
    for (const i of pool('textbook', 'off', ALL, false))
      for (const s of i.kind === 'contrast' ? i.pair.flatMap((p) => p.segs) : [...i.sentence.segs, ...(i.context?.segs ?? [])]) expect(s.ref?.startsWith('x:') ?? false, i.id).toBe(false);
  });

  it('state only true facts about TWICE members', () => {
    let checked = 0;
    for (const i of pool('twice', 'facts')) {
      if (i.kind !== 'sentence') continue;
      const text = render(i.sentence.segs);
      const p = NAME_SETS.twice.find((x) => text.startsWith(x.name));
      const job = /([가-힣]+)(이에요|예요|입니다)$/.exec(text)?.[1];
      if (p && job && job !== '리더') expect(job, text).toBe(p.job), checked++;
      if (job === '리더') expect(p?.name).toBe('지효');
    }
    expect(checked).toBeGreaterThan(5);
  });
});

describe('particle correctness rules', () => {
  it('a sentence marked wrong is never merely a nuance (outside situations)', () => {
    const ctx = makeContext({ setup: { lessons: ALL, scope: 'all' }, names: 'textbook', unknownWords: true, rnd: seeded('n') });
    const others = [...HAND_ITEMS, ...Object.keys(TOPIC_TEMPLATES).flatMap((t) => generateItems(t, ctx, 30))].filter((i): i is SentenceItem => i.kind === 'sentence');
    for (const i of [...SENTENCES.filter((x) => x.gap === undefined), ...others])
      for (const v of wrongVariants(i.sentence)) expect(nuanceNote(i.sentence, v.segs), `${i.id}: ${render(v.segs)}`).toBeUndefined();
  });

  it('multiple choice: exactly one correct option, no distractor is an accepted variant', () => {
    const rnd = seeded('mc');
    let checked = 0;
    for (const i of SENTENCES)
      for (const type of particleTypes(i)) {
        const q = makeParticleQuestion(i, type, rnd);
        expect(q, `${i.id} ${type}`).not.toBeNull();
        if (!q || !('gapAt' in q)) continue;
        expect(q.options.filter((o) => o.correct).length).toBe(1);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        const accepted = acceptedTexts(i.sentence);
        const texts = q.options.map((o) => normalize(render(applyAlt(i.sentence.segs, { at: q.gapAt, alts: [] }, { segs: o.segs, trap: 'word-order' }))));
        expect(new Set(texts).size).toBe(texts.length);
        q.options.forEach((o, k) => expect(accepted.includes(texts[k]), `${i.id} ${texts[k]}`).toBe(o.correct));
        checked++;
      }
    expect(checked).toBeGreaterThan(100);
  });

  it('every accepted variant builds correctly from the tiles', () => {
    const rnd = seeded('b');
    for (const i of SENTENCES.filter((x) => x.gap === undefined)) {
      const q = makeParticleQuestion(i, 'p-build', rnd);
      if (q?.type !== 'p-build') throw new Error(i.id);
      for (const v of [i.sentence.segs, ...(i.sentence.variants ?? [])]) expect(checkBuild(q, asTiles(v)).correct, `${i.id}: ${render(v)}`).toBe(true);
      for (const v of wrongVariants(i.sentence)) expect(checkBuild(q, asTiles(v.segs)).correct, `${i.id}: ${render(v.segs)}`).toBe(false);
    }
  });

  it('accepts grammatical answers with another nuance and explains them', () => {
    const not = hand('teacher-cook'); // 선생님은 요리사가 아니에요
    expect(build(not, '선생님 +은 요리사 +는 아니에요')).toMatchObject({ correct: true, note: expect.stringContaining('protiklad') });
    const watch = hand('susan-watch'); // 수잔은 시계가 있어요
    expect(build(watch, '수잔 +은 시계 +는 있어요').note).toContain('protiklad');
    expect(build(watch, '수잔 +이 시계 +가 있어요').correct).toBe(true);
    expect(build(watch, '수잔 +은 시계 +를 있어요').correct).toBe(false);
    expect(build(watch, '수잔 +은 시계 +이 있어요').correct).toBe(false);
    expect(build(hand('michael-movie'), '영화 +를 마이클 +은 봐요').correct).toBe(true);
    expect(build(hand('michael-movie'), '마이클 +은 영화 +가 봐요').correct).toBe(false);
    expect(build(hand('what-in-wallet'), '지갑 +에 뭐 +는 있어요').correct).toBe(false);
  });

  it('의사는 아니에요 is accepted in the older exercises too', () => {
    const item = HAND_ITEMS.find((i) => i.id === 'h:negation-anida:1')!;
    expect(wrongVariants(item.sentence).map((v) => render(v.segs))).not.toContain('저는 의사는 아니에요');
    expect(checkBuild({ type: 'build', item, tiles: [] }, asTiles(parseSegs('저 +는 의사 +는 아니에요')))).toMatchObject({ correct: true, note: expect.any(String) });
  });

  it('checks "Rozober vetu" and "Čo sa zmení?"', () => {
    const roles = makeParticleQuestion(hand('michael-movie'), 'p-roles', seeded('r'));
    if (roles?.type !== 'p-roles') throw new Error();
    expect(checkRoles(roles, ['topic', 'object', 'verb'])).toEqual({ correct: true });
    expect(checkRoles(roles, ['subject', 'object', 'verb'])).toEqual({ correct: false, trap: 'topic-vs-subject' });
    expect(checkRoles(roles, ['topic', 'subject', 'verb'])).toEqual({ correct: false, trap: 'particle-role-object' });
    for (const i of ITEMS.filter((x) => x.kind === 'contrast')) {
      const q = makeParticleQuestion(i, 'p-contrast', seeded(i.id));
      if (q?.type !== 'p-contrast') throw new Error(i.id);
      expect(q.item.pair[0].sk).not.toBe(q.item.pair[1].sk);
      expect(breakdown(q.item.pair[0].segs).length).toBe(breakdown(q.item.pair[1].segs).length);
      expect(checkContrast(q, [...q.shown]).correct).toBe(true);
      expect(checkContrast(q, [...q.shown].reverse()).correct).toBe(false);
    }
  });
});

describe('particle sessions', () => {
  const setup: ExerciseSetup = { lessons: ALL, supplement: true, scope: 'all', types: [...EXERCISE_TYPES], particles: false, particleTypes: [...PARTICLE_TYPES], verbs: false, verbTypes: [], length: 20 };
  const session = (s: ExerciseSetup, seed: string) =>
    buildSession({ setup: s, ctx: makeContext({ setup: s, names: 'textbook', unknownWords: true, rnd: seeded(seed) }), stats: { traps: {}, items: {} } });

  it('lesson sessions contain at most 30 % particle items', () => {
    for (const length of [10, 15, 20] as const)
      for (const lessons of [ALL, [5], [2], [7]]) {
        const qs = session({ ...setup, length, lessons }, `${length}${lessons}`);
        const n = qs.filter((q) => q.item.particle).length;
        expect(n).toBeGreaterThan(0);
        expect(n).toBeLessThanOrEqual(qs.length * PARTICLE_SHARE);
        expect(new Set(qs.map((q) => q.item.id)).size).toBe(qs.length);
      }
    expect(session({ ...setup, lessons: [1] }, 'l1').some((q) => q.item.particle)).toBe(false);
  });

  it('notes-only sessions contain particle items up to the latest lesson of the notes, with the same cap', () => {
    const notes = { ...setup, lessons: [] };
    for (const t of sessionTopics(notes)) expect(t.knownFrom, t.id).toBeGreaterThan(0);
    expect(particleLesson(notes)).toBe(5);
    expect(particleLesson({ lessons: [2], supplement: true })).toBe(2);
    for (let k = 0; k < 20; k++) {
      const qs = session(notes, `notes${k}`);
      const ps = qs.filter((q) => q.item.particle);
      expect(ps.length).toBeGreaterThan(0);
      expect(ps.length).toBeLessThanOrEqual(qs.length * PARTICLE_SHARE);
      for (const q of ps) {
        expect(q.item.particle!.minLesson).toBeLessThanOrEqual(5);
        expect(q.item.particle!.roles).not.toContain('object');
        if ('options' in q && q.type !== 'v-rule') for (const o of q.options) for (const s of o.segs) expect(['을', '를']).not.toContain(s.t);
      }
    }
    expect(session({ ...notes, supplement: false }, 'none')).toEqual([]);
  });

  it('only particles introduced by the selected lessons appear, also among the options', () => {
    for (const last of [2, 4, 5, 6])
      for (const i of pool('textbook', `lim${last}`, [last])) {
        for (const r of i.particle!.roles) expect(PARTICLE_LESSON[r], i.id).toBeLessThanOrEqual(last);
        if (i.kind !== 'sentence') continue;
        for (const a of i.sentence.slots.flatMap((s) => s.alts.flatMap((x) => x.segs))) {
          const r = particleRole(a);
          if (r && r in PARTICLE_LESSON) expect(PARTICLE_LESSON[r as keyof typeof PARTICLE_LESSON], `${i.id} ${a.t}`).toBeLessThanOrEqual(last);
        }
      }
  });

  it('"Častice" works alone and with lessons and uses all six types', () => {
    for (const lessons of [[], ALL, [4]]) {
      const qs = session({ ...setup, particles: true, supplement: false, lessons }, `d${lessons}`);
      expect(qs).toHaveLength(20);
      expect(qs.every((q) => q.item.particle)).toBe(true);
      if (lessons.length !== 1) expect(new Set(qs.map((q) => q.type))).toEqual(new Set(PARTICLE_TYPES));
    }
  });
});
