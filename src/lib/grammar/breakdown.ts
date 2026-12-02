// "Rozober vetu": splits a segmented sentence into phrases and labels the role of each one.
// Roles are read from the particles, so a label can never disagree with the sentence.

import type { Seg } from '../exercises/types.ts';

/** Roles the learner assigns in the exercise. */
export const SENTENCE_ROLES = ['topic', 'subject', 'object', 'place', 'verb'] as const;
export type SentenceRole = (typeof SENTENCE_ROLES)[number];
/** `complement` = what something is not (의사가 아니에요); `other` = 네, 오늘 … */
export type ChunkRole = SentenceRole | 'complement' | 'other';

export interface Chunk {
  segs: Seg[];
  role: ChunkRole;
}

const PARTICLE_ROLE: Record<string, SentenceRole> = {
  은: 'topic',
  는: 'topic',
  이: 'subject',
  가: 'subject',
  을: 'object',
  를: 'object',
  에: 'place',
  에서: 'place',
};

/** Words that already contain their particle. */
const MERGED: Record<string, SentenceRole> = { 제가: 'subject', 내가: 'subject', 누가: 'subject', 저는: 'topic', 저를: 'object' };
for (const d of ['이', '그', '저']) {
  MERGED[`${d}게`] = 'subject';
  MERGED[`${d}건`] = 'topic';
  MERGED[`${d}걸`] = 'object';
}

const ADVERBS = new Set(['네', '아니요', '오늘', '지금', '좀']);
const bare = (t: string) => t.replace(/[.,?!]+$/, '');

/** Role of one particle segment ("는" → topic) or merged word (누가 → subject). */
export const particleRole = (s: Seg | undefined): SentenceRole | undefined => (s ? (s.join ? PARTICLE_ROLE[bare(s.t)] : MERGED[bare(s.t)]) : undefined);

export function breakdown(segs: readonly Seg[]): Chunk[] {
  const out: Chunk[] = [];
  let cur: Seg[] = [];
  const flush = (role: ChunkRole) => {
    if (cur.length) out.push({ segs: cur, role });
    cur = [];
  };
  for (const s of segs) {
    if (!s.t) continue;
    cur.push(s);
    const role = particleRole(s);
    if (role) flush(role);
    else if (!s.join && cur.length === 1 && ADVERBS.has(bare(s.t))) flush('other');
    else if (/[.?!]$/.test(s.t)) flush('verb');
  }
  flush('verb');
  out.forEach((c, i) => {
    if (c.role === 'subject' && /^아(니에|닙)/.test(out[i + 1]?.segs[0].t ?? '')) c.role = 'complement';
  });
  return out;
}
