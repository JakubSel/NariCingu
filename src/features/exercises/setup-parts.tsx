import type { ReactNode } from 'react';
import type { ExerciseType, ParticleType, PictureType, VerbType } from '../../lib/exercises/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';

const e = sk.exercises;

export function Chip({ on, onClick, children, className, disabled }: { on: boolean; onClick: () => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'min-h-[44px] rounded-xl border-2 px-3 py-2 text-sm font-semibold transition',
        disabled ? 'cursor-not-allowed border-dashed border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-500' : on ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function TypeList<T extends ExerciseType | ParticleType | VerbType | PictureType>({ title, hint, all, selected, onToggle }: { title: string; hint?: string; all: readonly T[]; selected: T[]; onToggle: (t: T) => void }) {
  return (
    <div>
      <h3 className="label">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {all.map((t) => (
          <label key={t} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <input type="checkbox" checked={selected.includes(t)} onChange={() => onToggle(t)} className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{e.types[t].title}</span>
              <span className="block text-xs text-slate-500">{e.types[t].hint}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

