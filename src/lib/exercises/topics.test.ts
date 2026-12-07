import { describe, expect, it } from 'vitest';
import { HAND_ITEMS } from '../../data/exercises/items.ts';
import { menuTopics, TOPIC_CHIPS, TOPIC_MENU } from '../../data/exercises/topic-menu.ts';
import { grammarTopic } from '../../data/grammar/topics.ts';
import { seeded } from '../utils.ts';
import { COURSE, COURSE_LESSONS, lexByKorean, makeContext, WORD_CATEGORIES, wordCategory, type WordChoice } from './context.ts';
import { TOPIC_TEMPLATES } from './generators.ts';
import { PARTICLE_GENERATORS, particlePool } from './particles.ts';
import { fitsWords, missingTopics, topicNeeds, topicPool } from './session.ts';
import { ALL_WORDS_CHOICE, categoryCounts, fillWords, isKnownWord, lessonSamples, selectedWords, wordScope } from './words.ts';

const ctxFor = (choice: WordChoice, opts: { formal?: boolean; unknown?: boolean; seed?: string } = {}) =>
  makeContext({ words: wordScope(selectedWords(choice)), names: 'textbook', unknownWords: opts.unknown ?? true, formalVerbs: opts.formal ?? true, rnd: seeded(opts.seed ?? 't') });
const only = (categories: WordChoice['categories'], lessons: number[] = [...COURSE_LESSONS]): WordChoice => ({ lessons, categories, known: 'all' });

describe('topic menu', () => {
  it('every chip points to an existing grammar topic, once', () => {
    const ids = TOPIC_CHIPS.map((c) => c.topicId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(grammarTopic(id), id).toBeDefined();
    expect(TOPIC_MENU.map((g) => g.title)).toEqual(['Byť a nebyť', 'Mať a kde niečo je', 'Častice', 'Slovesá', 'Vety a frázy']);
  });

  it('every topic with exercise items has a chip, and every chip has items', () => {
    const all = topicPool(
      TOPIC_CHIPS.map((c) => c.topicId),
      ctxFor(ALL_WORDS_CHOICE),
    );
    const withItems = new Set(all.map((e) => e.item.topicId));
    const chips = new Set(TOPIC_CHIPS.map((c) => c.topicId));
    for (const t of withItems) expect(chips.has(t), t).toBe(true);
    for (const t of chips) expect(withItems.has(t), t).toBe(true);
  });

  it('"Formálne tvary" is offered only with the setting', () => {
    expect(menuTopics(false)).not.toContain('verbs-formal');
    expect(menuTopics(true)).toContain('verbs-formal');
    expect(menuTopics(false, 'verbs')).toEqual(['present-ayo-eoyo', 'negation-an']);
  });
});

describe('generators declare their topics and word groups', () => {
  it('main generators: the declared groups alone feed the topic', () => {
    for (const [topic, templates] of Object.entries(TOPIC_TEMPLATES)) {
      const needs = templates[0].needs;
      if (!needs.length) continue;
      expect(missingTopics([topic], ctxFor(only(needs))), `${topic} ${needs}`).toEqual([]);
    }
  });

  it('particle generators make items of the declared topic from the declared groups', () => {
    for (const [name, g] of Object.entries(PARTICLE_GENERATORS)) {
      const pool = particlePool(ctxFor(only(g.needs), { seed: name }), 12).filter((i) => i.id.startsWith(`g:p:${name}:`));
      expect(pool.length, name).toBeGreaterThan(0);
      for (const i of pool) expect(i.topicId, i.id).toBe(g.topicId);
    }
  });

  it('the needed groups of every chip topic feed it (no groups: an item without content words exists)', () => {
    for (const t of menuTopics(true)) {
      const needs = topicNeeds(t);
      expect(missingTopics([t], ctxFor(only(needs.length ? needs : ['other']))), `${t} ${needs}`).toEqual([]);
    }
    expect(topicNeeds('destination-e-gayo')).toEqual(['places']);
    expect(topicNeeds('present-ayo-eoyo')).toEqual(['verbs']);
  });
});

describe('word choice', () => {
  it('word groups come from the vocabulary type and the lexicon tags', () => {
    const cat = (k: string) => wordCategory(lexByKorean(k)!);
    expect(cat('약국')).toBe('places');
    expect(cat('우산')).toBe('things');
    expect(cat('커피')).toBe('food');
    expect(cat('의사')).toBe('people');
    expect(cat('어머니')).toBe('people');
    expect(cat('한국')).toBe('countries');
    expect(cat('밥을 먹다')).toBe('verbs');
    expect(cat('지금')).toBe('other');
    for (const l of COURSE) expect(WORD_CATEGORIES).toContain(wordCategory(l));
  });

  it('filters by lesson and group and counts the words', () => {
    const l5food = selectedWords(only(['food'], [5]));
    expect(l5food.length).toBeGreaterThan(5);
    expect(l5food.every((l) => l.lesson === 5 && wordCategory(l) === 'food')).toBe(true);
    expect(selectedWords(only(['food'], [1]))).toEqual([]);
    expect(selectedWords(only([], [5]))).toEqual([]);
    const all = selectedWords(ALL_WORDS_CHOICE).length;
    const byGroup = WORD_CATEGORIES.map((c) => selectedWords(only([c])).length);
    expect(byGroup.reduce((a, b) => a + b, 0)).toBe(all);
    expect(categoryCounts([5]).food).toBe(l5food.length);
    expect(lessonSamples(8)).toHaveLength(3);
  });

  it('"viem" needs 2 answers, 80 % and the last answer not wrong', () => {
    expect(isKnownWord(undefined)).toBe(false);
    expect(isKnownWord({ c: 1, t: 1 })).toBe(false);
    expect(isKnownWord({ c: 2, t: 2 })).toBe(true);
    expect(isKnownWord({ c: 4, t: 5, l: 1 })).toBe(true);
    expect(isKnownWord({ c: 3, t: 4 })).toBe(false);
    expect(isKnownWord({ c: 9, t: 10, l: 0 })).toBe(false);
  });

  it('filters by flashcard progress', () => {
    const progress = { 'vocab:lesson-5:커피': { c: 3, t: 3, l: 1 as const }, 'vocab:lesson-5:우유': { c: 3, t: 4, l: 0 as const } };
    const known = selectedWords({ ...only(['food'], [5]), known: 'known' }, progress).map((l) => l.korean);
    const unknown = selectedWords({ ...only(['food'], [5]), known: 'unknown' }, progress).map((l) => l.korean);
    expect(known).toEqual(['커피']);
    expect(unknown).toContain('우유');
    expect(unknown).not.toContain('커피');
    expect(known.length + unknown.length).toBe(selectedWords(only(['food'], [5])).length);
  });

  it('hand-written items need all their content words, function words never block', () => {
    const umbrella = HAND_ITEMS.find((i) => i.id === 'h:itda-eopda:1')!;
    const words = (ks: string[]) => new Set(ks.map((k) => lexByKorean(k)!.ref));
    expect(fitsWords(umbrella, { words: words(['우산']), unknownWords: true })).toBe(true);
    expect(fitsWords(umbrella, { words: words(['시계']), unknownWords: true })).toBe(false);
  });
});

describe('missing words', () => {
  it('a topic without the words it needs is reported, never filled with other words', () => {
    const food = ctxFor(only(['food']));
    expect(missingTopics(['destination-e-gayo', 'juseyo'], food)).toEqual(['destination-e-gayo']);
    for (const e of topicPool(['juseyo'], food)) {
      const refs = JSON.stringify(e.item).match(/v:lesson-\d+:[^"]+/g) ?? [];
      for (const r of refs) {
        const l = COURSE.find((x) => x.ref === r)!;
        if (l.tags.length) expect(wordCategory(l), `${e.item.id} ${r}`).toBe('food');
      }
    }
  });

  it('"Doplniť potrebné slovíčka" adds the needed group, from other lessons only when needed', () => {
    const covered = (topic: string) => (c: WordChoice) => missingTopics([topic], ctxFor(c)).length === 0;
    const food = only(['food']);
    const filled = fillWords(food, topicNeeds('destination-e-gayo'), covered('destination-e-gayo'))!;
    expect(filled.categories).toEqual(['places', 'food']);
    expect(filled.lessons).toEqual(food.lessons);

    const early = only(['things'], [3]);
    const withPlaces = fillWords(early, ['places'], covered('destination-e-gayo'))!;
    expect(withPlaces.categories).toContain('places');
    expect(withPlaces.lessons).toContain(3);
    expect(withPlaces.lessons.some((l) => l >= 5)).toBe(true);
  });

  it('topics with hand-written items only need the words of those items', () => {
    expect(topicNeeds('particle-man')).toEqual(['food']);
  });
});
