// Words and fixed phrases the app teaches on its grammar pages without a vocabulary entry.
// They count as known everywhere (exercises, Scénky, Obrázky): never underlined, never "new".
// A test checks that every word / phrase really appears in the grammar topic it names.

export interface TaughtWord {
  korean: string;
  /** Grammar topic that teaches the word. */
  topicId: string;
  /** Surface forms used in sentences (conjugated verbs, contractions). */
  forms?: string[];
}

export const TAUGHT_WORDS: TaughtWord[] = [
  // position words (Pozície)
  { korean: '위', topicId: 'position-nouns' },
  { korean: '아래', topicId: 'position-nouns' },
  { korean: '밑', topicId: 'position-nouns' },
  { korean: '앞', topicId: 'position-nouns' },
  { korean: '뒤', topicId: 'position-nouns' },
  { korean: '옆', topicId: 'position-nouns' },
  // question words
  { korean: '뭐', topicId: 'question-words' },
  { korean: '무엇', topicId: 'question-words' },
  { korean: '누구', topicId: 'question-words' },
  { korean: '누가', topicId: 'particle-contractions' },
  { korean: '어디', topicId: 'question-words' },
  { korean: '제', topicId: 'question-words' },
  // demonstratives
  { korean: '이', topicId: 'demonstratives' },
  { korean: '그', topicId: 'demonstratives' },
  { korean: '이것', topicId: 'demonstratives' },
  { korean: '그것', topicId: 'demonstratives' },
  { korean: '저것', topicId: 'demonstratives' },
  { korean: '이거', topicId: 'demonstratives' },
  { korean: '그거', topicId: 'demonstratives' },
  { korean: '이게', topicId: 'demonstratives' },
  { korean: '그게', topicId: 'demonstratives' },
  { korean: '저게', topicId: 'demonstratives' },
  { korean: '이건', topicId: 'demonstratives' },
  { korean: '그건', topicId: 'demonstratives' },
  { korean: '저건', topicId: 'demonstratives' },
  { korean: '제가', topicId: 'particle-contractions' },
  // verbs and endings taught as patterns
  { korean: '가다', topicId: 'destination-e-gayo', forms: ['가요', '갑니다', '갑니까'] },
  { korean: '있다', topicId: 'itda-eopda', forms: ['있어요', '있습니다', '있습니까'] },
  { korean: '없다', topicId: 'itda-eopda', forms: ['없어요', '없습니다', '없습니까'] },
  { korean: '아니다', topicId: 'negation-anida', forms: ['아니에요', '아닙니다', '아닙니까'] },
  { korean: '주세요', topicId: 'juseyo' },
  { korean: '좀', topicId: 'juseyo' },
  { korean: '안', topicId: 'negation-an' },
  { korean: '씨', topicId: 'topic-eun-neun' },
];

/**
 * Fixed phrases taught as a whole (Predstavenie sa). Words inside them that are not course words
 * (이름, 살다, 오다) are known only within the phrase; elsewhere they are new words.
 * A pattern is a list of segment texts; `*` stands for any one word.
 */
export interface TaughtPhrase {
  pattern: string[];
  topicId: string;
  /** Text that must appear in the topic (the check of the test). */
  sample: string;
}

export const TAUGHT_PHRASES: TaughtPhrase[] = [
  { pattern: ['이름', '이', '뭐', '예요'], topicId: 'introductions', sample: '이름이 뭐예요' },
  { pattern: ['제', '이름', '은'], topicId: 'introductions', sample: '제 이름은' },
  { pattern: ['어디', '에', '살아요'], topicId: 'introductions', sample: '에 살아요' },
  { pattern: ['*', '에', '살아요'], topicId: 'introductions', sample: '에 살아요' },
  { pattern: ['어디', '에서', '왔어요'], topicId: 'introductions', sample: '에서 왔어요' },
  { pattern: ['*', '에서', '왔어요'], topicId: 'introductions', sample: '에서 왔어요' },
  { pattern: ['어느', '나라', '사람', '이에요'], topicId: 'introductions', sample: '어느 나라 사람이에요' },
];

/** Particles and endings the course teaches (written together with the previous word). */
export const TAUGHT_ENDINGS = [
  '은', '는', '이', '가', '을', '를', '와', '과', '하고', '이랑', '랑', '에', '에서', '도', '만', '의', '으로', '로',
  '까지', '보다', '에게', '한테', '께', '아', '야', '이에요', '예요', '입니다', '입니까', '이에요?', '예요?',
];
