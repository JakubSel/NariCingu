import { describe, expect, it } from 'vitest';
import { TOPIC_MENU } from '../data/exercises/topic-menu.ts';
import { TRAPS } from '../data/exercises/traps.ts';
import { makeContext } from './exercises/context.ts';
import { itemSegLists } from './exercises/level-filter.ts';
import { classifySegs } from './exercises/known.ts';
import { picturePool, topicPool } from './exercises/session.ts';
import type { Seg } from './exercises/types.ts';
import { mergeNeeds, segNeeds, untaughtTopics } from './grammar/needs.ts';
import { FULL_LEVEL, isTopicTaught, LATEST_LESSON, levelOf, topicLesson, unlockLesson, type Level } from './level.ts';
import { PICTURE_NEEDS, pictureSession } from './pictures/questions.ts';
import { LAYOUTS } from '../data/pictures/layouts.ts';
import { PICTURE_TYPES, type LayoutId, type PictureQuestion } from './pictures/types.ts';
import { seeded } from './utils.ts';

const ALL_TOPICS = TOPIC_MENU.flatMap((g) => g.chips.map((c) => c.topicId));
const at = (knownLesson: number, extraParticles = false): Level => ({ knownLesson, extraParticles });

describe('„Prebraté po lekciu“', () => {
  it('defaults to the latest lesson and cannot go past it', () => {
    expect(levelOf({ knownLesson: null })).toEqual({ knownLesson: LATEST_LESSON, extraParticles: false });
    expect(levelOf({ knownLesson: 99 }).knownLesson).toBe(LATEST_LESSON);
  });

  it('puts the class weeks the learner gave on the topics', () => {
    expect(topicLesson('demonstratives')).toBe(4); // T7
    expect(topicLesson('question-words')).toBe(4); // T7
    expect(topicLesson('verbs-stem')).toBe(7); // T10
    expect(topicLesson('position-nouns')).toBe(8); // T11
    expect(topicLesson('particle-do')).toBe('extra');
  });

  it('keeps the extra particle pages behind their own switch', () => {
    expect(isTopicTaught('particle-do', FULL_LEVEL)).toBe(true);
    expect(isTopicTaught('particle-do', at(LATEST_LESSON))).toBe(false);
    expect(isTopicTaught('particle-do', at(1, true))).toBe(true);
    expect(unlockLesson(['itda-eopda', 'particle-do'])).toBe(Infinity);
  });

  it('finds the grammar a sentence needs', () => {
    const needs = (s: string) => [...segNeeds(s.split(' ').map((t) => (t.startsWith('+') ? { t: t.slice(1), join: true } : { t }))).topics].sort();
    expect(needs('책상 위 +에 있어요')).toEqual(['itda-eopda', 'location-eodi-e', 'position-nouns']);
    expect(needs('학교 +에서 공부해요')).toEqual(['place-eseo', 'present-ayo-eoyo']);
    expect(needs('저 +는 학생 +이에요')).toEqual(['copula-ieyo', 'topic-eun-neun']);
    expect(needs('커피 안 마셔요')).toEqual(['negation-an', 'present-ayo-eoyo']);
  });
});

describe('exercises stay within the taught grammar', () => {
  for (const known of [1, 3, 5, 7]) {
    it(`uses nothing after lesson ${known} (T${known + 3})`, () => {
      const level = at(known);
      const ctx = makeContext({ names: 'textbook', unknownWords: true, level, rnd: seeded(`level-${known}`) });
      const taught = ALL_TOPICS.filter((t) => isTopicTaught(t, level));
      const pool = topicPool(taught, ctx);
      expect(pool.length).toBeGreaterThan(0);
      for (const { item, question } of pool) {
        if (question) continue; // picture entries: checked below
        expect(isTopicTaught(item.topicId, level), item.id).toBe(true);
        expect(item.lessonIds.every((l) => l <= known), item.id).toBe(true);
        expect(untaughtTopics(mergeNeeds(itemSegLists(item).map((s) => segNeeds(s))), level), item.id).toEqual([]);
        // wrong options test only taught grammar
        const sentences = item.kind === 'sentence' ? [item.sentence] : item.kind === 'answer' ? [item.answer] : item.kind === 'transform' ? [item.target] : [];
        for (const s of sentences)
          for (const slot of s.slots)
            for (const alt of slot.alts) {
              if (alt.trap) expect(isTopicTaught(TRAPS[alt.trap].topicId, level), `${item.id} ${alt.trap}`).toBe(true);
              expect(untaughtTopics(segNeeds(alt.segs), level), item.id).toEqual([]);
            }
      }
    });
  }

  it('leaves every item in at the latest lesson with the extra particles on', () => {
    const ctx = makeContext({ names: 'textbook', unknownWords: true, level: FULL_LEVEL, rnd: seeded('full') });
    const topics = ['itda-eopda', 'place-eseo', 'negation-an', 'particle-do', 'particle-man'];
    for (const t of topics) expect(topicPool([t], ctx).some((e) => e.item.topicId === t), t).toBe(true);
  });

  it('does not underline a word as taught before its topic', () => {
    const segs: Seg[] = [{ t: '저것' }, { t: '은', join: true }, { t: '책' }, { t: '이에요', join: true }];
    const kind = (level: Level) => classifySegs(segs, [], level)[0].kind;
    expect(kind(at(LATEST_LESSON))).toBe('taught');
    expect(kind(at(3))).not.toBe('taught');
  });
});

describe('picture questions follow the level', () => {
  const layouts = Object.keys(LAYOUTS) as LayoutId[];

  it('asks only types whose grammar is taught', () => {
    for (const known of [4, 5, 7, 8]) {
      const level = at(known);
      const questions = pictureSession(layouts, PICTURE_TYPES, 40, seeded(`pic-${known}`), level);
      for (const q of questions) {
        expect(PICTURE_NEEDS[q.type].every((t) => isTopicTaught(t, level)), `${q.item.id} at ${known}`).toBe(true);
      }
    }
  });

  it('has no picture question before 있어요 is taught', () => {
    expect(picturePool(new Set(ALL_TOPICS), seeded('p'), at(3))).toEqual([]);
    expect(pictureSession(layouts, PICTURE_TYPES, 10, seeded('p'), at(3))).toEqual([]);
  });

  it('leaves out wrong options with untaught grammar', () => {
    const level = at(5);
    const pool = picturePool(new Set(ALL_TOPICS), seeded('opts'), level);
    expect(pool.length).toBeGreaterThan(0);
    for (const { question } of pool) {
      const q = question as unknown as PictureQuestion;
      for (const o of q.options ?? []) if (!o.correct) expect(untaughtTopics(segNeeds(o.segs), level), q.item.id).toEqual([]);
    }
  });
});

