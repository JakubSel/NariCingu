import { useRef, useState } from 'react';
import { withGiven } from '../../lib/report';
import type { WordScope } from '../../lib/exercises/context';
import { builtText, checkSyllables, SPACE } from '../../lib/exercises/syllables';
import type { AnswerResult, Seg, SyllableTask, Tile } from '../../lib/exercises/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import KoreanText from './KoreanText';
import Picture, { hasPicture } from './Picture';

const e = sk.exercises;
const y = e.syllables;

/** Sentence with the part to build replaced by a gap (steps 2 and 3). */
function Frame({ task, built, scope }: { task: SyllableTask; built: string; scope: WordScope }) {
  const f = task.frame!;
  const segs: Seg[] = [...f.segs.slice(0, f.from), { t: '·' }, ...f.segs.slice(f.to)];
  const gap = (
    <span className={cn('mx-0.5 inline-block min-w-[3em] border-b-2 text-center', built ? 'border-indigo-500 text-indigo-700 dark:text-indigo-300' : 'border-slate-400 text-transparent')}>
      {built || e.gap}
    </span>
  );
  return <KoreanText segs={segs} end={f.end} scope={scope} gapAt={f.from} gap={gap} className="block text-2xl font-semibold" />;
}

const tileClass = 'ko inline-flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center rounded-lg px-3 py-2 text-lg font-semibold';

/** "Skladaj zo slabík": tap tiles into the answer line, tap a placed tile to take it back. */
export default function SyllableQuestion({ task, sk: meaning, scope, result, onAnswer }: { task: SyllableTask; sk: string; scope: WordScope; result?: AnswerResult; onAnswer: (r: AnswerResult) => void }) {
  const [picked, setPicked] = useState<Tile[]>([]);
  const spaces = useRef(0);
  const answered = !!result;
  const bank = task.tiles.filter((t) => !picked.includes(t));
  const built = builtText(task, picked);

  return (
    <div>
      <p className="label mb-1">{y.levels[task.level]}</p>
      {task.level === 1 ? (
        <div className="flex items-center gap-3">
          {task.picture && hasPicture(task.picture) && <Picture word={task.picture} alt={task.sk} className="h-14 w-14 shrink-0" />}
          <p className="text-2xl font-semibold">{task.sk}</p>
        </div>
      ) : (
        <p className="text-xl font-semibold">{meaning}</p>
      )}
      {task.frame && (
        <div className="mt-3">
          <Frame task={task} built={built} scope={scope} />
        </div>
      )}
      <p className="mt-2 text-sm text-slate-500">{y.hints[task.level]}</p>

      <div
        className={cn(
          'mt-4 flex min-h-[3.75rem] flex-wrap items-center gap-1.5 rounded-xl border-2 border-dashed p-2',
          !answered && 'border-slate-300 dark:border-slate-700',
          answered && (result.correct ? 'border-emerald-500' : 'border-rose-500'),
        )}
        aria-label={built}
      >
        {picked.length === 0 && <span className="px-2 text-sm text-slate-400">{e.tapTiles}</span>}
        {picked.map((t) =>
          t.seg.t === SPACE ? (
            <button
              key={t.key}
              type="button"
              disabled={answered}
              onClick={() => setPicked((p) => p.filter((x) => x !== t))}
              aria-label={y.space}
              className="inline-flex min-h-[2.75rem] w-6 items-end justify-center rounded-md border border-dashed border-indigo-400 pb-1 text-xs text-indigo-500"
            >
              ␣
            </button>
          ) : (
            <button
              key={t.key}
              type="button"
              disabled={answered}
              onClick={() => setPicked((p) => p.filter((x) => x !== t))}
              className={cn(tileClass, 'bg-indigo-600 text-white disabled:opacity-90')}
            >
              {t.seg.t}
            </button>
          ),
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {bank.map((t) => (
          <button
            key={t.key}
            type="button"
            disabled={answered}
            onClick={() => setPicked((p) => (p.includes(t) ? p : [...p, t]))}
            className={cn(tileClass, 'border-2 border-slate-200 bg-white hover:border-indigo-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900')}
          >
            {t.seg.t}
          </button>
        ))}
        {task.spaces && !answered && (
          <button
            type="button"
            onClick={() => {
              const key = `sp${spaces.current++}`;
              setPicked((p) => [...p, { key, seg: { t: SPACE } }]);
            }}
            className={cn(tileClass, 'border-2 border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-600')}
          >
            ␣ {y.space}
          </button>
        )}
      </div>
      {!answered && (
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-primary flex-1" disabled={!picked.some((t) => t.seg.t !== SPACE)} onClick={() => onAnswer(withGiven(checkSyllables(task, picked), picked.map((t) => t.seg.t).join('')))}>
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
