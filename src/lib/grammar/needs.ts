// Which grammar a Korean sentence uses: the topics a learner must have covered to understand or build it, and the
// latest course lesson of its words. Used to keep exercises, scene turns and picture questions within
// „Prebraté po lekciu“ (src/lib/level.ts) and by the tests that check it.

import vocabulary from '../../data/vocabulary.json';
import { classifySegs } from '../exercises/known.ts';
import type { Seg } from '../exercises/types.ts';
import { FULL_LEVEL, isTopicTaught, type Level } from '../level.ts';

export interface Needs {
  topics: Set<string>;
  /** Latest course lesson of a word used (0 = none). */
  lesson: number;
}

/** Course phrases (greetings, 고마워요): learnt as a whole, they need no grammar. */
const COURSE_PHRASES = new Set((vocabulary.entries as { korean: string; type: string }[]).filter((e) => e.type === 'phrase').map((e) => e.korean));

/**
 * Fixed expressions of the scenes, glossed where they appear: no grammar needed to understand them.
 * (Only character lines use them; the learner's answers are checked strictly.)
 */
export const GLOSSED_PHRASES = new Set([
  '좋아요', '맞아요', '그래요', '그래요?', '아, 그래요', '아, 그래요?', '네, 맞아요', '어서 오세요', '뭐 드릴까요', '농담이에요', '하하, 농담이에요',
  '정말', '와', '음', '하하', '아', '어', '그럼', '같이', '여기', '사랑해요',
]);

const POSITION_WORDS = new Set(['위', '아래', '밑', '앞', '뒤', '옆']);
const DEMONSTRATIVES = new Set(['이것', '그것', '저것', '이거', '그거', '저거', '이게', '그게', '저게', '이건', '그건', '저건']);
const QUESTION_WORDS = new Set(['뭐', '무엇', '누구', '누가', '어디', '어느', '언제', '몇', '왜', '뭐가', '무엇이']);
const GO_FORMS = /^(가요|갑니다|갑니까|가세요|와요|옵니다|옵니까)$/;
const EXIST = /^(있|없)(어요|습니다|습니까)$/;
const EXTRA_PARTICLE: Record<string, string> = {
  도: 'particle-do', 만: 'particle-man', 의: 'particle-ui', 로: 'particle-euro', 으로: 'particle-euro', 까지: 'particle-kkaji',
  보다: 'particle-boda', 에게: 'particle-ege', 한테: 'particle-ege', 께: 'particle-ege', 랑: 'particle-with', 이랑: 'particle-with', 아: 'particle-a-ya', 야: 'particle-a-ya',
};
const CORE_PARTICLE: Record<string, string> = {
  은: 'topic-eun-neun', 는: 'topic-eun-neun', 이: 'subject-i-ga', 가: 'subject-i-ga', 을: 'object-eul-reul', 를: 'object-eul-reul',
  하고: 'hago-wa-gwa', 와: 'hago-wa-gwa', 과: 'hago-wa-gwa',
};

const bare = (t: string) => t.replace(/[,.!?…~]+$/u, '');

/** Topics of one word form (not a particle). */
function wordTopics(t: string, prev: Seg | undefined, next: Seg | undefined, out: Set<string>) {
  if (POSITION_WORDS.has(t)) out.add('position-nouns');
  else if (t === '안') out.add('negation-an');
  else if (DEMONSTRATIVES.has(t)) out.add('demonstratives');
  else if ((t === '이' || t === '그' || t === '저') && next && !next.join && !/요|니다|니까/.test(next.t)) out.add('demonstratives');
  if (QUESTION_WORDS.has(t) || /^(뭐|누구|어디)(예요|이에요|입니까|입니다)$/.test(t)) out.add('question-words');
  if (/^아니에요/.test(t) || /^아닙니(다|까)$/.test(t)) out.add('negation-anida');
  else if (/(이에요|예요)$/.test(t)) out.add('copula-ieyo');
  if (/^입니(다|까)$/.test(t) || /입니(다|까)$/.test(t)) out.add('formal-imnida');
  if (EXIST.test(t) || /^맛(있|없)/.test(t)) {
    out.add('itda-eopda');
    if (/습니/.test(t)) out.add('formal-imnida');
  } else if (t === '주세요') out.add('juseyo');
  else if (GO_FORMS.test(t)) {
    out.add('destination-e-gayo');
    if (/니(다|까)$/.test(t)) out.add('verbs-formal');
  } else if (/니(다|까)$/.test(t) && !/(입니|아닙니|감사합니)(다|까)$/.test(t)) out.add('verbs-formal');
  else if (/요$/.test(t) && !/(이에요|예요|아니에요|세요)$/.test(t) && t !== '네요' && t !== '아니요') out.add('present-ayo-eoyo');
  void prev;
}

/** Grammar topics and word lessons a sentence needs. `glossed`: character lines (fixed expressions are glossed). */
export function segNeeds(segs: readonly Seg[], opts: { glossed?: boolean } = {}): Needs {
  const topics = new Set<string>();
  let lesson = 0;
  segs.forEach((seg, i) => {
    const t = bare(seg.t);
    if (!t) return;
    const prev = segs[i - 1];
    const next = segs[i + 1];
    if (seg.join) {
      const nt = next ? bare(next.t) : '';
      if (t === '에') topics.add(GO_FORMS.test(nt) ? 'destination-e-gayo' : nt === '살아요' ? 'introductions' : 'location-eodi-e');
      else if (t === '에서') topics.add(/^왔/.test(nt) ? 'introductions' : 'place-eseo');
      else if (CORE_PARTICLE[t]) topics.add(CORE_PARTICLE[t]);
      else if (EXTRA_PARTICLE[t]) topics.add(EXTRA_PARTICLE[t]);
      else if (/^(이에요|예요)$/.test(t)) topics.add('copula-ieyo');
      else if (/^입니(다|까)$/.test(t)) topics.add('formal-imnida');
      return;
    }
    if (COURSE_PHRASES.has(t) || seg.tag) return;
    if (opts.glossed && GLOSSED_PHRASES.has(t)) return;
    // "여기 있어요" (here you are) is a glossed expression in lines
    if (opts.glossed && t.startsWith('있어요') && prev && bare(prev.t) === '여기') return;
    for (const word of t.split(' ')) wordTopics(bare(word), prev, next, topics);
  });
  for (const tok of classifySegs(segs, [], FULL_LEVEL)) if (tok.kind === 'course' && tok.lex?.lesson && !tok.lex.phrase) lesson = Math.max(lesson, tok.lex.lesson);
  return { topics, lesson };
}

/** Merges needs (several sentences of one turn or item). */
export function mergeNeeds(list: Needs[]): Needs {
  return { topics: new Set(list.flatMap((n) => [...n.topics])), lesson: Math.max(0, ...list.map((n) => n.lesson)) };
}

/** Are the needs covered by the level? */
export const needsTaught = (n: Needs, level: Level) => n.lesson <= level.knownLesson && [...n.topics].every((t) => isTopicTaught(t, level));

/** Topics of the needs that the level does not cover. */
export const untaughtTopics = (n: Needs, level: Level) => [...n.topics].filter((t) => !isTopicTaught(t, level));
