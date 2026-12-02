// Sentences that are grammatical although they use another particle than the expected one.
// 은/는 may replace 이/가 or 을/를 (contrast), and 이/가 may replace 은/는 ("exactly this one").
// Such answers are accepted and the feedback explains the nuance.

import { particleRole } from '../grammar/breakdown.ts';
import { particle, QUESTION_WORDS } from '../grammar/forms.ts';
import { normalize, render } from './segments.ts';
import type { Seg, Sentence } from './types.ts';

const NOTES: Record<string, string> = {
  'subject>topic': 'Aj táto veta je gramaticky správna. 은/는 však pridáva protiklad („toto áno/nie – iné inak“); neutrálne je 이/가.',
  'object>topic': 'Aj táto veta je gramaticky správna. 은/는 však pridáva protiklad („toto áno – iné nie“); neutrálne je 을/를.',
  'topic>subject': 'Aj táto veta je gramaticky správna. 이/가 však ukazuje presne na toho, kto alebo čo („práve tento“); ako téma stojí 은/는.',
};

const isQuestionWord = (s: Seg | undefined) => !!s && QUESTION_WORDS.includes(s.t);

/** Note for a grammatical sentence that differs from an accepted one only in nuance; undefined when it is wrong. */
export function nuanceNote(sentence: Sentence, segs: readonly Seg[]): string | undefined {
  for (const v of [sentence.segs, ...(sentence.variants ?? [])]) {
    if (v.length !== segs.length) continue;
    const notes = new Set<string>();
    const ok = v.every((s, i) => {
      if (!!s.join !== !!segs[i].join) return false;
      if (normalize(render([{ t: s.t }])) === normalize(render([{ t: segs[i].t }]))) return true;
      const from = particleRole(s);
      const to = particleRole(segs[i]);
      const word = segs[i - 1];
      const note = NOTES[`${from}>${to}`];
      if (!s.join || !word || !note || isQuestionWord(word)) return false;
      if (particle(word.t, to as 'topic' | 'subject') !== segs[i].t) return false;
      notes.add(note);
      return true;
    });
    if (ok && notes.size) return [...notes].join(' ');
  }
  return undefined;
}
