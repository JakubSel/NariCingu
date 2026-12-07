// "Čo chcem precvičiť": the grammar topics of the exercises, grouped and named by meaning.
// Every chip points to an existing grammar topic id (src/data/grammar) – never add a topic here that has no page.
// A test checks that every topic with exercise items has exactly one chip.

export type TopicGroupId = 'be' | 'where' | 'particles' | 'verbs' | 'phrases';

export interface TopicChip {
  topicId: string;
  /** Slovak name by meaning. */
  label: string;
  /** Korean pattern shown next to the name. */
  pattern: string;
  /** Shown only with the setting "Formálne tvary slovies". */
  formalVerbsOnly?: boolean;
}

export interface TopicGroup {
  id: TopicGroupId;
  title: string;
  chips: TopicChip[];
}

export const TOPIC_MENU: TopicGroup[] = [
  {
    id: 'be',
    title: 'Byť a nebyť',
    chips: [
      { topicId: 'copula-ieyo', label: 'Byť', pattern: '이에요 / 예요' },
      { topicId: 'formal-imnida', label: 'Formálne byť', pattern: '입니다 / 입니까' },
      { topicId: 'negation-anida', label: 'Nie je', pattern: '이 / 가 아니에요' },
      { topicId: 'demonstratives', label: 'Toto / tamto', pattern: '이게 / 그게 / 저게' },
    ],
  },
  {
    id: 'where',
    title: 'Mať a kde niečo je',
    chips: [
      { topicId: 'itda-eopda', label: 'Mať / je tu', pattern: '이 / 가 있어요 · 없어요' },
      { topicId: 'location-eodi-e', label: 'Kde to je', pattern: '에 있어요' },
      { topicId: 'position-nouns', label: 'Pozície', pattern: '앞, 뒤, 옆, 위, 밑' },
      { topicId: 'destination-e-gayo', label: 'Kam idem', pattern: '에 가요' },
      { topicId: 'place-eseo', label: 'Kde niečo robím', pattern: '에서' },
    ],
  },
  {
    id: 'particles',
    title: 'Častice',
    chips: [
      { topicId: 'topic-eun-neun', label: 'Téma', pattern: '은 / 는' },
      { topicId: 'subject-i-ga', label: 'Podmet', pattern: '이 / 가' },
      { topicId: 'object-eul-reul', label: 'Predmet', pattern: '을 / 를' },
      { topicId: 'hago-wa-gwa', label: 'A', pattern: '하고 / 와 · 과' },
      { topicId: 'topic-or-subject', label: 'Téma alebo podmet?', pattern: '은 / 는 · 이 / 가' },
      { topicId: 'particle-contractions', label: 'Skrátené tvary', pattern: '제가, 누가, 이게' },
      { topicId: 'particle-ui', label: 'Čí?', pattern: '의' },
      { topicId: 'particle-do', label: 'Aj, tiež', pattern: '도' },
      { topicId: 'particle-man', label: 'Len, iba', pattern: '만' },
      { topicId: 'particle-euro', label: 'Čím?', pattern: '(으)로' },
      { topicId: 'particle-with', label: 'S kým?', pattern: '하고, (이)랑, 와 / 과' },
      { topicId: 'particle-ege', label: 'Komu?', pattern: '에게, 한테, 께' },
      { topicId: 'particle-kkaji', label: 'Až po', pattern: '까지' },
      { topicId: 'particle-boda', label: 'Než, ako', pattern: '보다' },
      { topicId: 'particle-a-ya', label: 'Oslovenie', pattern: '아 / 야' },
    ],
  },
  {
    id: 'verbs',
    title: 'Slovesá',
    chips: [
      { topicId: 'present-ayo-eoyo', label: 'Tvar slovesa', pattern: '아요 / 어요 / 해요' },
      { topicId: 'negation-an', label: 'Zápor', pattern: '안' },
      { topicId: 'verbs-formal', label: 'Formálne tvary', pattern: 'ㅂ니다 / 습니다', formalVerbsOnly: true },
    ],
  },
  {
    id: 'phrases',
    title: 'Vety a frázy',
    chips: [
      { topicId: 'juseyo', label: 'Prosím', pattern: '주세요' },
      { topicId: 'question-words', label: 'Opytovacie slová', pattern: '누구, 뭐, 어디, 어느' },
      { topicId: 'introductions', label: 'Predstavenie sa', pattern: '에서 왔어요 · 에 살아요' },
    ],
  },
];

export const TOPIC_CHIPS: TopicChip[] = TOPIC_MENU.flatMap((g) => g.chips);
const chipById = new Map(TOPIC_CHIPS.map((c) => [c.topicId, c]));
export const topicChip = (topicId: string) => chipById.get(topicId);

/** Name of a topic outside the chips (summary, statistics): short labels like "A" need their pattern. */
export const topicTitle = (topicId: string): string | undefined => {
  const c = chipById.get(topicId);
  return c ? `${c.label} (${c.pattern})` : undefined;
};

/** Chips available with the current settings. */
export const visibleChips = (formalVerbs: boolean) => (g: TopicGroup) => g.chips.filter((c) => formalVerbs || !c.formalVerbsOnly);

/** Topic ids of a group (or of all groups) that are available with the current settings. */
export function menuTopics(formalVerbs: boolean, group?: TopicGroupId): string[] {
  return TOPIC_MENU.filter((g) => !group || g.id === group).flatMap((g) => visibleChips(formalVerbs)(g).map((c) => c.topicId));
}
