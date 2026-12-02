import { useState, type ReactNode } from 'react';
import { checkBuild, checkChoice, checkError, checkJudge } from '../../lib/exercises/questions';
import type { AnswerResult, BuildQuestion, Choice, Question, Tile } from '../../lib/exercises/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import { NAME_SETS } from '../../data/exercises/names';
import KoreanText from './KoreanText';
import { ContrastQuestion, RolesQuestion } from './ParticleQuestions';
import { PictureCue, Scene } from './Scene';

const e = sk.exercises;

interface Props {
  q: Question;
  scope: Set<number>;
  result?: AnswerResult;
  onAnswer: (r: AnswerResult) => void;
}

const optionClass = (state: 'idle' | 'correct' | 'wrong' | 'dim') =>
  cn(
    'w-full rounded-xl border-2 px-4 py-3 text-left transition active:scale-[0.99] disabled:cursor-default',
    state === 'idle' && 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900',
    state === 'correct' && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15',
    state === 'wrong' && 'border-rose-500 bg-rose-50 dark:bg-rose-500/15',
    state === 'dim' && 'border-slate-200 bg-white opacity-60 dark:border-slate-700 dark:bg-slate-900',
  );

/** Multiple-choice options; after answering the correct one is green and a wrong pick red. */
function Options({ options, answered, onChoose, label, grid }: { options: Choice[]; answered: boolean; onChoose: (c: Choice) => void; label: (c: Choice) => ReactNode; grid?: boolean }) {
  const [chosen, setChosen] = useState<number | null>(null);
  return (
    <div className={cn('mt-4 gap-2', grid ? 'grid grid-cols-2' : 'flex flex-col')}>
      {options.map((o, i) => {
        const state = !answered ? 'idle' : o.correct ? 'correct' : chosen === i ? 'wrong' : 'dim';
        return (
          <button
            key={i}
            type="button"
            disabled={answered}
            onClick={() => {
              setChosen(i);
              onChoose(o);
            }}
            className={cn(optionClass(state), grid && 'text-center')}
          >
            {label(o)}
          </button>
        );
      })}
    </div>
  );
}

function Meaning({ text }: { text: string }) {
  return (
    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
      <span className="font-medium">{e.meaning}</span> {text}
    </p>
  );
}

function Context({ q, scope }: { q: Question; scope: Set<number> }) {
  if (q.item.kind !== 'sentence' || !q.item.context) return null;
  const c = q.item.context;
  return (
    <div className="mb-3 rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
      <span className="text-sm text-slate-500">{c.label}</span> <KoreanText segs={c.segs} end={c.end} scope={scope} className="text-lg font-semibold" />
    </div>
  );
}

const Gap = ({ text }: { text?: string }) => (
  <span className={cn('mx-0.5 inline-block min-w-[2.5em] border-b-2 text-center', text ? 'border-indigo-500 text-indigo-700 dark:text-indigo-300' : 'border-slate-400 text-transparent')}>
    {text ?? e.gap}
  </span>
);

function Build({ q, result, onAnswer }: Props & { q: BuildQuestion }) {
  const [picked, setPicked] = useState<Tile[]>([]);
  const answered = !!result;
  const bank = q.tiles.filter((t) => !picked.includes(t));
  return (
    <div>
      <div
        className={cn(
          'mt-4 flex min-h-[3.75rem] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed p-2',
          !answered && 'border-slate-300 dark:border-slate-700',
          answered && (result.correct ? 'border-emerald-500' : 'border-rose-500'),
        )}
      >
        {picked.length === 0 && <span className="px-2 text-sm text-slate-400">{e.tapTiles}</span>}
        {picked.map((t) => (
          <button key={t.key} type="button" disabled={answered} onClick={() => setPicked(picked.filter((x) => x !== t))} className="ko rounded-lg bg-indigo-600 px-3 py-2 text-lg font-semibold text-white disabled:opacity-90">
            {t.seg.t}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {bank.map((t) => (
          <button
            key={t.key}
            type="button"
            disabled={answered}
            onClick={() => setPicked([...picked, t])}
            className="ko rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-lg font-semibold hover:border-indigo-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
          >
            {t.seg.t}
          </button>
        ))}
      </div>
      {!answered && (
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-primary flex-1" disabled={!picked.length} onClick={() => onAnswer(checkBuild(q, picked))}>
            {e.check}
          </button>
          <button type="button" className="btn-secondary" disabled={!picked.length} onClick={() => setPicked([])}>
            {e.clear}
          </button>
        </div>
      )}
    </div>
  );
}

function FindError({ q, result, onAnswer }: Props & { q: Extract<Question, { type: 'error' }> }) {
  const [tapped, setTapped] = useState<number | null>(null);
  const answered = !!result;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {q.shown.map((s, i) =>
        s.t ? (
          <button
            key={i}
            type="button"
            disabled={answered}
            onClick={() => {
              setTapped(i);
              onAnswer(checkError(q, i));
            }}
            className={cn(
              'ko rounded-lg border-2 px-3 py-2 text-lg font-semibold transition',
              !answered && 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900',
              answered && i === q.wrongAt && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15',
              answered && i === tapped && i !== q.wrongAt && 'border-rose-500 bg-rose-50 dark:bg-rose-500/15',
              answered && i !== q.wrongAt && i !== tapped && 'border-slate-200 opacity-60 dark:border-slate-700',
            )}
          >
            {s.t}
          </button>
        ) : null,
      )}
    </div>
  );
}

export default function QuestionView(props: Props) {
  const { q, scope, result, onAnswer } = props;
  const answered = !!result;
  const type = e.types[q.type];
  const sentenceLabel = (c: Choice) => <KoreanText segs={c.segs} end={c.end} scope={scope} className="text-lg" />;

  let body: ReactNode;
  switch (q.type) {
    case 'judge':
    case 'p-judge':
      body = (
        <>
          <Context q={q} scope={scope} />
          <KoreanText segs={q.shown} end={q.item.sentence.end} scope={scope} className="block text-2xl font-semibold" />
          <Meaning text={q.item.sk} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[true, false].map((v) => {
              const isRight = v === q.isCorrect;
              return (
                <JudgeButton key={String(v)} label={v ? e.yes : e.no} answered={answered} isRight={isRight} onClick={() => onAnswer(checkJudge(q, v))} />
              );
            })}
          </div>
        </>
      );
      break;
    case 'fill':
    case 'distance':
    case 'p-fill':
    case 'p-situation':
      body = (
        <>
          {q.type === 'distance' && q.item.scene && (
            <div className="mb-4">
              <Scene scene={q.item.scene} />
            </div>
          )}
          {q.type === 'p-situation' && <p className="mb-3 text-base font-medium">{q.item.situation}</p>}
          <Context q={q} scope={scope} />
          <KoreanText
            segs={q.item.sentence.segs}
            end={q.item.sentence.end}
            scope={scope}
            gapAt={q.gapAt}
            gap={<Gap text={answered ? q.item.sentence.segs[q.gapAt].t : undefined} />}
            className="block text-2xl font-semibold"
          />
          {q.type !== 'distance' && <Meaning text={q.item.sk} />}
          <Options options={q.options} answered={answered} grid onChoose={(c) => onAnswer(checkChoice(c))} label={(c) => <span className="ko text-xl font-semibold">{c.segs[0].t}</span>} />
        </>
      );
      break;
    case 'translate':
      body = (
        <>
          <Context q={q} scope={scope} />
          <p className="text-xl font-semibold">{q.item.sk}</p>
          <Options options={q.options} answered={answered} onChoose={(c) => onAnswer(checkChoice(c))} label={sentenceLabel} />
        </>
      );
      break;
    case 'build':
    case 'p-build':
      body = (
        <>
          <Context q={q} scope={scope} />
          <p className="text-xl font-semibold">{q.item.sk}</p>
          <Build {...props} q={q} />
        </>
      );
      break;
    case 'error':
      body = (
        <>
          <Context q={q} scope={scope} />
          <Meaning text={q.item.sk} />
          <FindError {...props} q={q} />
        </>
      );
      break;
    case 'answer': {
      const name = q.item.question.segs[0]?.t ?? '';
      const isPerson = Object.values(NAME_SETS).some((set) => set.some((p) => name.startsWith(p.name)));
      body = (
        <>
          <div className="mb-4">
            <PictureCue cue={q.item.cue} who={isPerson ? name : undefined} />
          </div>
          <KoreanText segs={q.item.question.segs} end={q.item.question.end} scope={scope} className="block text-2xl font-semibold" />
          <Meaning text={q.item.sk} />
          <Options options={q.options} answered={answered} onChoose={(c) => onAnswer(checkChoice(c))} label={sentenceLabel} />
        </>
      );
      break;
    }
    case 'p-roles':
      body = <RolesQuestion q={q} scope={scope} result={result} onAnswer={onAnswer} />;
      break;
    case 'p-contrast':
      body = <ContrastQuestion q={q} scope={scope} result={result} onAnswer={onAnswer} />;
      break;
    case 'transform':
      body = (
        <>
          <p className="mb-2 font-semibold text-indigo-700 dark:text-indigo-300">{e.transform[q.item.instruction]}</p>
          <KoreanText segs={q.item.from.segs} end={q.item.from.end} scope={scope} className="block text-2xl font-semibold" />
          <Meaning text={q.item.sk} />
          <Options options={q.options} answered={answered} onChoose={(c) => onAnswer(checkChoice(c))} label={sentenceLabel} />
        </>
      );
      break;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="font-bold">{type.title}</h2>
        <span className={cn('chip', q.item.register === 'formal' && 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300')}>
          {q.item.register === 'formal' ? e.formal : e.polite}
        </span>
      </div>
      <p className="mb-4 text-sm text-slate-500">{type.hint}</p>
      {body}
    </div>
  );
}

function JudgeButton({ label, answered, isRight, onClick }: { label: string; answered: boolean; isRight: boolean; onClick: () => void }) {
  const [chosen, setChosen] = useState(false);
  const state = !answered ? 'idle' : isRight ? 'correct' : chosen ? 'wrong' : 'dim';
  return (
    <button
      type="button"
      disabled={answered}
      onClick={() => {
        setChosen(true);
        onClick();
      }}
      className={cn(optionClass(state), 'text-center text-lg font-semibold')}
    >
      {label}
    </button>
  );
}
