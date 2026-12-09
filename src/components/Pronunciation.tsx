import { Link } from 'react-router-dom';
import { ruleSection } from '../data/pronunciation-rules';
import type { PronunciationResult, RuleId } from '../lib/pronunciation';
import { rulePath } from '../lib/routes';
import { cn } from '../lib/utils';
import { sk } from '../strings/sk';

/** "[ hak-sseŋ ]" plus the colloquial form when it differs. */
export function PronunciationText({ pronunciation, alt, className }: { pronunciation: string; alt?: string; className?: string }) {
  return (
    <span className={cn('text-sm', className)}>
      <span className="font-medium text-indigo-600 dark:text-indigo-400">[ {pronunciation} ]</span>
      {alt && (
        <span className="ml-1.5 text-slate-500">
          {sk.common.colloquial} <span className="font-medium">[ {alt} ]</span>
        </span>
      )}
    </span>
  );
}

/** Small chips for pronunciation rules, linking to the rule in the Rules tab. Voicing is shown muted (it is everywhere). */
export function RuleChips({ rules, className }: { rules: readonly RuleId[]; className?: string }) {
  if (!rules.length) return null;
  return (
    <span className={cn('flex flex-wrap gap-x-1.5', className)}>
      {rules.map((r) => {
        const s = ruleSection(r);
        if (!s) return null;
        return (
          // the link is 44 px tall, the chip inside stays small
          <Link key={r} to={rulePath(s.id)} title={s.name} className="group inline-flex min-h-[44px] items-center">
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-medium transition',
                r === 'voicing'
                  ? 'bg-slate-100 text-slate-500 group-hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-slate-700'
                  : 'bg-violet-50 text-violet-700 group-hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:group-hover:bg-violet-500/25',
              )}
            >
              {s.chip}
            </span>
          </Link>
        );
      })}
    </span>
  );
}

/**
 * Step-by-step derivation when more than one change happens:
 * "옷장 → [옫장] (koncová ㅅ = t) → [옫짱] (po t je ㅈ napäté)".
 */
export function Derivation({ text, result, className }: { text: string; result: Pick<PronunciationResult, 'steps'>; className?: string }) {
  if (result.steps.length < 2) return null;
  return (
    <p className={cn('text-sm text-slate-600 dark:text-slate-400', className)}>
      <span className="sr-only">{sk.rules.derivation}: </span>
      <span className="ko font-medium text-slate-800 dark:text-slate-200">{text}</span>
      {result.steps.map((st, i) => (
        <span key={i}>
          {' '}
          → <span className="ko font-medium text-indigo-700 dark:text-indigo-300">[{st.hangul}]</span> <span>({st.note})</span>
        </span>
      ))}
    </p>
  );
}
