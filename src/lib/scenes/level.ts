// Scenes at the level „Prebraté po lekciu“: an exchange (the lines leading to a question, the question and the
// character's replies) whose grammar is not taught yet is left out as a whole, so the dialogue still makes sense.
// A scene with fewer than MIN_SCENE_ASKS questions left is locked until the week that unlocks it.
//
// Only grammar counts here, not words (personal data, cast facts and scene variables come from any lesson).
// The learner's answers are strict; character lines are glossed (fixed expressions, formal verb forms with a note,
// and the extra particles a character may use are explained under the line).

import { TRAPS } from '../../data/exercises/traps.ts';
import { segNeeds } from '../grammar/needs.ts';
import { EXTRA_PARTICLE_TOPICS, isTopicTaught, LATEST_LESSON, type Level } from '../level.ts';
import type { Seg, TrapId } from '../exercises/types.ts';
import { PICTURE_NEEDS } from '../pictures/questions.ts';
import type { RAsk, RLine, RTurn, SceneTurn } from './types.ts';

/** A scene needs at least this many questions at the level, else it is locked. */
export const MIN_SCENE_ASKS = 4;

/** Topics a line does not need taught: it is glossed (extra particles, formal verb forms explained in a note). */
const LINE_IGNORED = new Set([...EXTRA_PARTICLE_TOPICS, 'verbs-formal']);

/**
 * Groups the turns of a scene into exchanges (indices): the lines since the previous exchange, a question (ask or
 * picture turn) and the reply lines after it. Lines after the last exchange stand alone.
 */
export function sceneExchanges(turns: readonly SceneTurn[]): number[][] {
  const out: number[][] = [];
  let lead: number[] = [];
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i];
    if (t.kind === 'line') {
      // a reply belongs to the exchange before it
      if (t.reply && out.length && !lead.length) out[out.length - 1].push(i);
      else lead.push(i);
      continue;
    }
    out.push([...lead, i]);
    lead = [];
  }
  return [...out, ...lead.map((i) => [i])];
}

const taughtAll = (topics: Iterable<string>, level: Level) => [...topics].every((t) => isTopicTaught(t, level));

export const lineTaught = (segs: readonly Seg[], level: Level) => taughtAll([...segNeeds(segs, { glossed: true }).topics].filter((t) => !LINE_IGNORED.has(t)), level);

/** The learner's answer: the topics of the turn and the grammar of every main answer. */
export function askTaught(ask: RAsk, level: Level, picType?: keyof typeof PICTURE_NEEDS): boolean {
  if (!taughtAll(ask.topics, level)) return false;
  if (picType && !taughtAll(PICTURE_NEEDS[picType], level)) return false;
  return ask.answers.every((a) => taughtAll(segNeeds(a.segs).topics, level));
}

/** A wrong option may test only taught grammar. */
export const wrongTaught = (w: { segs: Seg[]; trap?: TrapId }, level: Level) =>
  (!w.trap || isTopicTaught(TRAPS[w.trap]?.topicId, level)) && taughtAll(segNeeds(w.segs).topics, level);

/** Is a resolved turn taught? Picture turns pass their type. */
export function turnTaught(t: RTurn, level: Level, picType?: keyof typeof PICTURE_NEEDS): boolean {
  return t.kind === 'line' ? lineTaught(t.segs, level) : askTaught(t, level, picType);
}

/** The ask with only the wrong options that the level covers. */
export const limitAsk = (ask: RAsk, level: Level): RAsk => ({ ...ask, wrong: ask.wrong.filter((w) => wrongTaught(w, level)) });

/** Lines of a playthrough that use a formal verb form get a short gloss (갑니다 = formal 가다). */
const FORMAL_GLOSS: Record<string, string> = {
  갑니다: 'formálny tvar slovesa 가다 (hovorovo 가요)',
  옵니다: 'formálny tvar slovesa 오다 (hovorovo 와요)',
};

/** The gloss of formal verb forms in a line, if any. */
export function formalGloss(line: RLine): string | undefined {
  const words = [...new Set(line.segs.map((s) => s.t.replace(/[,.!?…~]+$/u, '')).filter((t) => FORMAL_GLOSS[t]))];
  return words.length ? words.map((w) => `${w} – ${FORMAL_GLOSS[w]}`).join('; ') + '.' : undefined;
}

/** Lessons to try when looking for the week that unlocks a scene. */
export const lessonsAfter = (lesson: number) => Array.from({ length: Math.max(0, LATEST_LESSON - lesson) }, (_, i) => lesson + 1 + i);
