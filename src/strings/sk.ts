// User-facing Slovak strings of the course features (navigation, vocabulary, grammar, rules, practice).
// Content texts (rule explanations, grammar topics) live in src/data/.

const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

/** Course lesson N = "Slovná zásoba N" handout, taught in week N + 3. */
export const LESSON_WEEK_OFFSET = 3;

export const sk = {
  nav: {
    overview: { label: 'Prehľad', short: 'Domov' },
    hangul: { label: 'Hangul', short: 'Hangul' },
    vocabulary: { label: 'Slovná zásoba', short: 'Slová' },
    grammar: { label: 'Gramatika', short: 'Gramatika' },
    rules: { label: 'Pravidlá výslovnosti', short: 'Pravidlá' },
    practice: { label: 'Precvičovanie', short: 'Cvičiť' },
    stories: { label: 'Príbehy', short: 'Príbehy' },
  },

  lesson: {
    title: (n: number) => `Slovná zásoba ${n}`,
    week: (n: number) => `týždeň ${n + LESSON_WEEK_OFFSET}`,
    full: (n: number) => `Slovná zásoba ${n}, týždeň ${n + LESSON_WEEK_OFFSET}`,
    all: 'Všetky lekcie',
    supplement: 'Doplnky z hodín',
    /** Heading of a grammar topic / class note group: lesson label or "Doplnky z hodín". */
    group: (n: number | null) => (n === null ? 'Doplnky z hodín' : `Slovná zásoba ${n}, týždeň ${n + LESSON_WEEK_OFFSET}`),
  },

  common: {
    play: 'Prehrať',
    colloquial: 'hovorovo',
    back: 'Späť',
    words: (n: number) => `${n} ${plural(n, 'slovo', 'slová', 'slov')}`,
    pronunciationHint: 'Výslovnosť je prepísaná pre slovenského čitateľa: ŏ = otvorené o, ŭ = u bez zaokrúhlenia pier, ŋ = nosové ng.',
  },

  practice: {
    title: 'Precvičovanie',
    subtitle: 'Tréning výslovnosti, počúvania a písania na jednom mieste.',
    tabs: { pronunciation: 'Výslovnosť', listening: 'Počúvanie', writing: 'Písanie' },
  },

  vocabulary: {
    title: 'Slovná zásoba',
    subtitle: 'Slová z kurzu Nováčci 2.0 – s výslovnosťou, zvukom a pravidlami, ktoré menia ich zvuk.',
    search: 'Hľadaj po kórejsky alebo po slovensky',
    noResults: 'Nič sa nenašlo. Skús iné slovo alebo inú lekciu.',
    modes: {
      list: 'Slová',
      cardsKoSk: 'Kartičky KR → SK',
      cardsSkKo: 'Kartičky SK → KR',
      meaning: 'Počúvaj a prelož',
      words: 'Ktoré slovo?',
    },
    hideTranslations: 'Skryť preklady (samotest)',
    showTranslation: 'Ukázať preklad',
    types: { noun: 'podstatné meno', verb: 'sloveso', country: 'krajina', profession: 'povolanie', other: 'iné' },
    itIs: 'To je …',
    nationality: 'Človek z tejto krajiny:',
    quizIntro: {
      meaning: 'Vypočuj si slovo a vyber jeho slovenský význam.',
      words: 'Vypočuj si slovo a nájdi ho medzi podobnými.',
    },
    quizTitle: (scope: string, mode: 'meaning' | 'words') => `${scope} – ${mode === 'words' ? 'ktoré slovo?' : 'počúvaj a prelož'}`,
    cards: {
      tapToFlip: 'Klikni na kartičku a otoč ju',
      know: 'Viem',
      dontKnow: 'Ešte neviem',
      counter: (i: number, n: number) => `${i} / ${n}`,
      doneTitle: 'Kolo hotové',
      result: (k: number, n: number) => `Vedel(a) si ${k} z ${n}.`,
      again: 'Nové kolo',
      repeatUnknown: (n: number) => `Zopakovať ${n} ${plural(n, 'neznáme slovo', 'neznáme slová', 'neznámych slov')}`,
      empty: 'V tomto výbere nie sú žiadne slová.',
    },
  },

  rules: {
    title: 'Pravidlá výslovnosti',
    subtitle: 'Prečo sa kórejčina nečíta presne tak, ako sa píše – a ako to počuť.',
    tryTitle: 'Vyskúšaj',
    tryPlaceholder: 'Napíš kórejské slovo, napr. 한국말',
    tryEmpty: 'Napíš slovo v Hangule a uvidíš, ako sa vyslovuje.',
    tryNoHangul: 'Zadaj text v Hangule (kórejskom písme).',
    tryNoRules: 'Žiadne pravidlo sa neuplatní – číta sa tak, ako sa píše.',
    tryFired: 'Uplatnené pravidlá:',
    when: 'Kedy',
    what: 'Čo sa stane',
    written: 'Píše sa',
    pronounced: 'Vyslovuje sa',
    meaning: 'Význam',
    fromCourse: 'z kurzu',
    contents: 'Obsah',
    practiceListening: 'Precvičiť počúvaním',
  },

  grammar: {
    title: 'Gramatika',
    subtitle: 'Gramatika z kurzu Nováčci 2.0 – krátko, po slovensky a s výslovnosťou každého príkladu.',
    pattern: 'Vzor',
    forms: 'Ktorý tvar?',
    examples: 'Príklady',
    mistakes: 'Časté chyby',
    relatedRules: 'Pravidlá výslovnosti v príkladoch',
    relatedWords: 'Slová z kurzu na precvičenie',
    next: 'Ďalšia téma',
    classNote: 'Doplnok z hodiny',
    supplementIntro: 'Veci, ktoré sme prebrali na hodinách a používajú sa v mnohých lekciách.',
    topics: (n: number) => `${n} ${plural(n, 'téma', 'témy', 'tém')}`,
    helper: {
      title: 'Ktorá koncovka?',
      subtitle: 'Napíš podstatné meno a uvidíš správne tvary častíc podľa toho, či končí na spoluhlásku (받침).',
      placeholder: 'napr. 우산 alebo 의자',
      batchim: 'končí na spoluhlásku (má 받침)',
      noBatchim: 'končí na samohlásku (nemá 받침)',
      invalid: 'Zadaj podstatné meno v Hangule.',
      rows: {
        topic: 'téma (은 / 는)',
        subject: 'podmet (이 / 가)',
        copula: 'je to … (이에요 / 예요)',
        negation: 'nie je to … (이 / 가 아니에요)',
        object: 'predmet (을 / 를)',
        and: 'a (와 / 과)',
      },
    },
  },
} as const;
