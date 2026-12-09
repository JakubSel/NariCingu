import { useState } from 'react';
import { checkContrast, checkRoles } from '../../lib/exercises/particles';
import { render } from '../../lib/exercises/segments';
import { withGiven } from '../../lib/report';
import type { AnswerResult, Question } from '../../lib/exercises/types';
import { SENTENCE_ROLES, type SentenceRole } from '../../lib/grammar/breakdown';
import { cn } from '../../lib/utils';
import type { WordScope } from '../../lib/exercises/context';
import { sk } from '../../strings/sk';
import { ROLE_STYLE } from '../grammar/SentenceBreakdown';
import KoreanText from './KoreanText';

const e = sk.exercises;

interface Props<T extends Question['type']> {
  q: Extract<Question, { type: T }>;
  scope: WordScope;
  result?: AnswerResult;
  onAnswer: (r: AnswerResult) => void;
}

const box = (answered: boolean, ok: boolean) =>
  cn('rounded-xl border-2 p-3', !answered ? 'border-slate-200 dark:border-slate-700' : ok ? 'border-emerald-500' : 'border-rose-500');
const choice = (on: boolean) =>
  cn(
    'rounded-lg border-2 px-3 py-2 text-left text-sm font-medium disabled:cursor-default',
    on ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 dark:border-slate-700',
  );

/** "Rozober vetu": assign a role to every phrase. */
export function RolesQuestion({ q, result, onAnswer }: Props<'p-roles'>) {
  const [picked, setPicked] = useState<(SentenceRole | undefined)[]>([]);
  const answered = !!result;
  const done = q.chunks.every((_, i) => picked[i]);
  const set = (i: number, r: SentenceRole) => setPicked((p) => q.chunks.map((_, k) => (k === i ? r : p[k])));
  return (
    <div>
      <p className="ko text-2xl font-semibold">{render(q.item.sentence.segs, q.item.sentence.end)}</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{q.item.sk}</p>
      <div className="mt-4 space-y-3">
        {q.chunks.map((c, i) => (
          <div key={i} className={box(answered, picked[i] === c.role)} role="group" aria-label={render(c.segs)}>
            <span className={cn('ko border-b-4 text-xl font-semibold', answered ? ROLE_STYLE[c.role] : 'border-transparent')}>{render(c.segs)}</span>
            {answered && <span className="ml-2 text-sm font-medium">= {sk.grammar.breakdown.roles[c.role]}</span>}
            <div className="mt-2 flex flex-wrap gap-2">
              {SENTENCE_ROLES.map((r) => (
                <button key={r} type="button" disabled={answered} aria-pressed={picked[i] === r} onClick={() => set(i, r)} className={choice(picked[i] === r)}>
                  {sk.grammar.breakdown.roles[r]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {!answered && (
        <button type="button" className="btn-primary mt-4 w-full" disabled={!done} onClick={() => onAnswer(withGiven(checkRoles(q, picked as SentenceRole[]), picked.join(' ')))}>
          {e.check}
        </button>
      )}
    </div>
  );
}

/** "Čo sa zmení?": match two sentences with their meanings. */
export function ContrastQuestion({ q, scope, result, onAnswer }: Props<'p-contrast'>) {
  const [picked, setPicked] = useState<(number | undefined)[]>([]);
  const answered = !!result;
  const done = q.shown.every((_, k) => picked[k] !== undefined);
  return (
    <div className="space-y-3">
      {q.shown.map((s, k) => (
        <div key={s} className={box(answered, picked[k] === s)} role="group" aria-label={render(q.item.pair[s].segs)}>
          <KoreanText segs={q.item.pair[s].segs} end={q.item.pair[s].end} scope={scope} className="block text-xl font-semibold" />
          <div className="mt-2 flex flex-col gap-2">
            {q.meanings.map((m) => (
              <button
                key={m}
                type="button"
                disabled={answered}
                aria-pressed={picked[k] === m}
                onClick={() => setPicked((p) => q.shown.map((_, i) => (i === k ? m : p[i])))}
                className={choice(picked[k] === m)}
              >
                {q.item.pair[m].sk}
              </button>
            ))}
          </div>
        </div>
      ))}
      {!answered && (
        <button type="button" className="btn-primary w-full" disabled={!done} onClick={() => onAnswer(withGiven(checkContrast(q, picked as number[]), picked.join(' ')))}>
          {e.check}
        </button>
      )}
    </div>
  );
}
