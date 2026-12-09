// Which words of a sentence the learner knows: course words, taught words and endings, taught fixed
// phrases, names and personal data. Used by the popovers (KoreanText), the "Nové slovíčka" list of a
// scene and the vocabulary test of the scene and picture data.

import { TAUGHT_ENDINGS, TAUGHT_PHRASES, TAUGHT_WORDS } from '../../data/taught.ts';
import vocabulary from '../../data/vocabulary.json';
import { NAME_SETS } from '../../data/exercises/names.ts';
import { conjugate } from '../verbs/conjugate.ts';
import { COURSE, lexByForm, lexByRef, taughtAt, type Lex } from './context.ts';
import { isTopicTaught, type Level } from '../level.ts';
import { currentLevel } from '../settings.ts';
import type { Seg } from './types.ts';

/** Indexes of segments that belong to a taught fixed phrase (이름이 뭐예요, …에 살아요, …에서 왔어요). */
export function taughtPhraseSegs(segs: readonly Seg[]): Set<number> {
  const out = new Set<number>();
  const texts = segs.map((s) => s.t);
  for (const { pattern } of TAUGHT_PHRASES)
    for (let i = 0; i + pattern.length <= texts.length; i++)
      if (pattern.every((p, k) => (p === '*' ? !!texts[i + k] && !segs[i + k].join : texts[i + k] === p)))
        pattern.forEach((p, k) => p !== '*' && out.add(i + k));
  return out;
}

const TAUGHT = new Map(TAUGHT_WORDS.flatMap((w) => [[w.korean, w] as const, ...(w.forms ?? []).map((f) => [f, w] as const)]));
const ENDINGS = new Set(TAUGHT_ENDINGS);
const NAMES = new Set(Object.values(NAME_SETS).flatMap((set) => set.map((p) => p.name)));

/** Course verb forms: polite and formal present of every course verb head (마셔요 → 커피를 마시다). */
const COURSE_VERB_FORMS = (() => {
  const map = new Map<string, Lex>();
  for (const l of COURSE)
    if (l.head)
      for (const form of ['polite', 'formal', 'formalQuestion'] as const) {
        const r = conjugate(l.head, form).result;
        if (!map.has(r)) map.set(r, l);
      }
  return map;
})();

/** Nouns of course verbs written as noun + 하다 (운동하다 → 운동 안 해요). */
const HADA_NOUNS = new Set(COURSE.filter((l) => l.head?.endsWith('하다') && l.head.length > 2).map((l) => l.head!.slice(0, -2)));

/** Course verb phrases "noun + 을/를 + verb" (숙제를 하다): the noun is known inside the phrase. */
const OBJECT_PHRASES = (vocabulary.entries as { korean: string; head?: string }[]).flatMap((e) => {
  const m = /^(\S+?)(을|를) (\S+다)$/.exec(e.korean);
  return m ? [{ noun: m[1], head: m[3] }] : [];
});

/** Other words of course verb phrases (잘 지내다 → 잘): known before a form of the verb. */
const PHRASE_WORDS = (vocabulary.entries as { korean: string }[]).flatMap((e) => {
  const m = /^(\S+) (\S+다)$/.exec(e.korean);
  return m && !/(을|를)$/.test(m[1]) ? [{ word: m[1], head: m[2] }] : [];
});

export type TokenKind = 'course' | 'taught' | 'ending' | 'phrase' | 'name' | 'personal' | 'new' | 'unknown';

export interface Token {
  at: number;
  seg: Seg;
  kind: TokenKind;
  /** The word behind the token (course or extra word) – for popovers and the new-word list. */
  lex?: Lex;
}

/** The verb form at `at` belongs to `head` (polite / formal present). */
const isFormOf = (text: string, head: string) => (['polite', 'formal', 'formalQuestion'] as const).some((f) => conjugate(head, f).result === text);

/**
 * Classifies every non-empty segment. `unknown` = not a course word, taught word or ending, name,
 * personal slot, nor a glossed new word – the vocabulary test fails on it.
 */
export function classifySegs(segs: readonly Seg[], extraNames: readonly string[] = [], level: Level = currentLevel()): Token[] {
  const inPhrase = taughtPhraseSegs(segs);
  const names = new Set([...NAMES, ...extraNames]);
  const out: Token[] = [];
  segs.forEach((seg, at) => {
    // punctuation written with a word (네, / 음…) does not change the word
    const t = seg.t.replace(/[,.!?…~]+$/u, '');
    if (!t) return;
    const lex = (seg.ref ? lexByRef(seg.ref) : undefined) ?? lexByForm(t);
    const push = (kind: TokenKind, l?: Lex) => out.push({ at, seg, kind, ...(l ? { lex: l } : {}) });
    if (seg.tag === 'personal') return push('personal');
    if (seg.tag === 'name' || names.has(t)) return push('name');
    if (seg.join && ENDINGS.has(t)) return push('ending');
    if (inPhrase.has(at)) return push('phrase', lex);
    if (lex && !lex.extra) return push(lex.phrase ? 'phrase' : 'course', lex);
    // words taught on a grammar page are known once their topic is taught („Prebraté po lekciu“)
    if (lex?.taught ? taughtAt(lex, level) : TAUGHT.has(t) && isTopicTaught(TAUGHT.get(t)!.topicId, level)) return push('taught', lex);
    const verb = COURSE_VERB_FORMS.get(t);
    if (verb) return push('course', verb);
    if (HADA_NOUNS.has(t) && /^(안|해요|합니다|합니까)$/.test(segs[at + 1]?.t ?? '')) return push('course');
    // noun of a course verb phrase: 숙제를 해요, 책을 안 읽어요
    const phrase = OBJECT_PHRASES.find(
      (p) => p.noun === t && /^(을|를)$/.test(segs[at + 1]?.t ?? '') && segs.slice(at + 2, at + 5).some((s) => isFormOf(s.t, p.head)),
    );
    if (phrase) return push('course');
    if (PHRASE_WORDS.some((p) => p.word === t && segs.slice(at + 1, at + 3).some((s) => isFormOf(s.t.replace(/[,.!?…~]+$/u, ''), p.head)))) return push('course');
    if (lex) return push('new', lex);
    push('unknown');
  });
  return out;
}

/** New words of the segments (glossed extra words), in order, without duplicates. */
export function newWords(segs: readonly Seg[], extraNames: readonly string[] = []): Lex[] {
  const seen = new Set<string>();
  return classifySegs(segs, extraNames)
    .filter((t) => t.kind === 'new' && t.lex && !seen.has(t.lex.korean) && seen.add(t.lex.korean))
    .map((t) => t.lex!);
}
