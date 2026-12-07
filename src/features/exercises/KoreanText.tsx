import type { ReactNode } from 'react';
import { isOutOfScope, lexByRef, type WordScope } from '../../lib/exercises/context';
import type { End, Seg } from '../../lib/exercises/types';
import { cn } from '../../lib/utils';
import WordPopover from './WordPopover';

/**
 * A Korean sentence made of segments. Words outside the vocabulary scope get a popover.
 * `gapAt` replaces one segment with `gap` (e.g. the blank in "Doplň").
 */
export default function KoreanText({
  segs,
  end = '',
  scope,
  gapAt,
  gap,
  className,
}: {
  segs: readonly Seg[];
  end?: End;
  scope: WordScope;
  gapAt?: number;
  gap?: ReactNode;
  className?: string;
}) {
  const parts: ReactNode[] = [];
  segs.forEach((s, i) => {
    if (!s.t && i !== gapAt) return;
    if (i > 0 && !s.join && parts.length) parts.push(' ');
    if (i === gapAt) {
      parts.push(<span key={i}>{gap}</span>);
      return;
    }
    const lex = s.ref && isOutOfScope(s.ref, scope) ? lexByRef(s.ref) : undefined;
    parts.push(lex ? <WordPopover key={i} text={s.t} lex={lex} /> : <span key={i}>{s.t}</span>);
  });
  return (
    <span className={cn('ko', className)}>
      {parts}
      {end}
    </span>
  );
}
