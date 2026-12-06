import { describe, expect, it } from 'vitest';
import { buildVocabulary, detectType, parseVocabularyText, verbHead, vocabId } from './build.ts';

// Fixture mimicking the quirks of the hand-made course list.
const FIXTURE = `1
=====================

중국
Čína


학생
student

2.
=====================
저
já

지도
mapa
Image: 지도

전자 사전
elektronický slovník

옷을 사다
koupit oblečení

캐나다
Kanada

7
=====================

백화점 obchodní dům
 시장 trh
스포츠 센터 sportovní centrum
차 čaj, auto
`;

describe('parseVocabularyText', () => {
  const { entries, warnings } = parseVocabularyText(FIXTURE);

  it('parses both entry formats and lesson numbers', () => {
    expect(entries.map((e) => [e.lesson, e.korean, e.sourceMeaning])).toEqual([
      [1, '중국', 'Čína'],
      [1, '학생', 'student'],
      [2, '저', 'já'],
      [2, '지도', 'mapa'],
      [2, '전자 사전', 'elektronický slovník'],
      [2, '옷을 사다', 'koupit oblečení'],
      [2, '캐나다', 'Kanada'],
      [7, '백화점', 'obchodní dům'],
      [7, '시장', 'trh'],
      [7, '스포츠 센터', 'sportovní centrum'],
      [7, '차', 'čaj, auto'],
    ]);
    expect(warnings).toEqual([]);
  });

  it('warns about a Korean word without meaning and orphan meanings', () => {
    const r = parseVocabularyText('1\n===\n학생\n\n2\n===\nfoo\n');
    expect(r.entries).toEqual([]);
    expect(r.warnings).toHaveLength(2);
  });

  it('skips duplicates within a lesson', () => {
    const r = parseVocabularyText('1\n===\n물\nvoda\n물\nvoda\n');
    expect(r.entries).toHaveLength(1);
    expect(r.warnings[0]).toContain('duplicate');
  });

  it('handles CRLF line endings and BOM', () => {
    const r = parseVocabularyText('﻿3\r\n=====\r\n의자\r\nživle\r\n');
    expect(r.entries[0]).toMatchObject({ lesson: 3, korean: '의자' });
  });
});

describe('buildVocabulary', () => {
  const { entries } = parseVocabularyText(FIXTURE);
  const sk = {
    중국: { meaning: 'Čína', type: 'country' as const },
    학생: { meaning: 'študent', type: 'profession' as const },
    캐나다: { meaning: 'Kanada', type: 'country' as const },
    stale: { meaning: 'x' },
  };
  const r = buildVocabulary(entries, sk);

  it('derives stable ids from content', () => {
    expect(r.entries[1].id).toBe('lesson-1:학생');
    expect(vocabId(7, '스포츠 센터')).toBe('lesson-7:스포츠 센터');
    // adding a word in front does not change existing ids
    const more = buildVocabulary([{ lesson: 1, korean: '일본', sourceMeaning: 'Japonsko', line: 0 }, ...entries], sk);
    expect(more.entries.find((e) => e.korean === '학생')!.id).toBe('lesson-1:학생');
  });

  it('uses Slovak meanings, keeps the source meaning and reports missing ones', () => {
    expect(r.entries[1]).toMatchObject({ meaning: 'študent', sourceMeaning: 'student' });
    expect(r.entries.find((e) => e.korean === '시장')).toMatchObject({ meaning: 'trh', sourceMeaning: 'trh' });
    expect(r.missingTranslations).toContain('시장');
    expect(r.missingTranslations).not.toContain('학생');
    expect(r.unusedTranslations).toEqual(['stale']);
  });

  it('adds pronunciation and rules', () => {
    expect(r.entries[1]).toMatchObject({ pronunciation: 'hak-sseŋ', rules: ['tensing'] });
    expect(r.entries.find((e) => e.korean === '옷을 사다')!.pronunciation).toBe('o-sŭl sa-da');
  });

  it('detects word types', () => {
    expect(detectType('옷을 사다')).toBe('verb');
    expect(detectType('의자')).toBe('noun');
    // 캐나다 ends in 다 but is a country – the Slovak file decides
    expect(r.entries.find((e) => e.korean === '캐나다')!.type).toBe('country');
  });

  it('marks the conjugated head of verbs, never of countries', () => {
    expect(r.entries.find((e) => e.korean === '옷을 사다')!.head).toBe('사다');
    expect(r.entries.find((e) => e.korean === '캐나다')!.head).toBeUndefined();
    expect(verbHead('잘 지내다', 'verb')).toEqual({ head: '지내다' });
    expect(verbHead('공부하다', 'verb')).toEqual({ head: '공부하다' });
    expect(verbHead('스포츠 센터', 'noun')).toEqual({});
  });
});
