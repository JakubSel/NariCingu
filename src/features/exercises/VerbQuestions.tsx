import { useState } from 'react';
import { lexByRef } from '../../lib/exercises/context';
import { checkChoice } from '../../lib/exercises/questions';
import { render } from '../../lib/exercises/segments';
import { optionText, tilesText, withGiven } from '../../lib/report';
import type { AnswerResult, Question, RuleChoice, Tile, VerbItem } from '../../lib/exercises/types';
import { checkRule, checkVerbBuild } from '../../lib/exercises/verbs';
import { cn } from '../../lib/utils';
import { conjugate, isQuestionForm } from '../../lib/verbs';
import { sk } from '../../strings/sk';
import { VERB_RULE_SK, verbSk } from '../../strings/verbs';
import { optionClass, Options } from './Options';

const e = sk.exercises;
const x = verbSk.exercise;

interface Props<T extends Question['type']> {
  q: Extract<Question, { type: T }>;
  result?: AnswerResult;
  onAnswer: (r: AnswerResult) => void;
}

/** The verb with its meaning; for course phrases also the phrase (커피를 마시다). */
function VerbHeader({ item, shown }: { item: VerbItem; shown?: string }) {
  const phrase = lexByRef(item.ref)?.korean;
  return (
    <div>
      <p className="ko text-3xl font-semibold">{shown ?? item.verb.dictionary}</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {!shown && (
          <>
            <span className="font-medium">{e.meaning}</span> {item.meaning}
            {phrase && phrase !== item.verb.dictionary && <span className="ko"> ({phrase})</span>}
          </>
        )}
        {item.verb.practice && <span className="block text-xs text-slate-500">{x.practice}</span>}
      </p>
    </div>
  );
}

const formLabel = (text: string) => <span className="ko text-xl font-semibold">{text}</span>;

export function VerbFormQuestion({ q, result, onAnswer }: Props<'v-form'>) {
  return (
    <>
      <p className="mb-2 font-semibold text-indigo-700 dark:text-indigo-300">{x.make(q.item.verb.form)}</p>
      <VerbHeader item={q.item} />
      <Options options={q.options} answered={!!result} grid onChoose={(c) => onAnswer(withGiven(checkChoice(c), optionText(c)))} label={(c) => formLabel(c.segs[0].t)} />
    </>
  );
}

export function VerbBackQuestion({ q, result, onAnswer }: Props<'v-back'>) {
  const c = conjugate(q.item.verb.dictionary, q.item.verb.form);
  return (
    <>
      <p className="mb-2 font-semibold text-indigo-700 dark:text-indigo-300">{x.back}</p>
      <VerbHeader item={q.item} shown={c.result + (isQuestionForm(c.form) ? '?' : '')} />
      <Options options={q.options} answered={!!result} grid onChoose={(c) => onAnswer(withGiven(checkChoice(c), optionText(c)))} label={(c) => formLabel(c.segs[0].t)} />
    </>
  );
}

export function VerbRuleQuestion({ q, result, onAnswer }: Props<'v-rule'>) {
  const [chosen, setChosen] = useState<number | null>(null);
  const c = conjugate(q.item.verb.dictionary, q.item.verb.form);
  const answered = !!result;
  return (
    <>
      <p className="mb-2 font-semibold text-indigo-700 dark:text-indigo-300">{x.rule}</p>
      <p className="ko text-3xl font-semibold">
        {c.dictionary} → {c.result}
        {isQuestionForm(c.form) ? '?' : ''}
      </p>
      <div className="mt-4 flex flex-col gap-2">
        {q.options.map((o: RuleChoice, i) => (
          <button
            key={o.rule}
            type="button"
            disabled={answered}
            onClick={() => {
              setChosen(i);
              onAnswer(withGiven(checkRule(o), o.rule));
            }}
            className={cn(optionClass(!answered ? 'idle' : o.correct ? 'correct' : chosen === i ? 'wrong' : 'dim'), 'ko text-sm font-medium')}
          >
            {VERB_RULE_SK[o.rule]}
          </button>
        ))}
      </div>
    </>
  );
}

export function VerbBuildQuestion({ q, result, onAnswer }: Props<'v-build'>) {
  const [picked, setPicked] = useState<Tile[]>([]);
  const answered = !!result;
  const bank = q.tiles.filter((t) => !picked.includes(t));
  const tile = 'ko rounded-lg px-3 py-2 text-lg font-semibold';
  return (
    <>
      <p className="mb-2 font-semibold text-indigo-700 dark:text-indigo-300">{x.build(q.item.verb.form)}</p>
      <VerbHeader item={q.item} />
      <div
        className={cn(
          'mt-4 flex min-h-[3.75rem] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed p-2',
          !answered && 'border-slate-300 dark:border-slate-700',
          answered && (result.correct ? 'border-emerald-500' : 'border-rose-500'),
        )}
      >
        {picked.length === 0 && <span className="px-2 text-sm text-slate-400">{e.tapTiles}</span>}
        {picked.map((t) => (
          <button key={t.key} type="button" disabled={answered} onClick={() => setPicked(picked.filter((p) => p !== t))} className={cn(tile, 'bg-indigo-600 text-white disabled:opacity-90')}>
            {t.seg.t}
          </button>
        ))}
      </div>
      {picked.length > 0 && <p className="ko mt-2 text-xl font-semibold">= {render(picked.map((t) => t.seg))}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {bank.map((t) => (
          <button
            key={t.key}
            type="button"
            disabled={answered}
            onClick={() => setPicked([...picked, t])}
            className={cn(tile, 'border-2 border-slate-200 bg-white hover:border-indigo-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900')}
          >
            {t.seg.join ? `+${t.seg.t}` : t.seg.t}
          </button>
        ))}
      </div>
      {!answered && (
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-primary flex-1" disabled={!picked.length} onClick={() => onAnswer(withGiven(checkVerbBuild(q, picked), tilesText(picked)))}>
            {e.check}
          </button>
          <button type="button" className="btn-secondary" disabled={!picked.length} onClick={() => setPicked([])}>
            {e.clear}
          </button>
        </div>
      )}
    </>
  );
}
