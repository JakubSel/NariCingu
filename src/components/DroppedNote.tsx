import { fullForm } from '../lib/grammar/dropped';
import { render } from '../lib/exercises/segments';
import type { End, Seg } from '../lib/exercises/types';
import { useLevel } from '../lib/settings';
import { cn } from '../lib/utils';
import { sk } from '../strings/sk';

/** Plain text of a sentence's full form when it drops a particle (책 있어요 → 책이 있어요), else null. */
export function droppedText(segs: readonly Seg[], end: End = '', level?: Parameters<typeof fullForm>[1]): string | null {
  const full = fullForm(segs, level);
  return full ? sk.dropped.note(render(full, end)) : null;
}

/** „Hovorovo bez častice – plná veta: …“ under an example or an expected answer. */
export default function DroppedNote({ segs, end = '', className }: { segs: readonly Seg[]; end?: End; className?: string }) {
  const level = useLevel();
  const text = droppedText(segs, end, level);
  if (!text) return null;
  return <p className={cn('ko text-xs text-slate-500 dark:text-slate-400', className)}>{text}</p>;
}
