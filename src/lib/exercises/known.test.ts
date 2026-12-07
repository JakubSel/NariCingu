import { describe, expect, it } from 'vitest';
import { grammarTopic } from '../../data/grammar/topics.ts';
import { TAUGHT_PHRASES, TAUGHT_WORDS } from '../../data/taught.ts';
import vocabulary from '../../data/vocabulary.json';
import { ALL_WORDS_CHOICE, selectedWords, wordScope } from './words.ts';
import { ALL_COURSE_WORDS, isOutOfScope, lexByForm, lexByKorean } from './context.ts';
import { classifySegs, newWords, taughtPhraseSegs } from './known.ts';
import { parseSegs } from './segments.ts';

const GREETINGS_L3 = ['안녕하세요', '만나서 반가워요', '반가워요', '저도 만나서 반가워요', '안녕히 가세요', '안녕히 계세요', '감사합니다'];

describe('greeting phrases', () => {
  it('are course vocabulary of lessons 3 (T6) and 5 (T8)', () => {
    const byKorean = new Map(vocabulary.entries.map((e) => [e.korean, e]));
    for (const g of GREETINGS_L3) expect(byKorean.get(g), g).toMatchObject({ lesson: 3, type: 'phrase' });
    expect(byKorean.get('고마워요')).toMatchObject({ lesson: 5, type: 'phrase' });
  });

  it('are never underlined, whatever words are selected', () => {
    const onlyLesson8 = wordScope(selectedWords({ ...ALL_WORDS_CHOICE, lessons: [8] }));
    for (const g of [...GREETINGS_L3, '고마워요']) {
      const l = lexByKorean(g)!;
      expect(l.extra, g).toBe(false);
      expect(isOutOfScope(l.ref, onlyLesson8), g).toBe(false);
    }
  });
});

describe('taught words and phrases', () => {
  it('appear in the grammar topic that teaches them', () => {
    for (const w of TAUGHT_WORDS) {
      const topic = grammarTopic(w.topicId);
      expect(topic, w.topicId).toBeDefined();
      const shown = w.forms?.[0] ?? w.korean;
      expect(JSON.stringify(topic), `${shown} in ${w.topicId}`).toContain(shown);
    }
    for (const p of TAUGHT_PHRASES) expect(JSON.stringify(grammarTopic(p.topicId)), p.sample).toContain(p.sample);
  });

  it('position words and 가요 are known (not underlined) in all exercises', () => {
    for (const k of ['위', '아래', '밑', '앞', '뒤', '옆', '가다']) {
      const l = lexByKorean(k)!;
      expect(l.taught, k).toBeTruthy();
      expect(isOutOfScope(l.ref, ALL_COURSE_WORDS), k).toBe(false);
    }
    expect(lexByForm('가요')?.korean).toBe('가다');
    expect(isOutOfScope('x:공원', ALL_COURSE_WORDS)).toBe(true);
  });

  it('phrase-only words are known inside their phrase and new elsewhere', () => {
    const inPhrase = parseSegs('이름 +이 뭐 +예요');
    expect([...taughtPhraseSegs(inPhrase)]).toEqual([0, 1, 2, 3]);
    expect(newWords(inPhrase)).toEqual([]);
    expect(newWords(parseSegs('제 이름 +은 미나 +예요'))).toEqual([]);
    expect(newWords(parseSegs('브라티슬라바 +에 살아요')).map((l) => l.korean)).toEqual(['브라티슬라바']);
    expect(newWords(parseSegs('독일 +에서 왔어요'))).toEqual([]);
    // outside the phrases
    expect(newWords(parseSegs('친구 이름 +이 좋아요')).map((l) => l.korean)).toEqual(expect.arrayContaining(['친구', '이름']));
    expect(newWords(parseSegs('집 +에서 살아요')).map((l) => l.korean)).toEqual(['살다']);
  });

  it('classifies course verb forms, verb phrases and endings', () => {
    const kinds = (ko: string) => classifySegs(parseSegs(ko)).map((t) => `${t.seg.t}:${t.kind}`);
    expect(kinds('커피 +를 마셔요')).toEqual(['커피:course', '를:ending', '마셔요:course']);
    expect(kinds('숙제 +를 해요')).toEqual(['숙제:course', '를:ending', '해요:course']);
    expect(kinds('책 +을 사요')).toEqual(['책:new', '을:ending', '사요:course']);
    expect(kinds('매일 운동 안 해요')).toEqual(['매일:course', '운동:course', '안:taught', '해요:course']);
    expect(kinds('침대 위 +에 있어요')).toEqual(['침대:course', '위:taught', '에:ending', '있어요:taught']);
    expect(kinds('뷁뷁 +이에요')[0]).toBe('뷁뷁:unknown');
  });
});
