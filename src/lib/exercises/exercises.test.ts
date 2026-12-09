import { describe, expect, it } from 'vitest';
import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { PICTURES, SYNONYMS, WORD_TAGS } from '../../data/exercises/lexicon.ts';
import { NAME_SETS, type NameSet } from '../../data/exercises/names.ts';
import { TRAP_IDS, TRAPS } from '../../data/exercises/traps.ts';
import { classNote } from '../../data/grammar/notes.ts';
import { grammarTopic } from '../../data/grammar/topics.ts';
import { particle, type ParticleKind } from '../grammar/forms.ts';
import { seeded } from '../utils.ts';
import { ALL_COURSE_WORDS, isOutOfScope, LEXICON, lexByKorean, makeContext, Picker, type ExerciseSetup } from './context.ts';
import { generateItems, TOPIC_TEMPLATES } from './generators.ts';
import { checkBuild, checkChoice, checkError, checkJudge, makeQuestion, supportedTypes, wrongVariants } from './questions.ts';
import { acceptedTexts, normalize, parseSegs, render } from './segments.ts';
import { buildSession, itemWeight, topicPool, type ExerciseStats } from './session.ts';
import { ALL_WORDS_CHOICE, selectedWords, wordScope } from './words.ts';
import { EXERCISE_TYPES, type Item, type Seg, type Sentence } from './types.ts';

const ALL_LESSONS = [1, 2, 3, 4, 5, 6, 7];

function generateAll(names: NameSet, unknownWords: boolean, seed: string, perTopic = 25): Item[] {
  const ctx = makeContext({ knownLesson: Math.max(...(ALL_LESSONS)), names, unknownWords, rnd: seeded(seed) });
  return Object.keys(TOPIC_TEMPLATES).flatMap((t) => generateItems(t, ctx, perTopic));
}

const GENERATED = [
  ...generateAll('textbook', true, 'a'),
  ...generateAll('textbook', false, 'b'),
  ...generateAll('twice', true, 'c'),
  ...generateAll('twice', false, 'd'),
];
const ALL_ITEMS: Item[] = [...HAND_ITEMS, ...GENERATED];

const mainSentence = (i: Item): Sentence => (i.kind === 'sentence' ? i.sentence : i.kind === 'answer' ? i.answer : i.target);
const allSentences = (i: Item): { segs: Seg[] }[] => {
  const s = mainSentence(i);
  const extra = i.kind === 'answer' ? [i.question] : i.kind === 'transform' ? [i.from] : i.context ? [i.context] : [];
  return [s, ...(s.variants ?? []).map((segs) => ({ segs })), ...extra];
};

// particle text → its kind (both forms of every 받침-dependent particle)
const PARTICLE_KIND = new Map<string, ParticleKind>([
  ['은', 'topic'],
  ['는', 'topic'],
  ['이', 'subject'],
  ['가', 'subject'],
  ['을', 'object'],
  ['를', 'object'],
  ['과', 'and'],
  ['와', 'and'],
  ['이에요', 'copula'],
  ['예요', 'copula'],
]);

describe('segments', () => {
  it('parses the compact notation and renders sentences', () => {
    const segs = parseSegs('미나_씨 +는 우산 +이 있어요');
    expect(segs.map((s) => s.t)).toEqual(['미나 씨', '는', '우산', '이', '있어요']);
    expect(render(segs, '.')).toBe('미나 씨는 우산이 있어요.');
    expect(normalize('  네 ,  있어요. ')).toBe('네, 있어요');
  });
});

describe('generators', () => {
  it('generate items for every topic in both registers where supported', () => {
    for (const topic of Object.keys(TOPIC_TEMPLATES)) {
      expect(grammarTopic(topic), topic).toBeDefined();
      const items = GENERATED.filter((i) => i.topicId === topic);
      expect(items.length, topic).toBeGreaterThan(5);
    }
    const formalTopics = new Set(GENERATED.filter((i) => i.register === 'formal').map((i) => i.topicId));
    for (const t of ['itda-eopda', 'location-eodi-e', 'negation-anida', 'introductions', 'hago-wa-gwa', 'demonstratives', 'question-words'])
      expect(formalTopics.has(t), t).toBe(true);
  });

  it('use the correct particle for every word (consonant / vowel ending)', () => {
    let checked = 0;
    for (const item of ALL_ITEMS)
      for (const { segs } of allSentences(item))
        segs.forEach((s, i) => {
          const kind = PARTICLE_KIND.get(s.t);
          const prev = segs[i - 1];
          if (!s.join || !kind || !prev || prev.join) return;
          expect(s.t, `${item.id}: ${prev.t}+${s.t}`).toBe(particle(prev.t, kind));
          checked++;
        });
    expect(checked).toBeGreaterThan(500);
  });

  it('keep the register consistent', () => {
    const politeEnd = /(요|요\?)$/;
    const formalEnd = /(니다|니까)$/;
    for (const item of GENERATED) {
      const s = mainSentence(item);
      const text = render(s.segs);
      if (item.register === 'polite') expect(text, item.id).toMatch(politeEnd);
      else expect(text, item.id).toMatch(formalEnd);
      if (item.kind === 'answer') {
        const q = render(item.question.segs);
        expect(item.register === 'polite' ? politeEnd.test(q) : formalEnd.test(q), item.id).toBe(true);
      }
    }
  });

  it('answers agree in polarity: 네 + 있…, 아니요 + 없…', () => {
    const answers = GENERATED.filter((i) => i.kind === 'answer' && i.cue.has !== undefined);
    expect(answers.length).toBeGreaterThan(10);
    for (const item of answers) {
      if (item.kind !== 'answer') continue;
      const text = render(item.answer.segs);
      if (item.cue.has) expect(text, item.id).toMatch(/^네, .*있(어요|습니다)$/);
      else expect(text, item.id).toMatch(/^아니요, .*없(어요|습니다)$/);
    }
  });

  it('state only true facts about TWICE members', () => {
    const twice = [...generateAll('twice', true, 'facts-1', 60), ...generateAll('twice', true, 'facts-2', 60)];
    let checked = 0;
    for (const item of twice) {
      const text = render(mainSentence(item).segs);
      const p = NAME_SETS.twice.find((x) => text.startsWith(x.name));
      if (!p) continue;
      const nat = /(\S+) 사람(이에요|입니다)$/.exec(text);
      if (nat) expect(nat[1], text).toBe(p.nationality), checked++;
      const notNat = /(\S+) 사람이 아(니에요|닙니다)$/.exec(text);
      if (notNat) expect(notNat[1], text).not.toBe(p.nationality), checked++;
      const from = /(\S+)에서 왔/.exec(text);
      if (from) expect(from[1], text).toBe(p.nationality), checked++;
      for (const job of ['선생님', '학생', '의사', '요리사', '회사원', '기자', '군인', '주부', '배우', '은행원', '가수']) {
        if (new RegExp(` ${job}(이에요|예요|입니다)$`).test(text)) expect(job, text).toBe(p.job), checked++;
        if (new RegExp(` ${job}(이|가) 아(니에요|닙니다)$`).test(text)) expect(job, text).not.toBe(p.job), checked++;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('use at most one unknown word per sentence, never as the tested element, none when switched off', () => {
    for (const item of GENERATED) {
      const s = mainSentence(item);
      const extras = s.segs.filter((x) => x.ref?.startsWith('x:'));
      expect(extras.length, item.id).toBeLessThanOrEqual(1);
      for (const slot of s.slots)
        for (let i = slot.at; i < slot.at + (slot.len ?? 1); i++) expect(s.segs[i].ref?.startsWith('x:') ?? false, item.id).toBe(false);
    }
    const off = [...generateAll('textbook', false, 'off-1'), ...generateAll('twice', false, 'off-2')];
    for (const item of off) for (const { segs } of allSentences(item)) for (const s of segs) expect(s.ref?.startsWith('x:') ?? false, item.id).toBe(false);
  });

  it('use only the selected words', () => {
    const words = wordScope(selectedWords({ ...ALL_WORDS_CHOICE, lessons: [5] }));
    const ctx = makeContext({ words, names: 'textbook', unknownWords: false, rnd: seeded('scope') });
    for (let i = 0; i < 200; i++) {
      const l = new Picker(ctx).word('thing');
      if (l) expect(l.lesson, l.korean).toBe(5);
    }
    expect(isOutOfScope('v:lesson-7:시장', words)).toBe(true);
    expect(isOutOfScope('v:lesson-5:우유', words)).toBe(false);
    expect(isOutOfScope('x:공원', ALL_COURSE_WORDS)).toBe(true);
  });
});

describe('items and questions', () => {
  it('have unique ids, valid slots, traps, topics and notes', () => {
    const hand = new Set(HAND_ITEMS.map((i) => i.id));
    expect(hand.size).toBe(HAND_ITEMS.length);
    for (const item of ALL_ITEMS) {
      expect(grammarTopic(item.topicId), item.id).toBeDefined();
      if (item.noteId) expect(classNote(item.noteId), item.id).toBeDefined();
      const s = mainSentence(item);
      for (const slot of s.slots) {
        expect(slot.at + (slot.len ?? 1), item.id).toBeLessThanOrEqual(s.segs.length);
        for (const a of slot.alts) expect(TRAP_IDS, item.id).toContain(a.trap);
      }
    }
  });

  it('hand-written items have at least one exercise type and no wrong form equal to an accepted one', () => {
    for (const item of HAND_ITEMS) {
      expect(supportedTypes(item).length, item.id).toBeGreaterThan(0);
      expect(wrongVariants(item.sentence).length, item.id).toBe(item.sentence.slots.reduce((n, s) => n + s.alts.length, 0));
    }
  });

  it('multiple choice: exactly one correct option, no distractor equals an accepted variant', () => {
    const rnd = seeded('mc');
    let checked = 0;
    for (const item of ALL_ITEMS)
      for (const type of supportedTypes(item)) {
        const q = makeQuestion(item, type, rnd);
        expect(q, `${item.id} ${type}`).not.toBeNull();
        if (!q || !('options' in q) || !q.options || q.type === 'v-rule' || q.type === 'meaning' || q.item.kind === 'verb') continue;
        expect(q.options.filter((o) => o.correct).length, `${item.id} ${type}`).toBe(1);
        const s = q.type === 'answer' ? q.item.answer : q.type === 'transform' ? q.item.target : q.item.sentence;
        const accepted = new Set(acceptedTexts(s));
        const texts = q.options.map((o) =>
          q.type === 'fill' || q.type === 'distance' ? normalize(render(s.segs.map((x, i) => (i === q.gapAt ? o.segs[0] : x)))) : normalize(render(o.segs)),
        );
        expect(new Set(texts).size, `${item.id} ${type}: duplicate options`).toBe(texts.length);
        q.options.forEach((o, i) => expect(accepted.has(texts[i]), `${item.id} ${type}: ${texts[i]}`).toBe(o.correct));
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.options.length).toBeLessThanOrEqual(4);
        checked++;
      }
    expect(checked).toBeGreaterThan(300);
  });

  it('"Nájdi chybu" contains exactly one wrong segment', () => {
    const rnd = seeded('err');
    for (const item of ALL_ITEMS) {
      if (!supportedTypes(item).includes('error')) continue;
      const q = makeQuestion(item, 'error', rnd);
      if (q?.type !== 'error') throw new Error(item.id);
      const s = q.item.sentence;
      expect(q.shown.length).toBe(s.segs.length);
      const diff = q.shown.map((x, i) => (x.t !== s.segs[i].t ? i : -1)).filter((i) => i >= 0);
      expect(diff, item.id).toEqual([q.wrongAt]);
      expect(acceptedTexts(s), item.id).not.toContain(normalize(render(q.shown)));
      expect(checkError(q, q.wrongAt).correct).toBe(true);
      expect(checkError(q, (q.wrongAt + 1) % q.shown.length)).toMatchObject({ correct: false, trap: q.trap });
    }
  });

  it('judge, choice and build answers are checked with traps', () => {
    const rnd = seeded('check');
    const item = HAND_ITEMS.find((i) => i.id === 'h:hago-wa-gwa:1')!;
    // every accepted word order builds correctly
    const q = makeQuestion(item, 'build', rnd);
    if (q?.type !== 'build') throw new Error('build');
    const tilesFor = (segs: Seg[]) => {
      const pool = [...q.tiles];
      return segs.map((s) => pool.splice(pool.findIndex((t) => t.seg.t === s.t && !t.trap), 1)[0]);
    };
    for (const v of [item.sentence.segs, ...(item.sentence.variants ?? []).filter((v) => v.every((s) => q.tiles.some((t) => t.seg.t === s.t)))])
      expect(checkBuild(q, tilesFor(v)).correct).toBe(true);
    const wrong = [...tilesFor(item.sentence.segs)];
    const distractor = q.tiles.find((t) => t.trap)!;
    wrong.splice(wrong.findIndex((t) => t.seg.t === '하고'), 1, distractor);
    expect(checkBuild(q, wrong)).toMatchObject({ correct: false, trap: distractor.trap });
    expect(checkBuild(q, [...tilesFor(item.sentence.segs)].reverse())).toMatchObject({ correct: false, trap: 'word-order' });

    const judge = makeQuestion(item, 'judge', seeded('j2'));
    if (judge?.type !== 'judge') throw new Error('judge');
    expect(checkJudge(judge, judge.isCorrect).correct).toBe(true);
    expect(checkChoice({ segs: [], end: '', correct: false, trap: 'ending-and' })).toEqual({ correct: false, trap: 'ending-and', note: undefined });
  });
});

describe('session', () => {
  const MAIN_TOPICS = Object.keys(TOPIC_TEMPLATES);
  const setup: ExerciseSetup = { topics: MAIN_TOPICS, words: ALL_WORDS_CHOICE, types: [...EXERCISE_TYPES], particleTypes: [], verbTypes: [], pictureTypes: [], length: 20, startLevel: 1 };

  it('mixes the selected types and never repeats an item', () => {
    for (let k = 0; k < 15; k++) {
      const ctx = makeContext({ names: k % 2 ? 'twice' : 'textbook', unknownWords: true, rnd: seeded(`s${k}`) });
      const qs = buildSession({ setup, ctx, stats: { traps: {}, items: {} } });
      expect(qs).toHaveLength(20);
      expect(new Set(qs.map((q) => q.item.id)).size).toBe(20);
      // 9 types in 20 questions over 17 topics: every type appears
      expect(new Set(qs.map((q) => q.type)).size, `seed ${k}`).toBe(EXERCISE_TYPES.length);
    }
  });

  it('uses only the selected topics and types', () => {
    const only: ExerciseSetup = { ...setup, topics: ['itda-eopda', 'location-eodi-e'], types: ['judge', 'fill'], length: 10 };
    const ctx = makeContext({ names: 'twice', unknownWords: true, rnd: seeded('s2') });
    const qs = buildSession({ setup: only, ctx, stats: { traps: {}, items: {} } });
    expect(qs.length).toBe(10);
    for (const q of qs) {
      expect(['itda-eopda', 'location-eodi-e']).toContain(q.item.topicId);
      expect(['judge', 'fill']).toContain(q.type);
    }
    const notes: ExerciseSetup = { ...setup, topics: ['demonstratives', 'question-words'], length: 10 };
    const qs2 = buildSession({ setup: notes, ctx: makeContext({ names: 'textbook', unknownWords: true, rnd: seeded('s3') }), stats: { traps: {}, items: {} } });
    for (const q of qs2) expect(['demonstratives', 'question-words']).toContain(q.item.topicId);
  });

  it('rotates evenly over the selected topics', () => {
    for (let k = 0; k < 10; k++) {
      const s: ExerciseSetup = { ...setup, topics: ['copula-ieyo', 'itda-eopda', 'juseyo', 'destination-e-gayo'], length: 20 };
      const qs = buildSession({ setup: s, ctx: makeContext({ names: 'textbook', unknownWords: true, rnd: seeded(`even${k}`) }), stats: { traps: {}, items: {} } });
      const per = s.topics.map((t) => qs.filter((q) => q.item.topicId === t).length);
      expect(Math.max(...per) - Math.min(...per), `${per}`).toBeLessThanOrEqual(1);
    }
  });

  it('shows weak traps more often', () => {
    const ctx = makeContext({ names: 'textbook', unknownWords: true, rnd: seeded('w') });
    const pool = topicPool(setup.topics, ctx);
    const weak: ExerciseStats = { traps: { 'ending-and': { n: 5, at: 1 } }, items: {} };
    const count = (stats: ExerciseStats) => {
      let n = 0;
      for (let i = 0; i < 30; i++)
        n += buildSession({ setup: { ...setup, length: 10 }, ctx: { ...ctx, rnd: seeded(`run${i}`) }, stats, pool }).filter((q) =>
          JSON.stringify(q.item).includes('"ending-and"'),
        ).length;
      return n;
    };
    expect(count(weak)).toBeGreaterThan(count({ traps: {}, items: {} }));
    const andItem = pool.find((e) => JSON.stringify(e.item).includes('"ending-and"'))!.item;
    expect(itemWeight(andItem, weak)).toBeGreaterThan(itemWeight(andItem, { traps: {}, items: {} }));
  });
});

describe('exercise data', () => {
  it('traps point to existing topics and notes', () => {
    for (const id of TRAP_IDS) {
      expect(TRAPS[id].id).toBe(id);
      // spelling traps of "Skladaj zo slabík" have no grammar topic
      if (id.startsWith('syllable-')) expect(TRAPS[id].topicId, id).toBe('');
      else expect(grammarTopic(TRAPS[id].topicId), id).toBeDefined();
      if (TRAPS[id].noteId) expect(classNote(TRAPS[id].noteId!), id).toBeDefined();
    }
  });

  it('tagged and pictured words exist in the course or extra vocabulary', () => {
    for (const w of [...Object.keys(WORD_TAGS), ...Object.keys(PICTURES), ...SYNONYMS.flat()]) expect(lexByKorean(w), w).toBeDefined();
    expect(LEXICON.filter((l) => l.extra).length).toBeGreaterThan(8);
  });

  it('pictures exist as bundled OpenMoji files', () => {
    const files = Object.keys(import.meta.glob('../../assets/openmoji/*.svg'));
    for (const code of new Set(Object.values(PICTURES))) expect(files, code).toContain(`../../assets/openmoji/${code}.svg`);
  });
});
