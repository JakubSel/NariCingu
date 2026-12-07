import { useState } from 'react';
import type { AnswerResult, Tile } from '../../lib/exercises/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';

const e = sk.exercises;

/** "Poskladaj": tap tiles into the answer row, tap a picked tile to put it back, then check. */
export default function TileBuilder({ tiles, answered, onCheck, onChange }: { tiles: Tile[]; answered?: AnswerResult; onCheck: (picked: Tile[]) => void; onChange?: (picked: Tile[]) => void }) {
  const [picked, setPickedState] = useState<Tile[]>([]);
  const setPicked = (next: Tile[]) => {
    setPickedState(next);
    onChange?.(next);
  };
  const done = !!answered;
  const bank = tiles.filter((t) => !picked.includes(t));
  return (
    <div>
      <div
        className={cn(
          'mt-4 flex min-h-[3.75rem] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed p-2',
          !done && 'border-slate-300 dark:border-slate-700',
          done && (answered.correct ? 'border-emerald-500' : 'border-rose-500'),
        )}
      >
        {picked.length === 0 && <span className="px-2 text-sm text-slate-400">{e.tapTiles}</span>}
        {picked.map((t) => (
          <button key={t.key} type="button" disabled={done} onClick={() => setPicked(picked.filter((x) => x !== t))} className="ko min-h-[44px] rounded-lg bg-indigo-600 px-3 py-2 text-lg font-semibold text-white disabled:opacity-90">
            {t.seg.t}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {bank.map((t) => (
          <button
            key={t.key}
            type="button"
            disabled={done}
            onClick={() => setPicked([...picked, t])}
            className="ko min-h-[44px] rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-lg font-semibold hover:border-indigo-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
          >
            {t.seg.t}
          </button>
        ))}
      </div>
      {!done && (
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-primary flex-1" disabled={!picked.length} onClick={() => onCheck(picked)}>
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
