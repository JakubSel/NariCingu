// Pages of the "Slovesá" chapter. The polite present (present-ayo-eoyo) is a lesson topic and stays in topics.ts.
// Original Slovak texts and example sentences. Example ids are stable within a topic.

import type { GrammarTopic } from './types';

const v = (lesson: number, ...words: string[]) => words.map((w) => `lesson-${lesson}:${w}`);

export const VERB_TOPICS: GrammarTopic[] = [
  {
    id: 'verbs-stem',
    lesson: null,
    chapter: 'slovesa',
    title: 'Kmeň slovesa',
    pattern: 'slovníkový tvar − 다 = kmeň',
    explanation: [
      'Každé sloveso má v slovníku tvar na -다: 먹다, 가다, 공부하다. Vo vete sa tento tvar takmer nepoužíva.',
      'Keď odtrhneš 다, ostane kmeň: 먹다 → 먹, 가다 → 가, 공부하다 → 공부하. Ku kmeňu sa pripájajú koncovky.',
      'O koncovke rozhoduje posledná slabika kmeňa: jej samohláska (아요 alebo 어요) a to, či končí na spoluhlásku (ㅂ니다 alebo 습니다).',
      'Pri spojeniach z kurzu sa časuje len posledné slovo: 커피를 마시다 → 커피를 마셔요.',
    ],
    formRules: [
      {
        caption: 'Kmeň a jeho posledná slabika',
        headers: ['Slovník', 'Kmeň', 'Posledná slabika', 'Končí na'],
        rows: [
          ['먹다', '먹', '먹 (ㅓ)', 'spoluhlásku ㄱ'],
          ['읽다', '읽', '읽 (ㅣ)', 'spoluhlásku ㄺ'],
          ['가다', '가', '가 (ㅏ)', 'samohlásku'],
          ['보다', '보', '보 (ㅗ)', 'samohlásku'],
          ['마시다', '마시', '시 (ㅣ)', 'samohlásku'],
          ['공부하다', '공부하', '하', 'samohlásku'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '밥을 먹어요.', parts: '밥 +을 먹어요.', translation: 'Jem. (doslova: jem ryžu)', note: '먹다 → kmeň 먹 → 먹어요' },
      { id: 'e2', korean: '친구를 만나요.', parts: '친구 +를 만나요.', translation: 'Stretávam sa s kamarátom.', note: '만나다 → kmeň 만나 → 만나요' },
      { id: 'e3', korean: '책을 읽어요.', parts: '책 +을 읽어요.', translation: 'Čítam knihu.', note: '읽다 → kmeň 읽 → 읽어요' },
      { id: 'e4', korean: '한국어를 공부해요.', parts: '한국어 +를 공부해요.', translation: 'Učím sa kórejčinu.', note: '공부하다 → kmeň 공부하 → 공부해요' },
      { id: 'e5', korean: '커피를 마셔요.', parts: '커피 +를 마셔요.', translation: 'Pijem kávu.', note: '마시다 → kmeň 마시 → 마셔요' },
    ],
    commonMistakes: [
      'Slovníkový tvar vo vete: ✗ 저는 밥을 먹다 → ✓ 저는 밥을 먹어요.',
      'Rozhoduje posledná slabika kmeňa, nie prvá: 가르치다 → kmeň 가르치, posledná slabika 치.',
      'Pri 공부하다 je kmeň 공부하 (aj s 하), nie 공부.',
    ],
    seeAlso: ['present-ayo-eoyo', 'verbs-formal'],
    relatedVocabularyIds: v(6, '자다', '일하다', '공부하다', '운동하다', '밥을 먹다', '책을 읽다'),
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'verbs-formal',
    lesson: null,
    chapter: 'slovesa',
    title: 'Formálne tvary: -ㅂ니다 / -습니다',
    pattern: 'kmeň + ㅂ니다 / 습니다 (otázka: ㅂ니까 / 습니까)',
    explanation: [
      'Formálny štýl (합쇼체) poznáš z 입니다 a 있습니다. Pri ostatných slovesách sa tvorí rovnako.',
      'Kmeň končí na samohlásku → ㅂ sa pripíše do poslednej slabiky ako 받침 a pridá sa 니다: 가 → 갑니다, 마시 → 마십니다, 공부하 → 공부합니다.',
      'Kmeň končí na spoluhlásku → pridaj 습니다: 먹 → 먹습니다, 읽 → 읽습니다, 있 → 있습니다.',
      'Otázka má vlastnú koncovku: 갑니까?, 먹습니까? Odpovedá sa v rovnakom registri: 먹습니까? – 네, 먹습니다.',
      'Na ㅏ / ㅗ tu nezáleží a nič sa nesťahuje – rozhoduje len to, či kmeň končí na spoluhlásku.',
    ],
    formRules: [
      {
        caption: 'Ktorá koncovka',
        headers: ['Kmeň končí na', 'Oznámenie', 'Otázka', 'Príklad'],
        rows: [
          ['samohlásku', 'ㅂ니다', 'ㅂ니까', '가다 → 갑니다 / 갑니까?'],
          ['spoluhlásku', '습니다', '습니까', '먹다 → 먹습니다 / 먹습니까?'],
        ],
      },
      {
        caption: 'Neformálne a formálne vedľa seba',
        headers: ['Slovník', '해요체', '합쇼체'],
        rows: [
          ['가다', '가요', '갑니다'],
          ['먹다', '먹어요', '먹습니다'],
          ['마시다', '마셔요', '마십니다'],
          ['공부하다', '공부해요', '공부합니다'],
          ['이다', '이에요 / 예요', '입니다'],
          ['아니다', '아니에요', '아닙니다'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '저는 커피를 마십니다.', parts: '저 +는 커피 +를 마십니다.', translation: 'Pijem kávu.' },
      { id: 'e2', korean: '선생님은 한국어를 가르칩니다.', parts: '선생님 +은 한국어 +를 가르칩니다.', translation: 'Pán učiteľ učí kórejčinu.' },
      { id: 'e3', korean: '책을 읽습니까?', parts: '책 +을 읽습니까?', translation: 'Čítate knihu?' },
      { id: 'e4', korean: '네, 책을 읽습니다.', parts: '네, 책 +을 읽습니다.', translation: 'Áno, čítam knihu.', note: 'Formálna otázka → formálna odpoveď.' },
      { id: 'e5', korean: '지금 무엇을 합니까?', parts: '지금 무엇 +을 합니까?', translation: 'Čo teraz robíte?' },
    ],
    commonMistakes: [
      'ㅂ니다 a 습니다 podľa 받침: ✗ 먹ㅂ니다, ✗ 가습니다 → ✓ 먹습니다, ✓ 갑니다.',
      'ㅂ sa píše do poslednej slabiky kmeňa: 가 + ㅂ니다 = 갑니다.',
      'Nemiešaj registre: na 합니까? neodpovedaj 해요, ale 합니다.',
      'Výslovnosť: 갑니다 → kam-ni-da, 먹습니다 → mŏk-ssŭm-ni-da (ㅂ pred ㄴ znie ako m).',
      'Slovesá na ㄹ (알다, 살다) stratia ㄹ: 압니다, 삽니다. Na hodine sme to ešte nebrali.',
    ],
    seeAlso: ['formal-imnida', 'itda-eopda', 'present-ayo-eoyo'],
    relatedVocabularyIds: [...v(6, '공부하다', '커피를 마시다', '책을 읽다'), ...v(7, '가르치다')],
    relatedRuleIds: ['nasalization', 'tensing'],
  },
];
