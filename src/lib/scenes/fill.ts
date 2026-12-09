// Filling the scene notation for one playthrough: placeholders (personal data, cast, variables) and
// endings. Every 받침-dependent ending comes from forms.ts.

import { COUNTRY_SK as NATIONALITY_SK } from '../../data/exercises/slovak.ts';
import { COUNTRY_SK } from '../../data/scenes/about.ts';
import type { Cast, CharacterId } from '../../data/scenes/characters.ts';
import { lexByForm, lexByKorean } from '../exercises/context.ts';
import type { End, Seg } from '../exercises/types.ts';
import { particle, swappedParticle, type ParticleKind } from '../grammar/forms.ts';
import type { AboutMe } from './store.ts';
import type { VarOption } from './types.ts';

export interface FillContext {
  about: AboutMe;
  cast: Cast;
  /** The role that speaks the line (or that the learner answers). */
  speaker: CharacterId;
  /** Resolves `partner` and other role names used in placeholders. */
  role: (name: string) => CharacterId;
  vars: Record<string, VarOption>;
}

/** Ending tokens: the consonant form names the ending (+(이에요) → copula). */
const ENDING_KIND: Record<string, ParticleKind> = { 이에요: 'copula', 은: 'topic', 이: 'subject', 을: 'object', 과: 'and' };

const PUNCT = /[,.!?…~]+$/u;
const strip = (t: string) => t.replace(PUNCT, '');

/** Word reference of a whole word (course or extra word, also its surface forms: 좋아해요 → 좋아하다). */
function refOf(t: string): string | undefined {
  return lexByForm(strip(t))?.ref;
}

/** The cast member of a placeholder role ('' = the speaker). */
function member(ctx: FillContext, role: string) {
  const id = role ? ctx.role(role) : ctx.speaker;
  const m = ctx.cast[id];
  if (!m) throw new Error(`Scene placeholder: role "${role || ctx.speaker}" is not cast`);
  return m;
}

/** Korean value of a placeholder. */
function koValue(key: string, ctx: FillContext): Seg {
  const a = ctx.about;
  const personal = (t: string): Seg => ({ t, tag: 'personal', ...(refOf(t) ? { ref: refOf(t) } : {}) });
  if (key === 'name') return { t: a.name, tag: 'personal' };
  if (key === 'country') return personal(a.country);
  if (key === 'job') return personal(a.job);
  if (key === 'city') return personal(a.city);
  if (key.startsWith('@')) {
    const [role, fact] = key.slice(1).split('.');
    const m = member(ctx, role);
    if (!fact) return { t: m.name, tag: 'name' };
    const t = fact === 'country' ? m.country : fact === 'job' ? m.job : undefined;
    if (!t) throw new Error(`Scene placeholder: unknown fact {${key}}`);
    return { t, ...(refOf(t) ? { ref: refOf(t) } : {}) };
  }
  const v = ctx.vars[key];
  if (!v) throw new Error(`Scene placeholder: unknown variable {${key}}`);
  return { t: v.ko, ...(refOf(v.ko) ? { ref: refOf(v.ko) } : {}) };
}

/**
 * Korean notation → segments. A final `.` or `?` becomes the sentence end; other punctuation stays
 * with its word (네, / 좋아요!). Without a context, placeholders are not allowed (reactions, hints).
 */
export function fillKo(text: string, ctx?: FillContext): { segs: Seg[]; end: End } {
  const segs: Seg[] = [];
  for (const tok of text.trim().split(/\s+/).filter(Boolean)) {
    const join = tok.startsWith('+');
    const body = join ? tok.slice(1) : tok;
    const punct = body.match(PUNCT)?.[0] ?? '';
    const core = body.slice(0, body.length - punct.length);
    let seg: Seg;
    const ph = /^\{(.+)\}$/.exec(core);
    const ending = /^\((!?)(.+)\)$/.exec(core);
    if (ph) {
      if (!ctx) throw new Error(`Scene placeholder {${ph[1]}} without a context`);
      seg = koValue(ph[1], ctx);
    } else if (ending) {
      const kind = ENDING_KIND[ending[2]];
      if (!kind) throw new Error(`Scene notation: unknown ending (${ending[2]})`);
      const prev = strip(segs[segs.length - 1]?.t ?? '');
      seg = { t: ending[1] ? swappedParticle(prev, kind) : particle(prev, kind) };
    } else {
      const t = core.replace(/_/g, ' ');
      const ref = join ? undefined : refOf(t);
      seg = ref ? { t, ref } : { t };
    }
    seg = { ...seg, t: seg.t + punct };
    segs.push(join ? { ...seg, join: true } : seg);
  }
  let end: End = '';
  const last = segs[segs.length - 1];
  if (last && /[.?]$/.test(last.t) && !/[.?]{2}|…$/.test(last.t)) {
    end = last.t.slice(-1) as End;
    segs[segs.length - 1] = { ...last, t: last.t.slice(0, -1) };
  }
  return { segs, end };
}

/** Slovak name of a job: "učiteľ / učiteľka". */
export const jobSk = (job: string) => (lexByKorean(job)?.meaning ?? job).replace(/, /g, ' / ');
export const citySk = (city: string) => lexByKorean(city)?.meaning ?? city;
export function countrySk(country: string, form: 'n' | 'g' | 'z' = 'n'): string {
  if (form !== 'z') return COUNTRY_SK[country]?.[form] ?? country;
  // "z" with the genitive: zo Slovenska (before s, z, š, ž), z Japonska
  const g = countrySk(country, 'g');
  return `${/^[szšž]/i.test(g) ? 'zo' : 'z'} ${g}`;
}
const countryForm = (form?: string) => (form === 'g' || form === 'z' ? form : 'n');

/**
 * Slovak text with placeholders: {name} {country:g} {country:z} (zo Slovenska) {job} {city} {@} {@friend} {@.country:g} {d1:a}; `:ko` gives the
 * Korean value, {@.country:nat} the nationality of a cast member (Japonka), {@?žartoval|žartovala} the form that fits
 * the member's gender.
 */
export function fillSk(text: string, ctx: FillContext): string {
  const gendered = text.replace(/\{(@[\w-]*)\?([^|}]*)\|([^}]*)\}/gu, (_, key: string, m: string, f: string) => (member(ctx, key.slice(1)).female ? f : m));
  const out = gendered.replace(/\{([^}:]+)(?::(\w+))?\}/g, (_, key: string, form?: string) => {
    // {country:ko}: the Korean value inside a Slovak note ("{country:ko}에서 왔어요")
    if (form === 'ko') return koValue(key, ctx).t;
    const a = ctx.about;
    if (key === 'name') return a.name;
    if (key === 'country') return countrySk(a.country, countryForm(form));
    if (key === 'job') return jobSk(a.job);
    if (key === 'city') return citySk(a.city);
    if (key.startsWith('@')) {
      const [role, fact] = key.slice(1).split('.');
      const m = member(ctx, role);
      if (!fact) return m.sk;
      if (fact === 'country' && form === 'nat') return NATIONALITY_SK[m.country]?.[m.female ? 1 : 0] ?? countrySk(m.country);
      if (fact === 'country') return countrySk(m.country, countryForm(form));
      if (fact === 'job' && m.job) return jobSk(m.job);
      throw new Error(`Scene placeholder: unknown fact {${key}}`);
    }
    const v = ctx.vars[key];
    if (!v) throw new Error(`Scene placeholder: unknown variable {${key}}`);
    return v.sk[form ?? 'n'] ?? v.sk.n;
  });
  // a sentence may start with a variable ("{d1:a} a {d2:a}, prosím.", "Nie! {f1:one}, prosím.")
  return (out.charAt(0).toUpperCase() + out.slice(1)).replace(/([.!?]\s+)(\p{Ll})/gu, (_, gap: string, c: string) => gap + c.toUpperCase());
}
