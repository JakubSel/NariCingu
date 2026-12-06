// Pages of the "Častice" chapter. 은/는 and 을/를 are older lesson topics and stay in topics.ts (same ids).
// Example ids are stable within a topic.

import type { GrammarExample, GrammarTopic } from './types';

/** Example written in compact segment notation (see parseSegs); the Korean text is derived from it. */
const ex = (id: string, parts: string, translation: string, note?: string): GrammarExample => ({
  id,
  korean: parts.replace(/ \+/g, '').replace(/_/g, ' '),
  translation,
  parts,
  ...(note ? { note } : {}),
});

const base = { lesson: null, chapter: 'castice', relatedVocabularyIds: [] as string[] };

export const PARTICLE_TOPICS: GrammarTopic[] = [
  {
    ...base,
    id: 'particles-intro',
    title: 'Čo sú častice',
    pattern: 'slovo + častica (dokopy, bez medzery)',
    explanation: [
      'Častica je malá značka na konci slova. Povie, akú úlohu má slovo vo vete: o kom hovoríme, kto niečo robí, s čím to robí.',
      'Slovenčina to robí pádovými koncovkami. „Mina vidí Zuzanu“ a „Zuzanu vidí Mina“ znamenajú to isté. Kto koho vidí, ukáže koncovka, nie poradie slov.',
      'Preto je aj kórejský slovosled dosť voľný. Jedno však platí vždy: sloveso stojí na konci.',
      'Tvar častice závisí od toho, či slovo pred ňou končí na spoluhlásku alebo samohlásku.',
    ],
    formRules: [
      {
        headers: ['Úloha', 'Po spoluhláske', 'Po samohláske', 'Ako v slovenčine'],
        rows: [
          ['téma', '은', '는', '„čo sa týka…“'],
          ['podmet', '이', '가', '1. pád (kto? čo?)'],
          ['predmet', '을', '를', '4. pád (koho? čo?)'],
        ],
      },
    ],
    examples: [
      ex('e1', '책 +을 읽어요.', 'Čítam knihu.', '책 je predmet → 을.'),
      ex('e2', '책 +이 있어요.', 'Je tu kniha. / Mám knihu.', '책 je podmet → 이.'),
      ex('e3', '책 +은 있어요.', 'Kniha (aspoň) je.', '책 je téma → 은.'),
      ex('e4', '미나_씨 +가 민수_씨 +를 만나요.', 'Mina sa stretáva s Minsuom.'),
      ex('e5', '민수_씨 +를 미나_씨 +가 만나요.', 'S Minsuom sa stretáva Mina.', 'Iné poradie, rovnaký dej – častice ostali pri svojich slovách.'),
    ],
    commonMistakes: [
      'Niektoré tabuľky uvádzajú 은/는 ako „Subject / Topic“. 은/는 je téma, nie podmet. Téma a podmet môžu byť tá istá osoba, ale nemusia.',
      'Časticu píš hneď za slovo: ✗ 책 을 → ✓ 책을.',
      'Sloveso nedávaj doprostred: ✗ 마셔요 커피를 → ✓ 커피를 마셔요.',
    ],
    relatedRuleIds: ['liaison'],
  },
  {
    ...base,
    id: 'subject-i-ga',
    title: 'Častica podmetu 이 / 가',
    pattern: 'N + 이 / 가',
    explanation: [
      '이/가 ukáže presne na toho, kto alebo čo: práve tento človek, práve táto vec.',
      'Používa sa pri novej alebo dôležitej informácii a odpovedá na otázku „kto?“ alebo „čo?“.',
      'Keď je podmetom opytovacie slovo, dostane 이/가: 누가 (kto), 뭐가 (čo).',
      'Po spoluhláske (받침) pripoj 이, po samohláske 가.',
    ],
    formRules: [
      {
        headers: ['Slovo končí na', 'Pripoj', 'Príklad'],
        rows: [
          ['spoluhlásku (má 받침)', '이', '우산 → 우산이'],
          ['samohlásku (nemá 받침)', '가', '의자 → 의자가'],
        ],
      },
    ],
    examples: [
      ex('e1', '누가 선생님 +이에요?', 'Kto je učiteľ?'),
      ex('e2', '미나_씨 +가 선생님 +이에요.', 'Učiteľka je Mina.', 'Odpoveď na „kto?“ → 가.'),
      ex('e3', '방 +에 침대 +가 있어요.', 'V izbe je posteľ.'),
      ex('e4', '우산 +이 없어요.', 'Nemám dáždnik.'),
      ex('e5', '제가 학생 +이에요.', 'Študentka som ja.', 'Odpoveď na „kto z vás?“.'),
      ex('e6', '저 +는 의사 +가 아니에요.', 'Nie som lekár.', 'To, čím nie som, dostane 이 / 가 – rovnaký tvar ako podmet, ale je to doplnok („čím nie som“).'),
    ],
    commonMistakes: [
      'Zámena tvarov: ✗ 우산가 → ✓ 우산이, ✗ 의자이 → ✓ 의자가.',
      'Pozor na mená: 마이클 končí na ㄹ, teda na spoluhlásku → 마이클이.',
      'Výslovnosť: 책이 znie čhe-gi – ㄱ sa presunie do ďalšej slabiky.',
    ],
    seeAlso: ['itda-eopda', 'negation-anida', 'question-words'],
    relatedRuleIds: ['liaison'],
  },
  {
    ...base,
    id: 'topic-or-subject',
    title: '은/는 alebo 이/가?',
    pattern: 'A은/는 … (čo o A?) · A이/가 … (kto? čo?)',
    explanation: [
      'Pri 은/는 je dôležité to, čo príde potom: „Mina? Tá je lekárka.“ Pri 이/가 je dôležité slovo pred časticou: „Lekárka je Mina.“',
      'Často sú gramaticky správne obe častice, ale veta znamená niečo trochu iné. Rozhoduje situácia.',
    ],
    formRules: [
      {
        headers: ['Situácia', 'Častica'],
        rows: [
          ['predstavenie, všeobecné tvrdenie', '은 / 는'],
          ['odpoveď na „kto?“ alebo „čo?“', '이 / 가'],
          ['opytovacie slovo ako podmet', '이 / 가'],
          ['prvá zmienka', '이 / 가'],
          ['ďalšia zmienka', '은 / 는'],
          ['vec, ktorá je alebo ktorú mám', '이 / 가'],
          ['majiteľ', '은 / 는'],
          ['pred 아니에요 / 아닙니다', '이 / 가'],
          ['protiklad', '은 / 는'],
        ],
      },
    ],
    examples: [],
    sections: [
      {
        title: 'Predstavenie a všeobecné tvrdenie → 은/는',
        body: ['Povieš, o kom hovoríš, a potom o ňom niečo prezradíš.'],
        examples: [ex('e1', '저 +는 미나 +예요.', 'Som Mina.'), ex('e2', '마이클 +은 기자 +예요.', 'Michael je novinár.')],
      },
      {
        title: 'Odpoveď na 누가…? a 뭐가…? → 이/가',
        body: [
          'Na otázku „kto?“ odpovieš s 이/가, lebo práve to slovo je nová informácia.',
          '미나 씨는 리더예요 je gramaticky správna veta, ale neodpovedá na otázku „kto?“. Len niečo hovorí o Mine.',
        ],
        examples: [
          ex('e3', '누가 리더 +예요? 미나_씨 +가 리더 +예요.', 'Kto je líder? – Líderka je Mina.'),
          ex('e4', '가방 +에 뭐 +가 있어요? 책 +이 있어요.', 'Čo je v taške? – Je tam kniha.'),
        ],
      },
      {
        title: 'Opytovacie slovo ako podmet → len 이/가',
        body: ['Povieš 누가 a 뭐가, nie 누구는 alebo 뭐는. Keď je opytovacie slovo predmetom, dostane 을/를: 뭐를 먹어요?'],
        examples: [ex('e5', '누가 일해요?', 'Kto pracuje?'), ex('e6', '뭐 +를 먹어요?', 'Čo ješ?', 'Tu je „čo“ predmet.')],
      },
      {
        title: 'Prvá zmienka → 이/가, ďalšia → 은/는',
        body: ['Keď niekoho spomenieš prvýkrát, je to nová informácia. Keď o ňom hovoríš ďalej, je to už téma.'],
        examples: [ex('e7', '교실 +에 학생 +이 있어요. 그 학생 +은 한국 사람 +이에요.', 'V triede je študent. Ten študent je Kórejec.')],
      },
      {
        title: '있어요 / 없어요: vec → 이/가, majiteľ → 은/는',
        body: ['Vec, ktorá je alebo ktorú mám, dostane 이/가. Majiteľ je väčšinou téma. V jednej vete tak máš dve častice.'],
        examples: [ex('e8', '미나_씨 +는 우산 +이 있어요.', 'Mina má dáždnik.'), ex('e9', '저 +는 돈 +이 없어요.', 'Nemám peniaze.')],
      },
      {
        title: 'Pred 아니에요 / 아닙니다 → 이/가',
        body: [
          'To, čím niekto nie je, dostane 이/가.',
          '의사는 아니에요 je tiež gramaticky správne, ale je v tom protiklad: „lekár nie (ale možno niečo iné)“.',
        ],
        examples: [ex('e10', '저 +는 의사 +가 아니에요.', 'Nie som lekár.'), ex('e11', '이것 +은 공책 +이 아닙니다.', 'Toto nie je zošit.')],
      },
      {
        title: 'Takmer rovnaká veta, iný význam: 책이 있어요 a 책은 있어요',
        body: [
          'Na otázku 가방에 책이 있어요? odpovieš neutrálne 네, 책이 있어요.',
          '책은 있어요 je tiež správne, ale pridáva protiklad: „kniha áno – ale niečo iné nie“. Prirodzene znie vo dvojici: 책은 있어요. 공책은 없어요.',
          'V zápornej odpovedi je 은/는 časté z rovnakého dôvodu: 아니요, 책은 없어요.',
          'Nejde o väčší alebo menší dôraz. 이/가 je neutrálne tvrdenie, 은/는 je téma alebo protiklad.',
        ],
        examples: [
          ex('e12', '가방 +에 책 +이 있어요?', 'Je v taške kniha?'),
          ex('e13', '네, 책 +이 있어요.', 'Áno, je tam kniha.', 'Neutrálna odpoveď.'),
          ex('e14', '책 +은 있어요. 공책 +은 없어요.', 'Kniha áno, (ale) zošit nie.', 'Protiklad.'),
          ex('e15', '아니요, 책 +은 없어요.', 'Nie, kniha tam nie je.', 'V zápore je 은/는 bežné.'),
        ],
      },
    ],
    commonMistakes: [
      'Na otázku „kto?“ neodpovedaj s 은/는: 누가 리더예요? → ✓ 미나 씨가 리더예요.',
      'Opytovacie slovo ako podmet: ✗ 누구는 → ✓ 누가.',
    ],
    seeAlso: ['itda-eopda', 'negation-anida', 'question-words'],
    relatedRuleIds: ['liaison'],
  },
  {
    ...base,
    id: 'particle-contractions',
    title: 'Skrátené tvary a pasce',
    pattern: '제가 · 내가 · 누가 · 이게 · 뭐가',
    explanation: [
      'Niektoré krátke slová sa s časticou 이/가 spoja do jedného tvaru. Tieto tvary sa treba naučiť.',
      'Takýto tvar už časticu obsahuje, preto k nemu ďalšiu nepridávaš.',
    ],
    formRules: [
      {
        headers: ['Slovo + častica', 'Správne', 'Nesprávne'],
        rows: [
          ['저 + 가', '제가', '✗ 저가'],
          ['나 + 가', '내가', '✗ 나가'],
          ['누구 + 가', '누가', '✗ 누구가'],
          ['이것 + 이', '이것이 / 이게', '✗ 이거이'],
          ['이것 + 은', '이것은 / 이건 / 이거는', '✗ 이게는'],
          ['뭐 + 가', '뭐가', '✗ 뭐이'],
        ],
      },
    ],
    examples: [
      ex('e1', '제가 해요.', 'Robím to ja.'),
      ex('e2', '누가 학생 +이에요?', 'Kto je študent?'),
      ex('e3', '이게 뭐 +예요?', 'Čo je toto?'),
      ex('e4', '이건 우산 +이에요.', 'Toto je dáždnik.'),
      ex('e5', '방 +에 뭐 +가 있어요?', 'Čo je v izbe?'),
      ex('e6', '미나_씨 +는 우산 +이 있어요.', 'Mina má dáždnik.', 'V slovenčine 4. pád, v kórejčine podmet.'),
    ],
    commonMistakes: [
      'Slovenský 4. pád: „Mina má dáždnik“ zvádza k ✗ 우산을 있어요. Správne je 우산이 있어요 – doslova „u Miny je dáždnik“.',
      '✗ 저가 → ✓ 제가, ✗ 누구가 → ✓ 누가.',
      '✗ 이게는 → ✓ 이건 alebo 이거는.',
    ],
    seeAlso: ['demonstratives', 'question-words', 'itda-eopda'],
    relatedRuleIds: ['liaison'],
  },
];
