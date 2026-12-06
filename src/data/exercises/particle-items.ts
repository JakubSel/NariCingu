// Hand-written particle items. Notation as in items.ts. Ids are `p:<slug>` – stable, never rename.
// Wrong forms of 은/는, 이/가, 을/를 are added automatically (see lib/exercises/particles.ts);
// `slots` only adds the special traps. Facts about 미나 are avoided: she is also a TWICE member.

import type { SlotSpec } from '../../lib/exercises/hand.ts';
import type { End, Register } from '../../lib/exercises/types.ts';
import type { NameSet } from './names.ts';

export interface ParticleSpec {
  slug: string;
  topicId: string;
  /** First course lesson whose learners know everything needed. */
  min: number;
  register?: Register;
  sk: string;
  ko: string;
  end: End;
  variants?: string[];
  slots?: SlotSpec[];
  /** "Podľa situácie": Slovak context and the index of the segment to choose. Used only in that type. */
  situation?: string;
  gap?: number;
  /** Korean line above the task. */
  context?: [string, string, End];
  why: string;
  /** Only with this name set (facts about real people). */
  names?: NameSet;
}

export interface ContrastSpec {
  slug: string;
  topicId: string;
  min: number;
  pair: [{ ko: string; end: End; sk: string }, { ko: string; end: End; sk: string }];
  why: string;
}

const ANSWER = 'Gramaticky je veta správna, ale neodpovedá na otázku „kto?“ alebo „čo?“.';

export const PARTICLE_SPECS: ParticleSpec[] = [
  // plain sentences
  { slug: 'kelly-singer', topicId: 'topic-eun-neun', min: 2, sk: 'Kelly je speváčka.', ko: '켈리 +는 가수 +예요', end: '.', why: '켈리 končí na samohlásku → 는.' },
  { slug: 'michael-korean', topicId: 'topic-eun-neun', min: 2, sk: 'Michael je Američan.', ko: '마이클 +은 미국 사람 +이에요', end: '.', why: '마이클 končí na ㄹ, teda na spoluhlásku → 은.' },
  { slug: 'teacher-cook', topicId: 'subject-i-ga', min: 4, sk: 'Učiteľ nie je kuchár.', ko: '선생님 +은 요리사 +가 아니에요', end: '.', why: 'Téma má 은. To, čím učiteľ nie je, má 가.' },
  { slug: 'susan-watch', topicId: 'particle-contractions', min: 5, sk: 'Susan má hodinky.', ko: '수잔 +은 시계 +가 있어요', end: '.', why: 'Majiteľ je téma (수잔은). Vec, ktorú má, je podmet (시계가) – nie 4. pád ako v slovenčine.' },
  { slug: 'formal-camera', topicId: 'particle-contractions', min: 5, register: 'formal', sk: 'Minsu nemá fotoaparát.', ko: '민수_씨 +는 카메라 +가 없습니다', end: '.', why: 'Vec pri 없습니다 je podmet → 카메라가.' },
  { slug: 'fridge-juice', topicId: 'subject-i-ga', min: 5, sk: 'V chladničke je džús.', ko: '냉장고 +에 주스 +가 있어요', end: '.', why: 'Miesto má 에, vec, ktorá tam je, má 가.' },
  { slug: 'michael-movie', topicId: 'object-eul-reul', min: 7, sk: 'Michael pozerá film.', ko: '마이클 +은 영화 +를 봐요', end: '.', why: '„Koho? Čo?“ pozerá – film je predmet → 영화를.' },
  { slug: 'kelly-clothes', topicId: 'object-eul-reul', min: 7, register: 'formal', sk: 'Kelly kupuje oblečenie.', ko: '켈리 +는 옷 +을 삽니다', end: '.', why: 'Oblečenie je predmet a 옷 končí na spoluhlásku → 옷을.' },
  { slug: 'who-drinks', topicId: 'particle-contractions', min: 7, sk: 'Kto pije kávu?', ko: '누가 커피 +를 마셔요', end: '?', slots: [[0, '누구 +가', 'contraction-nuga'], [0, '누구는', 'question-word-topic']], why: '누구 + 가 = 누가; káva je predmet → 커피를.' },
  { slug: 'who-student', topicId: 'particle-contractions', min: 4, sk: 'Kto je študent?', ko: '누가 학생 +이에요', end: '?', slots: [[0, '누구 +가', 'contraction-nuga'], [0, '누구는', 'question-word-topic']], why: '누구 + 가 = 누가. Opytovacie slovo ako podmet nemá 는.' },
  { slug: 'what-in-wallet', topicId: 'topic-or-subject', min: 5, sk: 'Čo je v peňaženke?', ko: '지갑 +에 뭐 +가 있어요', end: '?', variants: ['지갑 +에 무엇 +이 있어요', '뭐 +가 지갑 +에 있어요'], slots: [[3, '+는', 'question-word-topic'], [3, '+를', 'qw-mwoga']], why: 'Opytovacie slovo je tu podmet → 뭐가.' },
  { slug: 'i-do', topicId: 'particle-contractions', min: 7, sk: 'Domácu úlohu robím (práve) ja.', ko: '제가 숙제 +를 해요', end: '.', variants: ['숙제 +를 제가 해요'], slots: [[0, '저가', 'je-subject']], why: '저 + 가 = 제가.' },
  { slug: 'this-umbrella', topicId: 'particle-contractions', min: 4, sk: 'Toto je dáždnik.', ko: '이건 우산 +이에요', end: '.', variants: ['이것 +은 우산 +이에요', '이거 +는 우산 +이에요', '이게 우산 +이에요', '이것 +이 우산 +이에요'], slots: [[0, '이게는', 'double-particle']], why: '이건 = 이거는 = 이것은. Tvar 이게 už časticu obsahuje.' },
  { slug: 'this-what', topicId: 'particle-contractions', min: 4, sk: 'Čo je toto?', ko: '이게 뭐 +예요', end: '?', variants: ['이것 +이 뭐 +예요', '이건 뭐 +예요', '이것 +은 뭐 +예요', '이거 +는 뭐 +예요'], slots: [[0, '이게는', 'double-particle']], why: '이게 = 이것 + 이.' },

  // situations
  { slug: 'sit-who-teacher', topicId: 'topic-or-subject', min: 4, situation: 'Niekto sa pýta „kto?“. Odpovedz.', context: ['Otázka:', '누가 선생님 +이에요', '?'], sk: 'Učiteľka je Džijon.', ko: '지연_씨 +가 선생님 +이에요', end: '.', gap: 1, slots: [[1, '+는', 'topic-vs-subject-answer', 1, ANSWER]], why: 'Odpoveď na 누가? je nová informácia → 가.' },
  { slug: 'sit-who-leader', topicId: 'topic-or-subject', min: 4, names: 'textbook', situation: 'Niekto sa pýta „kto?“. Odpovedz.', context: ['Otázka:', '누가 리더 +예요', '?'], sk: 'Líder je Minsu.', ko: '민수_씨 +가 리더 +예요', end: '.', gap: 1, slots: [[1, '+는', 'topic-vs-subject-answer', 1, ANSWER]], why: 'Odpoveď na 누가? → 가.' },
  { slug: 'sit-who-leader-twice', topicId: 'topic-or-subject', min: 4, names: 'twice', situation: 'Niekto sa pýta „kto?“. Odpovedz.', context: ['Otázka:', '누가 리더 +예요', '?'], sk: 'Líderka je Jihyo.', ko: '지효 +가 리더 +예요', end: '.', gap: 1, slots: [[1, '+는', 'topic-vs-subject-answer', 1, ANSWER]], why: 'Odpoveď na 누가? → 가. 지효는 리더예요 je správna veta, ale neodpovedá na „kto?“.' },
  { slug: 'sit-who-me', topicId: 'particle-contractions', min: 4, situation: 'Učiteľ sa pýta „kto?“. Prihlás sa.', context: ['Otázka:', '누가 학생 +이에요', '?'], sk: 'Študent som ja.', ko: '제가 학생 +이에요', end: '.', gap: 0, slots: [[0, '저는', 'topic-vs-subject-answer', 1, ANSWER], [0, '저가', 'je-subject']], why: 'Odpoveď na 누가? → 이/가, a 저 + 가 = 제가.' },
  { slug: 'sit-intro-me', topicId: 'topic-or-subject', min: 2, situation: 'Prvýkrát stretneš spolužiakov a predstavuješ sa.', sk: 'Som študent.', ko: '저는 학생 +이에요', end: '.', gap: 0, slots: [[0, '제가', 'topic-vs-subject', 1, '제가 by znamenalo „študent som práve ja“.'], [0, '저은', 'ending-topic'], [0, '저를', 'particle-role-object']], why: 'Pri predstavovaní hovoríš o sebe – „ja“ je téma → 저는.' },
  { slug: 'sit-later', topicId: 'topic-or-subject', min: 5, situation: 'Študenta si práve spomenul, teraz o ňom hovoríš ďalej.', context: ['Pred tým:', '방 +에 학생 +이 있어요', '.'], sk: 'Ten študent je Kórejec.', ko: '그 학생 +은 한국 사람 +이에요', end: '.', gap: 2, slots: [[2, '+이', 'topic-vs-subject', 1, 'Študent je už známy, preto je témou.']], why: 'Ďalšia zmienka → 은/는.' },
  { slug: 'sit-first', topicId: 'topic-or-subject', min: 5, situation: 'Opisuješ izbu. O stoličke ešte nebola reč.', sk: 'V izbe je stolička.', ko: '방 +에 의자 +가 있어요', end: '.', gap: 3, slots: [[3, '+는', 'topic-vs-subject', 1, 'Stolička je tu nová informácia.']], why: 'Prvá zmienka → 이/가.' },
  { slug: 'sit-contrast', topicId: 'topic-or-subject', min: 5, situation: 'Porovnávaš dve veci: dáždnik máš, ale hodinky nie. Povedz to ako protiklad.', sk: 'Dáždnik mám. Hodinky nemám.', ko: '우산 +은 있어요. 시계 +는 없어요', end: '.', gap: 4, slots: [[4, '+가', 'contrast-nuance', 1, 'V protiklade majú obe veci 은/는.']], why: 'Dve veci v protiklade → 은/는 pri oboch: 우산은 있어요. 시계는 없어요.' },
  { slug: 'sit-not', topicId: 'subject-i-ga', min: 4, situation: 'Neutrálne povedz, čím Kelly nie je.', sk: 'Kelly nie je novinárka.', ko: '켈리 +는 기자 +가 아니에요', end: '.', gap: 3, why: 'Pred 아니에요 stojí 이/가.' },

  // particles from the class notes (Častice chapter pages)
  { slug: 'ui-camera', topicId: 'particle-ui', min: 4, sk: 'Je to Michaelov fotoaparát.', ko: '마이클_씨 +의 카메라 +예요', end: '.', slots: [[0, '카메라 +의 마이클_씨', 'ui-order', 3]], why: 'Majiteľ (마이클 씨) je prvý a dostane 의, vec ide za ním.' },
  { slug: 'ui-teacher-book', topicId: 'particle-ui', min: 4, sk: 'Toto je učiteľova kniha.', ko: '이것 +은 선생님 +의 책 +이에요', end: '.', slots: [[2, '책 +의 선생님', 'ui-order', 3]], why: 'Najprv majiteľ s 의, potom vec: 선생님의 책.' },
  { slug: 'do-me-student', topicId: 'particle-do', min: 2, sk: 'Aj ja som študent.', ko: '저 +도 학생 +이에요', end: '.', slots: [[1, '+는도', 'do-man-replace']], why: '도 nahradí 는: 저는 → 저도.' },
  { slug: 'do-coffee', topicId: 'particle-do', min: 7, sk: 'Pijem aj kávu.', ko: '저 +는 커피 +도 마셔요', end: '.', slots: [[3, '+를도', 'do-man-replace']], why: '도 nahradí 를: 커피를 → 커피도.' },
  { slug: 'man-coffee', topicId: 'particle-man', min: 7, sk: 'Pijem len kávu.', ko: '저 +는 커피 +만 마셔요', end: '.', slots: [[3, '+를만', 'do-man-replace']], why: '만 nahradí 를: 커피를 → 커피만.' },
  { slug: 'euro-subway', topicId: 'particle-euro', min: 7, sk: 'Do práce chodím metrom.', ko: '지하철 +로 회사 +에 가요', end: '.', slots: [[1, '+으로', 'euro-rieul']], why: '지하철 končí na ㄹ → len 로.' },
  { slug: 'euro-camera', topicId: 'particle-euro', min: 7, sk: 'Fotím fotoaparátom.', ko: '카메라 +로 사진 +을 찍어요', end: '.', slots: [[1, '+으로', 'ending-euro']], why: '카메라 končí na samohlásku → 로.' },
  { slug: 'euro-pen', topicId: 'particle-euro', min: 7, sk: 'Domácu úlohu píšem perom.', ko: '볼펜 +으로 숙제 +를 해요', end: '.', slots: [[1, '+로', 'ending-euro']], why: '볼펜 končí na ㄴ → 으로.' },
  { slug: 'with-friend', topicId: 'particle-with', min: 7, sk: 'Pozerám film so spolubývajúcim.', ko: '룸메이트 +하고 영화 +를 봐요', end: '.', slots: [[1, '+로', 'company-vs-means']], why: 'S kým? → 하고. (으)로 by znamenalo „čím“.' },
  { slug: 'with-michael', topicId: 'particle-with', min: 7, sk: 'S Michaelom sa učím taekwondo.', ko: '마이클 +이랑 태권도 +를 배워요', end: '.', slots: [[1, '+랑', 'ending-and']], why: '마이클 končí na ㄹ, teda na spoluhlásku → 이랑.' },
  { slug: 'with-teacher', topicId: 'particle-with', min: 7, sk: 'Učím sa kórejčinu s učiteľom.', ko: '선생님 +과 한국어 +를 공부해요', end: '.', slots: [[1, '+와', 'ending-and']], why: '선생님 končí na spoluhlásku → 과.' },
  { slug: 'ege-friend-photo', topicId: 'particle-ege', min: 7, sk: 'Posielam spolubývajúcemu fotku.', ko: '룸메이트 +한테 사진 +을 보내요', end: '.', slots: [[1, '+에', 'ege-vs-e']], why: 'Komu? Spolubývajúci je osoba → 한테.' },
  { slug: 'ege-company', topicId: 'particle-ege', min: 7, sk: 'Volám do firmy.', ko: '회사 +에 전화해요', end: '.', slots: [[1, '+에게', 'ege-vs-e']], why: 'Firma nie je osoba → 에.' },
  { slug: 'sit-kke-teacher', topicId: 'particle-ege', min: 7, situation: 'Chceš sa opýtať pána učiteľa. Povedz to úctivo.', sk: 'Opýtam sa pána učiteľa.', ko: '선생님 +께 물어봐요', end: '.', gap: 1, slots: [[1, '+한테', 'kke-honorific', 1, '선생님한테 je gramaticky správne, ale učiteľovi patrí úctivé 께.']], why: 'Učiteľovi prejavuješ úctu → 께.' },
  { slug: 'kkaji-home-school', topicId: 'particle-kkaji', min: 7, sk: 'Z domu do práce chodím autobusom.', ko: '집 +에서 회사 +까지 버스 +로 가요', end: '.', slots: [[1, '+까지', 'kkaji-from-to'], [3, '+에서', 'kkaji-from-to']], why: 'Začiatok (z domu) má 에서, koniec (do práce) 까지.' },
  { slug: 'boda-tea', topicId: 'particle-boda', min: 7, sk: 'Mám radšej čaj ako kávu.', ko: '저 +는 커피 +보다 차 +를 더 좋아해요', end: '.', slots: [[2, '차 +보다 커피 +를', 'boda-order', 4]], why: '보다 dostane to, čo prehráva: káva → 커피보다.' },
  { slug: 'eseo-library', topicId: 'place-eseo', min: 8, sk: 'Učím sa v knižnici.', ko: '저 +는 도서관 +에서 공부해요', end: '.', slots: [[3, '+에', 'e-vs-eseo']], why: 'V knižnici sa niečo robí → 에서.' },
  { slug: 'sit-eseo-vs-e', topicId: 'place-eseo', min: 8, situation: 'Povedz, kde Michael práve je (nič nerobí, len je tam).', sk: 'Michael je v kníhkupectve.', ko: '마이클_씨 +는 서점 +에 있어요', end: '.', gap: 3, slots: [[3, '+에서', 'location-e']], why: 'Pri 있어요 (kde niečo je) stojí 에.' },
  { slug: 'do-eseo', topicId: 'particle-do', min: 8, sk: 'Učím sa aj v knižnici.', ko: '도서관 +에서도 공부해요', end: '.', slots: [[1, '+도', 'do-man-replace', 1, '에서 zostáva, 도 sa pridá za ňu: 도서관에서도.']], why: '도 nenahradí 에서, pridá sa za ňu → 도서관에서도.' },
  { slug: 'do-e-home', topicId: 'particle-do', min: 5, sk: 'Aj doma je televízor.', ko: '집 +에도 텔레비전 +이 있어요', end: '.', slots: [[1, '+도', 'do-man-replace', 1, '에 zostáva, 도 sa pridá za ňu: 집에도.']], why: '도 nenahradí 에, pridá sa za ňu → 집에도.' },
  { slug: 'euro-toilet', topicId: 'particle-euro', min: 8, sk: 'Idem na toaletu.', ko: '저 +는 화장실 +로 가요', end: '.', slots: [[3, '+으로', 'euro-rieul']], why: 'Smer: 화장실 končí na ㄹ → len 로.' },
  { slug: 'euro-classroom', topicId: 'particle-euro', min: 8, sk: 'Pán učiteľ ide do triedy.', ko: '선생님 +은 교실 +로 가요', end: '.', slots: [[3, '+으로', 'euro-rieul']], why: 'Smer: 교실 končí na ㄹ → len 로.' },
  { slug: 'euro-salon', topicId: 'particle-euro', min: 8, sk: 'Susan ide do kaderníctva.', ko: '수잔_씨 +는 미용실 +로 가요', end: '.', slots: [[3, '+으로', 'euro-rieul']], why: 'Smer: 미용실 končí na ㄹ → len 로.' },
  { slug: 'eseo-play', topicId: 'place-eseo', min: 8, sk: 'Susan pozerá v divadle divadelnú hru.', ko: '수잔_씨 +는 극장 +에서 연극 +을 봐요', end: '.', slots: [[3, '+에', 'e-vs-eseo']], why: 'V divadle sa niečo deje → 에서; 연극 končí na spoluhlásku → 을.' },
  { slug: 'sit-vocative-susan', topicId: 'particle-a-ya', min: 5, situation: 'Voláš na kamarátku Susan.', sk: 'Susan!', ko: '수잔 +아', end: '', gap: 1, slots: [[1, '+야', 'ending-vocative']], why: '수잔 končí na spoluhlásku → 아.' },
  { slug: 'sit-vocative-teacher', topicId: 'particle-a-ya', min: 5, situation: 'Na chodbe voláš na pána učiteľa.', sk: 'Pán učiteľ!', ko: '선생님', end: '', gap: 0, slots: [[0, '선생님아', 'vocative-polite']], why: 'Učiteľa oslovíš len 선생님 – 아 / 야 je pre kamarátov a mladších.' },
  { slug: 'sit-vocative-minsu', topicId: 'particle-a-ya', min: 5, situation: 'Voláš na kamaráta Minsua.', sk: 'Minsu!', ko: '민수 +야', end: '', gap: 1, slots: [[1, '+아', 'ending-vocative']], why: '민수 končí na samohlásku → 야.' },
];

export const CONTRAST_SPECS: ContrastSpec[] = [
  { slug: 'c-book', topicId: 'topic-or-subject', min: 5, pair: [{ ko: '책 +이 있어요', end: '.', sk: 'Mám knihu. (neutrálne)' }, { ko: '책 +은 있어요', end: '.', sk: 'Knihu mám – ale niečo iné nie.' }], why: '이 = neutrálne tvrdenie, 은 = protiklad.' },
  { slug: 'c-money', topicId: 'topic-or-subject', min: 5, pair: [{ ko: '돈 +이 없어요', end: '.', sk: 'Nemám peniaze. (neutrálne)' }, { ko: '돈 +은 없어요', end: '.', sk: 'Peniaze nemám – ale niečo iné áno.' }], why: '이 = neutrálne tvrdenie, 은 = protiklad.' },
  { slug: 'c-teacher', topicId: 'topic-or-subject', min: 4, pair: [{ ko: '지연_씨 +가 선생님 +이에요', end: '.', sk: 'Učiteľka je Džijon. (odpoveď na „kto?“)' }, { ko: '지연_씨 +는 선생님 +이에요', end: '.', sk: 'Džijon je učiteľka. (hovoríš o Džijon)' }], why: '가 odpovedá na „kto?“, 는 hovorí, o kom je reč.' },
  { slug: 'c-student', topicId: 'topic-or-subject', min: 4, pair: [{ ko: '제가 학생 +이에요', end: '.', sk: 'Študent som ja. (odpoveď na „kto?“)' }, { ko: '저 +는 학생 +이에요', end: '.', sk: 'Som študent. (predstavuješ sa)' }], why: '제가 odpovedá na „kto?“, 저는 je téma pri predstavovaní.' },
  { slug: 'c-doctor', topicId: 'topic-or-subject', min: 4, pair: [{ ko: '의사 +가 아니에요', end: '.', sk: 'Nie je to lekár. (neutrálne)' }, { ko: '의사 +는 아니에요', end: '.', sk: 'Lekár to nie je – ale možno je to niekto iný.' }], why: 'Pred 아니에요 je neutrálne 이/가; 은/는 pridáva protiklad.' },
];
