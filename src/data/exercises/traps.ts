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
  'particle-role-object',
  'slovak-accusative-with-iss',
  'question-word-topic',
  'contraction-nuga',
  'topic-vs-subject-answer',
  'contrast-nuance',
  'verb-missing-contraction',
  'verb-haeyo',
  'verb-formal-batchim',
  'verb-dictionary-form',
  'ui-order',
  'do-man-replace',
  'ending-euro',
  'euro-rieul',
  'company-vs-means',
  'ege-vs-e',
  'kke-honorific',
  'kkaji-from-to',
  'boda-order',
  'ending-vocative',
  'vocative-polite',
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
    T('ending-subject', '이 / 가 podľa 받침', 'subject-i-ga', 'Po spoluhláske (받침) píšeš 이, po samohláske 가: 우산이, 의자가.'),
    T('ending-object', '을 / 를 podľa 받침', 'object-eul-reul', 'Po spoluhláske (받침) píšeš 을, po samohláske 를: 밥을, 커피를.'),
    T('ending-and', '와 / 과, (이)랑 podľa 받침', 'hago-wa-gwa', '와 patrí za samohlásku, 과 za spoluhlásku: 의자와 책, 책과 의자. Rovnako 랑 / 이랑: 친구랑, 마이클이랑.'),
    T('hago-variant', '하고 sa nemení', 'hago-wa-gwa', '하고 má len jeden tvar. Nemá variant podľa 받침 – po samohláske aj po spoluhláske píšeš 하고.', 'hago-vs-go'),
    T('verb-go', '하고 vs. -고', 'hago-wa-gwa', 'Samotné -고 spája slovesá (사진을 찍고 …). Medzi dve podstatné mená patrí 하고 (alebo 와 / 과).', 'hago-vs-go'),
    T('topic-vs-subject', '은/는 vs. 이/가', 'topic-or-subject', '은 / 는 označuje tému – o kom alebo o čom hovoríme (predstavenie, už známa vec). 이 / 가 ukazuje na nového alebo presne určeného človeka či vec.'),
    T('je-subject', '저가 → 제가', 'particle-contractions', '저 sa s časticou podmetu spája na 제가. Tvar ✗ 저가 neexistuje. Ako tému píšeš 저는.'),
    T('double-particle', 'dvojitá častica (이게는)', 'demonstratives', '이게 už obsahuje časticu podmetu 이, preto k nemu nepridávaš 는 – správne je 이건 alebo 이거는.', 'double-particle'),
    T('distance', '이 / 그 / 저', 'demonstratives', '이 = pri mne (pri tom, kto hovorí), 그 = pri tebe (pri tom, kto počúva) alebo už spomenutá vec, 저 = ďaleko od nás oboch.', 'distance'),
    T('jeo-that', '저 = ja vs. 저게 = tamto', 'demonstratives', '저는 znamená „ja“. „Tamto“ je 저건 / 저게 – so skráteným 것 (거).', 'contractions'),
    T('copula-vs-itda', '이에요 vs. 있어요', 'itda-eopda', '이에요 / 예요 = „je to …, som …“ (čo alebo kto niečo je). 있어요 = „je niekde, mám“ (existencia a vlastníctvo).'),
    T('negation-form', '아니에요, nie 아니예요', 'negation-anida', 'Zápor slovesa „byť“ je 아니에요 (s 에). ✗ 아니예요 je častá chyba v písaní. Pred ním stojí 이 / 가.'),
    T('nationality', 'krajina vs. 사람', 'introductions', 'Národnosť = krajina + 사람. 중국이에요 znamená „Je to Čína“, „Je Číňan“ je 중국 사람이에요.'),
    T('from-vs-live', '에서 왔어요 vs. 에 살아요', 'introductions', '…에서 왔어요 = odkiaľ pochádzam, …에 살아요 = kde bývam.'),
    T('location-e', '에 pri 있어요', 'location-eodi-e', 'Miesto pri 있어요 / 없어요 dostane časticu 에, nie 에서: 도서관에 있어요.'),
    T('register-mismatch', 'odpoveď v inom registri', 'itda-eopda', 'Odpoveď zachováva zdvorilosť otázky: na 있어요? odpovieš 있어요 / 없어요, na 있습니까? odpovieš 있습니다 / 없습니다. Pri slovesách rovnako: na 해요? odpovieš 해요, na 합니까? odpovieš 합니다.'),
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
    T('particle-role-object', 'predmet vs. podmet / téma', 'object-eul-reul', '을 / 를 označuje predmet – koho? čo? (to, čo pijem, čítam, pozerám). Kto niečo robí, je podmet (이 / 가) alebo téma (은 / 는).'),
    T('slovak-accusative-with-iss', 'mám + 4. pád (✗ 우산을 있어요)', 'particle-contractions', 'V slovenčine je pri „mám“ 4. pád (mám kávu). V kórejčine je vec pri 있어요 / 없어요 podmet, preto dostane 이 / 가: 커피가 있어요.'),
    T('question-word-topic', '누가, 뭐가 – nie 누구는, 뭐는', 'topic-or-subject', 'Opytovacie slovo ako podmet dostane 이 / 가: 누가, 뭐가. 은 / 는 k nemu v bežnej otázke nepatrí.'),
    T('contraction-nuga', '누구가 → 누가', 'particle-contractions', '누구 sa s časticou podmetu spája na 누가. Tvar ✗ 누구가 sa nepoužíva.'),
    T('topic-vs-subject-answer', 'odpoveď na „kto?“ / „čo?“', 'topic-or-subject', 'Na otázku 누가…? alebo 뭐가…? odpovieš s 이 / 가, lebo práve to slovo je nová informácia. 은 / 는 len povie, o kom je reč.'),
    T('contrast-nuance', 'neutrálne 이/가 vs. protiklad 은/는', 'topic-or-subject', '책이 있어요 je neutrálne „mám knihu“. 책은 있어요 pridáva protiklad: „knihu mám – ale niečo iné nie“.'),
    T('verb-missing-contraction', 'chýba stiahnutie (가아요 → 가요)', 'present-ayo-eoyo', 'Keď kmeň končí na ㅏ, ㅓ alebo ㅕ, samohlásky splynú a stiahnutie je povinné: 가 + 아요 → 가요, 서 + 어요 → 서요. Aj 오다 má len 와요. ✗ 가아요, ✗ 오아요 neexistujú.'),
    T('verb-haeyo', '하다 → 해요', 'present-ayo-eoyo', 'Slovesá na 하다 majú vlastné pravidlo: 하 + 여요 → 해요. ✗ 하아요 ani ✗ 하어요 neexistujú, hoci 하 obsahuje ㅏ.'),
    T('verb-formal-batchim', 'ㅂ니다 / 습니다 podľa 받침', 'verbs-formal', 'Kmeň na samohlásku dostane ㅂ do poslednej slabiky: 가 → 갑니다. Kmeň na spoluhlásku dostane 습니다: 먹 → 먹습니다. ✗ 가습니다, ✗ 먹ㅂ니다.'),
    T('verb-dictionary-form', 'slovníkový tvar vo vete', 'verbs-stem', 'Tvar na -다 je len heslo v slovníku. Vo vete sloveso vždy časuješ: 먹다 → 먹어요 (alebo formálne 먹습니다).'),
    T('ui-order', 'poradie pri 의', 'particle-ui', 'Majiteľ stojí prvý a dostane 의, vec ide za ním: 선생님의 책 = učiteľova kniha. Slovenské poradie (kniha učiteľa) tu neplatí.'),
    T('do-man-replace', '도 / 만 namiesto 은/는, 이/가, 을/를', 'particle-do', '도 a 만 nahradia 은/는, 이/가 aj 을/를 – nepíšu sa s nimi spolu: ✗ 저는도 → 저도, ✗ 커피를만 → 커피만.'),
    T('ending-euro', '으로 / 로 podľa 받침', 'particle-euro', 'Po spoluhláske 으로 (볼펜으로), po samohláske 로 (버스로).'),
    T('euro-rieul', '로 po ㄹ', 'particle-euro', 'Po ㄹ sa píše len 로, hoci je to spoluhláska: 연필로, 지하철로. ✗ 지하철으로.'),
    T('company-vs-means', 's kým × čím', 'particle-with', 'S kým? = 하고, (이)랑, 와 / 과: 친구하고. Čím? (prostriedok) = (으)로: 버스로. Slovenský 6. pád zahŕňa oboje, kórejčina ich rozlišuje.'),
    T('ege-vs-e', '에게 / 한테 × 에', 'particle-ege', '에게 a 한테 patria k ľuďom: 친구한테. Miesto, firma alebo úrad dostane 에: 회사에 전화해요.'),
    T('kke-honorific', '께 pre učiteľa', 'particle-ege', 'Osobe, ktorej prejavuješ úctu, patrí 께: 선생님께. 에게 / 한테 sú gramaticky správne, ale nie dosť úctivé.'),
    T('kkaji-from-to', 'odkiaľ 에서 – pokiaľ 까지', 'particle-kkaji', 'Začiatok má 에서, koniec 까지: 집에서 학교까지 = z domu do školy.'),
    T('boda-order', 'čo dostane 보다', 'particle-boda', '보다 dostane to, s čím porovnávaš (čo „prehráva“): 커피보다 차를 더 좋아해요 = Mám radšej čaj ako kávu.'),
    T('ending-vocative', '아 / 야 podľa 받침', 'particle-a-ya', 'Po samohláske 야 (민수야), po spoluhláske 아 (수잔아).'),
    T('vocative-polite', '아 / 야 nie pre učiteľa', 'particle-a-ya', '아 / 야 je len pre kamarátov a mladších. Učiteľa oslovíš 선생님, známeho menom so 씨 (미나 씨).'),
    T('word-order', 'slovosled', 'copula-ieyo', 'Sloveso stojí vždy na konci vety a každá častica hneď za slovom, ku ktorému patrí.'),
  ].map((t) => [t.id, t]),
) as Record<TrapId, Trap>;
