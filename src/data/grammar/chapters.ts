// Chapters of the Gramatika tab: topic pages grouped by subject instead of by lesson.
// To add a particle: write its topic (chapter: 'castice'), add its id to `pages` and drop it from `reserved`.
// Verb pages (chapter: 'slovesa') live in grammar/verbs.ts.

export interface Chapter {
  /** Stable id, also the URL (/gramatika/<id>). */
  id: string;
  title: string;
  subtitle: string;
  /** Topic ids in reading order. */
  pages: string[];
  /** Topics that live elsewhere in Gramatika and are only linked. */
  links: { particle: string; topicId: string }[];
  /** Particles whose pages are not written yet. */
  reserved: string[];
  /** Interactive helper in the side column. */
  helper: 'particles' | 'verbs';
  /** Short glossary of terms shown above the pages. */
  glossary?: Glossary;
}

export interface Glossary {
  title: string;
  headers: string[];
  rows: string[][];
  notes: string[];
}

export const PARTICLES_CHAPTER: Chapter = {
  id: 'castice',
  title: 'Častice',
  subtitle: 'Malé koncovky, ktoré povedia, kto čo robí: 은/는, 이/가 a 을/를.',
  pages: ['particles-intro', 'object-eul-reul', 'topic-eun-neun', 'subject-i-ga', 'topic-or-subject', 'particle-contractions', 'place-eseo',
    'particle-ui', 'particle-do', 'particle-man', 'particle-euro', 'particle-with', 'particle-ege', 'particle-kkaji', 'particle-boda', 'particle-a-ya'],
  links: [
    { particle: '에', topicId: 'location-eodi-e' },
    { particle: '에서 왔어요, 에 살아요', topicId: 'introductions' },
    { particle: '하고, 와 / 과', topicId: 'hago-wa-gwa' },
    { particle: '에 가요 (kam?)', topicId: 'destination-e-gayo' },
    { particle: '위 / 아래 / 앞 / 뒤 / 옆 + 에', topicId: 'position-nouns' },
  ],
  reserved: ['부터', '들'],
  helper: 'particles',
  glossary: {
    title: 'Slovníček pojmov',
    headers: ['Pojem', 'Častica', 'Kórejský názov', 'Ako v slovenčine'],
    rows: [
      ['téma', '은 / 는', '보조사', 'nemá pádový ekvivalent – „čo sa týka…“, o kom alebo o čom hovoríme'],
      ['podmet', '이 / 가', '주격 조사', '≈ 1. pád (kto? čo?) – len približne'],
      ['predmet', '을 / 를', '목적격 조사', '≈ 4. pád (koho? čo?)'],
    ],
    notes: [
      'Falošný priateľ: anglické „subject“ je po slovensky podmet, nie predmet. Anglické „object“ je predmet.',
      'Téma býva často zároveň podmetom: v 저는 학생이에요 je 저 téma aj ten, o kom veta hovorí.',
      'V 의사가 아니에요 má 의사 časticu 이/가, ale nie je to podmet – je to doplnok („čím nie je“).',
    ],
  },
};

export const VERBS_CHAPTER: Chapter = {
  id: 'slovesa',
  title: 'Slovesá',
  subtitle: 'Ako z 먹다 vznikne 먹어요 alebo 먹습니다: kmeň, koncovky a sťahovanie.',
  pages: ['verbs-stem', 'present-ayo-eoyo', 'negation-an', 'verbs-formal'],
  links: [
    { particle: '이다 → 이에요 / 예요', topicId: 'copula-ieyo' },
    { particle: '있다 / 없다', topicId: 'itda-eopda' },
    { particle: '아니다 → 아니에요', topicId: 'negation-anida' },
  ],
  reserved: ['nepravidelné slovesá (ㅡ, ㄹ, ㅂ, ㄷ, ㅅ, 르)', 'minulý čas'],
  helper: 'verbs',
};

export const CHAPTERS: Chapter[] = [PARTICLES_CHAPTER, VERBS_CHAPTER];
export const chapterById = (id: string | undefined) => CHAPTERS.find((c) => c.id === id);
