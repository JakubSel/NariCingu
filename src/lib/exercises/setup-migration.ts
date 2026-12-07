// Conversion of the lesson-based exercise setup (storage schema ≤ 5, backups ≤ 6) to topics + words.
// Used by the storage migration (schema 6) and by sanitizeSetup for imported backups. Pure.

import { menuTopics, TOPIC_CHIPS } from '../../data/exercises/topic-menu.ts';
import { GRAMMAR_TOPICS } from '../../data/grammar/topics.ts';
import { COURSE_LESSONS, WORD_CATEGORIES, type WordChoice } from './context.ts';
import { EXERCISE_TYPES } from './types.ts';

type Json = Record<string, unknown>;

const MENU = new Set(TOPIC_CHIPS.map((c) => c.topicId));
const VERB_DRILL = ['present-ayo-eoyo', 'negation-an', 'verbs-formal'];

/** Is this a setup of the old, lesson-based shape? */
export const isLessonSetup = (s: Json) => !Array.isArray(s.topics) && Array.isArray(s.lessons);

/**
 * The old setup as topics + words: the topics of the selected lessons (+ "Doplnky z hodín", + all particle topics
 * for the "Častice" drill, + verb topics for the "Slovesá" drill); the words of the old vocabulary range
 * (only → those lessons, upTo → up to the highest, all → all lessons). Types and length are kept; the new
 * "Skladaj zo slabík" type is added.
 */
export function convertLessonSetup(old: Json): Json {
  const lessons = (Array.isArray(old.lessons) ? old.lessons : []).filter((l): l is number => COURSE_LESSONS.includes(l as number));
  const topics = new Set<string>();
  for (const t of GRAMMAR_TOPICS) {
    if (t.lesson !== null && lessons.includes(t.lesson)) topics.add(t.id);
    if (t.lesson === null && !t.chapter && old.supplement === true) topics.add(t.id);
  }
  if (old.particles === true) menuTopics(true, 'particles').forEach((t) => topics.add(t));
  if (old.verbs === true) VERB_DRILL.forEach((t) => topics.add(t));
  const max = lessons.length ? Math.max(...lessons) : 0;
  const wordLessons =
    old.scope === 'only' && lessons.length ? lessons : old.scope === 'upTo' && lessons.length ? COURSE_LESSONS.filter((l) => l <= max) : [...COURSE_LESSONS];
  const words: WordChoice = { lessons: [...wordLessons].sort((a, b) => a - b), categories: [...WORD_CATEGORIES], known: 'all' };
  const types = Array.isArray(old.types) ? [...new Set([...old.types, 'syllables'])] : [...EXERCISE_TYPES];
  const rest = { ...old };
  for (const k of ['lessons', 'supplement', 'scope', 'particles', 'verbs']) delete rest[k];
  return { ...rest, topics: [...topics].filter((t) => MENU.has(t)), words, types, startLevel: 1 };
}
