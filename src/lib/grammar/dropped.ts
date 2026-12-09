// Spoken Korean often drops a particle: 네, 책 있어요 / 커피 주세요. Examples and expected answers that do so get a
// short note with the full sentence (책이 있어요), and exercises always accept the full sentence as well.
// Only particles the learner has covered are added (이 / 가 from T7, 을 / 를 from T10).

import { categoryOf } from '../exercises/words.ts';
import { lexByKorean } from '../exercises/context.ts';
import type { Seg } from '../exercises/types.ts';
import { FULL_LEVEL, isTopicTaught, type Level } from '../level.ts';
import { particle, type ParticleKind } from './forms.ts';

const NOUN_GROUPS = new Set(['places', 'things', 'food', 'people', 'countries']);
/** Place words: 여기 있어요 = "here you are", no particle missing. */
const NOT_SUBJECTS = new Set(['여기', '거기', '저기', '어디', '뭐', '누구', '오늘', '지금', '내일', '어제', '매일']);

const bare = (t: string) => t.replace(/[,.!?…~]+$/u, '');

/** The particle a noun lost before this verb, if any. */
function lostParticle(verb: string): { kind: ParticleKind; topic: string } | null {
  if (/^(있|없)(어요|습니다|습니까|어)$/.test(verb)) return { kind: 'subject', topic: 'subject-i-ga' };
  if (/^주(세요|십시오)$/.test(verb)) return { kind: 'object', topic: 'object-eul-reul' };
  return null;
}

/** The sentence with the dropped particles put back, or null when nothing is missing. */
export function fullForm(segs: readonly Seg[], level: Level = FULL_LEVEL): Seg[] | null {
  const out: Seg[] = [];
  let changed = false;
  segs.forEach((seg, i) => {
    out.push(seg);
    const next = segs[i + 1];
    // a noun right before the verb: no particle, no punctuation, not part of a longer word
    if (!next || next.join || seg.join || bare(seg.t) !== seg.t || seg.tag === 'name') return;
    const lost = lostParticle(bare(next.t));
    if (!lost || !isTopicTaught(lost.topic, level) || NOT_SUBJECTS.has(seg.t)) return;
    const lex = lexByKorean(seg.t);
    const noun = seg.tag === 'personal' || (lex && !lex.phrase && NOUN_GROUPS.has(categoryOf(lex)));
    if (!noun) return;
    const p = particle(seg.t, lost.kind);
    if (!p) return;
    out.push({ t: p, join: true });
    changed = true;
  });
  return changed ? out : null;
}

/** Accepted forms plus their full forms (exercises accept the full sentence too). */
export function withFullForms(forms: readonly Seg[][]): Seg[][] {
  const out = [...forms];
  for (const f of forms) {
    const full = fullForm(f);
    if (full) out.push(full);
  }
  return out;
}
