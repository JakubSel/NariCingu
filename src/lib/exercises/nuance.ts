// Sentences that are grammatical although they use another particle than the expected one.
// 은/는 may replace 이/가 or 을/를 (contrast), and 이/가 may replace 은/는 ("exactly this one").
// Such answers are accepted and the feedback explains the nuance – unless the item shows a context
// that decides the particle (a Korean question like 누가 …? or a situation).

import { NAME_SETS } from '../../data/exercises/names.ts';
import { particleRole } from '../grammar/breakdown.ts';
import { particle, QUESTION_WORDS } from '../grammar/forms.ts';
import { lexByKorean, lexByRef, wordCategory } from './context.ts';
import { normalize, render } from './segments.ts';
import type { Seg, Sentence, SentenceItem } from './types.ts';

type Role = 'topic' | 'subject' | 'object';

const NOTES: Record<string, string> = {
  'subject>topic': 'Aj táto veta je gramaticky správna. 은/는 však pridáva protiklad („toto áno/nie – iné inak“); neutrálne je 이/가.',
  'object>topic': 'Aj táto veta je gramaticky správna. 은/는 však pridáva protiklad („toto áno – iné nie“); neutrálne je 을/를.',
};

/** Words that contain their particle: written form → base word and role. */
const MERGED: Record<string, [string, Role]> = { 제가: ['저', 'subject'], 저는: ['저', 'topic'], 저를: ['저', 'object'], 내가: ['나', 'subject'], 나는: ['나', 'topic'], 누가: ['누구', 'subject'] };
for (const d of ['이', '그', '저']) {
  Object.assign(MERGED, {
    [`${d}게`]: [`${d}거`, 'subject'],
    [`${d}것이`]: [`${d}거`, 'subject'],
    [`${d}건`]: [`${d}거`, 'topic'],
    [`${d}거는`]: [`${d}거`, 'topic'],
    [`${d}것은`]: [`${d}거`, 'topic'],
    [`${d}걸`]: [`${d}거`, 'object'],
    [`${d}거를`]: [`${d}거`, 'object'],
    [`${d}것을`]: [`${d}거`, 'object'],
  });
}
/** The usual topic form of a merged word (제가 → 저는, 이게 → 이건). */
const MERGED_TOPIC: Record<string, string> = { 저: '저는', 나: '나는', 이거: '이건', 그거: '그건', 저거: '저건' };

/** One unit of a sentence for comparison: a word, or a particle with the word it belongs to. */
interface Unit {
  t: string;
  join: boolean;
  role?: Role;
  /** Particle units: the word the particle is attached to. */
  base?: string;
  /** Part of a merged word (제가): its form is right by construction. */
  merged?: string;
}

const bare = (t: string) => normalize(render([{ t }]));

function units(segs: readonly Seg[]): Unit[] {
  const out: Unit[] = [];
  segs.forEach((s, i) => {
    const merged = !s.join ? MERGED[bare(s.t)] : undefined;
    if (merged) {
      out.push({ t: merged[0], join: false }, { t: '', join: true, role: merged[1], base: merged[0], merged: bare(s.t) });
      return;
    }
    const role = s.join ? particleRole(s) : undefined;
    const isRole = role === 'topic' || role === 'subject' || role === 'object';
    out.push({ t: s.t, join: !!s.join, ...(isRole && segs[i - 1] ? { role, base: segs[i - 1].t } : {}) });
  });
  return out;
}

/** A particle that only changes the nuance: same word, 은/는 ↔ 이/가 or 을/를 → 은/는. */
export interface NuanceSwap {
  /** The word the particle belongs to (켈리, 저). */
  base: string;
  from: Role;
  to: Role;
  /** The written form used (가, or the merged word 제가). */
  shown: string;
}

const ALLOWED = new Set(['subject>topic', 'object>topic', 'topic>subject']);

/** The nuance swaps that turn an accepted form of `sentence` into `segs`; undefined when `segs` differs in anything else. */
export function nuanceSwaps(sentence: Sentence, segs: readonly Seg[]): NuanceSwap[] | undefined {
  const target = units(segs);
  for (const v of [sentence.segs, ...(sentence.variants ?? [])]) {
    const ref = units(v);
    if (ref.length !== target.length) continue;
    const swaps: NuanceSwap[] = [];
    const ok = ref.every((a, i) => {
      const b = target[i];
      if (a.join !== b.join) return false;
      if (bare(a.t) === bare(b.t) && a.merged === b.merged) return true;
      if (!a.role || !b.role || a.base === undefined || a.base !== b.base) return false;
      if (QUESTION_WORDS.includes(a.base) || !ALLOWED.has(`${a.role}>${b.role}`)) return false;
      // the new particle must have the right form for the word (이 / 가 by 받침)
      if (!b.merged && particle(b.base!, b.role) !== bare(b.t)) return false;
      swaps.push({ base: a.base, from: a.role, to: b.role, shown: b.merged ?? bare(b.t) });
      return true;
    });
    if (ok && swaps.length) return swaps;
  }
  return undefined;
}

const PEOPLE = new Set(Object.values(NAME_SETS).flatMap((ps) => ps.map((p) => p.name)));

function isPerson(word: string, ref?: string): boolean {
  const w = word.replace(/ 씨$/, '');
  if (PEOPLE.has(w) || w === '저' || w === '나') return true;
  const lex = (ref && lexByRef(ref)) || lexByKorean(w);
  return !!lex && wordCategory(lex) === 'people';
}

function noteFor(s: NuanceSwap, ref?: string): string {
  if (s.from !== 'topic') return NOTES[`${s.from}>${s.to}`];
  const question = isPerson(s.base, ref) ? '누가' : '뭐가';
  const usual = MERGED_TOPIC[s.base] ?? s.base + particle(s.base, 'topic');
  return `Gramaticky správne, ale ${s.shown} zdôrazňuje ${s.base} – ako odpoveď na ${question}…? Bežné konštatovanie je ${usual}.`;
}

/** Note for a grammatical sentence that differs from an accepted one only in nuance; undefined when it is wrong. */
export function nuanceNote(sentence: Sentence, segs: readonly Seg[]): string | undefined {
  const swaps = nuanceSwaps(sentence, segs);
  if (!swaps) return undefined;
  const refOf = (base: string) => sentence.segs.find((x) => x.t === base)?.ref;
  return [...new Set(swaps.map((s) => noteFor(s, refOf(s.base))))].join(' ');
}

const MERGED_SUBJECT: Record<string, string> = { 저: '제가', 나: '내가', 이거: '이게', 그거: '그게', 저거: '저게' };

/** One-particle changes between topic and subject (켈리는 → 켈리가, 저는 → 제가, 이게 → 이건); candidates, not checked. */
export function topicSubjectSwaps(segs: readonly Seg[]): Seg[][] {
  const out: Seg[][] = [];
  segs.forEach((s, i) => {
    const merged = !s.join ? MERGED[bare(s.t)] : undefined;
    if (merged) {
      const [base, role] = merged;
      const t = role === 'topic' ? MERGED_SUBJECT[base] : role === 'subject' ? MERGED_TOPIC[base] : undefined;
      if (t) out.push(segs.map((x, k) => (k === i ? { ...x, t } : x)));
      return;
    }
    const role = particleRole(s);
    const word = segs[i - 1];
    if (!s.join || !word || !(role === 'topic' || role === 'subject' || role === 'object')) return;
    for (const to of ['topic', 'subject'] as const) {
      const t = particle(word.t, to);
      if (t && t !== s.t) out.push(segs.map((x, k) => (k === i ? { ...x, t } : x)));
    }
  });
  return out;
}

/** The item shows a context that decides between 은/는 and 이/가: a situation or a Korean question. */
export const contextDecides = (item: SentenceItem): boolean => !!item.situation || item.context?.end === '?';

/** Nuance note for an answer to `item`: none when the shown context decides the particle (then it is a mistake). */
export const itemNuanceNote = (item: SentenceItem, segs: readonly Seg[]): string | undefined => (contextDecides(item) ? undefined : nuanceNote(item.sentence, segs));

/**
 * Without a deciding context a nuance-only change is not a mistake: drop such wrong forms, so that no
 * choice offers 켈리가 기자예요 as "wrong" next to 켈리는 기자예요.
 */
export function withoutNuanceTraps<T extends SentenceItem>(item: T): T {
  if (contextDecides(item)) return item;
  const s = item.sentence;
  let changed = false;
  const slots = s.slots
    .map((sl) => {
      const alts = sl.alts.filter((a) => {
        const len = sl.len ?? 1;
        const segs = [...s.segs.slice(0, sl.at), ...a.segs, ...s.segs.slice(sl.at + len)];
        const keep = !nuanceSwaps(s, segs);
        if (!keep) changed = true;
        return keep;
      });
      return { ...sl, alts };
    })
    .filter((sl) => sl.alts.length);
  if (!changed) return item;
  const trapIds = [...new Set(slots.flatMap((sl) => sl.alts.map((a) => a.trap)))];
  return { ...item, sentence: { ...s, slots }, ...(item.particle ? { particle: { ...item.particle, trapIds } } : {}) };
}
