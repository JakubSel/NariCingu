import { useState, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { InsideButton } from './WordPopover';

export const optionClass = (state: 'idle' | 'correct' | 'wrong' | 'dim') =>
  cn(
    'w-full rounded-xl border-2 px-4 py-3 text-left transition active:scale-[0.99] disabled:cursor-default',
    state === 'idle' && 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900',
    state === 'correct' && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15',
    state === 'wrong' && 'border-rose-500 bg-rose-50 dark:bg-rose-500/15',
    state === 'dim' && 'border-slate-200 bg-white opacity-60 dark:border-slate-700 dark:bg-slate-900',
  );

/** Multiple-choice options; after answering the correct one is green and a wrong pick red. */
export function Options<C extends { correct: boolean }>({ options, answered, onChoose, label, grid }: { options: C[]; answered: boolean; onChoose: (c: C) => void; label: (c: C) => ReactNode; grid?: boolean }) {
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
            <InsideButton.Provider value={true}>{label(o)}</InsideButton.Provider>
          </button>
        );
      })}
    </div>
  );
}
