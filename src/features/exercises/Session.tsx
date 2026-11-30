import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProgressBar } from '../../components/ui';
import { TRAPS } from '../../data/exercises/traps';
import { grammarTopic } from '../../data/grammar/topics';
import { correctSentence } from '../../lib/exercises/questions';
import { recordExerciseAnswer, recordExerciseSession } from '../../lib/exercises/store';
import type { AnswerResult, Question } from '../../lib/exercises/types';
import { recordAnswer, recordSession } from '../../lib/progress';
import { grammarPath } from '../../lib/routes';
import { sk } from '../../strings/sk';
import Feedback from './Feedback';
import KoreanText from './KoreanText';
import QuestionView from './QuestionView';

const e = sk.exercises;

/** Calm session: no lives, feedback after every answer, summary with the mistakes at the end. */
export default function Session({ questions, scope, onAgain, onExit }: { questions: Question[]; scope: Set<number>; onAgain: () => void; onExit: () => void }) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const done = index >= questions.length;
  const q = questions[index];
  const result = results[index];

  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start' });
  }, [index]);

  useEffect(() => {
    if (!done) return;
    recordExerciseSession();
    recordSession('exercises', e.title, results.filter((r) => r.correct).length, questions.length);
  }, [done]);

  function answer(r: AnswerResult) {
    if (results[index]) return;
    setResults((prev) => {
      const next = [...prev];
      next[index] = r;
      return next;
    });
    recordExerciseAnswer(q.item.id, r.correct, r.trap);
    recordAnswer({ area: 'exercises', correct: r.correct });
  }

  if (done) {
    const correct = results.filter((r) => r.correct).length;
    const mistakes = questions.map((x, i) => ({ q: x, r: results[i] })).filter((m) => m.r && !m.r.correct);
    return (
      <div ref={top} className="scroll-mt-20">
        <div className="card mb-4 p-5 text-center">
          <div className="label mb-1">{e.summary.title}</div>
          <div className="text-3xl font-bold">{e.summary.score(correct, questions.length)}</div>
          {mistakes.length === 0 && <p className="mt-2 text-emerald-600 dark:text-emerald-400">{e.summary.perfect}</p>}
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
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {mistakes.map(({ q: m, r }, i) => {
                const s = correctSentence(m);
                const trap = r!.trap ? TRAPS[r!.trap] : undefined;
                const topic = grammarTopic(m.item.topicId);
                return (
                  <li key={i} className="py-3">
                    <KoreanText segs={s.segs} end={s.end} scope={scope} className="block text-lg font-semibold" />
                    {trap && (
                      <p className="ko mt-1 text-sm">
                        <span className="font-semibold">{trap.title}:</span> {trap.explain}
                      </p>
                    )}
                    <p className="ko mt-1 text-sm text-slate-600 dark:text-slate-400">{m.item.why}</p>
                    {topic && (
                      <Link to={grammarPath(topic.id)} className="mt-1 inline-block text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                        {topic.title}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-20">
      <div className="mb-4 flex items-center gap-3">
        <ProgressBar value={((index + (result ? 1 : 0)) / questions.length) * 100} className="flex-1" />
        <span className="text-sm tabular-nums text-slate-500">{e.progress(index + 1, questions.length)}</span>
        <button type="button" className="btn-ghost px-2 py-1 text-sm" onClick={onExit}>
          {e.quit}
        </button>
      </div>
      <div className="card p-4 sm:p-6">
        <QuestionView key={index} q={q} scope={scope} result={result} onAnswer={answer} />
        {result && <Feedback q={q} result={result} scope={scope} />}
        {result && (
          <button type="button" className="btn-primary mt-4 w-full" onClick={() => setIndex(index + 1)} autoFocus>
            {index + 1 < questions.length ? e.next : e.finish}
          </button>
        )}
      </div>
    </div>
  );
}
