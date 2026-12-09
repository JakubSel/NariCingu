import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProgressBar } from '../../components/ui';
import { TRAPS } from '../../data/exercises/traps';
import { topicTitle } from '../../data/exercises/topic-menu';
import { grammarTopic } from '../../data/grammar/topics';
import type { WordScope } from '../../lib/exercises/context';
import { correctSentence } from '../../lib/exercises/questions';
import { recordExerciseAnswer, recordExerciseSession } from '../../lib/exercises/store';
import { advance, resolveSyllables, startState, STREAK_TO_ADVANCE, type StepState } from '../../lib/exercises/syllables';
import type { AnswerResult, Question, SyllableLevel } from '../../lib/exercises/types';
import { recordAnswer, recordSession } from '../../lib/progress';
import { grammarPath } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import Feedback from './Feedback';
import KoreanText from './KoreanText';
import QuestionView from './QuestionView';
import ReportButton from '../../components/ReportButton';
import { questionReport, type ReportBase } from '../../lib/report';

const e = sk.exercises;

/** A fixed list of questions (mixed session), or questions made one by one for the current step ("krok za krokom"). */
export type SessionSource =
  | { kind: 'fixed'; questions: Question[]; startLevel: SyllableLevel }
  | { kind: 'steps'; next: (level: SyllableLevel) => Question | null; startLevel: SyllableLevel };

const topicName = (id: string) => (id ? (topicTitle(id) ?? grammarTopic(id)?.title ?? id) : e.summary.words);

/** Step 1 of "Skladaj zo slabík" builds a single word: it belongs to no grammar topic ('' = "Slovíčka"). */
const wordOnly = (q: Question) => q.type === 'syllables' && q.task?.level === 1;
const topicOf = (q: Question, r?: AnswerResult) => (wordOnly(q) ? '' : (r && !r.correct && r.topicId) || q.item.topicId);

function StepIndicator({ step }: { step: StepState }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="font-semibold">{e.syllables.step(step.level)}</span>
      <span className="flex gap-1" aria-label={e.syllables.streak(step.streak)} title={e.syllables.streak(step.streak)}>
        {Array.from({ length: STREAK_TO_ADVANCE }, (_, i) => (
          <span key={i} className={cn('h-2.5 w-2.5 rounded-full', i < step.streak ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600')} />
        ))}
      </span>
    </div>
  );
}

/** Calm session: no lives, feedback after every answer, summary with the mistakes grouped by topic at the end. */
export default function Session({
  source,
  words,
  report,
  onAgain,
  onExit,
}: {
  source: SessionSource;
  words: WordScope;
  /** „Nahlásiť problém“: where the session runs, its seed and settings. */
  report?: Omit<ReportBase, 'n'>;
  onAgain: () => void;
  onExit: () => void;
}) {
  const resolve = (q: Question | null | undefined, level: SyllableLevel) => (q ? resolveSyllables(q, level, { words, rnd: Math.random }) : null);
  const [step, setStep] = useState<StepState>(() => startState(source.startLevel));
  const [questions, setQuestions] = useState<Question[]>(() => {
    const first = resolve(source.kind === 'fixed' ? source.questions[0] : source.next(source.startLevel), source.startLevel);
    if (!first) return [];
    return source.kind === 'fixed' ? [first, ...source.questions.slice(1)] : [first];
  });
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [finished, setFinished] = useState(questions.length === 0);
  const top = useRef<HTMLDivElement>(null);
  const steps = source.kind === 'steps';
  const done = finished || (!steps && index >= questions.length);
  const q = questions[index];
  const result = results[index];

  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start' });
  }, [index, done]);

  useEffect(() => {
    if (!done || !results.length) return;
    recordExerciseSession();
    recordSession('exercises', e.title, results.filter((r) => r.correct).length, results.length);
  }, [done]);

  function answer(r: AnswerResult) {
    if (results[index]) return;
    setResults((prev) => {
      const next = [...prev];
      next[index] = r;
      return next;
    });
    recordExerciseAnswer(q.item.id, r.correct, r.trap, topicOf(q, r) || undefined);
    recordAnswer({ area: 'exercises', correct: r.correct });
    if (q.type === 'syllables') {
      const next = advance(step, r.correct);
      setLevelUp(next.level > step.level ? next.level : null);
      setStep(next);
    }
  }

  function goNext() {
    setLevelUp(null);
    if (steps) {
      if (step.done) return setFinished(true);
      const nq = resolve(source.next(step.level), step.level);
      if (!nq) return setFinished(true);
      setQuestions([...questions, nq]);
    } else if (questions[index + 1]?.type === 'syllables') {
      const nq = resolve(questions[index + 1], step.level)!;
      setQuestions(questions.map((x, i) => (i === index + 1 ? nq : x)));
    }
    setIndex(index + 1);
  }

  if (done) {
    const answered = results.filter(Boolean);
    const correct = answered.filter((r) => r.correct).length;
    const mistakes = questions.map((x, i) => ({ q: x, r: results[i] })).filter((m) => m.r && !m.r.correct);
    const byTopic = new Map<string, typeof mistakes>();
    for (const m of mistakes) byTopic.set(topicOf(m.q, m.r), [...(byTopic.get(topicOf(m.q, m.r)) ?? []), m]);
    return (
      <div ref={top} className="scroll-mt-20">
        <div className="card mb-4 p-5 text-center">
          <div className="label mb-1">{e.summary.title}</div>
          <div className="text-3xl font-bold">{e.summary.score(correct, answered.length)}</div>
          {steps && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{step.done ? e.syllables.done : e.summary.reached(step.level)}</p>}
          {mistakes.length === 0 && answered.length > 0 && <p className="mt-2 text-emerald-600 dark:text-emerald-400">{e.summary.perfect}</p>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-primary" onClick={onAgain}>
              {e.summary.again}
            </button>
            <button type="button" className="btn-secondary" onClick={onExit}>
              {e.summary.change}
            </button>
          </div>
        </div>
        {mistakes.length > 0 && (
          <section className="card p-5">
            <h2 className="mb-3 font-bold">{e.summary.mistakes}</h2>
            <div className="space-y-5">
              {[...byTopic.entries()].map(([topicId, list]) => {
                const topic = grammarTopic(topicId);
                return (
                  <div key={topicId}>
                    <h3 className="flex flex-wrap items-baseline gap-x-2 border-b border-slate-100 pb-1 dark:border-slate-800">
                      {topic ? (
                        <Link to={grammarPath(topic.id)} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                          {topicName(topicId)}
                        </Link>
                      ) : (
                        <span className="font-semibold">{topicName(topicId)}</span>
                      )}
                      <span className="text-sm text-slate-500">{e.summary.byTopic(list.length)}</span>
                    </h3>
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {list.map(({ q: m, r }, i) => {
                        const c = correctSentence(m);
                        const trap = r!.trap ? TRAPS[r!.trap] : undefined;
                        return (
                          <li key={i} className="py-3">
                            <KoreanText segs={c.segs} end={c.end} scope={words} className="block text-lg font-semibold" />
                            {trap && (
                              <p className="ko mt-1 text-sm">
                                <span className="font-semibold">{trap.title}:</span> {trap.explain}
                              </p>
                            )}
                            {!wordOnly(m) && <p className="ko mt-1 text-sm text-slate-600 dark:text-slate-400">{m.item.why}</p>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  const showStep = steps || q.type === 'syllables';
  return (
    <div ref={top} className="scroll-mt-20">
      <div className="mb-4 flex items-center gap-3">
        {steps ? (
          <div className="flex-1">
            <StepIndicator step={step} />
          </div>
        ) : (
          <>
            <ProgressBar value={((index + (result ? 1 : 0)) / questions.length) * 100} className="flex-1" />
            <span className="text-sm tabular-nums text-slate-500">{e.progress(index + 1, questions.length)}</span>
          </>
        )}
        <button type="button" className="btn-ghost px-2 py-1 text-sm" onClick={steps ? () => setFinished(true) : onExit}>
          {e.quit}
        </button>
      </div>
      <div className="card p-4 sm:p-6">
        {showStep && !steps && (
          <div className="mb-3">
            <StepIndicator step={step} />
          </div>
        )}
        <QuestionView key={index} q={q} scope={words} result={result} onAnswer={answer} />
        {result && <Feedback q={q} result={result} scope={words} />}
        {result && levelUp && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{e.syllables.levelUp(levelUp)}</p>}
        {result && steps && step.done && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{e.syllables.done}</p>}
        {result && (
          <button type="button" className="btn-primary mt-4 w-full" onClick={goNext} autoFocus>
            {steps ? (step.done ? e.finish : e.next) : index + 1 < questions.length ? e.next : e.finish}
          </button>
        )}
        {report && <ReportButton key={`report-${index}`} build={() => questionReport(q, { ...report, n: index + 1 }, result)} />}
      </div>
    </div>
  );
}
