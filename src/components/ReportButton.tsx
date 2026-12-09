import { useEffect, useRef, useState } from 'react';
import { copyText, reportText, type Report } from '../lib/report';
import { cn } from '../lib/utils';
import { sk } from '../strings/sk';
import { FlagIcon } from './Icons';

const r = sk.report;

/**
 * „Nahlásiť problém“: copies a compact JSON description of the question (item id, seed, settings, options shown,
 * the answer given) to the clipboard. Without clipboard access the text is shown selected, to copy by hand.
 */
export default function ReportButton({ build, className }: { build: () => Report; className?: string }) {
  const [state, setState] = useState<{ text: string; copied: boolean } | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state && !state.copied) area.current?.select();
  }, [state]);

  const click = async () => {
    const text = reportText(build());
    setState({ text, copied: await copyText(text) });
  };

  const box = (
    <textarea
      ref={area}
      readOnly
      value={state?.text ?? ''}
      aria-label={r.label}
      rows={4}
      onFocus={(e) => e.currentTarget.select()}
      className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
    />
  );

  return (
    <div className={cn('mt-3', className)}>
      <button
        type="button"
        onClick={click}
        className="-ml-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <FlagIcon width={14} height={14} />
        {r.button}
      </button>
      {state && (
        <div role="status" className="text-xs text-slate-600 dark:text-slate-300">
          {state.copied ? (
            <>
              <p className="text-emerald-700 dark:text-emerald-300">{r.copied}</p>
              <details className="mt-1">
                <summary className="inline-flex min-h-[44px] cursor-pointer items-center">{r.show}</summary>
                {box}
              </details>
            </>
          ) : (
            <>
              <p>{r.manual}</p>
              {box}
            </>
          )}
        </div>
      )}
    </div>
  );
}
