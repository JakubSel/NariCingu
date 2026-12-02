import type { Seg } from '../../lib/exercises/types';
import { render } from '../../lib/exercises/segments';
import { breakdown, type ChunkRole } from '../../lib/grammar/breakdown';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';

/** Colour + underline style per role; the text label below carries the meaning on its own. */
export const ROLE_STYLE: Record<ChunkRole, string> = {
  topic: 'border-solid border-indigo-500 text-indigo-700 dark:text-indigo-300',
  subject: 'border-double border-emerald-500 text-emerald-700 dark:text-emerald-300',
  object: 'border-dashed border-rose-500 text-rose-700 dark:text-rose-300',
  place: 'border-dotted border-amber-500 text-amber-700 dark:text-amber-300',
  verb: 'border-solid border-slate-500 text-slate-700 dark:text-slate-300',
  complement: 'border-dotted border-violet-500 text-violet-700 dark:text-violet-300',
  other: 'border-transparent text-slate-500 dark:text-slate-400',
};

/** "Rozober vetu": the sentence split into phrases, each with its role written underneath. */
export default function SentenceBreakdown({ segs, className }: { segs: readonly Seg[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-x-3 gap-y-2', className)} aria-label={sk.grammar.breakdown.title}>
      {breakdown(segs).map((c, i) => (
        <li key={i} className={cn('flex flex-col items-center', ROLE_STYLE[c.role])}>
          <span className={cn('ko border-b-4 px-1 pb-0.5 text-base font-semibold', ROLE_STYLE[c.role])}>{render(c.segs)}</span>
          <span className="mt-0.5 text-xs font-medium">{sk.grammar.breakdown.roles[c.role]}</span>
        </li>
      ))}
    </ul>
  );
}
