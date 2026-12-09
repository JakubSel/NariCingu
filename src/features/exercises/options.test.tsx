// An unknown word inside an option keeps its popover without putting a button inside the option button.

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LEXICON } from '../../lib/exercises/context';
import { w } from '../../lib/exercises/segments';
import KoreanText from './KoreanText';
import { Options } from './Options';

describe('word popovers in options', () => {
  const extra = LEXICON.find((l) => l.extra)!;
  const segs = [w(extra.korean, extra.ref), w('있어요')];

  it('is a focusable span inside an option button, a button elsewhere', () => {
    const inOption = renderToStaticMarkup(<Options options={[{ segs, end: '.' as const, correct: true }]} answered={false} onChoose={() => {}} label={(c) => <KoreanText segs={c.segs} end={c.end} scope={new Set()} />} />);
    expect(inOption.match(/<button/g)).toHaveLength(1);
    expect(inOption).toContain('role="button"');
    expect(inOption).toContain('tabindex="0"');
    const alone = renderToStaticMarkup(<KoreanText segs={segs} end="." scope={new Set()} />);
    expect(alone.match(/<button/g)).toHaveLength(1);
    expect(alone).not.toContain('role="button"');
  });
});
