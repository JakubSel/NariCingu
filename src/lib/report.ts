// „Nahlásiť problém“: a compact JSON description of the question on screen, for the learner to paste into a
// message. It holds what is needed to find the question again – item id, seed, settings, the options shown and
// the answer given – and nothing about the learner beyond the settings.

import { correctSentence } from './exercises/questions.ts';
import { render } from './exercises/segments.ts';
import type { AnswerResult, Question, Seg, Tile } from './exercises/types.ts';
import type { Level } from './level.ts';

/** A short random seed: a session or scene made from it draws the same items and options again. */
export const newSeed = () => Math.random().toString(36).slice(2, 10);

/** The result with the learner's answer as text (`given`), as it was chosen on screen. */
export const withGiven = (r: AnswerResult, given: string): AnswerResult => ({ ...r, given });

export const tilesText = (tiles: readonly Tile[]) => tiles.map((t) => t.seg.t).join(' ');

/** An option as the learner saw it: a sentence, a Slovak translation, a rule or a word. */
export function optionText(o: unknown): string {
  if (!o || typeof o !== 'object') return String(o);
  const x = o as { segs?: Seg[]; end?: string; sk?: string; rule?: string; label?: string; word?: string };
  if (x.segs) return render(x.segs, (x.end ?? '') as never);
  return x.sk ?? x.label ?? x.word ?? x.rule ?? JSON.stringify(o).slice(0, 80);
}

/** The settings that change what is asked. */
export interface ReportSettings {
  level: Level;
  names?: string;
  unknownWords?: boolean;
  formalVerbs?: boolean;
  [key: string]: unknown;
}

export interface Report {
  /** Where the question was: exercises, pictures or a scene. */
  where: string;
  seed: string;
  /** Position of the question in the session or scene (from 1). */
  n: number;
  type: string;
  item: string;
  settings: ReportSettings;
  /** The prompt: Korean and / or Slovak text on screen. */
  shown?: { ko?: string; sk?: string };
  /** Options in the order shown; the right one(s) marked with ✓. */
  options?: string[];
  tiles?: string[];
  answer?: { given?: string; correct: boolean; trap?: string };
  /** App version (build date) and screen width, for layout problems. */
  app: string;
  width?: number;
}

declare const __APP_VERSION__: string | undefined;
const appVersion = () => (typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev');

/** A report of a question with options and / or tiles; the answer once it was given. */
export function makeReport(base: Omit<Report, 'app' | 'options' | 'tiles' | 'answer'>, q: { options?: readonly unknown[]; tiles?: readonly Tile[] }, result?: AnswerResult): Report {
  const options = q.options?.map((o) => `${(o as { correct?: boolean }).correct ? '✓ ' : ''}${optionText(o)}`);
  return {
    ...base,
    ...(options?.length ? { options } : {}),
    ...(q.tiles?.length ? { tiles: q.tiles.map((t) => `${t.seg.t}${t.trap ? ` (${t.trap})` : ''}`) } : {}),
    ...(result ? { answer: { ...(result.given !== undefined ? { given: result.given } : {}), correct: result.correct, ...(result.trap ? { trap: result.trap } : {}) } } : {}),
    app: appVersion(),
    ...(typeof window !== 'undefined' ? { width: window.innerWidth } : {}),
  };
}

/** The settings that change what is asked (nothing personal). */
export const reportSettings = (level: Level, s: { exerciseNames?: string; unknownWords?: boolean; formalVerbs?: boolean }, extra: Record<string, unknown> = {}): ReportSettings => ({
  level,
  names: s.exerciseNames,
  unknownWords: s.unknownWords,
  formalVerbs: s.formalVerbs,
  ...extra,
});

/** Where a question is, with the seed and settings it was made with. */
export type ReportBase = Pick<Report, 'where' | 'seed' | 'n' | 'settings'>;

/** The report of an exercise or picture question: the sentence on screen, the options, the answer once given. */
export function questionReport(q: Question, base: ReportBase, result?: AnswerResult): Report {
  const item = q.item as { id: string; sk?: unknown };
  const ko =
    // pic-describe has no Korean prompt: the expected sentence instead
    'prompt' in q && q.prompt.segs.length
      ? render(q.prompt.segs, q.prompt.end)
      : q.type === 'judge' || q.type === 'p-judge' || q.type === 'error' || q.type === 'v-error'
        ? render(q.shown, q.item.sentence.end)
        : render(correctSentence(q).segs, correctSentence(q).end);
  const skText = 'promptSk' in q ? [q.promptSk, q.situation].filter(Boolean).join(' – ') : typeof item.sk === 'string' ? item.sk : undefined;
  return makeReport(
    { ...base, type: q.type, item: item.id, shown: { ko, ...(skText ? { sk: skText } : {}) } },
    { options: 'options' in q ? q.options : undefined, tiles: 'tiles' in q ? q.tiles : q.type === 'syllables' ? q.task?.tiles : undefined },
    result,
  );
}

/** One line of JSON: short enough for a chat message. */
export const reportText = (r: Report) => JSON.stringify(r);

/** Copies to the clipboard; false when the browser does not allow it (then the text is shown to select). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
