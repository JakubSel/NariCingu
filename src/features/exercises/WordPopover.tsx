import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import PlayButton from '../../components/PlayButton';
import { Derivation, PronunciationText } from '../../components/Pronunciation';
import type { Lex } from '../../lib/exercises/context';
import { pronounce } from '../../lib/pronunciation';
import { sk } from '../../strings/sk';

const WIDTH = 240;

/**
 * True inside an option button: the word is then a focusable span (a button may not contain a button) and the
 * popover opens without choosing the option.
 */
export const InsideButton = createContext(false);

/**
 * A word outside the chosen vocabulary: dotted underline, tap / Enter opens a small popover
 * with meaning, pronunciation and audio. Closes on Esc, outside tap, scroll or the close button.
 */
export default function WordPopover({ text, lex }: { text: string; lex: Lex }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLElement>(null);
  const nested = useContext(InsideButton);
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
  const toggle = (e: { stopPropagation: () => void; preventDefault: () => void }) => {
    // never choose the option the word is in
    e.stopPropagation();
    e.preventDefault();
    setOpen((o) => !o);
  };
  const trigger = {
    'aria-expanded': open,
    'aria-controls': open ? id : undefined,
    onClick: toggle,
    // the vertical padding makes a 44 px tall target without moving the line (inline padding takes no room)
    className: 'cursor-help rounded py-2 underline decoration-slate-400 decoration-dotted decoration-2 underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
  };
  return (
    <>
      {nested ? (
        <span
          ref={btn}
          role="button"
          tabIndex={0}
          {...trigger}
          onKeyDown={(e: ReactKeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') toggle(e);
          }}
        >
          {text}
        </span>
      ) : (
        <button ref={btn as React.RefObject<HTMLButtonElement>} type="button" {...trigger}>
          {text}
        </button>
      )}
      {open &&
        pos &&
        createPortal(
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
        </div>,
          document.body,
        )}
    </>
  );
}
