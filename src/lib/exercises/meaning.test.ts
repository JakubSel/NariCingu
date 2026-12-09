import { describe, expect, it } from 'vitest';
import { TRAPS } from '../../data/exercises/traps.ts';
import { FULL_LEVEL, isTopicTaught, LATEST_LESSON, type Level } from '../level.ts';
import { seeded } from '../utils.ts';
import { makeContext } from './context.ts';
import { generateItems, TOPIC_TEMPLATES } from './generators.ts';
import { checkMeaning, makeQuestion, supportedTypes } from './questions.ts';
import { exerciseStore, recordExerciseAnswer } from './store.ts';
import { COMPREHENSION, type SentenceItem } from './types.ts';

/** Sentence items with wrong translations, from every topic, at a level. */
function itemsWithMeanings(level: Level, seed: string, perTopic = 30): SentenceItem[] {
  const out: SentenceItem[] = [];
  for (const topicId of Object.keys(TOPIC_TEMPLATES)) {
    const ctx = makeContext({ names: 'textbook', unknownWords: false, level, rnd: seeded(`${seed}:${topicId}`) });
    for (const item of generateItems(topicId, ctx, perTopic)) if (item.kind === 'sentence' && item.meanings) out.push(item);
  }
  return out;
}

describe('Čo znamená veta?', () => {
  const items = itemsWithMeanings(FULL_LEVEL, 'meaning');

  it('is offered for the grammar it is meant to test', () => {
    const topics = new Set(items.map((i) => i.topicId));
    for (const t of ['itda-eopda', 'location-eodi-e', 'present-ayo-eoyo', 'object-eul-reul', 'negation-an', 'place-eseo', 'destination-e-gayo', 'position-nouns', 'demonstratives']) {
      expect(topics.has(t), t).toBe(true);
    }
    const traps = new Set(items.flatMap((i) => i.meanings!.map((m) => m.trap)));
    for (const t of ['meaning-exists', 'meaning-negation', 'e-vs-eseo', 'distance', 'position-word'] as const) expect(traps.has(t), t).toBe(true);
  });

  it('every wrong translation differs from the right one and from the others', () => {
    for (const item of items) {
      const texts = item.meanings!.map((m) => m.sk);
      expect(texts, item.id).not.toContain(item.sk);
      expect(new Set(texts).size, item.id).toBe(texts.length);
      expect(texts.length, item.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('a grammar difference counts under its trap topic, a vocabulary one under Porozumenie with a note', () => {
    for (const item of items) {
      for (const m of item.meanings!) {
        if (m.trap) expect(m.topicId, `${item.id}: ${m.sk}`).toBe(TRAPS[m.trap].topicId);
        else {
          expect(m.topicId, `${item.id}: ${m.sk}`).toBe(COMPREHENSION);
          expect(m.note, `${item.id}: ${m.sk}`).toMatch(/^Vo vete je /);
        }
      }
    }
  });

  it('offers only differences that are taught at the level', () => {
    for (let lesson = 1; lesson <= LATEST_LESSON; lesson++) {
      const level: Level = { knownLesson: lesson, extraParticles: false };
      for (const item of itemsWithMeanings(level, `lvl${lesson}`, 10)) {
        for (const m of item.meanings!) if (m.topicId !== COMPREHENSION) expect(isTopicTaught(m.topicId, level), `T${lesson + 3} ${item.id}: ${m.sk}`).toBe(true);
      }
    }
  });

  it('builds a question with one right translation and checks the answer', () => {
    const rnd = seeded('meaning-q');
    let built = 0;
    for (const item of items) {
      expect(supportedTypes(item)).toContain('meaning');
      const q = makeQuestion(item, 'meaning', rnd);
      if (!q || q.type !== 'meaning') throw new Error(item.id);
      built++;
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.options.filter((o) => o.correct).map((o) => o.sk)).toEqual([item.sk]);
      expect(new Set(q.options.map((o) => o.sk)).size).toBe(q.options.length);
      for (const o of q.options) {
        const r = checkMeaning(o);
        expect(r.correct).toBe(o.correct);
        if (!o.correct) {
          expect(r.topicId).toBe(o.topicId);
          expect(r.trap).toBe(o.trap);
        }
      }
    }
    expect(built).toBeGreaterThan(100);
  });

  it('mixes kinds of difference: a grammar one is always among the options when the item has one', () => {
    const rnd = seeded('mix');
    for (const item of items) {
      if (!item.meanings!.some((m) => m.trap)) continue;
      const q = makeQuestion(item, 'meaning', rnd);
      expect(q?.type === 'meaning' && q.options.some((o) => o.trap), item.id).toBe(true);
    }
  });

  it('records a vocabulary mistake under Porozumenie and a grammar one under its trap and topic', () => {
    exerciseStore.set((d) => ({ ...d, traps: {}, items: {}, comprehension: undefined }));
    recordExerciseAnswer('g:x', false, undefined, COMPREHENSION);
    recordExerciseAnswer('g:y', false, 'meaning-negation', 'negation-an');
    const d = exerciseStore.get();
    expect(d.comprehension?.n).toBe(1);
    expect(d.traps['meaning-negation']).toMatchObject({ n: 1, topics: { 'negation-an': 1 } });
  });
});
