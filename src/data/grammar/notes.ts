// Class notes ("Doplnky z hodín") – additions from the lessons that are not in the handouts.
// Original Slovak texts. Rendered as a distinct box in the grammar topic and reused as exercise feedback.
// Ids are stable (anchor `note-<id>`, referenced by exercise items) – never rename.

import type { ClassNote } from './types';

export const CLASS_NOTES: ClassNote[] = [
  {
    id: 'distance',
    topicId: 'demonstratives',
    lesson: null,
    title: 'Blízko, pri tebe, ďaleko',
    body: [
      '이 = vec je blízko toho, kto hovorí (pri mne).',
      '그 = vec je blízko toho, kto počúva (pri tebe) – alebo je to vec, o ktorej sme už hovorili.',
      '저 = vec je ďaleko od nás oboch.',
    ],
  },
  {
    id: 'contractions',
    topicId: 'demonstratives',
    lesson: null,
    title: 'Skrátené tvary: 이거, 이게, 이건',
    body: [
      'V reči sa 것 skracuje na 거 a splýva s časticou, ktorá nasleduje. Rovnako to funguje pri 그것 (그거, 그게, 그건) a 저것 (저거, 저게, 저건).',
    ],
    table: {
      headers: ['', 'plný tvar', 'skrátený (hovorový)'],
      rows: [
        ['„toto“ samotné', '이것', '이거'],
        ['+ podmet 이', '이것이', '이게'],
        ['+ téma 은', '이것은', '이건 (= 이거는)'],
        ['+ predmet 을', '이것을', '이걸'],
      ],
    },
  },
  {
    id: 'double-particle',
    topicId: 'demonstratives',
    lesson: null,
    title: 'Pozor na 이게는',
    body: [
      '✗ 이게는 – 이게 už obsahuje časticu podmetu 이, druhú časticu k nemu nepridávaš.',
      '✓ 이건 alebo 이거는, keď ide o tému; ✓ 이게, keď ide o podmet (이게 뭐예요?).',
    ],
  },
  {
    id: 'mwo-mueot',
    topicId: 'question-words',
    lesson: null,
    title: '뭐 = 무엇',
    body: ['뭐 je hovorová, skrátená podoba slova 무엇 („čo“).', '뭐예요? = 무엇이에요?, 뭐가 = 무엇이.'],
  },
  {
    id: 'possessive-geo',
    topicId: 'question-words',
    lesson: null,
    title: 'Čie to je? 누구 거, 제 거',
    body: [
      '제 = 저 + 의 → „môj, moja, moje“.',
      '거 je hovorové 것 („vec“): 누구 거 = 누구의 것 (čia vec), 제 거 = 저의 것 (moja vec).',
      '이건 누구 거예요? – 제 거예요. / 미나 씨 거예요.',
    ],
  },
  {
    id: 'hago-vs-go',
    topicId: 'hago-wa-gwa',
    lesson: 6,
    title: '하고 sa nemení, -고 patrí k slovesám',
    body: [
      '하고 má jediný tvar – po samohláske aj po spoluhláske: 책하고 공책, 의자하고 책상.',
      'Samotné -고 (bez 하) spája slovesá: 사진을 찍고 … („odfotím a …“). Medzi dve podstatné mená patrí 하고, nie -고.',
    ],
  },
  {
    id: 'verbs-formal',
    topicId: 'verbs-formal',
    lesson: null,
    title: 'Formálne tvary slovies',
    body: [
      'Na hodine sme formálny štýl používali pri 입니다 a 있습니다 / 없습니다. Pri ostatných slovesách je to doplnok – tvorí sa však rovnako.',
      'V cvičeniach ho zapneš v Nastaveniach: „Formálne tvary slovies“.',
    ],
  },
  {
    id: 'particles-cases',
    topicId: 'particles-intro',
    lesson: null,
    title: 'Častice a slovenské pády',
    body: [
      'Pády sú len hrubá pomôcka: kórejské častice nekopírujú slovenské pády a jedna slovenská otázka môže mať v kórejčine dve rôzne častice.',
      '이 / 가 zodpovedá 1. pádu len približne – často je podmet označený témou 은 / 는. Pri 있어요 je vec podmet, hoci v slovenčine povieš 4. pád („mám dáždnik“).',
      'Častice pre „s kým?“ a „čím?“ sa líšia, hoci v slovenčine je to v oboch prípadoch 6. pád.',
      'Častice sa často menia podľa toho, či slovo končí na samohlásku alebo na spoluhlásku (받침): 이 / 가, 을 / 를, 은 / 는, 와 / 과, (으)로, 아 / 야.',
    ],
    table: {
      headers: ['Slovenský pád', 'Otázka', 'Kórejsky (približne)'],
      rows: [
        ['1. nominatív', 'kto? čo?', '이 / 가 (podmet), často 은 / 는 (téma)'],
        ['2. genitív', 'koho? čoho? čí?', '의 (privlastnenie): 선생님의 책'],
        ['3. datív', 'komu? čomu?', '에게 / 한테, úctivo 께'],
        ['4. akuzatív', 'koho? čo?', '을 / 를 (predmet)'],
        ['5. lokál', 'kde?', '에 (pri 있어요), 에서 (kde sa niečo robí)'],
        ['6. inštrumentál', 's kým? čím?', 's kým: 하고 / (이)랑 / 와·과; čím: (으)로'],
      ],
    },
  },
];

export const notesForTopic = (topicId: string) => CLASS_NOTES.filter((n) => n.topicId === topicId);
export const classNote = (id: string) => CLASS_NOTES.find((n) => n.id === id);
