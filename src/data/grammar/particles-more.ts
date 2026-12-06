// More pages of the "Častice" chapter, from the class particle notes (reviewed, original Slovak texts and examples).
// Verbs only in forms taught so far (해요체 present); 반말 examples are marked "neskôr". Example ids are stable.

import type { GrammarExample, GrammarTopic } from './types';

const ex = (id: string, parts: string, translation: string, note?: string): GrammarExample => ({
  id,
  korean: parts.replace(/ \+/g, '').replace(/_/g, ' '),
  translation,
  parts,
  ...(note ? { note } : {}),
});

const base = { lesson: null, chapter: 'castice', relatedVocabularyIds: [] as string[] };
const LATER = 'neskôr: 반말 (tykanie) sme ešte nebrali';

export const MORE_PARTICLE_TOPICS: GrammarTopic[] = [
  {
    ...base,
    id: 'particle-ui',
    knownFrom: 4,
    title: 'Čí? Privlastňovacia častica 의',
    pattern: 'majiteľ + 의 + vec („čí?“)',
    explanation: [
      '의 spája dve podstatné mená: prvé je majiteľ, druhé vec, ktorá mu patrí. 선생님의 책 = učiteľova kniha.',
      'Poradie je opačné ako v slovenčine. „Kniha učiteľa“ → najprv majiteľ, potom vec: 선생님의 책.',
      'Tvar sa nemení – po samohláske aj po spoluhláske je to 의.',
      'Ako častica sa 의 zvyčajne vyslovuje e: 선생님의 → sŏn-seŋ-ni-me. Spisovne je možné aj ŭi.',
      'V reči sa 의 často vynechá: 미나 씨 가방. 저의 sa takmer vždy skráti na 제: 제 친구.',
    ],
    formRules: [
      {
        headers: ['Majiteľ', 'Plný tvar', 'Bežne v reči'],
        rows: [
          ['저 (ja)', '저의 책', '제 책'],
          ['선생님', '선생님의 책', '선생님 책'],
          ['미나 씨', '미나 씨의 가방', '미나 씨 가방'],
          ['누구', '누구의 우산', '누구 우산'],
        ],
      },
    ],
    examples: [
      ex('e1', '이것 +은 선생님 +의 책 +이에요.', 'Toto je učiteľova kniha.'),
      ex('e2', '미나_씨 +의 가방 +이 있어요.', 'Je tu Minina taška.'),
      ex('e3', '마이클_씨 +의 카메라 +예요.', 'Je to Michaelov fotoaparát.'),
      ex('e4', '선생님 +의 전화번호 +가 뭐예요?', 'Aké je učiteľovo telefónne číslo?'),
      ex('e5', '제 친구 +는 의사 +예요.', 'Môj kamarát je lekár.', '제 = 저 + 의'),
    ],
    commonMistakes: [
      'Slovenské poradie: „kniha učiteľa“ ✗ 책의 선생님 → ✓ 선생님의 책. Majiteľ je vždy prvý.',
      'Namiesto 저의 sa hovorí 제: 제 책, 제 친구.',
      'Výslovnosť: ako častica sa 의 číta e, nie i: 선생님의 → sŏn-seŋ-ni-me.',
    ],
    seeAlso: ['question-words'],
    relatedRuleIds: ['ui-vowel', 'liaison'],
  },
  {
    ...base,
    id: 'particle-do',
    knownFrom: 5,
    title: 'Aj, tiež: častica 도',
    pattern: 'N + 도 (namiesto 은/는, 이/가, 을/를)',
    explanation: [
      '도 znamená „aj, tiež“: 저도 학생이에요 = Aj ja som študent.',
      'Tvar sa nemení podľa 받침: 저도, 선생님도.',
      '도 nahradí časticu 은/는, 이/가 aj 을/를 – nepíšu sa spolu: 저는 → 저도, 커피를 → 커피도.',
      'Častice 에 a 에서 zostanú a 도 sa pridá za ne: 집에 → 집에도, 도서관에서 → 도서관에서도. ✗ 도서관도 공부해요 – 에서 nevypadne.',
    ],
    formRules: [
      {
        headers: ['Bez 도', 'S 도', 'Význam'],
        rows: [
          ['저는 학생이에요.', '저도 학생이에요.', 'Aj ja som študent.'],
          ['우유가 있어요.', '우유도 있어요.', 'Je tu aj mlieko.'],
          ['커피를 마셔요.', '커피도 마셔요.', 'Pijem aj kávu.'],
          ['도서관에 있어요.', '도서관에도 있어요.', 'Je aj v knižnici.'],
          ['도서관에서 공부해요.', '도서관에서도 공부해요.', 'Učím sa aj v knižnici.'],
        ],
      },
    ],
    examples: [
      ex('e1', '저 +도 학생 +이에요.', 'Aj ja som študent.'),
      ex('e2', '미나_씨 +도 커피 +를 마셔요.', 'Aj Mina pije kávu.'),
      ex('e3', '냉장고 +에 우유 +도 있어요.', 'V chladničke je aj mlieko.'),
      ex('e4', '고기 +도 먹어요.', 'Jem aj mäso.'),
      ex('e5', '도서관 +에도 컴퓨터 +가 있어요.', 'Aj v knižnici je počítač.'),
      ex('e6', '도서관 +에서도 공부해요.', 'Učím sa aj v knižnici.', '에서 zostáva, 도 sa pridá za ňu.'),
    ],
    commonMistakes: [
      'Dve častice naraz: ✗ 저는도, ✗ 커피를도 → ✓ 저도, ✓ 커피도. Pri 에 / 에서 je to naopak správne: 집에도, 도서관에서도.',
      '도 stojí hneď za slovom, ku ktorému „aj“ patrí: 저도 커피를 마셔요 (aj ja) × 저는 커피도 마셔요 (aj kávu).',
    ],
    seeAlso: ['particle-man'],
    relatedRuleIds: ['voicing'],
  },
  {
    ...base,
    id: 'particle-man',
    knownFrom: 6,
    title: 'Len, iba: častica 만',
    pattern: 'N + 만 (namiesto 은/는, 이/가, 을/를)',
    explanation: [
      '만 znamená „len, iba“: 커피만 마셔요 = Pijem len kávu.',
      'Tvar je vždy 만. Rovnako ako 도 nahradí 은/는, 이/가 a 을/를; ostatné častice zostanú: 집에만 있어요.',
      'Výslovnosť: pred 만 sa koncová spoluhláska zmení na nosovku: 책만 → čheŋ-man.',
    ],
    formRules: [
      {
        headers: ['Bez 만', 'S 만', 'Význam'],
        rows: [
          ['물을 주세요.', '물만 주세요.', 'Len vodu, prosím.'],
          ['미나 씨가 있어요.', '미나 씨만 있어요.', 'Je tu len Mina.'],
          ['집에 있어요.', '집에만 있어요.', 'Som len doma.'],
        ],
      },
    ],
    examples: [
      ex('e1', '저 +는 커피 +만 마셔요.', 'Pijem len kávu.'),
      ex('e2', '물 +만 주세요.', 'Len vodu, prosím.'),
      ex('e3', '한국어 +만 공부해요.', 'Učím sa len kórejčinu.'),
      ex('e4', '미나_씨 +만 있어요.', 'Je tu len Mina.'),
      ex('e5', '책 +만 읽어요.', 'Čítam len knihy.', 'ㄱ pred ㅁ znie ako ŋ: čheŋ-man'),
    ],
    commonMistakes: [
      'Dve častice naraz: ✗ 커피를만 → ✓ 커피만.',
      '만 patrí za slovo, ktorého sa „len“ týka: 저만 커피를 마셔요 (len ja) × 저는 커피만 마셔요 (len kávu).',
    ],
    seeAlso: ['particle-do'],
    relatedRuleIds: ['nasalization'],
  },
  {
    ...base,
    id: 'particle-euro',
    knownFrom: 7,
    title: 'Čím? Častica (으)로',
    pattern: 'N + 으로 / 로',
    explanation: [
      '(으)로 povie, čím alebo akým prostriedkom niečo robíš: autobusom, perom, po kórejsky. V slovenčine je to často 6. pád (inštrumentál) – „čím?“.',
      'Po spoluhláske pridaj 으로: 볼펜으로.',
      'Po samohláske pridaj 로: 버스로, 카메라로.',
      'Výnimka: po ㄹ je tiež len 로: 연필로, 지하철로.',
      'S ľuďmi (s kým?) sa (으)로 nepoužíva – na to je 하고, (이)랑 alebo 와 / 과.',
      '(으)로 označuje aj smer – kam alebo ktorým smerom ideš: 화장실로 가요 = Idem na toaletu. Je to podobné ako 에 가요; 로 viac zdôrazňuje smer. Pravidlo po ㄹ platí aj tu: 교실로, 미용실로.',
    ],
    formRules: [
      {
        headers: ['Slovo končí na', 'Pripoj', 'Príklad'],
        rows: [
          ['samohlásku', '로', '버스 → 버스로'],
          ['ㄹ', '로', '연필 → 연필로, 지하철 → 지하철로'],
          ['inú spoluhlásku', '으로', '볼펜 → 볼펜으로'],
        ],
      },
    ],
    examples: [
      ex('e1', '버스 +로 회사 +에 가요.', 'Do práce chodím autobusom.'),
      ex('e2', '지하철 +로 학교 +에 가요.', 'Do školy chodím metrom.', '지하철 končí na ㄹ → 로'),
      ex('e3', '볼펜 +으로 숙제 +를 해요.', 'Domácu úlohu píšem perom.'),
      ex('e4', '카메라 +로 사진 +을 찍어요.', 'Fotím fotoaparátom.'),
      ex('e5', '한국어 +로 말해요.', 'Hovorím po kórejsky.'),
      ex('e6', '저 +는 화장실 +로 가요.', 'Idem na toaletu.', 'Smer; 화장실 končí na ㄹ → 로'),
    ],
    commonMistakes: [
      'Po ㄹ: ✗ 연필으로, ✗ 지하철으로 → ✓ 연필로, ✓ 지하철로.',
      'Po inej spoluhláske: ✗ 볼펜로 → ✓ 볼펜으로.',
      'Smer po ㄹ: ✗ 교실으로 가요 → ✓ 교실로 가요.',
      'S kým? ✗ 친구로 영화를 봐요 → ✓ 친구하고 영화를 봐요. (으)로 je „čím“, nie „s kým“.',
    ],
    seeAlso: ['particle-with'],
    relatedRuleIds: ['liaison'],
  },
  {
    ...base,
    id: 'particle-with',
    knownFrom: 7,
    title: 'S kým? 하고, (이)랑, 와 / 과',
    pattern: 'osoba + 하고 / (이)랑 / 와·과 (같이) + sloveso',
    explanation: [
      'Častice, ktoré spájajú dve podstatné mená („a“), znamenajú pri slovese aj „s (niekým)“: 친구하고 영화를 봐요 = Pozerám film s kamarátom.',
      'Často sa pridá 같이 („spolu“): 친구하고 같이 공부해요.',
      '하고 sa nemení. (이)랑: po spoluhláske 이랑, po samohláske 랑 – hovorové. 와 / 과: po samohláske 와, po spoluhláske 과 – skôr písané a formálne.',
      'Slovenský 6. pád „s kým? s čím?“ má v kórejčine dve podoby: s kým = 하고, (이)랑, 와 / 과; čím (prostriedok) = (으)로.',
    ],
    formRules: [
      {
        headers: ['Častica', 'Po samohláske', 'Po spoluhláske', 'Štýl'],
        rows: [
          ['하고', '하고', '하고', 'neutrálne'],
          ['(이)랑', '랑', '이랑', 'hovorové'],
          ['와 / 과', '와', '과', 'písané, formálne'],
        ],
      },
      {
        caption: 'S kým alebo čím?',
        headers: ['Otázka', 'Častica', 'Príklad'],
        rows: [
          ['s kým?', '하고 / (이)랑 / 와·과', '친구랑 영화를 봐요.'],
          ['čím?', '(으)로', '버스로 가요.'],
        ],
      },
    ],
    examples: [
      ex('e1', '친구 +하고 영화 +를 봐요.', 'Pozerám film s kamarátom.'),
      ex('e2', '룸메이트 +랑 같이 요리해요.', 'Varím spolu so spolubývajúcim.'),
      ex('e3', '선생님 +과 한국어 +를 공부해요.', 'Učím sa kórejčinu s učiteľom.', '선생님 končí na spoluhlásku → 과'),
      ex('e4', '민수_씨 +랑 커피 +를 마셔요.', 'Pijem kávu s Minsuom.', '씨 končí na samohlásku → 랑'),
      ex('e5', '마이클 +이랑 태권도 +를 배워요.', 'S Michaelom sa učím taekwondo.', '마이클 končí na ㄹ → 이랑'),
    ],
    commonMistakes: [
      'Slovenský 6. pád zvádza: ✗ 친구로 영화를 봐요 → ✓ 친구하고 영화를 봐요.',
      '(이)랑 podľa 받침: ✗ 마이클랑 → ✓ 마이클이랑.',
      '와 / 과 podľa 받침: ✗ 선생님와 → ✓ 선생님과.',
    ],
    seeAlso: ['hago-wa-gwa', 'particle-euro'],
    relatedRuleIds: ['liaison'],
  },
  {
    ...base,
    id: 'particle-ege',
    knownFrom: 7,
    title: 'Komu? 에게, 한테, 께',
    pattern: 'osoba + 에게 / 한테 / 께',
    explanation: [
      'Keď niečo dávaš, posielaš alebo hovoríš niekomu, osoba dostane 에게 alebo 한테 – ako slovenský 3. pád (komu?).',
      '에게 je neutrálne a písané, 한테 hovorové. Tvar sa nemení podľa 받침.',
      'Osobe, ktorej prejavuješ úctu (učiteľ, starší ľudia), patrí 께: 선생님께. 선생님에게 nie je gramaticky zle, ale nie je dosť zdvorilé.',
      '에게 a 한테 patria len k ľuďom (a zvieratám). Pri mieste alebo inštitúcii je 에: 회사에 전화해요.',
    ],
    formRules: [
      {
        headers: ['Častica', 'Kedy', 'Príklad'],
        rows: [
          ['에게', 'neutrálne, písané', '친구에게 선물을 줘요.'],
          ['한테', 'hovorové', '친구한테 전화해요.'],
          ['께', 'úctivo (učiteľ, starší)', '선생님께 물어봐요.'],
          ['에', 'miesto, firma, úrad', '회사에 전화해요.'],
        ],
      },
    ],
    examples: [
      ex('e1', '친구 +에게 선물 +을 줘요.', 'Dávam kamarátovi darček.'),
      ex('e2', '미나_씨 +한테 전화해요.', 'Volám Mine.'),
      ex('e3', '선생님 +께 물어봐요.', 'Opýtam sa pána učiteľa.', 'Učiteľovi preukazuješ úctu → 께.'),
      ex('e4', '친구 +한테 사진 +을 보내요.', 'Posielam kamarátovi fotku.'),
      ex('e5', '선생님 +이 학생 +에게 한국어 +를 가르쳐요.', 'Učiteľ učí študenta kórejčinu.'),
    ],
    commonMistakes: [
      'Pri mieste alebo firme: ✗ 회사에게 전화해요 → ✓ 회사에 전화해요.',
      'Pri učiteľovi: 선생님에게 → zdvorilejšie ✓ 선생님께.',
      'Slovenské „pýtam sa učiteľa“ zvádza k inému pádu, v kórejčine je to „komu“: 선생님께 물어봐요.',
    ],
    relatedRuleIds: ['liaison'],
  },
  {
    ...base,
    id: 'particle-kkaji',
    knownFrom: 8,
    title: 'Až po: častica 까지',
    pattern: 'miesto / čas + 까지',
    explanation: [
      '까지 označuje koniec – miesto alebo čas, po ktorý niečo trvá: 공항까지 = až na letisko.',
      'Tvar sa nemení podľa 받침.',
      'Začiatok pri mieste má 에서: 집에서 학교까지 = z domu do školy. (Začiatok pri čase, 부터, preberieme neskôr.)',
      'Zriedkavejšie znamená aj „dokonca aj“: 선생님까지 노래방에 가요 = Dokonca aj pán učiteľ ide na karaoke.',
    ],
    formRules: [
      {
        headers: ['Otázka', 'Častica', 'Príklad'],
        rows: [
          ['odkiaľ?', '에서', '집에서'],
          ['pokiaľ? kam až?', '까지', '학교까지'],
          ['odkiaľ – pokiaľ', '에서 … 까지', '집에서 학교까지'],
        ],
      },
    ],
    examples: [
      ex('e1', '공항 +까지 버스 +로 가요.', 'Na letisko idem autobusom.'),
      ex('e2', '집 +에서 학교 +까지 지하철 +로 가요.', 'Z domu do školy chodím metrom.'),
      ex('e3', '도서관 +까지 같이 가요.', 'Poďme spolu až ku knižnici.'),
      ex('e4', '시장 +까지 버스 +로 가요.', 'Na trh idem autobusom.'),
      ex('e5', '선생님 +까지 노래방 +에 가요.', 'Dokonca aj pán učiteľ ide na karaoke.'),
    ],
    commonMistakes: [
      'Zámena začiatku a konca: „z domu do školy“ ✗ 집까지 학교에서 → ✓ 집에서 학교까지.',
      'Pri obyčajnom „idem do…“ stačí 에: 식당에 가요. 까지 zdôrazňuje, kam až.',
    ],
    seeAlso: ['destination-e-gayo', 'place-eseo'],
    relatedRuleIds: ['voicing'],
  },
  {
    ...base,
    id: 'particle-boda',
    knownFrom: 7,
    title: 'Než, ako: porovnanie s 보다',
    pattern: 'A + 보다 B + 를 더 … („B viac než A“)',
    explanation: [
      '보다 označí to, s čím porovnávaš: 커피보다 = než káva.',
      '커피보다 차를 더 좋아해요 = Mám radšej čaj ako kávu. To, čo „vyhráva“, stojí bez 보다.',
      '더 („viac“) sa často pridáva, ale nie je povinné.',
      'Tvar sa nemení podľa 받침. S prídavnými menami (väčší, lepší) ho použijeme, keď budeme poznať ich tvary.',
      'Nemýľ si ho so slovesom 보다 („pozerať“): 영화를 봐요. Ako častica je to iné slovo.',
    ],
    formRules: [
      {
        headers: ['Kórejsky', 'Význam'],
        rows: [
          ['커피보다 차를 더 좋아해요.', 'Mám radšej čaj ako kávu.'],
          ['차보다 커피를 더 좋아해요.', 'Mám radšej kávu ako čaj.'],
        ],
      },
    ],
    examples: [
      ex('e1', '저 +는 커피 +보다 차 +를 더 좋아해요.', 'Mám radšej čaj ako kávu.'),
      ex('e2', '영화 +보다 드라마 +를 더 좋아해요.', 'Seriály mám radšej ako filmy.'),
      ex('e3', '버스 +보다 지하철 +을 더 타요.', 'Metrom jazdím častejšie ako autobusom.'),
      ex('e4', '극장 +보다 노래방 +에 더 가요.', 'Na karaoke chodím častejšie ako do divadla.'),
      ex('e5', '고기 +보다 피자 +를 더 먹어요.', 'Pizzu jem častejšie ako mäso.'),
    ],
    commonMistakes: [
      'Obrátené poradie: „Mám radšej čaj ako kávu“ ✗ 차보다 커피를 더 좋아해요 → ✓ 커피보다 차를 더 좋아해요. 보다 dostane to, čo prehráva.',
      '보다 sa píše spolu so slovom: ✗ 커피 보다 → ✓ 커피보다.',
    ],
    relatedRuleIds: ['voicing'],
  },
  {
    ...base,
    id: 'particle-a-ya',
    knownFrom: 5,
    title: 'Oslovenie: 아 / 야',
    pattern: 'meno + 아 / 야',
    explanation: [
      'Keď kamaráta oslovuješ menom, môžeš pridať 아 alebo 야: 미나야! 수잔아!',
      'Po samohláske 야 (미나야), po spoluhláske 아 (수잔아, 마이클아).',
      'Len pre kamarátov a mladších, s ktorými si tykáte. Nikdy pre učiteľa a starších ani pre ľudí, ktorých oslovuješ s 씨: ✗ 선생님아, ✗ 미나 씨야.',
      'Učiteľa oslovíš 선생님, spolužiaka alebo známeho menom so 씨: 미나 씨.',
      'Vety s 아 / 야 sú zvyčajne v 반말 (tykaní) – ten preberieme neskôr.',
    ],
    formRules: [
      {
        headers: ['Meno končí na', 'Pripoj', 'Príklad'],
        rows: [
          ['samohlásku', '야', '미나 → 미나야'],
          ['spoluhlásku', '아', '수잔 → 수잔아'],
        ],
      },
      {
        caption: 'Koho ako oslovíš',
        headers: ['Kto', 'Oslovenie'],
        rows: [
          ['kamarát, mladší', '미나야, 수잔아'],
          ['spolužiak, známy', '미나 씨'],
          ['učiteľ, starší', '선생님'],
        ],
      },
    ],
    examples: [
      ex('e1', '미나 +야, 뭐 해?', 'Mina, čo robíš?', LATER),
      ex('e2', '마이클 +아, 밥 먹어?', 'Michael, ješ?', `${LATER}; 마이클 končí na ㄹ → 아`),
      ex('e3', '민수 +야, 이게 뭐야?', 'Minsu, čo je toto?', LATER),
      ex('e4', '미나_씨, 뭐 해요?', 'Mina, čo robíte?', 'So 씨 sa 아 / 야 nepoužíva.'),
      ex('e5', '선생님, 질문 +이 있어요.', 'Pán učiteľ, mám otázku.', 'Učiteľa oslovíš len 선생님.'),
    ],
    commonMistakes: [
      'Neúctivé oslovenie: ✗ 선생님아, ✗ 미나 씨야 → ✓ 선생님, ✓ 미나 씨.',
      'Podľa 받침: ✗ 수잔야 → ✓ 수잔아, ✗ 미나아 → ✓ 미나야.',
    ],
    relatedRuleIds: ['liaison'],
  },
];
