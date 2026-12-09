import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import PlayButton from '../../components/PlayButton';
import { Derivation, PronunciationText } from '../../components/Pronunciation';
import type { Lex } from '../../lib/exercises/context';
import { pronounce } from '../../lib/pronunciation';
import { sk } from '../../strings/sk';

const WIDTH = 240;

/**
 * A word outside the chosen vocabulary: dotted underline, tap / Enter opens a small popover
 * with meaning, pronunciation and audio. Closes on Esc, outside tap, scroll or the close button.
 */
export default function WordPopover({ text, lex }: { text: string; lex: Lex }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left + r.width / 2 - WIDTH / 2), window.innerWidth - WIDTH - 8);
    setPos({ top: r.bottom + 6, left: Math.max(8, left) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!pop.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const p = pronounce(lex.korean);
  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="cursor-help rounded underline decoration-slate-400 decoration-dotted decoration-2 underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        {text}
      </button>
      {open && pos && (
        <div
          ref={pop}
          id={id}
          role="dialog"
          aria-label={lex.korean}
          style={{ top: pos.top, left: pos.left, width: WIDTH }}
          className="fixed z-50 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="ko text-lg font-bold">{lex.korean}</div>
              <PronunciationText pronunciation={p.pronunciation} alt={p.alt} className="block" />
              <Derivation text={lex.korean} result={p} className="mt-0.5 font-sans text-xs font-normal" />
              <div className="mt-1 font-sans text-base font-normal text-slate-700 dark:text-slate-300">{lex.meaning}</div>
              <div className="mt-1 font-sans text-xs font-normal text-slate-500">{sk.exercises.word.unknown}</div>
            </div>
            <PlayButton text={lex.korean} size="sm" />
          </div>
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost mt-2 w-full px-2 py-1.5 text-xs">
            {sk.exercises.word.close}
          </button>
        </div>
      )}
    </>
  );
}
