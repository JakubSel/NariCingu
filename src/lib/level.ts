// What the learner has covered: the setting „Prebraté po lekciu“ (last lesson taught in class) and the switch
// „Doplnkové častice (mimo kurzu)“. Exercises, scenes and pictures use only taught grammar.
//
// Topics of a course lesson are taught from that lesson on. Topics without a lesson are class additions with
// their own week (CLASS_TOPIC_LESSON), or extra particle pages from the learner's own notes (EXTRA_PARTICLE_TOPICS),
// which were never taught in class: they need the switch.

import { GRAMMAR_TOPICS } from '../data/grammar/topics.ts';
import vocabulary from '../data/vocabulary.json';

export interface Level {
  /** Last course lesson taught (lesson N = week T(N+3)). */
  knownLesson: number;
  /** „Doplnkové častice (mimo kurzu)“: the extra particle pages may be practised. */
  extraParticles: boolean;
}

/** The latest lesson in the data (default of the setting). */
export const LATEST_LESSON = Math.max(...(vocabulary.entries as { lesson: number }[]).map((e) => e.lesson));

/** Everything unlocked (tests, grammar pages). */
export const FULL_LEVEL: Level = { knownLesson: LATEST_LESSON, extraParticles: true };

/** Class additions without a lesson: the lesson (week − 3) they were taught in. */
export const CLASS_TOPIC_LESSON: Record<string, number> = {
  // T7
  demonstratives: 4,
  'question-words': 4,
  'particle-contractions': 4,
  'subject-i-ga': 4,
  'particles-intro': 2,
  // T8: 은/는 next to 이/가 with 있어요
  'topic-or-subject': 5,
  // T10: the Slovesá page (stem, 아요 / 어요 / 해요)
  'verbs-stem': 7,
  // behind „Formálne tvary slovies“ as well
  'verbs-formal': 7,
};

/** Particle pages from the learner's own notes, not taught in class. */
export const EXTRA_PARTICLE_TOPICS = new Set([
  'particle-ui',
  'particle-do',
  'particle-man',
  'particle-euro',
  'particle-with',
  'particle-ege',
  'particle-kkaji',
  'particle-boda',
  'particle-a-ya',
]);

const TOPIC_LESSON = new Map(GRAMMAR_TOPICS.map((t) => [t.id, t.lesson]));

/** Lesson a topic is taught in, 'extra' for the particle pages outside the course; unknown ids count as lesson 1. */
export function topicLesson(topicId: string): number | 'extra' {
  if (EXTRA_PARTICLE_TOPICS.has(topicId)) return 'extra';
  return TOPIC_LESSON.get(topicId) ?? CLASS_TOPIC_LESSON[topicId] ?? 1;
}

/** Is the topic taught at this level? Empty ids (spelling traps) always are. */
export function isTopicTaught(topicId: string | undefined, level: Level): boolean {
  if (!topicId) return true;
  const l = topicLesson(topicId);
  return l === 'extra' ? level.extraParticles : l <= level.knownLesson;
}

/** Lesson where a set of topics becomes available (Infinity when an extra particle is needed). */
export function unlockLesson(topicIds: Iterable<string>): number {
  let max = 1;
  for (const id of topicIds) {
    const l = topicLesson(id);
    max = Math.max(max, l === 'extra' ? Infinity : l);
  }
  return max;
}

/** The setting value: null means "always the latest lesson". */
export const levelOf = (s: { knownLesson?: number | null; extraParticles?: boolean }): Level => ({
  knownLesson: Math.min(s.knownLesson ?? LATEST_LESSON, LATEST_LESSON),
  extraParticles: !!s.extraParticles,
});
