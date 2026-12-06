// Grammar of "Slovná zásoba 8" (week 11): 안 negation, 에서 (place of an action), 에 가요 (destination), position words.
// Original Slovak explanations and examples written for this app. Example ids are stable – never renumber.

import type { GrammarExample, GrammarTopic } from './types';

const v = (lesson: number, ...words: string[]) => words.map((w) => `lesson-${lesson}:${w}`);

const ex = (id: string, parts: string, translation: string, note?: string): GrammarExample => ({
  id,
  korean: parts.replace(/ \+/g, '').replace(/_/g, ' '),
  translation,
  parts,
  ...(note ? { note } : {}),
});

export const LESSON8_TOPICS: GrammarTopic[] = [
  {
    id: 'negation-an',
    lesson: 8,
    chapter: 'slovesa',
    title: 'Zápor slovesa: 안',
    pattern: '안 + sloveso · podstatné meno + 안 + 해요',
    explanation: [
      'Sloveso zápriš tak, že pred neho dáš 안: 먹어요 → 안 먹어요 (nejem). Sloveso sa časuje rovnako ako bez záporu.',
      'Formálne rovnako: 안 먹습니다, 안 갑니다.',
      'Slovesá typu podstatné meno + 하다 (공부하다, 운동하다, 일하다, 요리하다, 쇼핑하다, 구경하다) sa rozdelia: 안 ide medzi meno a 하다 → 공부 안 해요.',
      'Ak pred 하다 nie je samostatné podstatné meno, nedelí sa: 좋아해요 → 안 좋아해요.',
      'Dve slovesá majú vlastný zápor: 있어요 → 없어요 a 이에요 / 예요 → 이 / 가 아니에요. 안 있어요 ani 안 이에요 sa nepovie.',
      '알아요 (viem) má tiež vlastný zápor 몰라요 – ten preberieme neskôr.',
    ],
    formRules: [
      {
        headers: ['Kladne', 'Záporne', 'Pravidlo'],
        rows: [
          ['먹어요', '안 먹어요', '안 pred sloveso'],
          ['봐요', '안 봐요', '안 pred sloveso'],
          ['먹습니다', '안 먹습니다', 'formálne rovnako'],
          ['공부해요', '공부 안 해요', 'meno + 안 + 해요'],
          ['좋아해요', '안 좋아해요', '좋아 nie je samostatné meno'],
          ['있어요', '없어요', 'vlastný zápor'],
          ['학생이에요', '학생이 아니에요', 'vlastný zápor'],
        ],
      },
    ],
    examples: [
      ex('e1', '저 +는 고기 +를 안 먹어요.', 'Nejem mäso.'),
      ex('e2', '마이클_씨 +는 커피 +를 안 마셔요.', 'Michael nepije kávu.'),
      ex('e3', '저 +는 지금 공부 안 해요.', 'Teraz sa neučím.', '공부하다 → 공부 안 해요'),
      ex('e4', '숙제 +를 안 해요.', 'Nerobím domácu úlohu.', '숙제를 하다: 숙제 má vlastnú časticu, 안 ide pred 해요.'),
      ex('e5', '오늘 +은 운동 안 해요.', 'Dnes necvičím.'),
      ex('e6', '돈 +이 없어요.', 'Nemám peniaze.', 'Nie ✗ 안 있어요.'),
    ],
    commonMistakes: [
      '안 až za slovesom: ✗ 먹어요 안 → ✓ 안 먹어요.',
      'Pri meno + 하다: ✗ 안 공부해요 → ✓ 공부 안 해요.',
      '✗ 안 있어요 → ✓ 없어요. ✗ 학생 안 이에요 → ✓ 학생이 아니에요.',
    ],
    seeAlso: ['present-ayo-eoyo', 'itda-eopda', 'negation-anida'],
    relatedVocabularyIds: v(8, '쇼핑하다', '구경하다', '알다'),
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'place-eseo',
    lesson: 8,
    chapter: 'castice',
    title: 'Kde sa niečo robí? Častica 에서',
    pattern: 'miesto + 에서 + činnosť',
    explanation: [
      '에서 označí miesto, kde sa niečo deje alebo kde niekto niečo robí: 도서관에서 공부해요 = Učím sa v knižnici.',
      'Tvar sa nemení podľa 받침: 도서관에서, 회사에서.',
      'Pri 있어요 / 없어요 (kde niečo je) zostáva 에: 도서관에 있어요. Pri 가요 / 와요 (kam) tiež 에: 도서관에 가요.',
      'Slovenčina má vo všetkých troch prípadoch „v knižnici“ alebo „do knižnice“; kórejčina rozlišuje, či niečo len je, či sa tam niečo robí, alebo kam niekto ide.',
      '에서 poznáš aj vo význame „z, od“: 한국에서 왔어요 (som z Kórey), 집에서 학교까지 (z domu do školy).',
    ],
    formRules: [
      {
        caption: '에 alebo 에서?',
        headers: ['Otázka', 'Častica', 'Príklad'],
        rows: [
          ['Kde je?', '에 + 있어요 / 없어요', '미나 씨는 도서관에 있어요.'],
          ['Kde to robí?', '에서 + činnosť', '미나 씨는 도서관에서 공부해요.'],
          ['Kam ide?', '에 + 가요 / 와요', '미나 씨는 도서관에 가요.'],
          ['Odkiaľ?', '에서', '미나 씨는 한국에서 왔어요.'],
        ],
      },
    ],
    examples: [
      ex('e1', '저 +는 도서관 +에서 공부해요.', 'Učím sa v knižnici.'),
      ex('e2', '식당 +에서 밥 +을 먹어요.', 'Jem v reštaurácii.'),
      ex('e3', '커피숍 +에서 친구 +를 만나요.', 'S kamarátom sa stretávam v kaviarni.'),
      ex('e4', '미나_씨 +는 시내 +에서 쇼핑해요.', 'Mina nakupuje v centre.'),
      ex('e5', '기숙사 +에서 쉬어요.', 'Oddychujem na internáte.'),
      ex('e6', '극장 +에서 연극 +을 봐요.', 'V divadle pozerám divadelnú hru.'),
    ],
    commonMistakes: [
      'Pri činnosti: ✗ 도서관에 공부해요 → ✓ 도서관에서 공부해요.',
      'Pri 있어요: ✗ 도서관에서 있어요 → ✓ 도서관에 있어요.',
      'Pri 가요: ✗ 도서관에서 가요 (= idem z knižnice) → ✓ 도서관에 가요.',
    ],
    seeAlso: ['location-eodi-e', 'destination-e-gayo', 'particle-kkaji'],
    relatedVocabularyIds: v(8, '시내', '기숙사', '연극', '쇼핑하다', '구경하다'),
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'destination-e-gayo',
    lesson: 8,
    title: 'Kam ideš? N에 가요',
    pattern: 'miesto + 에 + 가요 / 와요',
    explanation: [
      'Pri 가요 (idem) a 와요 (prídem) označí 에 cieľ – kam: 약국에 가요 = Idem do lekárne.',
      'Pýtaš sa 어디에 가요? V reči často len 어디 가요?',
      'Je to iný význam 에 ako pri 있어요: tam odpovedá na „kde?“, tu na „kam?“. V slovenčine sú to predložky do / na, nie „v“.',
      '가다 → 가요, 오다 → 와요 (samohlásky sa stiahnu). Formálne 갑니다, 옵니다.',
      'Smer vyjadrí aj (으)로: 화장실로 가요 (pozri stránku (으)로 v kapitole Častice).',
      'Neskôr (minulý čas): 식당에 갔어요 tiež hovorí, kam som išiel – smer, nie miesto, kde som bol.',
    ],
    formRules: [
      {
        headers: ['', 'Otázka', 'Odpoveď'],
        rows: [
          ['neformálne', '어디에 가요?', '서점에 가요.'],
          ['formálne', '어디에 갑니까?', '서점에 갑니다.'],
        ],
      },
    ],
    examples: [
      ex('e1', '저 +는 약국 +에 가요.', 'Idem do lekárne.'),
      ex('e2', '어디 +에 가요?', 'Kam ideš?'),
      ex('e3', '미나_씨 +는 시내 +에 가요.', 'Mina ide do centra.'),
      ex('e4', '어머니 +가 기숙사 +에 와요.', 'Mama príde na internát.'),
      ex('e5', '저 +는 매일 도서관 +에 가요.', 'Každý deň chodím do knižnice.'),
    ],
    commonMistakes: [
      '✗ 약국에서 가요 (= idem z lekárne) → ✓ 약국에 가요.',
      'Slovenské „do“ nie je 까지: obyčajné „idem do…“ je 에 가요. 까지 = „až po“.',
      'Výslovnosť: 어디에 가요 → ŏ-di-e ka-jo.',
    ],
    seeAlso: ['place-eseo', 'location-eodi-e', 'particle-kkaji', 'particle-euro'],
    relatedVocabularyIds: v(8, '약국', '병원', '미용실', '찻집', '시내', '서점', '빵집', '기숙사'),
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'position-nouns',
    lesson: 8,
    title: 'Na, pod, pred, za, vedľa: 위, 아래, 밑, 앞, 뒤, 옆',
    pattern: 'N + pozícia + 에 있어요',
    explanation: [
      'Kórejčina nemá predložky. Namiesto nich má pozičné slová, ktoré stoja za podstatným menom: 책상 위에 = na stole (doslova „stola vrch na“).',
      'Poradie: vec, ku ktorej sa vzťahuje → pozičné slovo → 에. Medzi menom a pozičným slovom je medzera.',
      '위 = na, nad; 아래 a 밑 = pod; 앞 = pred; 뒤 = za; 옆 = vedľa.',
      '아래 a 밑 znamenajú takmer to isté. 밑 je hovorovejšie a často znamená priamo pod niečím.',
      'Pri 있어요 stojí 에 (책상 위에 있어요), pri činnosti 에서 (은행 앞에서 만나요).',
    ],
    formRules: [
      {
        headers: ['Slovo', 'Význam', 'Príklad'],
        rows: [
          ['위', 'na, nad', '책상 위에 = na stole'],
          ['아래', 'pod', '의자 아래에 = pod stoličkou'],
          ['밑', 'pod (priamo pod)', '침대 밑에 = pod posteľou'],
          ['앞', 'pred', '은행 앞에 = pred bankou'],
          ['뒤', 'za', '병원 뒤에 = za nemocnicou'],
          ['옆', 'vedľa', '약국 옆에 = vedľa lekárne'],
        ],
      },
    ],
    examples: [
      ex('e1', '가방 +이 책상 위 +에 있어요.', 'Taška je na stole.'),
      ex('e2', '우산 +은 의자 밑 +에 있어요.', 'Dáždnik je pod stoličkou.'),
      ex('e3', '은행 +은 우체국 옆 +에 있어요.', 'Banka je vedľa pošty.'),
      ex('e4', '약국 +이 병원 앞 +에 있어요.', 'Pred nemocnicou je lekáreň.'),
      ex('e5', '휴대폰 +이 침대 아래 +에 있어요.', 'Mobil je pod posteľou.'),
      ex('e6', '빵집 뒤 +에 서점 +이 있어요.', 'Za pekárňou je kníhkupectvo.'),
    ],
    commonMistakes: [
      'Slovenské poradie: „na stole“ ✗ 위 책상에 → ✓ 책상 위에.',
      'Pri 있어요: ✗ 책상 위에서 있어요 → ✓ 책상 위에 있어요.',
      'Výslovnosť: 앞에 → a-phe, 옆에 → jŏ-phe, 밑에 → mi-the (koncová spoluhláska prejde do ďalšej slabiky).',
    ],
    seeAlso: ['location-eodi-e', 'place-eseo'],
    relatedVocabularyIds: v(8, '약국', '병원', '서점', '빵집'),
    relatedRuleIds: ['liaison'],
  },
];
