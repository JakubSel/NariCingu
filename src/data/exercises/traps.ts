// Trap catalogue: typical mistakes that exercise distractors are built from.
// Every wrong option in an exercise is tagged with one trap id; mistakes are counted per trap.
// Texts are original Slovak explanations. Ids are stable (stored in the user's statistics) – never rename.

export const TRAP_IDS = [
  'ending-copula',
  'ending-topic',
  'ending-subject',
  'ending-object',
  'ending-and',
  'hago-variant',
  'verb-go',
  'topic-vs-subject',
  'je-subject',
  'double-particle',
  'distance',
  'jeo-that',
  'copula-vs-itda',
  'negation-form',
  'nationality',
  'from-vs-live',
  'location-e',
  'register-mismatch',
  'yes-no-polarity',
  'imnida-question',
  'qw-who-what',
  'qw-where-which',
  'qw-mwoga',
  'je-possessive',
  'an-itda',
  'ayo-eoyo',
  'jom-order',
  'cue-mismatch',
  'word-order',
] as const;

export type TrapId = (typeof TRAP_IDS)[number];

export interface Trap {
  id: TrapId;
  /** Short label for the statistics list. */
  title: string;
  /** Slovak explanation shown in the feedback when the learner falls into the trap. */
  explain: string;
  /** Grammar topic that explains the rule (link in the feedback). */
  topicId: string;
  /** Optional class note with more detail. */
  noteId?: string;
}

const T = (id: TrapId, title: string, topicId: string, explain: string, noteId?: string): Trap => ({ id, title, topicId, explain, noteId });

export const TRAPS: Record<TrapId, Trap> = Object.fromEntries(
  [
    T('ending-copula', '이에요 / 예요 podľa 받침', 'copula-ieyo', 'Po spoluhláske (slovo má 받침) píšeš 이에요, po samohláske 예요. Pozri sa na poslednú slabiku – pozor aj na mená: 마이클 končí na ㄹ, preto 마이클이에요.'),
    T('ending-topic', '은 / 는 podľa 받침', 'topic-eun-neun', 'Po spoluhláske (받침) píšeš 은, po samohláske 는: 선생님은, 저는. Aj pri menách rozhoduje posledná slabika: 마이클은, 미나는.'),
    T('ending-subject', '이 / 가 podľa 받침', 'negation-anida', 'Po spoluhláske (받침) píšeš 이, po samohláske 가: 우산이, 의자가.'),
    T('ending-object', '을 / 를 podľa 받침', 'object-eul-reul', 'Po spoluhláske (받침) píšeš 을, po samohláske 를: 밥을, 커피를.'),
    T('ending-and', '와 / 과 podľa 받침', 'hago-wa-gwa', '와 patrí za samohlásku, 과 za spoluhlásku: 의자와 책, 책과 의자.'),
    T('hago-variant', '하고 sa nemení', 'hago-wa-gwa', '하고 má len jeden tvar. Nemá variant podľa 받침 – po samohláske aj po spoluhláske píšeš 하고.', 'hago-vs-go'),
    T('verb-go', '하고 vs. -고', 'hago-wa-gwa', 'Samotné -고 spája slovesá (사진을 찍고 …). Medzi dve podstatné mená patrí 하고 (alebo 와 / 과).', 'hago-vs-go'),
    T('topic-vs-subject', '은/는 vs. 이/가', 'itda-eopda', '은 / 는 označuje tému – o kom alebo o čom hovoríme. 이 / 가 dostane vec, ktorá je alebo ktorú mám, a to, čím niekto nie je (… 이 / 가 아니에요).'),
    T('je-subject', '저가 → 제가', 'topic-eun-neun', '저 sa s časticou podmetu spája na 제가. Tvar ✗ 저가 neexistuje. Ako tému píšeš 저는.'),
    T('double-particle', 'dvojitá častica (이게는)', 'demonstratives', '이게 už obsahuje časticu podmetu 이, preto k nemu nepridávaš 는 – správne je 이건 alebo 이거는.', 'double-particle'),
    T('distance', '이 / 그 / 저', 'demonstratives', '이 = pri mne (pri tom, kto hovorí), 그 = pri tebe (pri tom, kto počúva) alebo už spomenutá vec, 저 = ďaleko od nás oboch.', 'distance'),
    T('jeo-that', '저 = ja vs. 저게 = tamto', 'demonstratives', '저는 znamená „ja“. „Tamto“ je 저건 / 저게 – so skráteným 것 (거).', 'contractions'),
    T('copula-vs-itda', '이에요 vs. 있어요', 'itda-eopda', '이에요 / 예요 = „je to …, som …“ (čo alebo kto niečo je). 있어요 = „je niekde, mám“ (existencia a vlastníctvo).'),
    T('negation-form', '아니에요, nie 아니예요', 'negation-anida', 'Zápor slovesa „byť“ je 아니에요 (s 에). ✗ 아니예요 je častá chyba v písaní. Pred ním stojí 이 / 가.'),
    T('nationality', 'krajina vs. 사람', 'introductions', 'Národnosť = krajina + 사람. 중국이에요 znamená „Je to Čína“, „Je Číňan“ je 중국 사람이에요.'),
    T('from-vs-live', '에서 왔어요 vs. 에 살아요', 'introductions', '…에서 왔어요 = odkiaľ pochádzam, …에 살아요 = kde bývam.'),
    T('location-e', '에 pri 있어요', 'location-eodi-e', 'Miesto pri 있어요 / 없어요 dostane časticu 에, nie 에서: 도서관에 있어요.'),
    T('register-mismatch', 'odpoveď v inom registri', 'itda-eopda', 'Odpoveď zachováva zdvorilosť otázky: na 있어요? odpovieš 있어요 / 없어요, na 있습니까? odpovieš 있습니다 / 없습니다.'),
    T('yes-no-polarity', '네 / 아니요 a sloveso', 'itda-eopda', '네 ide s kladným slovesom (있어요, 이에요), 아니요 so záporným (없어요, 아니에요).'),
    T('imnida-question', 'formálna otázka na 까', 'formal-imnida', 'Formálna otázka končí na 입니까? / 습니까? – 입니다 a 습니다 patria len do oznamovacej vety.'),
    T('qw-who-what', '누구 vs. 뭐', 'question-words', '누구 = kto (pýtaš sa na osobu), 뭐 / 무엇 = čo (pýtaš sa na vec).'),
    T('qw-where-which', '어디 vs. 어느', 'question-words', '어디 = kde (samostatne: 어디에 있어요?), 어느 = ktorý (vždy pred podstatným menom: 어느 나라).'),
    T('qw-mwoga', '뭐가 vs. 뭐를', 'question-words', 'Pri 있어요 / 없어요 dostane opytovacie slovo časticu podmetu: 뭐가 있어요? (무엇이 있습니까?), nie 뭐를.', 'mwo-mueot'),
    T('je-possessive', '제 = môj', 'question-words', '„Môj“ je 제 (= 저 + 의): 제 거예요, 제 우산이에요. ✗ 저 거예요.', 'possessive-geo'),
    T('an-itda', '없어요, nie 안 있어요', 'itda-eopda', 'Opakom 있어요 je samostatné sloveso 없어요 (formálne 없습니다). ✗ 안 있어요 sa nepoužíva.'),
    T('ayo-eoyo', '아요 / 어요 / 해요', 'present-ayo-eoyo', 'Pozri sa na poslednú slabiku kmeňa: ㅏ alebo ㅗ → 아요, 하 → 해요, inak 어요.'),
    T('jom-order', '좀 pred 주세요', 'juseyo', '좀 stojí pred 주세요, nie za ním: 커피 좀 주세요.'),
    T('cue-mismatch', 'odpoveď nesedí s obrázkom', 'itda-eopda', 'Pozri sa na obrázok: odpoveď musí opisovať to, čo na ňom je (✓ má / ✗ nemá, kde sa nachádza).'),
    T('word-order', 'slovosled', 'copula-ieyo', 'Sloveso stojí vždy na konci vety a každá častica hneď za slovom, ku ktorému patrí.'),
  ].map((t) => [t.id, t]),
) as Record<TrapId, Trap>;
