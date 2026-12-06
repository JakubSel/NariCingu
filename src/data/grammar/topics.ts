// Grammar topics of the course (Nováčci 2.0), in course order.
// Explanations and examples are original texts written for this app – do not paste textbook text here.
// Example ids are stable: add new examples with new ids, never renumber.

import { sk } from '../../strings/sk';
import { chapterById } from './chapters';
import { PARTICLE_TOPICS } from './particles';
import { LESSON8_TOPICS } from './lesson8';
import { MORE_PARTICLE_TOPICS } from './particles-more';
import { VERB_TOPICS } from './verbs';
import type { GrammarTopic } from './types';

const v = (lesson: number, ...words: string[]) => words.map((w) => `lesson-${lesson}:${w}`);

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'copula-ieyo',
    lesson: 1,
    title: 'Sloveso „byť“: 이에요 / 예요',
    pattern: 'N + 이에요 / 예요',
    explanation: [
      'Kórejské „byť“ (이다) sa pripája priamo k podstatnému menu alebo zámenu. Píše sa s ním dokopy a medzi ne nesmie prísť žiadna častica.',
      'Tvar je rovnaký pre všetky osoby – 학생이에요 môže znamenať „som študent“, „si študent“ aj „je to študent“. Kto je kto, vyplynie zo situácie.',
      'Sloveso stojí vždy na konci vety. Otázku tvoríš len stúpajúcou intonáciou, tvar sa nemení.',
      'Ktorý tvar použiješ, závisí od posledného písmena slova: po spoluhláske (받침) 이에요, po samohláske 예요.',
    ],
    formRules: [
      {
        headers: ['Slovo končí na', 'Pripoj', 'Príklad'],
        rows: [
          ['spoluhlásku (má 받침)', '이에요', '학생 → 학생이에요'],
          ['samohlásku (nemá 받침)', '예요', '의사 → 의사예요'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '학생이에요.', translation: 'Som študent. / Je to študent.' },
      { id: 'e2', korean: '의사예요.', translation: 'Je lekárka.', note: '의사 končí na samohlásku → 예요' },
      { id: 'e3', korean: '선생님이에요?', translation: 'Ste učiteľ?', note: 'Otázka – mení sa len intonácia.' },
      { id: 'e4', korean: '가수예요.', translation: 'Je to spevák.' },
      { id: 'e5', korean: '군인이에요.', translation: 'Je vojak.', note: 'ㄴ sa presúva: ku-ni-ni-e-jo' },
      { id: 'e6', korean: '요리사예요.', translation: 'Som kuchár.' },
      { id: 'e7', korean: '뭐예요?', translation: 'Čo je to?' },
    ],
    commonMistakes: [
      'Medzera pred koncovkou: ✗ 학생 이에요 → ✓ 학생이에요.',
      'Zlá voľba podľa 받침: ✗ 의사이에요 → ✓ 의사예요, ✗ 학생예요 → ✓ 학생이에요.',
      'Hľadanie zvláštneho tvaru pre „ja / ty / on“ – v kórejčine je tvar pre všetky osoby rovnaký.',
      'Spisovne sa 예요 vyslovuje je-jo. V bežnej reči však ľudia väčšinou povedia e-jo (의자예요 → ŭi-dža-e-jo) – v príkladoch to vidíš ako „hovorovo“. Píše sa vždy 예요.',
    ],
    relatedVocabularyIds: v(1, '학생', '의사', '선생님', '가수', '군인', '요리사', '기자', '회사원'),
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'topic-eun-neun',
    chapter: 'castice',
    lesson: 2,
    title: 'Častica témy 은 / 는',
    pattern: 'N + 은 / 는',
    explanation: [
      'Častica 은/는 sa pripája hneď za podstatné meno alebo zámeno a ukazuje, o kom alebo o čom hovoríme – tému vety. Často je to zároveň podmet.',
      'Do slovenčiny sa neprekladá. Približne zodpovedá výrazu „čo sa týka …“ alebo dôrazu „a ja …“.',
      'Používa sa pri predstavovaní a všeobecných tvrdeniach: 저는 학생이에요.',
      'Keď stoja vedľa seba dve témy, stoja v protiklade: 저는 학생이에요. 미나 씨는 의사예요. („Ja som študentka, ale Mina je lekárka.“)',
      'Po spoluhláske (받침) pripoj 은, po samohláske 는.',
    ],
    formRules: [
      {
        headers: ['Slovo končí na', 'Pripoj', 'Príklad'],
        rows: [
          ['spoluhlásku (má 받침)', '은', '선생님 → 선생님은'],
          ['samohlásku (nemá 받침)', '는', '저 → 저는'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '저는 학생이에요.', parts: '저 +는 학생 +이에요.', translation: 'Ja som študentka.' },
      { id: 'e2', korean: '저는 슬로바키아 사람이에요.', parts: '저 +는 슬로바키아 사람 +이에요.', translation: 'Som Slovák / Slovenka.' },
      { id: 'e3', korean: '선생님은 한국 사람이에요.', parts: '선생님 +은 한국 사람 +이에요.', translation: 'Učiteľ je Kórejec.' },
      { id: 'e4', korean: '이 사람은 의사예요.', parts: '이 사람 +은 의사 +예요.', translation: 'Tento človek je lekár.' },
      { id: 'e5', korean: '마이클은 기자예요.', parts: '마이클 +은 기자 +예요.', translation: 'Michael je novinár.' },
      { id: 'e6', korean: '제 친구는 가수예요.', parts: '제 친구 +는 가수 +예요.', translation: 'Môj kamarát je spevák.' },
      { id: 'e7', korean: '저는 학생이에요. 미나 씨는 의사예요.', parts: '저 +는 학생 +이에요. 미나_씨 +는 의사 +예요.', translation: 'Ja som študentka, (ale) Mina je lekárka.', note: 'Dve témy vedľa seba = protiklad.' },
    ],
    commonMistakes: [
      'Zámena tvarov: ✗ 저은 → ✓ 저는, ✗ 선생님는 → ✓ 선생님은.',
      'Častica sa píše dokopy so slovom, bez medzery: ✗ 저 는.',
      'Výslovnosť: 선생님은 znie sŏn-seŋ-ni-mŭn – ㅁ sa presunie do ďalšej slabiky.',
    ],
    relatedVocabularyIds: [...v(2, '저', '사람', '나라'), ...v(1, '선생님', '의사', '기자')],
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'formal-imnida',
    lesson: 3,
    title: 'Formálne „byť“: 입니다 / 입니까?',
    pattern: 'N + 입니다 / 입니까?',
    explanation: [
      'Formálna, oficiálna podoba slovesa „byť“. Počuješ ju v správach, v obchode, pri predstavovaní sa v práci alebo pred skupinou.',
      'Pripája sa priamo k podstatnému menu – rovnako k slovu na samohlásku aj na spoluhlásku, nič sa nemení.',
      'Oznamovacia veta končí na 입니다, otázka na 입니까?',
      'Píše sa 입니다, ale vyslovuje sa im-ni-da: ㅂ pred ㄴ sa mení na m.',
    ],
    formRules: [
      {
        headers: ['Typ vety', 'Pripoj', 'Príklad'],
        rows: [
          ['oznámenie', '입니다', '회사원입니다.'],
          ['otázka', '입니까?', '회사원입니까?'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '저는 회사원입니다.', translation: 'Som zamestnanec firmy.' },
      { id: 'e2', korean: '이것은 지도입니다.', translation: 'Toto je mapa.' },
      { id: 'e3', korean: '김 선생님입니까?', translation: 'Ste pán učiteľ Kim?' },
      { id: 'e4', korean: '어느 나라 사람입니까?', translation: 'Z ktorej krajiny ste?' },
      { id: 'e5', korean: '저는 슬로바키아 사람입니다.', translation: 'Som Slovák / Slovenka.' },
      { id: 'e6', korean: '이것은 사전입니까?', translation: 'Je toto slovník?' },
    ],
    commonMistakes: [
      'Čítanie podľa písma: ✗ ip-ni-da → ✓ im-ni-da.',
      'V otázke chýba 까: ✗ 학생입니다? → ✓ 학생입니까?',
      'Miešanie s 이에요: v jednej vete použi buď 입니다, alebo 이에요 – nie oboje.',
    ],
    relatedVocabularyIds: [...v(3, '지도', '사전', '시계', '우산'), ...v(1, '회사원')],
    relatedRuleIds: ['nasalization'],
  },
  {
    id: 'introductions',
    lesson: 3,
    title: 'Predstavenie sa: meno, krajina, bydlisko',
    pattern: '이름이 뭐예요? · 어느 나라 사람이에요? · …에서 왔어요 · …에 살아요',
    explanation: [
      'Ustálené otázky a odpovede na zoznámenie. Zatiaľ ich ber ako celé frázy – častice 에서 („odkiaľ“) a 에 („kde“) sa podrobnejšie preberajú neskôr.',
      'Národnosť vytvoríš jednoducho: krajina + 사람 (človek). 한국 사람 = Kórejec, 슬로바키아 사람 = Slovák.',
    ],
    formRules: [
      {
        headers: ['Otázka', 'Odpoveď'],
        rows: [
          ['이름이 뭐예요?', '제 이름은 …이에요 / 예요.'],
          ['어느 나라 사람이에요?', '… 사람이에요.'],
          ['어디에서 왔어요?', '…에서 왔어요.'],
          ['어디에 살아요?', '…에 살아요.'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '이름이 뭐예요?', translation: 'Ako sa voláš?' },
      { id: 'e2', korean: '제 이름은 유나예요.', translation: 'Volám sa Juna.' },
      { id: 'e3', korean: '어느 나라 사람이에요?', translation: 'Odkiaľ si? (Z ktorej krajiny si?)' },
      { id: 'e4', korean: '캐나다 사람이에요.', translation: 'Som Kanaďan.' },
      { id: 'e5', korean: '독일에서 왔어요.', translation: 'Som z Nemecka. (Prišiel som z Nemecka.)' },
      { id: 'e6', korean: '저는 브라티슬라바에 살아요.', translation: 'Bývam v Bratislave.' },
    ],
    commonMistakes: [
      'Zámena 에서 a 에: 에서 왔어요 = odkiaľ pochádzam, 에 살아요 = kde bývam.',
      'Na otázku 이름이 뭐예요? odpovedz 제 이름은 … alebo len 저는 …이에요 / 예요.',
      'Pri národnosti nezabudni na 사람: ✗ 한국이에요 (= „je to Kórea“) → ✓ 한국 사람이에요.',
    ],
    relatedVocabularyIds: [...v(1, '중국', '일본', '미국', '한국', '독일', '영국'), ...v(2, '어느', '나라', '사람', '캐나다', '인도')],
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'negation-anida',
    seeAlso: ['subject-i-ga', 'topic-or-subject'],
    lesson: 4,
    title: 'Zápor „nie som / nie je“: 이 / 가 아니에요',
    pattern: 'A은/는 B이/가 아니에요 (아닙니다)',
    explanation: [
      'Zápor slovesa „byť“ sa netvorí z 이에요, ale samostatným slovesom 아니다 („nebyť“).',
      'To, čím niekto alebo niečo nie je, dostane 이 / 가: po spoluhláske 이, po samohláske 가. Tvar je rovnaký ako pri podmete, ale toto slovo nie je podmet – je to doplnok („čím nie je“).',
      'Neformálne povieš 아니에요, formálne 아닙니다, formálna otázka je 아닙니까?',
    ],
    formRules: [
      {
        headers: ['Slovo končí na', 'Pripoj', 'Príklad'],
        rows: [
          ['spoluhlásku (má 받침)', '이 아니에요', '공책 → 공책이 아니에요'],
          ['samohlásku (nemá 받침)', '가 아니에요', '기자 → 기자가 아니에요'],
        ],
      },
      {
        caption: 'Neformálne a formálne',
        headers: ['', 'Oznámenie', 'Otázka'],
        rows: [
          ['neformálne', '아니에요', '아니에요?'],
          ['formálne', '아닙니다', '아닙니까?'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '저는 기자가 아니에요.', translation: 'Nie som novinár.' },
      { id: 'e2', korean: '이것은 공책이 아니에요.', translation: 'Toto nie je zošit.' },
      { id: 'e3', korean: '일본 사람이 아니에요. 한국 사람이에요.', translation: 'Nie som Japonka. Som Kórejka.' },
      { id: 'e4', korean: '제 친구는 군인이 아닙니다.', translation: 'Môj kamarát nie je vojak.' },
      { id: 'e5', korean: '이것은 전화번호가 아닙니다.', translation: 'Toto nie je telefónne číslo.' },
      { id: 'e6', korean: '선생님이 아닙니까?', translation: 'Nie ste učiteľ?' },
    ],
    commonMistakes: [
      'Častá chyba v písaní: ✗ 아니예요 → ✓ 아니에요.',
      'Chýbajúca častica: ✗ 학생 아니에요 – v spisovnej reči patrí pred 아니에요 častica 이 / 가 (v hovorovej sa niekedy vynecháva).',
      'Zámena 이/가 a 은/는: téma (o kom hovoríš) má 은/는, doplnok (čím nie je) má 이/가 → 저는 의사가 아니에요.',
      'Výslovnosť: 아닙니다 → a-nim-ni-da.',
    ],
    relatedVocabularyIds: [...v(4, '전화번호', '국적', '명함', '직업', '컴퓨터'), ...v(3, '공책'), ...v(1, '기자', '군인')],
    relatedRuleIds: ['nasalization', 'liaison'],
  },
  {
    id: 'itda-eopda',
    seeAlso: ['subject-i-ga', 'topic-or-subject'],
    lesson: 5,
    title: 'Je / nie je, mám / nemám: 있어요 / 없어요',
    pattern: 'N은/는 N이/가 있어요 / 없어요',
    explanation: [
      '있어요 znamená „je (niekde), existuje“ alebo „mám“. 없어요 je opak: „nie je, nemám“.',
      'Vec, ktorá je alebo ktorú mám, dostane časticu podmetu 이 / 가 (이 po spoluhláske, 가 po samohláske).',
      'Ak chceš povedať, kto niečo má, majiteľ dostane časticu témy 은 / 는: 저는 우산이 있어요 = Mám dáždnik.',
      'Miesto, kde sa niečo nachádza, dostane časticu 에: 방에 = v izbe.',
      'Formálne tvary sú 있습니다 a 없습니다.',
      'Otázku tvoríš intonáciou (있어요?), formálne 있습니까? / 없습니까?',
      'Odpoveď: 네 + 있어요 (áno, mám), 아니요 + 없어요 (nie, nemám). Odpovedaj v rovnakom registri ako otázka: na 있어요? odpovieš 있어요 / 없어요, na 있습니까? odpovieš 있습니다 / 없습니다.',
    ],
    formRules: [
      {
        headers: ['Úloha vo vete', 'Častica', 'Príklad'],
        rows: [
          ['vec (čo je / čo mám)', '이 / 가', '우산이, 의자가'],
          ['majiteľ (kto má)', '은 / 는', '저는, 선생님은'],
          ['miesto (kde)', '에', '방에, 집에'],
        ],
      },
      {
        caption: 'Neformálne a formálne',
        headers: ['', 'je / mám', 'nie je / nemám'],
        rows: [
          ['neformálne', '있어요', '없어요'],
          ['formálne', '있습니다', '없습니다'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '저는 우산이 있어요.', translation: 'Mám dáždnik.' },
      { id: 'e2', korean: '방에 침대가 있어요.', translation: 'V izbe je posteľ.' },
      { id: 'e3', korean: '집에 텔레비전이 없어요.', translation: 'Doma nemám televízor.' },
      { id: 'e4', korean: '돈이 있어요?', translation: 'Máš peniaze?' },
      { id: 'e5', korean: '냉장고에 우유가 없습니다.', translation: 'V chladničke nie je mlieko.' },
      { id: 'e6', korean: '지갑에 교통카드가 있습니다.', translation: 'V peňaženke je karta na MHD.' },
      { id: 'e7', korean: '룸메이트가 있어요?', translation: 'Máš spolubývajúceho?' },
      { id: 'e8', korean: '미나 씨는 우산이 있어요?', translation: 'Má Mina dáždnik?' },
      { id: 'e9', korean: '아니요, 미나 씨는 우산이 없어요.', translation: 'Nie, Mina nemá dáždnik.' },
      { id: 'e10', korean: '카메라가 있습니까? – 네, 있습니다.', translation: 'Máte fotoaparát? – Áno, mám.', note: 'Formálna otázka → formálna odpoveď.' },
    ],
    commonMistakes: [
      'Vec, ktorú máš, dostane 이 / 가: ✓ 저는 우산이 있어요. (저는 우산은 있어요 znamená „dáždnik aspoň mám“.)',
      'Miesto bez 에: ✗ 방 침대가 있어요 → ✓ 방에 침대가 있어요.',
      'Výslovnosť: 있어요 → i-ssŏ-jo, 없어요 → ŏp-ssŏ-jo, 있습니다 → it-ssŭm-ni-da.',
      'Zápor nie je ✗ 안 있어요 – opakom 있어요 je samostatné sloveso 없어요.',
      '네 a 아니요 musia sedieť so slovesom: ✗ 네, 없어요 (keď nemáš) → ✓ 아니요, 없어요.',
      'Odpoveď v inom registri: ✗ 있습니까? – 네, 있어요 → ✓ 네, 있습니다.',
    ],
    relatedVocabularyIds: v(5, '방', '침대', '텔레비전', '냉장고', '우유', '지갑', '교통카드', '룸메이트', '집'),
    relatedRuleIds: ['liaison', 'tensing', 'nasalization', 'double-final'],
  },
  {
    id: 'location-eodi-e',
    lesson: 5,
    title: 'Kde to je? 어디에 있어요?',
    pattern: 'N이/가 어디에 있어요? → N은/는 N에 있어요.',
    explanation: [
      'Na miesto sa pýtaš 어디에 있어요? (formálne 어디에 있습니까?). To, čo hľadáš, dostane v otázke časticu podmetu 이 / 가.',
      'V odpovedi už o hľadanej veci alebo osobe hovoríme, preto zvyčajne dostane časticu témy 은 / 는. Miesto dostane časticu 에: 도서관에 = v knižnici.',
      'Pri 있어요 stojí vždy 에, nie 에서. 에서 poznáš z vety …에서 왔어요 (odkiaľ pochádzam).',
      'Odpoveď zachová zdvorilosť otázky: na 있어요? odpovieš 있어요, na 있습니까? odpovieš 있습니다.',
    ],
    formRules: [
      {
        headers: ['', 'Otázka', 'Odpoveď'],
        rows: [
          ['neformálne', '요리사가 어디에 있어요?', '요리사는 도서관에 있어요.'],
          ['formálne', '요리사가 어디에 있습니까?', '요리사는 도서관에 있습니다.'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '요리사가 도서관에 있어요.', translation: 'Kuchár je v knižnici.' },
      { id: 'e2', korean: '화장실이 어디에 있어요?', translation: 'Kde je toaleta?' },
      { id: 'e3', korean: '은행이 어디에 있습니까?', translation: 'Kde je banka?' },
      { id: 'e4', korean: '우체국은 공항에 있어요.', translation: 'Pošta je na letisku.' },
      { id: 'e5', korean: '선생님은 지금 회사에 있습니다.', translation: 'Pán učiteľ je teraz vo firme.' },
      { id: 'e6', korean: '제 친구는 커피숍에 있어요.', translation: 'Môj kamarát je v kaviarni.' },
    ],
    commonMistakes: [
      'Pri 있어요 stojí 에: ✗ 도서관에서 있어요 → ✓ 도서관에 있어요.',
      'Odpoveď v inom registri: na 어디에 있습니까? neodpovedaj 있어요, ale 있습니다.',
      'Výslovnosť: 어디에 있어요 → ŏ-di-e i-ssŏ-jo, 도서관에 → to-sŏ-gwa-ne.',
    ],
    relatedVocabularyIds: [...v(5, '도서관'), ...v(7, '은행', '우체국', '공항', '커피숍', '회사', '식당'), ...v(1, '요리사')],
    relatedRuleIds: ['liaison', 'tensing', 'nasalization'],
  },
  {
    id: 'juseyo',
    lesson: 6,
    title: 'Prosba: N 주세요',
    pattern: 'N (좀) 주세요',
    explanation: [
      '주세요 znamená „dajte mi, prosím“. Povieš ho za podstatné meno – v obchode, kaviarni alebo reštaurácii.',
      'Keď pred 주세요 pridáš 좀 („trochu, prosím“), prosba znie ešte zdvorilejšie a mäkšie.',
    ],
    formRules: [
      {
        headers: ['Prosba', 'Tvar', 'Príklad'],
        rows: [
          ['bežná', 'N 주세요', '콜라 주세요.'],
          ['zdvorilejšia', 'N 좀 주세요', '콜라 좀 주세요.'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '콜라 주세요.', translation: 'Kolu, prosím.' },
      { id: 'e2', korean: '주스 좀 주세요.', translation: 'Prosil by som džús.' },
      { id: 'e3', korean: '사과 주세요.', translation: 'Jablko, prosím.' },
      { id: 'e4', korean: '명함 좀 주세요.', translation: 'Mohli by ste mi dať vizitku?' },
      { id: 'e5', korean: '컵 좀 주세요.', translation: 'Podajte mi, prosím, pohár.' },
      { id: 'e6', korean: '우유 주세요.', translation: 'Mlieko, prosím.' },
    ],
    commonMistakes: [
      '주세요 sa píše oddelene od podstatného mena: ✗ 콜라주세요 → ✓ 콜라 주세요.',
      '좀 patrí pred 주세요, nie za neho: ✗ 주세요 좀 → ✓ 좀 주세요.',
      'V krátkych prosbách sa častica predmetu 을 / 를 zvyčajne vynecháva.',
    ],
    relatedVocabularyIds: [...v(5, '콜라', '주스', '사과', '우유', '커피', '물'), ...v(6, '컵'), ...v(4, '명함')],
    relatedRuleIds: [],
  },
  {
    id: 'hago-wa-gwa',
    lesson: 6,
    title: '„A“ medzi podstatnými menami: 하고, 와 / 과',
    pattern: 'N하고 N · N와/과 N',
    explanation: [
      'Obe častice spájajú dve podstatné mená, podobne ako slovenské „a“. Slovesá ani celé vety nimi nespájaš.',
      'Častica sa pripája k prvému slovu: 커피하고 우유 = káva a mlieko.',
      '하고 je hovorové a nemení sa – rovnaký tvar po samohláske aj po spoluhláske (책하고 공책, 의자하고 책상). 와 / 과 je skôr písané a formálne: 와 po samohláske, 과 po spoluhláske.',
      'Pozor na podobné -고 bez 하: to spája slovesá (사진을 찍고 … = odfotím a …). Medzi podstatnými menami stojí vždy 하고.',
    ],
    formRules: [
      {
        headers: ['Prvé slovo končí na', 'hovorovo', 'písane'],
        rows: [
          ['samohlásku', '커피하고 우유', '커피와 우유'],
          ['spoluhlásku', '물하고 주스', '물과 주스'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '커피하고 우유 주세요.', translation: 'Kávu a mlieko, prosím.' },
      { id: 'e2', korean: '방에 침대하고 옷장이 있어요.', translation: 'V izbe je posteľ a šatník.' },
      { id: 'e3', korean: '사과와 딸기가 있어요.', translation: 'Sú tu jablká a jahody.' },
      { id: 'e4', korean: '공책과 볼펜이 있습니다.', translation: 'Je tu zošit a pero.' },
      { id: 'e5', korean: '한국 사람하고 일본 사람이 있어요.', translation: 'Je tu Kórejec a Japonec.' },
      { id: 'e6', korean: '책하고 잡지가 없어요.', translation: 'Nemám knihu ani časopis.', note: 'ㄱ + ㅎ → kh: čhe-kha-go' },
      { id: 'e7', korean: '의자하고 책상이 있어요.', translation: 'Je tu stolička a stôl.' },
      { id: 'e8', korean: '의자와 책이 있어요.', translation: 'Je tu stolička a kniha.', note: '의자 končí na samohlásku → 와' },
    ],
    commonMistakes: [
      '와 / 과 podľa prvého slova: ✗ 물와 → ✓ 물과, ✗ 커피과 → ✓ 커피와.',
      'Nespájaj nimi slovesá ani vety – na to slúžia iné tvary.',
      '하고 nemá variant podľa 받침: ✗ 책이하고 → ✓ 책하고.',
      'Samotné -고 patrí k slovesám: ✗ 책고 공책 → ✓ 책하고 공책.',
      'Výslovnosť: po k / t / p dáva 하고 výdych – 책하고 → čhe-kha-go.',
    ],
    relatedVocabularyIds: [...v(5, '커피', '우유', '사과', '딸기', '침대', '잡지'), ...v(6, '옷장'), ...v(3, '공책', '볼펜')],
    relatedRuleIds: ['aspiration'],
  },
  {
    id: 'present-ayo-eoyo',
    chapter: 'slovesa',
    seeAlso: ['verbs-stem', 'verbs-formal'],
    lesson: 7,
    title: 'Prítomný čas: 아요 / 어요 / 해요',
    pattern: 'kmeň slovesa + 아요 / 어요 / 해요',
    explanation: [
      'Neformálne zdvorilý prítomný čas – najbežnejší tvar v rozhovore. Je rovnaký pre všetky osoby, otázka sa tvorí intonáciou.',
      'Odtrhni 다 a pozri sa na poslednú slabiku kmeňa: ak obsahuje ㅏ alebo ㅗ, pridaj 아요. Ak je to 하, vznikne 해요. Vo všetkých ostatných prípadoch pridaj 어요.',
      'Ak kmeň končí na samohlásku, tvar sa stiahne: 가 + 아요 → 가요, 보 + 아요 → 봐요, 마시 + 어요 → 마셔요.',
    ],
    formRules: [
      {
        caption: 'Rozhodovanie krok za krokom',
        headers: ['Krok', 'Otázka', 'Áno', 'Nie'],
        rows: [
          ['1', 'Končí kmeň na 하?', '해요 (하 + 여요) – hotovo', '→ krok 2'],
          ['2', 'Je v poslednej slabike kmeňa ㅏ alebo ㅗ?', '아요', '어요'],
          ['3', 'Končí kmeň na samohlásku?', 'stiahni podľa tabuľky nižšie', 'hotovo: 먹어요, 읽어요'],
        ],
      },
      {
        caption: 'Ktorá koncovka',
        headers: ['Posledná slabika kmeňa', 'Koncovka', 'Príklad'],
        rows: [
          ['obsahuje ㅏ alebo ㅗ', '아요', '자다 → 자요, 보다 → 봐요'],
          ['je 하', '해요', '일하다 → 일해요'],
          ['iná samohláska', '어요', '먹다 → 먹어요, 읽다 → 읽어요'],
        ],
      },
      {
        caption: 'Sťahovanie, keď kmeň končí na samohlásku',
        headers: ['Kmeň končí na', 'Výsledok', 'Príklad'],
        rows: [
          ['ㅏ', 'ㅏ요', '사다 → 사요, 만나다 → 만나요'],
          ['ㅗ', 'ㅘ요', '보다 → 봐요'],
          ['ㅜ', 'ㅝ요', '배우다 → 배워요'],
          ['ㅣ', 'ㅕ요', '마시다 → 마셔요, 가르치다 → 가르쳐요'],
          ['ㅐ', 'ㅐ요', '보내다 → 보내요'],
          ['ㅓ / ㅕ', 'ㅓ요 / ㅕ요', '서다 → 서요, 켜다 → 켜요'],
          ['ㅟ', 'nesťahuje sa', '쉬다 → 쉬어요'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '친구를 만나요.', parts: '친구 +를 만나요.', translation: 'Stretávam sa s kamarátom.' },
      { id: 'e2', korean: '지금 쉬어요.', parts: '지금 쉬어요.', translation: 'Teraz oddychujem.' },
      { id: 'e3', korean: '저는 한국어를 공부해요.', parts: '저 +는 한국어 +를 공부해요.', translation: 'Učím sa kórejčinu.' },
      { id: 'e4', korean: '커피를 마셔요.', parts: '커피 +를 마셔요.', translation: 'Pijem kávu.' },
      { id: 'e5', korean: '오늘 일해요?', parts: '오늘 일해요?', translation: 'Pracuješ dnes?' },
      { id: 'e6', korean: '선생님이 영어를 가르쳐요.', parts: '선생님 +이 영어 +를 가르쳐요.', translation: 'Učiteľ učí angličtinu.' },
      { id: 'e7', korean: '태권도를 배워요.', parts: '태권도 +를 배워요.', translation: 'Učím sa taekwondo.' },
      { id: 'e8', korean: '오늘 책을 읽어요.', parts: '오늘 책 +을 읽어요.', translation: 'Dnes čítam knihu.' },
    ],
    commonMistakes: [
      'Rozhoduje posledná slabika kmeňa, nie prvá: 가르치다 → 가르쳐요 (치 má ㅣ).',
      '하다 → 해요, nie ✗ 하아요. (하여요 je starší, písaný tvar.)',
      'Nezabudni odtrhnúť 다: ✗ 먹다어요 → ✓ 먹어요.',
      'Výslovnosť: 읽어요 → il-gŏ-jo, 먹어요 → mŏ-gŏ-jo – spoluhláska sa presúva.',
      'Pri ㅏ a ㅓ / ㅕ je stiahnutie povinné: ✗ 가아요, ✗ 서어요. Aj 오다 má len 와요 (✗ 오아요).',
      'Tvary 보아요, 배우어요 či 마시어요 sú správne, ale nezvyčajné – bežne sa hovorí 봐요, 배워요, 마셔요.',
    ],
    relatedVocabularyIds: [...v(7, '쉬다', '가르치다', '요리하다', '아르바이트하다'), ...v(6, '자다', '일하다', '공부하다', '운동하다', '책을 읽다', '커피를 마시다')],
    relatedRuleIds: ['liaison', 'double-final'],
  },
  {
    id: 'object-eul-reul',
    chapter: 'castice',
    lesson: 7,
    title: 'Častica predmetu 을 / 를',
    pattern: 'N + 을 / 를 + sloveso',
    explanation: [
      'Označuje predmet deja – koho alebo čo (ako slovenský 4. pád): 커피를 마셔요 = pijem kávu.',
      'Po spoluhláske (받침) pripoj 을, po samohláske 를.',
      'V hovorenej reči sa často vynecháva: 커피 마셔요. V cvičeniach ju vždy píšeme.',
    ],
    formRules: [
      {
        headers: ['Slovo končí na', 'Pripoj', 'Príklad'],
        rows: [
          ['spoluhlásku (má 받침)', '을', '밥 → 밥을, 옷 → 옷을'],
          ['samohlásku (nemá 받침)', '를', '커피 → 커피를, 드라마 → 드라마를'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '드라마를 봐요.', parts: '드라마 +를 봐요.', translation: 'Pozerám seriál.' },
      { id: 'e2', korean: '고기를 먹어요.', parts: '고기 +를 먹어요.', translation: 'Jem mäso.' },
      { id: 'e3', korean: '옷을 사요.', parts: '옷 +을 사요.', translation: 'Kupujem si oblečenie.' },
      { id: 'e4', korean: '숙제를 해요.', parts: '숙제 +를 해요.', translation: 'Robím domácu úlohu.' },
      { id: 'e5', korean: '주스를 마셔요.', parts: '주스 +를 마셔요.', translation: 'Pijem džús.' },
      { id: 'e6', korean: '무엇을 사요?', parts: '무엇 +을 사요?', translation: 'Čo kupuješ?' },
      { id: 'e7', korean: '한국어를 가르쳐요.', parts: '한국어 +를 가르쳐요.', translation: 'Učím kórejčinu.' },
    ],
    commonMistakes: [
      'Zámena tvarov: ✗ 커피을 → ✓ 커피를, ✗ 밥를 → ✓ 밥을.',
      'Nemýľ si 을/를 s 은/는: 은/는 označuje tému (o kom hovoríme), 을/를 predmet (koho, čo).',
      'Výslovnosť: 옷을 → o-sŭl, 밥을 → pa-bŭl – spoluhláska sa presúva do ďalšej slabiky.',
    ],
    relatedVocabularyIds: [...v(7, '드라마', '고기', '피자'), ...v(6, '옷', '옷을 사다', '밥을 먹다', '숙제를 하다', '영화를 보다'), ...v(5, '주스')],
    relatedRuleIds: ['liaison'],
  },
  // ---- Doplnky z hodín (lesson: null) – class additions used across lessons
  {
    id: 'demonstratives',
    seeAlso: ['particle-contractions'],
    lesson: null,
    knownFrom: 3,
    title: 'Toto, to, tamto: 이것 / 그것 / 저것',
    pattern: '이 / 그 / 저 (+ 것) · 이게 · 이건',
    explanation: [
      '이, 그 a 저 ukazujú, kde je vec: 이 = blízko mňa (toho, kto hovorí), 그 = blízko teba (toho, kto počúva) alebo vec, o ktorej už bola reč, 저 = ďaleko od nás oboch.',
      'Pred podstatným menom stoja samostatne: 이 사람 = tento človek, 저 우산 = tamten dáždnik.',
      'So slovom 것 („vec“) vzniknú zámená 이것 (toto), 그것 (to), 저것 (tamto). V reči sa skracujú: 이거, a s časticou 이게 (podmet) a 이건 (téma).',
      'Skrátený tvar už časticu obsahuje: 이게 = 이거 + 이, 이건 = 이거 + 는. Ďalšiu časticu už nepridávaš.',
    ],
    formRules: [
      {
        caption: 'Kde je vec?',
        headers: ['Vec je', 'Slovo', 'Príklad'],
        rows: [
          ['blízko mňa', '이 · 이것 · 이게', '이게 뭐예요?'],
          ['blízko teba / už spomenutá', '그 · 그것 · 그게', '그게 뭐예요?'],
          ['ďaleko od nás oboch', '저 · 저것 · 저게', '저게 뭐예요?'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '이게 뭐예요?', translation: 'Čo je toto?' },
      { id: 'e2', korean: '그건 제 우산이에요.', translation: 'To je môj dáždnik.' },
      { id: 'e3', korean: '저게 도서관이에요.', translation: 'Tamto je knižnica.' },
      { id: 'e4', korean: '이건 지도예요.', translation: 'Toto je mapa.' },
      { id: 'e5', korean: '이것은 사전입니다.', translation: 'Toto je slovník.', note: 'Plný tvar – v písanom a formálnom jazyku.' },
      { id: 'e6', korean: '이 사람은 선생님이에요.', translation: 'Tento človek je učiteľ.' },
    ],
    commonMistakes: [
      'Dvojitá častica: ✗ 이게는 → ✓ 이건 alebo 이거는.',
      '저 = „ja“ aj „tamten“: 저는 우산이에요 by znamenalo „Ja som dáždnik“. Správne je 저건 우산이에요 (Tamto je dáždnik).',
      'Vzdialenosť sa počíta od toho, kto hovorí: vec v rukách kamaráta je 그거, nie 이거.',
    ],
    relatedVocabularyIds: v(3, '우산', '시계', '지도', '사전', '의자', '모자'),
    relatedRuleIds: ['liaison'],
  },
  {
    id: 'question-words',
    seeAlso: ['subject-i-ga', 'particle-contractions'],
    lesson: null,
    knownFrom: 5,
    title: 'Opytovacie slová: 누구, 뭐, 어디, 어느',
    pattern: '누구 · 뭐 / 무엇 · 어디 · 어느 + N · 누구 거',
    explanation: [
      'Opytovacie slovo stojí tam, kde by v odpovedi stála hľadaná informácia. Slovosled sa nemení a sloveso zostáva na konci.',
      '누구 = kto, 뭐 = čo (hovorovo, spisovne 무엇), 어디 = kde, 어느 = ktorý – stojí vždy pred podstatným menom (어느 나라).',
      'Keď sa pýtaš, čo niekde je alebo čo niekto má, opytovacie slovo dostane časticu podmetu: 뭐가 있어요? (spisovne 무엇이 있습니까?).',
      '누구 거예요? = Čie je to? Odpovieš 제 거예요 (moje) alebo menom: 미나 씨 거예요.',
    ],
    formRules: [
      {
        headers: ['Pýtaš sa na', 'Opytovacie slovo', 'Príklad'],
        rows: [
          ['osobu', '누구', '저 사람은 누구예요?'],
          ['vec', '뭐 / 무엇', '이게 뭐예요?'],
          ['miesto', '어디', '은행이 어디에 있어요?'],
          ['výber (ktorý)', '어느 + N', '어느 나라 사람이에요?'],
          ['majiteľa', '누구 거', '이건 누구 거예요?'],
          ['čo je / čo máš', '뭐가', '가방에 뭐가 있어요?'],
        ],
      },
    ],
    examples: [
      { id: 'e1', korean: '저 사람은 누구예요?', translation: 'Kto je tamten človek?' },
      { id: 'e2', korean: '이게 뭐예요?', translation: 'Čo je toto?' },
      { id: 'e3', korean: '무엇이 있습니까?', translation: 'Čo tam je? / Čo máte?' },
      { id: 'e4', korean: '도서관이 어디에 있어요?', translation: 'Kde je knižnica?' },
      { id: 'e5', korean: '어느 나라 사람이에요?', translation: 'Z ktorej krajiny si?' },
      { id: 'e6', korean: '이 우산은 누구 거예요?', translation: 'Čí je tento dáždnik?' },
      { id: 'e7', korean: '제 거예요.', translation: 'Je môj.' },
    ],
    commonMistakes: [
      '누구 vs 뭐: na osobu sa pýtaš 누구, na vec 뭐.',
      '어디 vs 어느: 어디 = kde (samostatne), 어느 = ktorý (s podstatným menom). ✗ 어디 나라 사람이에요? → ✓ 어느 나라 사람이에요?',
      '뭐가 vs 뭐를: pri 있어요 / 없어요 stojí 뭐가. ✗ 뭐를 있어요? → ✓ 뭐가 있어요?',
      'Formálna otázka končí na 까: ✗ 누구입니다? → ✓ 누구입니까?',
    ],
    relatedVocabularyIds: [...v(2, '어느', '나라', '사람'), ...v(3, '우산')],
    relatedRuleIds: ['liaison', 'nasalization', 'tensing'],
  },
  ...LESSON8_TOPICS,
  // ---- chapter pages
  ...PARTICLE_TOPICS,
  ...MORE_PARTICLE_TOPICS,
  ...VERB_TOPICS,
];

export const grammarTopic = (id: string) => GRAMMAR_TOPICS.find((t) => t.id === id);

/** Group label of a topic: its lesson, or its chapter for pages that belong to no lesson. */
export const topicGroup = (t: GrammarTopic) => (t.lesson === null && t.chapter ? chapterById(t.chapter)!.title : sk.lesson.group(t.lesson));
