import { Link } from 'react-router-dom';
import PlayButton from '../../components/PlayButton';
import { PronunciationText, RuleChips } from '../../components/Pronunciation';
import { CheckIcon, XIcon } from '../../components/Icons';
import { TRAPS } from '../../data/exercises/traps';
import { classNote } from '../../data/grammar/notes';
import { grammarTopic } from '../../data/grammar/topics';
import { correctSentence } from '../../lib/exercises/questions';
import { render } from '../../lib/exercises/segments';
import type { AnswerResult, Question } from '../../lib/exercises/types';
import { pronounce } from '../../lib/pronunciation';
import { grammarPath } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import { ClassNoteBox } from '../grammar/GrammarTopicPage';
import SentenceBreakdown from '../grammar/SentenceBreakdown';
import KoreanText from './KoreanText';
import type { VerbData } from '../../lib/exercises/types';
import { conjugate } from '../../lib/verbs';
import { stepSk, verbSk } from '../../strings/verbs';

const f = sk.exercises.feedback;

/** Explanation of one answer: why (trap or rule), pronunciation with rule chips, audio, links. */
export default function Feedback({ q, result, scope }: { q: Question; result: AnswerResult; scope: Set<number> }) {
  // "Čo sa zmení?" has two correct sentences
  const sentences = q.type === 'p-contrast' ? q.item.pair : [correctSentence(q)];
  const trap = !result.correct && result.trap ? TRAPS[result.trap] : undefined;
  const topic = grammarTopic(trap && q.item.particle ? trap.topicId : q.item.topicId);
  const note = classNote(trap?.noteId ?? q.item.noteId ?? '');

  return (
    <section
      aria-live="polite"
      className={cn(
        'mt-4 animate-fadein rounded-2xl border p-4',
        result.correct ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10' : 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10',
      )}
    >
      <div className={cn('mb-3 flex items-center gap-2 font-bold', result.correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>
        {result.correct ? <CheckIcon /> : <XIcon />}
        {result.correct ? f.correct : f.wrong}
      </div>

      <div className="label mb-1">{f.correctSentence}</div>
      <div className="space-y-4">
        {sentences.map((sentence, i) => {
          const text = render(sentence.segs, sentence.end);
          const p = pronounce(text);
          return (
            <div key={i} className="flex items-start gap-3">
              <PlayButton text={text} size="sm" />
              <div className="min-w-0 flex-1">
                <KoreanText segs={sentence.segs} end={sentence.end} scope={scope} className="block text-lg font-semibold" />
                <PronunciationText pronunciation={p.pronunciation} alt={p.alt} className="block break-words" />
                {'sk' in sentence && <div className="text-sm text-slate-600 dark:text-slate-400">{sentence.sk as string}</div>}
                <RuleChips rules={p.rules.filter((r) => r !== 'voicing')} className="mt-1.5" />
                {q.item.particle && <SentenceBreakdown segs={sentence.segs} className="mt-3" />}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4">
        <div className="label mb-1">{f.why}</div>
        {trap && (
          <p className="ko mb-1.5 text-sm leading-relaxed">
            <span className="font-semibold">
              {f.trap}: {trap.title}.
            </span>{' '}
            {trap.explain}
            {result.note && <> {result.note}</>}
          </p>
        )}
        {result.correct && result.note && <p className="ko mb-1.5 text-sm leading-relaxed">{result.note}</p>}
        <p className="ko text-sm leading-relaxed text-slate-700 dark:text-slate-300">{q.item.why}</p>
      </div>

      {q.item.verb && <VerbSteps verb={q.item.verb} />}

      {note && (
        <div className="mt-3">
          <ClassNoteBox note={note} compact />
        </div>
      )}

      {topic && (
        <p className="mt-3 text-sm">
          {f.topic}{' '}
          <Link to={grammarPath(topic.id)} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            {topic.title}
          </Link>
        </p>
      )}
    </section>
  );
}

/** The conjugation step by step (먹다 → kmeň 먹 → ㅓ → 어요 → 먹어요), from the engine. */
function VerbSteps({ verb }: { verb: VerbData }) {
  const c = conjugate(verb.dictionary, verb.form);
  return (
    <div className="mt-3">
      <div className="label mb-1">{verbSk.exercise.steps}</div>
      <ol className="ko list-decimal space-y-0.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
        {c.steps.map((s, i) => (
          <li key={i}>{stepSk(s)}</li>
        ))}
      </ol>
      {c.unusual.length > 0 && (
        <p className="mt-1 text-xs text-slate-500">
          <span className="ko">{c.unusual.join(', ')}</span> – {verbSk.unusual(c.result)}
        </p>
      )}
    </div>
  );
}
