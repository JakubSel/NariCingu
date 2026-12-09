// Sentence generators per grammar topic: templates + selected vocabulary + names.
// All particles and endings come from lib/grammar/forms.ts – never hardcode a 받침-dependent form here.

import { CONTAINERS, PICTURES } from '../../data/exercises/lexicon.ts';
import { jobClaimOk, nationalityClaimOk, type Person } from '../../data/exercises/names.ts';
import {
  capitalize,
  COUNTRY_SK,
  DRINKS,
  JOB_SK,
  LOCATIVE_SK,
  ACTIVITIES_AT,
  DIRECTIVE_SK,
  PLURAL_SK,
  POSITION_NOUNS,
  positionSk,
  type Position,
  skAccusative,
  skNoun,
  VERB_SK,
} from '../../data/exercises/slovak.ts';
import type { TrapId } from '../../data/exercises/traps.ts';
import { GRAMMAR_TOPICS } from '../../data/grammar/topics.ts';
import {
  attach,
  demonstrative,
  formalPresent,
  particle,
  politePresent,
  swappedParticle,
  wrongPolitePresent,
  type Distance,
  type ParticleKind,
} from '../grammar/forms.ts';
import { hasBatchim } from '../pronunciation/jamo.ts';
import { isTopicTaught } from '../level.ts';
import { shuffle } from '../utils.ts';
import { lexByKorean, lexByRef, Picker, type GenContext, type Lex, type WordCategory } from './context.ts';
import { j, render, w } from './segments.ts';
import { COMPREHENSION, type Alternative, type AnswerItem, type End, type Item, type Meaning, type Register, type Seg, type Sentence, type SentenceItem, type Slot, type TransformItem, type TransformKind } from './types.ts';

// ---------------------------------------------------------------------------
// helpers

const SWAP_TRAP: Record<ParticleKind, TrapId> = {
  topic: 'ending-topic',
  subject: 'ending-subject',
  object: 'ending-object',
  and: 'ending-and',
  copula: 'ending-copula',
};
const BATCHIM_TRAPS = new Set<TrapId>(Object.values(SWAP_TRAP));

const TOPIC_LESSON = new Map(GRAMMAR_TOPICS.map((t) => [t.id, t.lesson]));

/** "končí na spoluhlásku" / "končí na samohlásku" – for explanations. */
export const ending = (word: string) => (hasBatchim(word) ? 'končí na spoluhlásku (má 받침)' : 'končí na samohlásku (nemá 받침)');

const lexSeg = (l: Lex) => w(l.korean, l.ref);
const personSeg = (p: Person, honorific: boolean) => w(honorific ? `${p.name} 씨` : p.name);

const jobSk = (job: Lex, p?: Person | null) => {
  const [m, f] = JOB_SK[job.korean];
  return (p?.female ? f : m) || m || f;
};
const nationalitySk = (country: string, p?: Person | null) => COUNTRY_SK[country][p?.female ? 1 : 0];
const nom = (l: Lex) => skNoun(l.meaning);
const acc = (l: Lex) => skAccusative(nom(l));
const isVerb = (l: Lex) => (PLURAL_SK.has(nom(l)) ? 'sú' : 'je');

const existence = (has: boolean, reg: Register, question = false) =>
  reg === 'polite' ? politePresent(has ? '있다' : '없다') : formalPresent(has ? '있다' : '없다', question);
const copulaFormal = (question: boolean) => (question ? '입니까' : '입니다');
const copula = (word: string, reg: Register, question = false) => (reg === 'polite' ? particle(word, 'copula') : copulaFormal(question));

/** Collects segments and slots of one sentence. */
class SB {
  segs: Seg[] = [];
  slots: Slot[] = [];
  push(...s: Seg[]): number {
    const at = this.segs.length;
    this.segs.push(...s);
    return at;
  }
  slot(at: number, alts: Alternative[], len = 1) {
    if (alts.length) this.slots.push(len === 1 ? { at, alts } : { at, len, alts });
  }
  /** word + particle; the particle gets the consonant/vowel swap and any extra wrong forms. */
  withParticle(word: Seg, kind: ParticleKind, opts: { swap?: boolean; alts?: Alternative[] } = {}): number {
    this.push(word);
    const at = this.push(j(particle(word.t, kind)));
    const swap: Alternative[] = opts.swap === false ? [] : [{ segs: [j(swappedParticle(word.t, kind))], trap: SWAP_TRAP[kind] }];
    this.slot(at, [...swap, ...(opts.alts ?? [])]);
    return at;
  }
  done(end: End, variants?: Seg[][]): Sentence {
    return { segs: this.segs, end, slots: this.slots, ...(variants?.length ? { variants } : {}) };
  }
}

/**
 * Unknown (extra) words are never the tested element: drop slots that replace an extra word,
 * or that swap the 받침-dependent particle of an extra word.
 */
export function dropUnknownSlots(s: Sentence): Sentence {
  const extra = (x?: Seg) => !!x?.ref?.startsWith('x:');
  const slots = s.slots.filter((sl) => {
    const len = sl.len ?? 1;
    for (let i = sl.at; i < sl.at + len; i++) if (extra(s.segs[i])) return false;
    const first = s.segs[sl.at];
    if (first?.join && extra(s.segs[sl.at - 1]) && sl.alts.some((a) => BATCHIM_TRAPS.has(a.trap))) return false;
    return true;
  });
  return { ...s, slots };
}

/** Course lessons an item needs: the topic lesson plus lessons of the course words it uses. */
export function lessonsOf(topicId: string, segLists: Seg[][]): number[] {
  const set = new Set<number>();
  const tl = TOPIC_LESSON.get(topicId);
  if (tl != null) set.add(tl);
  for (const segs of segLists)
    for (const s of segs) {
      const l = s.ref ? lexByRef(s.ref) : undefined;
      if (l?.lesson != null) set.add(l.lesson);
    }
  return [...set].sort((a, b) => a - b);
}

interface Meta {
  topicId: string;
  template: string;
  register: Register;
  why: string;
  noteId?: string;
}

// ---- „Čo znamená veta?“: wrong translations that differ from the right one in a single point

/**
 * The wrong translations whose difference is taught at the level (a different word or person always is), or none
 * when fewer than two remain.
 */
function meaningsAt(ctx: GenContext, list: (Meaning | null | undefined | false)[]): { meanings?: Meaning[] } {
  const ok = list.filter((m): m is Meaning => !!m && (m.topicId === COMPREHENSION || isTopicTaught(m.topicId, ctx.level)));
  return ok.length >= 2 ? { meanings: ok } : {};
}

const grammarMeaning = (sk: string, trap: TrapId, topicId: string): Meaning => ({ sk, trap, topicId });
/** A different word: counts under „Porozumenie“ and names the word that is really in the sentence. */
const wordMeaning = (sk: string, l: Lex): Meaning => ({ sk, topicId: COMPREHENSION, note: `Vo vete je ${l.korean} = ${nom(l)}.` });
const personMeaning = (sk: string, p: Person): Meaning => ({ sk, topicId: COMPREHENSION, note: `Vo vete je ${p.name}.` });

/** "do lekárne" → "z lekárne" (the same genitive); undefined for "na poštu" and "domov". */
function fromSk(place: string): string | undefined {
  const to = DIRECTIVE_SK[place];
  if (!to?.startsWith('do ')) return undefined;
  const rest = to.slice(3);
  return `${/^[szšžSZŠŽ]/.test(rest) ? 'zo' : 'z'} ${rest}`;
}

function sentenceItem(m: Meta, sk: string, sentence: Sentence, extra: Partial<Pick<SentenceItem, 'context' | 'scene' | 'sceneSlot' | 'meanings'>> = {}): SentenceItem {
  const s = dropUnknownSlots(sentence);
  return {
    kind: 'sentence',
    id: `g:${m.topicId}:${m.template}:${m.register}:${render(s.segs, s.end)}`,
    topicId: m.topicId,
    lessonIds: lessonsOf(m.topicId, [s.segs, extra.context?.segs ?? []]),
    register: m.register,
    why: m.why,
    ...(m.noteId ? { noteId: m.noteId } : {}),
    source: 'gen',
    sk,
    sentence: s,
    ...extra,
  };
}

function answerItem(m: Meta, sk: string, question: { segs: Seg[]; end: End }, cue: AnswerItem['cue'], answer: Sentence): AnswerItem {
  const a = dropUnknownSlots(answer);
  return {
    kind: 'answer',
    id: `g:${m.topicId}:${m.template}:${m.register}:${render(question.segs, question.end)}:${cue.picture}:${cue.has ?? ''}`,
    topicId: m.topicId,
    lessonIds: lessonsOf(m.topicId, [question.segs, a.segs]),
    register: m.register,
    why: m.why,
    ...(m.noteId ? { noteId: m.noteId } : {}),
    source: 'gen',
    sk,
    question,
    cue,
    answer: a,
  };
}

function transformItem(m: Meta, instruction: TransformKind, sk: string, from: { segs: Seg[]; end: End }, target: Sentence): TransformItem {
  const t = dropUnknownSlots(target);
  return {
    kind: 'transform',
    id: `g:${m.topicId}:${m.template}:${m.register}:${render(from.segs, from.end)}`,
    topicId: m.topicId,
    lessonIds: lessonsOf(m.topicId, [from.segs, t.segs]),
    register: m.register,
    why: m.why,
    source: 'gen',
    instruction,
    sk,
    from,
    target: t,
  };
}

// ---------------------------------------------------------------------------
// shared sentence parts

const fitsJob = (p: Person | null, positive: boolean) => (l: Lex) => {
  const forms = JOB_SK[l.korean];
  if (!forms) return false;
  if (p && !(p.female ? forms[1] : forms[0])) return false;
  return !p || jobClaimOk(p, l.korean, positive);
};
const fitsCountry = (p: Person | null, positive: boolean) => (l: Lex) => !!COUNTRY_SK[l.korean] && (!p || nationalityClaimOk(p, l.korean, positive));

/** Person subject: name (sometimes with 씨). */
function subject(pk: Picker, filter?: (p: Person) => boolean) {
  const p = pk.person(filter);
  return p ? { p, seg: personSeg(p, pk.chance(0.4)) } : undefined;
}

// ---------------------------------------------------------------------------
// templates

type Template = (ctx: GenContext, reg: Register) => Item | null | undefined;

/**
 * A sentence generator. It practises the topic it is listed under in TOPIC_TEMPLATES and declares the word
 * groups it needs (`needs`): with only these groups selected (from any lessons) it must be able to make items.
 * "Doplniť potrebné slovíčka" adds them when the selected words cannot feed a selected topic.
 */
interface TemplateDef {
  name: string;
  needs: WordCategory[];
  registers: Register[];
  make: Template;
}

const BOTH: Register[] = ['polite', 'formal'];
const POLITE: Register[] = ['polite'];
const FORMAL: Register[] = ['formal'];

/** "(X는) 의사예요." – copula after a profession. */
const copulaJob: TemplateDef = {
  name: 'job',
  needs: ['people'],
  registers: POLITE,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = ctx.knownLesson >= 2 && pk.chance(0.7) ? subject(pk) : undefined;
    const job = pk.word('job', fitsJob(s?.p ?? null, true), { allowExtra: false });
    if (!job) return null;
    const b = new SB();
    if (s) b.push(s.seg, j(particle(s.seg.t, 'topic')));
    b.push(lexSeg(job));
    const c = b.push(j(particle(job.korean, 'copula')));
    b.slot(c, [
      { segs: [j(swappedParticle(job.korean, 'copula'))], trap: 'ending-copula' },
      { segs: [j(particle(job.korean, 'subject')), w('있어요')], trap: 'copula-vs-itda' },
    ]);
    const sk = s ? `${s.p.sk} je ${jobSk(job, s.p)}.` : `Je to ${jobSk(job)}.`;
    return sentenceItem(
      { topicId: 'copula-ieyo', template: 'job', register: reg, why: `${job.korean} ${ending(job.korean)} → ${attach(job.korean, 'copula')}.` },
      sk,
      b.done('.'),
    );
  },
};

/** "미나는 의사예요." / "미나는 일본 사람이에요." – topic particle after a name. */
const topicIdentity: TemplateDef = {
  name: 'identity',
  needs: ['people'],
  registers: POLITE,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = subject(pk);
    if (!s) return null;
    const nationality = pk.chance(0.4);
    const b = new SB();
    b.withParticle(s.seg, 'topic');
    let sk: string;
    if (nationality) {
      const c = pk.word('country', fitsCountry(s.p, true), { allowExtra: s.p.nationality === '대만' });
      if (!c) return null;
      b.push(lexSeg(c), w('사람'), j(particle('사람', 'copula')));
      sk = `${s.p.sk} je ${nationalitySk(c.korean, s.p)}.`;
    } else {
      const job = pk.word('job', fitsJob(s.p, true), { allowExtra: false });
      if (!job) return null;
      b.push(lexSeg(job), j(particle(job.korean, 'copula')));
      sk = `${s.p.sk} je ${jobSk(job, s.p)}.`;
    }
    return sentenceItem(
      { topicId: 'topic-eun-neun', template: 'identity', register: reg, why: `${s.seg.t} ${ending(s.seg.t)} → ${attach(s.seg.t, 'topic')}.` },
      sk,
      b.done('.'),
    );
  },
};

/** Identity sentence in any register: "미나는 의사예요 / 의사입니다 / 의사입니까?". */
function identityParts(ctx: GenContext) {
  const pk = new Picker(ctx);
  const s = subject(pk);
  if (!s) return null;
  const job = pk.word('job', fitsJob(s.p, true), { allowExtra: false });
  if (!job) return null;
  return { s, job };
}

function identitySentence(parts: NonNullable<ReturnType<typeof identityParts>>, reg: Register, question: boolean, opts: { slots: boolean }) {
  const { s, job } = parts;
  const b = new SB();
  b.withParticle(s.seg, 'topic', { swap: opts.slots });
  b.push(lexSeg(job));
  const c = b.push(j(copula(job.korean, reg, question)));
  if (opts.slots && reg === 'formal')
    b.slot(c, [
      ...(question ? [{ segs: [j('입니다')], trap: 'imnida-question' as const }] : [{ segs: [j('입니까')], trap: 'imnida-question' as const }]),
      { segs: [j(particle(job.korean, 'subject')), w(existence(true, 'formal', question))], trap: 'copula-vs-itda' },
    ]);
  return b.done(question ? '?' : '.');
}

const formalIdentity: TemplateDef = {
  name: 'identity',
  needs: ['people'],
  registers: FORMAL,
  make: (ctx, reg) => {
    const parts = identityParts(ctx);
    if (!parts) return null;
    const question = ctx.rnd() < 0.4;
    const { s, job } = parts;
    const sk = question ? `Je ${s.p.sk} ${jobSk(job, s.p)}?` : `${s.p.sk} je ${jobSk(job, s.p)}.`;
    return sentenceItem(
      {
        topicId: 'formal-imnida',
        template: 'identity',
        register: reg,
        why: question ? 'Formálna otázka: 입니까? – pripája sa rovnako po samohláske aj po spoluhláske.' : 'Formálne „byť“: 입니다 – pripája sa rovnako po samohláske aj po spoluhláske.',
      },
      sk,
      identitySentence(parts, reg, question, { slots: true }),
    );
  },
};

const formalTransform: TemplateDef = {
  name: 'transform',
  needs: ['people'],
  registers: FORMAL,
  make: (ctx, reg) => {
    const parts = identityParts(ctx);
    if (!parts) return null;
    const { s, job } = parts;
    const toQuestion = ctx.rnd() < 0.5;
    const source = toQuestion ? identitySentence(parts, 'formal', false, { slots: false }) : identitySentence(parts, 'polite', false, { slots: false });
    const target = identitySentence(parts, 'formal', toQuestion, { slots: true });
    return transformItem(
      {
        topicId: 'formal-imnida',
        template: toQuestion ? 'to-question' : 'to-formal',
        register: reg,
        why: toQuestion ? '입니다 → 입니까? – formálna otázka končí na 까.' : '이에요 / 예요 → 입니다 – formálny tvar je pre všetky slová rovnaký.',
      },
      toQuestion ? 'to-question' : 'to-formal',
      `${s.p.sk} je ${jobSk(job, s.p)}.`,
      { segs: source.segs, end: source.end },
      target,
    );
  },
};

/** "미나는 일본 사람이에요." – nationality = country + 사람. */
const nationality: TemplateDef = {
  name: 'nationality',
  needs: ['countries'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = subject(pk);
    if (!s) return null;
    const c = pk.word('country', fitsCountry(s.p, true), { allowExtra: s.p.nationality === '대만' });
    if (!c) return null;
    const b = new SB();
    b.withParticle(s.seg, 'topic');
    const at = b.push(lexSeg(c), w('사람'), j(copula('사람', reg)));
    b.slot(at, [{ segs: [lexSeg(c), j(copula(c.korean, reg))], trap: 'nationality' }], 3);
    return sentenceItem(
      { topicId: 'introductions', template: 'nationality', register: reg, why: `Národnosť = krajina + 사람: ${c.korean} 사람 = ${nationalitySk(c.korean, s.p)}.` },
      `${s.p.sk} je ${nationalitySk(c.korean, s.p)}.`,
      b.done('.'),
    );
  },
};

/** "미나는 일본에서 왔어요." vs "…에 살아요". */
const fromCountry: TemplateDef = {
  name: 'from',
  needs: ['countries'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = subject(pk);
    if (!s) return null;
    const c = pk.word('country', fitsCountry(s.p, true), { allowExtra: s.p.nationality === '대만' });
    if (!c) return null;
    const b = new SB();
    b.withParticle(s.seg, 'topic', { swap: false });
    b.push(lexSeg(c));
    const at = b.push(j('에서'), w(reg === 'polite' ? '왔어요' : '왔습니다'));
    b.slot(at, [{ segs: [j('에'), w(reg === 'polite' ? politePresent('살다') : formalPresent('살다'))], trap: 'from-vs-live' }], 2);
    return sentenceItem(
      { topicId: 'introductions', template: 'from', register: reg, why: '…에서 왔어요 = odkiaľ niekto pochádza (에서 = „z“).' },
      `${s.p.sk} je ${COUNTRY_SK[c.korean][2]}.`,
      b.done('.'),
    );
  },
};

/** "저는 서울에 살아요." */
const liveIn: TemplateDef = {
  name: 'live',
  needs: [],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const city = pk.word('city');
    if (!city) return null;
    const b = new SB();
    b.push(w('저'), j('는'), lexSeg(city));
    const at = b.push(j('에'), w(reg === 'polite' ? politePresent('살다') : formalPresent('살다')));
    b.slot(at, [{ segs: [j('에서'), w(reg === 'polite' ? '왔어요' : '왔습니다')], trap: 'from-vs-live' }], 2);
    return sentenceItem(
      { topicId: 'introductions', template: 'live', register: reg, why: '…에 살아요 = kde niekto býva (에 = „v“).' },
      `Bývam ${LOCATIVE_SK[city.korean]}.`,
      b.done('.'),
    );
  },
};

/** Negative identity: "미나는 의사가 아니에요." */
function negativeSentence(head: Seg, headKind: 'topic', noun: Seg[], last: string, reg: Register): Sentence {
  const b = new SB();
  b.withParticle(head, headKind, { swap: false });
  b.push(...noun);
  const p = b.push(j(particle(last, 'subject')));
  // 은/는 here is grammatical (contrast) – never a wrong form, see nuance.ts
  b.slot(p, [{ segs: [j(swappedParticle(last, 'subject'))], trap: 'ending-subject' }]);
  const v = b.push(w(reg === 'polite' ? '아니에요' : '아닙니다'));
  if (reg === 'polite') b.slot(v, [{ segs: [w('아니예요')], trap: 'negation-form' }]);
  return b.done('.');
}

const negation: TemplateDef = {
  name: 'negation',
  needs: ['people'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = subject(pk);
    if (!s) return null;
    const why = (last: string) =>
      `To, čím niekto nie je, dostane 이 / 가: ${last} ${ending(last)} → ${attach(last, 'subject')} ${reg === 'polite' ? '아니에요' : '아닙니다'}.`;
    if (pk.chance(0.4)) {
      const c = pk.word('country', fitsCountry(s.p, false), { allowExtra: false });
      if (!c) return null;
      return sentenceItem(
        { topicId: 'negation-anida', template: 'nationality', register: reg, why: why('사람') },
        `${s.p.sk} nie je ${nationalitySk(c.korean, s.p)}.`,
        negativeSentence(s.seg, 'topic', [lexSeg(c), w('사람')], '사람', reg),
      );
    }
    const job = pk.word('job', fitsJob(s.p, false), { allowExtra: false });
    if (!job) return null;
    return sentenceItem(
      { topicId: 'negation-anida', template: 'job', register: reg, why: why(job.korean) },
      `${s.p.sk} nie je ${jobSk(job, s.p)}.`,
      negativeSentence(s.seg, 'topic', [lexSeg(job)], job.korean, reg),
    );
  },
};

/** "이것은 우산이에요." → "이것은 우산이 아니에요." (objects – no facts about people involved). */
const negationTransform: TemplateDef = {
  name: 'transform',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const thing = pk.word('thing', () => true, { allowExtra: false });
    if (!thing) return null;
    const head = w('이것');
    const source = { segs: [head, j('은'), lexSeg(thing), j(copula(thing.korean, reg))], end: '.' as const };
    return transformItem(
      { topicId: 'negation-anida', template: 'to-negative', register: reg, why: `Zápor: ${attach(thing.korean, 'subject')} ${reg === 'polite' ? '아니에요' : '아닙니다'} – vec dostane 이 / 가.` },
      'to-negative',
      `Toto ${isVerb(thing)} ${nom(thing)}.`,
      source,
      negativeSentence(head, 'topic', [lexSeg(thing)], thing.korean, reg),
    );
  },
};

/** Possession: "미나는 우산이 있어요 / 없어요." */
function possession(pk: Picker, reg: Register, has: boolean, opts: { slots: boolean; question?: boolean; picture?: boolean }) {
  const me = pk.chance(0.3);
  const s = me ? undefined : subject(pk);
  if (!me && !s) return null;
  const thing = pk.word('thing', (l) => !opts.picture || !!PICTURES[l.korean]);
  if (!thing) return null;
  const b = new SB();
  const owner = me ? w('저') : s!.seg;
  const o = b.withParticle(owner, 'topic', { swap: opts.slots && !me });
  if (me && opts.slots) b.slot(o - 1, [{ segs: [w('저'), j('가')], trap: 'je-subject' }], 2);
  b.push(lexSeg(thing));
  const p = b.push(j(particle(thing.korean, 'subject')));
  const v = b.push(w(existence(has, reg, opts.question)));
  if (opts.slots) {
    b.slot(p, [{ segs: [j(swappedParticle(thing.korean, 'subject'))], trap: 'ending-subject' }]);
    if (has && reg === 'polite' && !opts.question) b.slot(p, [{ segs: [j(particle(thing.korean, 'copula'))], trap: 'copula-vs-itda' }], 2);
    if (!has) b.slot(v, [{ segs: [w('안'), w(existence(true, reg, opts.question))], trap: 'an-itda' }]);
  }
  const who = me ? null : s!.p;
  return { b, thing, who, owner };
}

const have: TemplateDef = {
  name: 'have',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const has = pk.chance(0.55);
    const r = possession(pk, reg, has, { slots: true });
    if (!r) return null;
    const say = (h: boolean, thing: Lex, who = r.who) => (who ? `${who.sk} ${h ? 'má' : 'nemá'} ${acc(thing)}.` : `${h ? 'Mám' : 'Nemám'} ${acc(thing)}.`);
    const sk = say(has, r.thing);
    const other = pk.word('thing');
    const otherWho = r.who ? pk.person() : undefined;
    return sentenceItem(
      {
        topicId: 'itda-eopda',
        template: 'have',
        register: reg,
        why: `Majiteľ dostane 은 / 는, vec 이 / 가: ${attach(r.owner.t, 'topic')} … ${attach(r.thing.korean, 'subject')} ${existence(has, reg)}.`,
      },
      sk,
      r.b.done('.'),
      meaningsAt(ctx, [
        grammarMeaning(say(!has, r.thing), 'meaning-exists', 'itda-eopda'),
        other && wordMeaning(say(has, other), r.thing),
        r.who && otherWho && personMeaning(say(has, r.thing, otherWho), r.who),
      ]),
    );
  },
};

/** "방에 침대가 있어요." */
function containerParts(pk: Picker, picture = false) {
  const c = pk.word(null, (l) => l.korean in CONTAINERS);
  if (!c) return null;
  const tag = pk.oneOf(CONTAINERS[c.korean]);
  const content = pk.word(tag, (l) => !(l.korean in CONTAINERS) && (!picture || !!PICTURES[l.korean]));
  if (!content) return null;
  return { c, content };
}

const inContainer: TemplateDef = {
  name: 'container',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const parts = containerParts(pk);
    if (!parts) return null;
    const { c, content } = parts;
    const has = pk.chance(0.6);
    const b = new SB();
    b.push(lexSeg(c));
    const e = b.push(j('에'));
    b.slot(e, [{ segs: [j('에서')], trap: 'location-e' }]);
    b.withParticle(lexSeg(content), 'subject');
    const v = b.push(w(existence(has, reg)));
    if (!has) b.slot(v, [{ segs: [w('안'), w(existence(true, reg))], trap: 'an-itda' }]);
    const say = (h: boolean, place: Lex, thing: Lex) => `${capitalize(LOCATIVE_SK[place.korean])} ${h ? isVerb(thing) : `nie ${isVerb(thing)}`} ${nom(thing)}.`;
    const otherThing = pk.word(null, (l) => !(l.korean in CONTAINERS) && (l.tags.includes('thing') || l.tags.includes('food') || l.tags.includes('furniture')));
    const otherPlace = pk.word(null, (l) => l.korean in CONTAINERS && !!LOCATIVE_SK[l.korean]);
    return sentenceItem(
      { topicId: 'itda-eopda', template: 'container', register: reg, why: `Miesto dostane 에, vec 이 / 가: ${c.korean}에 … ${attach(content.korean, 'subject')} ${existence(has, reg)}.` },
      say(has, c, content),
      b.done('.'),
      meaningsAt(ctx, [
        grammarMeaning(say(!has, c, content), 'meaning-exists', 'itda-eopda'),
        otherThing && wordMeaning(say(has, c, otherThing), content),
        otherPlace && wordMeaning(say(has, otherPlace, content), c),
      ]),
    );
  },
};

/** "미나 씨는 우산이 있어요?" + picture ✓/✗ → "아니요, 미나 씨는 우산이 없어요." */
const haveQuestion: TemplateDef = {
  name: 'have-qa',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const has = pk.chance(0.5);
    const q = possession(pk, reg, true, { slots: false, question: true, picture: true });
    if (!q || !q.who) return null;
    const ownerTopic = [q.owner, j(particle(q.owner.t, 'topic'))];
    const thingSubj = [lexSeg(q.thing), j(particle(q.thing.korean, 'subject'))];
    const yes = has ? '네,' : '아니요,';
    const no = has ? '아니요,' : '네,';
    const verb = existence(has, reg);
    const answer = (y: string, v: string) => [w(y), ...ownerTopic, ...thingSubj, w(v)];
    const segs = answer(yes, verb);
    const last = segs.length - 1;
    const otherReg: Register = reg === 'polite' ? 'formal' : 'polite';
    const sentence: Sentence = {
      segs,
      end: '.',
      variants: [[w(yes), w(verb)], [w(yes), ...thingSubj, w(verb)]],
      slots: [
        { at: 0, alts: [{ segs: [w(no)], trap: 'yes-no-polarity' }] },
        { at: last, alts: [{ segs: [w(existence(!has, reg))], trap: 'yes-no-polarity' }, { segs: [w(existence(has, otherReg))], trap: 'register-mismatch' }] },
        { at: 0, len: segs.length, alts: [{ segs: answer(no, existence(!has, reg)), trap: 'cue-mismatch' }] },
      ],
    };
    return answerItem(
      {
        topicId: 'itda-eopda',
        template: 'have-qa',
        register: reg,
        why: `${has ? '네 + 있' : '아니요 + 없'}… a v rovnakom registri ako otázka (${existence(true, reg, true)}? → ${verb}).`,
      },
      `Má ${q.who.sk} ${acc(q.thing)}?`,
      { segs: q.b.segs, end: '?' },
      { picture: q.thing.korean, has },
      sentence,
    );
  },
};

/** 있어요 → 없어요, polite → formal, statement → question. */
const haveTransform: TemplateDef = {
  name: 'transform',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const kind: TransformKind = reg === 'polite' ? pk.oneOf(['to-eopda', 'to-formal'] as const) : pk.oneOf(['to-eopda', 'to-question'] as const);
    const srcReg: Register = kind === 'to-formal' ? 'polite' : reg;
    const src = possession(pk, srcReg, true, { slots: false });
    if (!src) return null;
    const { thing, owner, who } = src;
    const b = new SB();
    b.push(owner, j(particle(owner.t, 'topic')), lexSeg(thing));
    const p = b.push(j(particle(thing.korean, 'subject')));
    b.slot(p, [{ segs: [j(swappedParticle(thing.korean, 'subject'))], trap: 'ending-subject' }]);
    let target: Sentence;
    let why: string;
    if (kind === 'to-eopda') {
      const v = b.push(w(existence(false, reg)));
      b.slot(v, [
        { segs: [w('안'), w(existence(true, reg))], trap: 'an-itda' },
        { segs: [w(existence(false, reg === 'polite' ? 'formal' : 'polite'))], trap: 'register-mismatch' },
      ]);
      target = b.done('.');
      why = `Opak ${existence(true, reg)} je ${existence(false, reg)}.`;
    } else if (kind === 'to-formal') {
      const v = b.push(w(existence(true, 'formal')));
      b.slot(v, [{ segs: [w(existence(true, 'formal', true))], trap: 'imnida-question' }]);
      target = b.done('.');
      why = '있어요 → 있습니다 (formálne).';
    } else {
      const v = b.push(w(existence(true, 'formal', true)));
      b.slot(v, [{ segs: [w(existence(true, 'formal'))], trap: 'imnida-question' }]);
      target = b.done('?');
      why = '있습니다 → 있습니까? – formálna otázka končí na 까.';
    }
    return transformItem(
      { topicId: 'itda-eopda', template: kind, register: kind === 'to-formal' ? 'formal' : reg, why },
      kind,
      who ? `${who.sk} má ${acc(thing)}.` : `Mám ${acc(thing)}.`,
      { segs: src.b.segs, end: '.' },
      target,
    );
  },
};

/** "요리사가 도서관에 있어요." (+ word order variant). */
const location: TemplateDef = {
  name: 'location',
  needs: ['places'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = pk.chance(0.4) ? subject(pk) : undefined;
    const job = s ? undefined : pk.word('job', fitsJob(null, true), { allowExtra: false });
    const head = s ? s.seg : job ? lexSeg(job) : undefined;
    if (!head) return null;
    const place = pk.word('place', (l) => !!LOCATIVE_SK[l.korean]);
    if (!place) return null;
    const verb = existence(true, reg);
    const b = new SB();
    b.withParticle(head, 'subject');
    b.push(lexSeg(place));
    const e = b.push(j('에'));
    b.slot(e, [{ segs: [j('에서')], trap: 'location-e' }]);
    b.push(w(verb));
    const variant = [lexSeg(place), j('에'), head, j(particle(head.t, 'subject')), w(verb)];
    const who = s ? s.p.sk : capitalize(jobSk(job!));
    const otherPlace = pk.word('place', (l) => !!LOCATIVE_SK[l.korean]);
    const otherWho = s ? pk.person() : undefined;
    return sentenceItem(
      { topicId: 'location-eodi-e', template: 'location', register: reg, why: `Miesto pri 있어요 dostane 에: ${place.korean}에 ${verb}.` },
      `${who} je ${LOCATIVE_SK[place.korean]}.`,
      b.done('.', [variant]),
      meaningsAt(ctx, [
        grammarMeaning(`${who} nie je ${LOCATIVE_SK[place.korean]}.`, 'meaning-exists', 'itda-eopda'),
        otherPlace && wordMeaning(`${who} je ${LOCATIVE_SK[otherPlace.korean]}.`, place),
        s && otherWho && personMeaning(`${otherWho.sk} je ${LOCATIVE_SK[place.korean]}.`, s.p),
      ]),
    );
  },
};

/** "요리사가 어디에 있어요?" + picture of a place → "요리사는 도서관에 있어요." */
const locationQuestion: TemplateDef = {
  name: 'location-qa',
  needs: ['places'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const job = pk.word('job', fitsJob(null, true), { allowExtra: false });
    const place = pk.word('place', (l) => !!PICTURES[l.korean] && !!LOCATIVE_SK[l.korean]);
    const other = pk.word('place', (l) => !!PICTURES[l.korean] && PICTURES[l.korean] !== (place && PICTURES[place.korean]), { allowExtra: false });
    if (!job || !place) return null;
    const verb = existence(true, reg);
    const otherVerb = existence(true, reg === 'polite' ? 'formal' : 'polite');
    const question = { segs: [lexSeg(job), j(particle(job.korean, 'subject')), w('어디'), j('에'), w(existence(true, reg, true))], end: '?' as const };
    const segs = [lexSeg(job), j(particle(job.korean, 'topic')), lexSeg(place), j('에'), w(verb)];
    const slots: Slot[] = [
      { at: 3, alts: [{ segs: [j('에서')], trap: 'location-e' }] },
      { at: 4, alts: [{ segs: [w(otherVerb)], trap: 'register-mismatch' }] },
    ];
    if (other) slots.push({ at: 2, alts: [{ segs: [lexSeg(other)], trap: 'cue-mismatch' }] });
    return answerItem(
      { topicId: 'location-eodi-e', template: 'location-qa', register: reg, why: `Odpoveď: miesto + 에 a rovnaký register ako otázka (${verb}).` },
      `Kde je ${jobSk(job)}?`,
      question,
      { picture: place.korean },
      { segs, end: '.', variants: [[lexSeg(place), j('에'), w(verb)]], slots },
    );
  },
};

/** "커피 (좀) 주세요." */
const juseyo: TemplateDef = {
  name: 'juseyo',
  needs: ['food'],
  registers: POLITE,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const food = pk.word('food');
    if (!food) return null;
    const b = new SB();
    b.push(lexSeg(food));
    const jom = pk.chance(0.6);
    if (jom) {
      const at = b.push(w('좀'), w('주세요'));
      b.slot(at, [{ segs: [w('주세요'), w('좀')], trap: 'jom-order' }], 2);
    } else b.push(w('주세요'));
    return sentenceItem(
      { topicId: 'juseyo', template: 'juseyo', register: reg, why: jom ? '좀 stojí pred 주세요 a prosbu zjemňuje.' : 'N 주세요 = „Dajte mi, prosím, N.“' },
      jom ? `Prosím si ${acc(food)}.` : `${capitalize(acc(food))}, prosím.`,
      b.done('.'),
    );
  },
};

/** Joining nouns: "A하고 B" / "A와/과 B" with all accepted variants. */
function joined(a: Lex, b2: Lex, useHago: boolean): { segs: Seg[]; slot: Slot; variants: Seg[][] } {
  const conn = useHago ? '하고' : particle(a.korean, 'and');
  const segs = [lexSeg(a), j(conn), lexSeg(b2)];
  const alts: Alternative[] = useHago
    ? [
        { segs: [j(`${particle(a.korean, 'subject')}하고`)], trap: 'hago-variant' },
        { segs: [j('고')], trap: 'verb-go' },
      ]
    : [
        { segs: [j(swappedParticle(a.korean, 'and'))], trap: 'ending-and' },
        { segs: [j('고')], trap: 'verb-go' },
      ];
  const other = useHago ? particle(a.korean, 'and') : '하고';
  const variants = [
    [lexSeg(a), j(other), lexSeg(b2)],
    [lexSeg(b2), j('하고'), lexSeg(a)],
    [lexSeg(b2), j(particle(b2.korean, 'and')), lexSeg(a)],
  ];
  return { segs, slot: { at: 1, alts }, variants };
}

const hago: TemplateDef = {
  name: 'hago',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const mode = pk.oneOf(['have', 'room', 'juseyo'] as const);
    if (mode === 'juseyo' && reg === 'formal') return null;
    const useHago = reg === 'polite' ? pk.chance(0.7) : pk.chance(0.4);
    let prefix: Seg[] = [];
    let skHead = '';
    let a: Lex | undefined;
    let b2: Lex | undefined;
    if (mode === 'room') {
      const c = pk.word(null, (l) => ['방', '집', '교실'].includes(l.korean));
      a = pk.word('furniture');
      b2 = pk.word('furniture');
      if (!c) return null;
      prefix = [lexSeg(c), j('에')];
      skHead = `${capitalize(LOCATIVE_SK[c.korean])} je`;
    } else if (mode === 'juseyo') {
      a = pk.word('food');
      b2 = pk.word('food');
    } else {
      prefix = [w('저'), j('는')];
      skHead = 'Mám';
      a = pk.word('thing');
      b2 = pk.word('thing');
    }
    if (!a || !b2) return null;
    const jn = joined(a, b2, useHago);
    const tail = mode === 'juseyo' ? [w('주세요')] : null;
    const build = (pair: Seg[]) => {
      const lastWord = pair[pair.length - 1].t;
      return [...prefix, ...pair, ...(tail ?? [j(particle(lastWord, 'subject')), w(existence(true, reg))])];
    };
    const segs = build(jn.segs);
    const slots: Slot[] = [{ ...jn.slot, at: jn.slot.at + prefix.length }];
    if (!tail) slots.push({ at: prefix.length + 3, alts: [{ segs: [j(swappedParticle(b2.korean, 'subject'))], trap: 'ending-subject' }] });
    const sk =
      mode === 'juseyo'
        ? `${capitalize(acc(a))} a ${acc(b2)}, prosím.`
        : mode === 'have'
          ? `${skHead} ${acc(a)} a ${acc(b2)}.`
          : `${skHead} ${nom(a)} a ${nom(b2)}.`;
    const why = useHago
      ? '하고 spája dve podstatné mená a nikdy sa nemení.'
      : `${a.korean} ${ending(a.korean)} → ${attach(a.korean, 'and')} (와 po samohláske, 과 po spoluhláske).`;
    return sentenceItem(
      { topicId: 'hago-wa-gwa', template: mode, register: reg, why, noteId: 'hago-vs-go' },
      sk,
      { segs, end: '.', slots, variants: jn.variants.map(build) },
    );
  },
};

/** Course verb phrases: "미나는 영화를 봐요." */
const present: TemplateDef = {
  name: 'present',
  needs: ['verbs'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = subject(pk);
    const v = pk.word('verb', (l) => !!VERB_SK[l.korean]);
    if (!s || !v) return null;
    const parts = v.korean.split(' ');
    const dict = parts[parts.length - 1];
    const b = new SB();
    b.push(s.seg, j(particle(s.seg.t, 'topic')));
    if (parts.length === 2) {
      const noun = parts[0].slice(0, -1);
      // the noun is part of a course phrase – link it only when it is a course word itself
      const l = lexByKorean(noun);
      b.withParticle(w(noun, l && !l.extra ? l.ref : undefined), 'object');
    }
    const form = reg === 'polite' ? politePresent(dict) : formalPresent(dict);
    const at = b.push(w(form, v.ref));
    const wrong = reg === 'polite' ? wrongPolitePresent(dict) : null;
    if (wrong) b.slot(at, [{ segs: [w(wrong, v.ref)], trap: 'ayo-eoyo' }]);
    return sentenceItem(
      {
        topicId: 'present-ayo-eoyo',
        template: 'present',
        register: reg,
        why: reg === 'polite' ? `${dict} → ${form} (posledná slabika kmeňa rozhoduje: ㅏ/ㅗ → 아요, 하 → 해요, inak 어요).` : `${dict} → ${form} (formálne: po samohláske ㅂ니다, po spoluhláske 습니다).`,
      },
      `${s.p.sk} ${VERB_SK[v.korean]}.`,
      b.done('.'),
      verbMeanings(ctx, pk, s.p, v, false),
    );
  },
};

/** Wrong translations of "<person> <verb>": the opposite polarity (안), another verb, another person. */
function verbMeanings(ctx: GenContext, pk: Picker, p: Person, v: Lex, negated: boolean) {
  const say = (who: Person, verb: Lex, neg: boolean) => `${who.sk} ${neg ? negateSk(VERB_SK[verb.korean]) : VERB_SK[verb.korean]}.`;
  const otherVerb = pk.word('verb', (l) => !!VERB_SK[l.korean]);
  const otherWho = pk.person();
  return meaningsAt(ctx, [
    grammarMeaning(say(p, v, !negated), 'meaning-negation', 'negation-an'),
    otherVerb && wordMeaning(say(p, otherVerb, negated), v),
    otherWho && personMeaning(say(otherWho, v, negated), p),
  ]);
}

/** "미나는 커피를 마셔요." / "우산을 사요." */
const objectParticle: TemplateDef = {
  name: 'object',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = subject(pk);
    if (!s) return null;
    const buy = pk.chance(0.4);
    const obj = buy ? pk.word('thing') : pk.word('food');
    if (!obj) return null;
    const dict = buy ? '사다' : DRINKS.has(obj.korean) ? '마시다' : '먹다';
    // "jedáva", not "je": "Mina je banán" would read as "Mina is a banana"
    const verbSk = buy ? 'kupuje' : DRINKS.has(obj.korean) ? 'pije' : 'jedáva';
    const b = new SB();
    b.push(s.seg, j(particle(s.seg.t, 'topic')));
    b.withParticle(lexSeg(obj), 'object');
    b.push(w(reg === 'polite' ? politePresent(dict) : formalPresent(dict)));
    const other = buy ? pk.word('thing') : pk.word('food', (l) => DRINKS.has(l.korean) === DRINKS.has(obj.korean));
    const otherWho = pk.person();
    return sentenceItem(
      { topicId: 'object-eul-reul', template: buy ? 'buy' : 'food', register: reg, why: `${obj.korean} ${ending(obj.korean)} → ${attach(obj.korean, 'object')}.` },
      `${s.p.sk} ${verbSk} ${acc(obj)}.`,
      b.done('.'),
      meaningsAt(ctx, [
        grammarMeaning(`${s.p.sk} ${negateSk(verbSk)} ${acc(obj)}.`, 'meaning-negation', 'negation-an'),
        other && wordMeaning(`${s.p.sk} ${verbSk} ${acc(other)}.`, obj),
        otherWho && personMeaning(`${otherWho.sk} ${verbSk} ${acc(obj)}.`, s.p),
      ]),
    );
  },
};

// ---- lesson 8: 안 negation, 에서, 에 가요, position words

/** 하다 verbs whose first part is a noun of its own: the negation splits them (공부 안 해요). */
const HADA_NOUNS = new Set(['공부', '운동', '일', '요리', '쇼핑', '구경', '아르바이트']);

const conjugated = (dict: string, reg: Register) => (reg === 'polite' ? politePresent(dict) : formalPresent(dict));

/** Slovak negation of a VERB_SK phrase: "číta knihu" → "nečíta knihu", "si prezerá okolie" → "si neprezerá okolie". */
export function negateSk(phrase: string): string {
  const words = phrase.split(' ');
  const i = words[0] === 'si' || words[0] === 'sa' ? 1 : 0;
  words[i] = `ne${words[i]}`;
  return words.join(' ');
}

/** Pushes the object noun of a course verb phrase (밥을 먹다 → 밥을); returns the dictionary form of the verb. */
function pushPhraseObject(b: SB, phrase: string): string {
  const parts = phrase.split(' ');
  if (parts.length === 2) {
    const noun = parts[0].slice(0, -1);
    const l = lexByKorean(noun);
    b.withParticle(w(noun, l && !l.extra ? l.ref : undefined), 'object');
  }
  return parts[parts.length - 1];
}

/** "저는 고기를 안 먹어요." / "저는 공부 안 해요." */
const negationAn: TemplateDef = {
  name: 'an',
  needs: ['verbs'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const s = subject(pk);
    const v = pk.word('verb', (l) => !!VERB_SK[l.korean]);
    if (!s || !v) return null;
    const b = new SB();
    b.push(s.seg, j(particle(s.seg.t, 'topic')));
    const dict = pushPhraseObject(b, v.korean);
    const noun = /^(.+)하다$/.exec(dict)?.[1];
    let why: string;
    if (noun && v.korean === dict && HADA_NOUNS.has(noun)) {
      const hae = conjugated('하다', reg);
      const at = b.push(w(noun), w('안'), w(hae, v.ref));
      b.slot(at, [{ segs: [w('안'), w(conjugated(dict, reg), v.ref)], trap: 'an-hada-split' }], 3);
      why = `${dict} = ${noun} + 하다 → 안 ide medzi ne: ${noun} 안 ${hae}.`;
    } else {
      const form = conjugated(dict, reg);
      const at = b.push(w('안'), w(form, v.ref));
      b.slot(at, [{ segs: [w(form, v.ref), w('안')], trap: 'an-position' }], 2);
      why = `Zápor: 안 tesne pred slovesom → 안 ${form}.`;
    }
    return sentenceItem({ topicId: 'negation-an', template: 'an', register: reg, why }, `${s.p.sk} ${negateSk(VERB_SK[v.korean])}.`, b.done('.'), verbMeanings(ctx, pk, s.p, v, true));
  },
};

/** "미나는 도서관에서 책을 읽어요." */
const placeEseo: TemplateDef = {
  name: 'eseo',
  needs: ['places', 'verbs'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const inScope = (phrase: string) => {
      const l = lexByKorean(phrase);
      return !!l && !l.extra && ctx.words.has(l.ref) && !!VERB_SK[phrase];
    };
    const place = pk.word('place', (l) => !!LOCATIVE_SK[l.korean] && (ACTIVITIES_AT[l.korean] ?? []).some(inScope));
    const s = subject(pk);
    if (!place || !s) return null;
    const v = lexByKorean(pk.oneOf(ACTIVITIES_AT[place.korean].filter(inScope)))!;
    const b = new SB();
    b.push(s.seg, j(particle(s.seg.t, 'topic')));
    b.push(lexSeg(place));
    const at = b.push(j('에서'));
    b.slot(at, [{ segs: [j('에')], trap: 'e-vs-eseo' }]);
    const dict = pushPhraseObject(b, v.korean);
    b.push(w(conjugated(dict, reg), v.ref));
    const otherPlace = pk.word('place', (l) => !!LOCATIVE_SK[l.korean]);
    const otherWho = pk.person();
    return sentenceItem(
      { topicId: 'place-eseo', template: 'eseo', register: reg, why: `Na mieste sa niečo robí → ${place.korean}에서.` },
      `${s.p.sk} ${VERB_SK[v.korean]} ${LOCATIVE_SK[place.korean]}.`,
      b.done('.'),
      meaningsAt(ctx, [
        grammarMeaning(`${s.p.sk} ${negateSk(VERB_SK[v.korean])} ${LOCATIVE_SK[place.korean]}.`, 'meaning-negation', 'negation-an'),
        otherPlace && wordMeaning(`${s.p.sk} ${VERB_SK[v.korean]} ${LOCATIVE_SK[otherPlace.korean]}.`, place),
        otherWho && personMeaning(`${otherWho.sk} ${VERB_SK[v.korean]} ${LOCATIVE_SK[place.korean]}.`, s.p),
      ]),
    );
  },
};

/** "미나는 약국에 가요." */
const destination: TemplateDef = {
  name: 'destination',
  needs: ['places'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const place = pk.word('place', (l) => !!DIRECTIVE_SK[l.korean]);
    const s = subject(pk);
    if (!place || !s) return null;
    const come = pk.chance(0.25);
    const b = new SB();
    b.push(s.seg, j(particle(s.seg.t, 'topic')));
    b.push(lexSeg(place));
    const at = b.push(j('에'));
    b.slot(at, [{ segs: [j('에서')], trap: 'e-vs-eseo', note: `${place.korean}에서 ${come ? '와요' : '가요'} by znamenalo „${come ? 'prichádza' : 'ide'} z…“.` }]);
    b.push(w(conjugated(come ? '오다' : '가다', reg)));
    const go = come ? 'príde' : 'ide';
    const from = fromSk(place.korean);
    const otherPlace = pk.word('place', (l) => !!DIRECTIVE_SK[l.korean]);
    return sentenceItem(
      { topicId: 'destination-e-gayo', template: 'destination', register: reg, why: `Kam? → ${place.korean}에 ${come ? '와요' : '가요'}.` },
      `${s.p.sk} ${go} ${DIRECTIVE_SK[place.korean]}.`,
      b.done('.'),
      meaningsAt(ctx, [
        from ? { ...grammarMeaning(`${s.p.sk} ${go} ${from}.`, 'e-vs-eseo', 'place-eseo'), note: `„${from}“ by bolo ${place.korean}에서 ${come ? '와요' : '가요'}.` } : null,
        grammarMeaning(`${s.p.sk} ${come ? 'nepríde' : 'nejde'} ${DIRECTIVE_SK[place.korean]}.`, 'meaning-negation', 'negation-an'),
        otherPlace && wordMeaning(`${s.p.sk} ${go} ${DIRECTIVE_SK[otherPlace.korean]}.`, place),
      ]),
    );
  },
};

/** "가방이 책상 위에 있어요." / "은행은 우체국 옆에 있어요." */
const position: TemplateDef = {
  name: 'position',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const ref = pk.word(null, (l) => !!POSITION_NOUNS[l.korean]);
    if (!ref) return null;
    const building = !!POSITION_NOUNS[ref.korean].building;
    const head = building ? pk.word('place', (l) => !!POSITION_NOUNS[l.korean]?.building, { allowExtra: false }) : pk.word('thing');
    if (!head) return null;
    const pos = pk.oneOf<Position>(building ? ['앞', '뒤', '옆'] : ['위', '아래', '밑', '앞', '뒤', '옆']);
    const verb = existence(true, reg);
    const b = new SB();
    b.withParticle(lexSeg(head), 'subject');
    // the position word is the taught element: no extra-word ref, so its slot is kept
    const at = b.push(lexSeg(ref), w(pos));
    b.slot(at, [{ segs: [w(pos), lexSeg(ref)], trap: 'position-order' }], 2);
    const e = b.push(j('에'));
    b.slot(e, [{ segs: [j('에서')], trap: 'location-e' }]);
    b.push(w(verb));
    const where = positionSk(pos, ref.korean);
    const say = (h: Lex, wh: string) => `${capitalize(nom(h))} ${isVerb(h)} ${wh}.`;
    // 아래 and 밑 both mean "pod": never offer one for the other
    const under = (p: Position) => p === '아래' || p === '밑';
    const otherPos = (building ? (['앞', '뒤', '옆'] as Position[]) : (['위', '아래', '앞', '뒤', '옆'] as Position[])).filter((p) => p !== pos && !(under(p) && under(pos)));
    const shuffled = shuffle(otherPos, ctx.rnd);
    const otherHead = building ? pk.word('place', (l) => !!POSITION_NOUNS[l.korean]?.building, { allowExtra: false }) : pk.word('thing');
    return sentenceItem(
      { topicId: 'position-nouns', template: 'position', register: reg, why: `${ref.korean} ${pos}에 = ${where}: najprv vec, potom pozičné slovo, potom 에.` },
      say(head, where),
      b.done('.', [[lexSeg(ref), w(pos), j('에'), lexSeg(head), j(particle(head.korean, 'subject')), w(verb)]]),
      meaningsAt(ctx, [
        ...shuffled.slice(0, 2).map((p) => grammarMeaning(say(head, positionSk(p, ref.korean)), 'position-word', 'position-nouns')),
        otherHead && wordMeaning(say(otherHead, where), head),
      ]),
    );
  },
};

// ---- demonstratives (scene items)

const DEM_SK: Record<Distance, string> = { near: 'toto', listener: 'to', far: 'tamto' };
const DISTANCES: Distance[] = ['near', 'listener', 'far'];

const demonstrativeScene: TemplateDef = {
  name: 'scene',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const obj = pk.word(null, (l) => !!PICTURES[l.korean] && (l.tags.includes('thing') || l.tags.includes('food') || l.tags.includes('furniture')));
    if (!obj) return null;
    const d = pk.oneOf(DISTANCES);
    const others = DISTANCES.filter((x) => x !== d);
    const what = pk.chance(0.45);
    if (what) {
      const dem = demonstrative(d, 'subject');
      const tail = reg === 'polite' ? [w('뭐'), j('예요')] : [w('무엇'), j('입니까')];
      const segs = [w(dem.short), ...tail];
      const variants = [[w(dem.full), ...tail], ...(reg === 'polite' ? [[w(dem.short), w('무엇'), j('이에요')]] : [])];
      return sentenceItem(
        { topicId: 'demonstratives', template: 'what', register: reg, why: `${capitalize(DEM_SK[d])} → ${dem.short} (${dem.full}): ${distanceWhy(d)}`, noteId: 'distance' },
        `Čo je ${DEM_SK[d]}?`,
        { segs, end: '?', variants, slots: [{ at: 0, alts: others.map((o) => ({ segs: [w(demonstrative(o, 'subject').short)], trap: 'distance' as const })) }] },
        { scene: { distance: d, object: obj.korean }, sceneSlot: 0, ...meaningsAt(ctx, others.map((o) => grammarMeaning(`Čo je ${DEM_SK[o]}?`, 'distance', 'demonstratives'))) },
      );
    }
    const dem = demonstrative(d, 'topic');
    const tail = [lexSeg(obj), j(copula(obj.korean, reg))];
    const segs = [w(dem.short), ...tail];
    const alts: Alternative[] = [
      ...others.map((o) => ({ segs: [w(demonstrative(o, 'topic').short)], trap: 'distance' as const })),
      { segs: [w(`${demonstrative(d, 'subject').short}는`)], trap: 'double-particle', note: `${demonstrative(d, 'subject').short} už obsahuje časticu 이.` },
    ];
    if (d === 'far') alts.push({ segs: [w('저는')], trap: 'jeo-that' });
    const other = pk.word(null, (l) => !!PICTURES[l.korean] && (l.tags.includes('thing') || l.tags.includes('food') || l.tags.includes('furniture')));
    return sentenceItem(
      {
        topicId: 'demonstratives',
        template: 'this-is',
        register: reg,
        why: `${capitalize(DEM_SK[d])} → ${dem.short} (= ${dem.shortAlt} = ${dem.full}): ${distanceWhy(d)}`,
        noteId: 'contractions',
      },
      `${capitalize(DEM_SK[d])} ${isVerb(obj)} ${nom(obj)}.`,
      { segs, end: '.', variants: [[w(dem.full), ...tail], [w(dem.shortAlt!), ...tail]], slots: [{ at: 0, alts }] },
      {
        scene: { distance: d, object: obj.korean },
        sceneSlot: 0,
        ...meaningsAt(ctx, [
          ...others.map((o) => grammarMeaning(`${capitalize(DEM_SK[o])} ${isVerb(obj)} ${nom(obj)}.`, 'distance', 'demonstratives')),
          other && wordMeaning(`${capitalize(DEM_SK[d])} ${isVerb(other)} ${nom(other)}.`, obj),
        ]),
      },
    );
  },
};

function distanceWhy(d: Distance) {
  return d === 'near' ? 'vec je pri tom, kto hovorí (이).' : d === 'listener' ? 'vec je pri tom, kto počúva (그).' : 'vec je ďaleko od oboch (저).';
}

// ---- question words (answer shown, pick / build the question)

const questionWords: TemplateDef = {
  name: 'qw',
  needs: ['things'],
  registers: BOTH,
  make: (ctx, reg) => {
    const pk = new Picker(ctx);
    const kind = pk.oneOf(['who', 'what', 'where', 'which', 'mwoga', 'whose', 'mine'] as const);
    const polite = reg === 'polite';
    const label = 'Odpoveď:';
    const m = (template: string, why: string, noteId?: string): Meta => ({ topicId: 'question-words', template, register: reg, why, noteId });
    const end = '?' as const;
    switch (kind) {
      case 'who': {
        const s = subject(pk);
        if (!s) return null;
        const name = personSeg(s.p, true);
        const tail = polite ? [j('예요')] : [j('입니까')];
        const segs = [w('저'), w('사람', 'v:lesson-2:사람'), j('은'), w('누구'), ...tail];
        const slots: Slot[] = [{ at: 3, alts: [{ segs: [w('뭐')], trap: 'qw-who-what' }] }];
        if (!polite) slots.push({ at: 4, alts: [{ segs: [j('입니다')], trap: 'imnida-question' }] });
        return sentenceItem(m('who', 'Na osobu sa pýtaš 누구.'), 'Kto je tamten človek?', { segs, end, slots }, {
          context: { label, segs: [name, j(polite ? '예요' : '입니다')], end: '.' },
        });
      }
      case 'what': {
        const thing = pk.word('thing');
        if (!thing) return null;
        const segs = polite ? [w('이게'), w('뭐'), j('예요')] : [w('이것은'), w('무엇'), j('입니까')];
        const variants = polite ? [[w('이게'), w('무엇'), j('이에요')], [w('이것이'), w('뭐'), j('예요')]] : [[w('이건'), w('무엇'), j('입니까')]];
        return sentenceItem(m('what', 'Na vec sa pýtaš 뭐 (spisovne 무엇).', 'mwo-mueot'), 'Čo je toto?', { segs, end, variants, slots: [{ at: 1, alts: [{ segs: [w('누구')], trap: 'qw-who-what' }] }] }, {
          context: { label, segs: [lexSeg(thing), j(copula(thing.korean, reg))], end: '.' },
        });
      }
      case 'where': {
        const job = pk.word('job', fitsJob(null, true), { allowExtra: false });
        const place = pk.word('place', (l) => !!LOCATIVE_SK[l.korean]);
        if (!job || !place) return null;
        const segs = [lexSeg(job), j(particle(job.korean, 'subject')), w('어디'), j('에'), w(existence(true, reg, true))];
        return sentenceItem(m('where', 'Na miesto sa pýtaš 어디 – 어디에 있어요?'), `Kde je ${jobSk(job)}?`, { segs, end, slots: [{ at: 2, alts: [{ segs: [w('어느')], trap: 'qw-where-which' }] }] }, {
          context: { label, segs: [lexSeg(job), j(particle(job.korean, 'topic')), lexSeg(place), j('에'), w(existence(true, reg))], end: '.' },
        });
      }
      case 'which': {
        const c = pk.word('country', (l) => !!COUNTRY_SK[l.korean]);
        if (!c) return null;
        const segs = [w('어느', 'v:lesson-2:어느'), w('나라', 'v:lesson-2:나라'), w('사람', 'v:lesson-2:사람'), j(polite ? '이에요' : '입니까')];
        return sentenceItem(m('which', '어느 = ktorý, stojí pred podstatným menom: 어느 나라.'), 'Z ktorej krajiny si?', { segs, end, slots: [{ at: 0, alts: [{ segs: [w('어디')], trap: 'qw-where-which' }] }] }, {
          context: { label, segs: [lexSeg(c), w('사람'), j(copula('사람', reg))], end: '.' },
        });
      }
      case 'mwoga': {
        const parts = containerParts(pk);
        if (!parts) return null;
        const { c, content } = parts;
        const segs = polite ? [lexSeg(c), j('에'), w('뭐'), j('가'), w('있어요')] : [lexSeg(c), j('에'), w('무엇'), j('이'), w('있습니까')];
        const variants = polite ? [[lexSeg(c), j('에'), w('무엇'), j('이'), w('있어요')]] : [];
        return sentenceItem(
          m('mwoga', 'Pri 있어요 dostane opytovacie slovo časticu podmetu: 뭐가 (무엇이).', 'mwo-mueot'),
          `Čo je ${LOCATIVE_SK[c.korean]}?`,
          { segs, end, variants, slots: [{ at: 3, alts: [{ segs: [j(polite ? '를' : '을')], trap: 'qw-mwoga' }] }] },
          { context: { label, segs: [lexSeg(c), j('에'), lexSeg(content), j(particle(content.korean, 'subject')), w(existence(true, reg))], end: '.' } },
        );
      }
      case 'whose': {
        const thing = pk.word('thing');
        if (!thing) return null;
        const s = pk.chance(0.5) ? subject(pk) : undefined;
        const owner = s ? [personSeg(s.p, true)] : [w('제')];
        const segs = [w('이'), lexSeg(thing), j(particle(thing.korean, 'topic')), w('누구'), w('거'), j(polite ? '예요' : '입니까')];
        return sentenceItem(m('whose', '누구 거예요? = Čie je to? (거 = 것, vec)', 'possessive-geo'), `Komu patrí ${nom(thing)}?`, { segs, end, slots: [{ at: 3, alts: [{ segs: [w('뭐')], trap: 'qw-who-what' }] }] }, {
          context: { label, segs: [...owner, w('거'), j(polite ? '예요' : '입니다')], end: '.' },
        });
      }
      case 'mine': {
        const d = pk.oneOf(DISTANCES);
        const dem = demonstrative(d, 'topic');
        const segs = [w(dem.short), w('제'), w('거'), j(polite ? '예요' : '입니다')];
        return sentenceItem(
          m('mine', '„Môj“ = 제 (저 + 의), „moja vec“ = 제 거.', 'possessive-geo'),
          `${capitalize(DEM_SK[d])} je moje.`,
          { segs, end: '.', variants: [[w(dem.full), w('제'), w('거'), j(polite ? '예요' : '입니다')]], slots: [{ at: 1, alts: [{ segs: [w('저')], trap: 'je-possessive' }] }] },
        );
      }
    }
  },
};

// ---------------------------------------------------------------------------

export const TOPIC_TEMPLATES: Record<string, TemplateDef[]> = {
  'copula-ieyo': [copulaJob],
  'topic-eun-neun': [topicIdentity],
  'formal-imnida': [formalIdentity, formalTransform],
  introductions: [nationality, fromCountry, liveIn],
  'negation-anida': [negation, negationTransform],
  'itda-eopda': [have, inContainer, haveQuestion, haveTransform],
  'location-eodi-e': [location, locationQuestion],
  juseyo: [juseyo],
  'hago-wa-gwa': [hago],
  'present-ayo-eoyo': [present],
  'object-eul-reul': [objectParticle],
  demonstratives: [demonstrativeScene],
  'question-words': [questionWords],
  'negation-an': [negationAn],
  'place-eseo': [placeEseo],
  'destination-e-gayo': [destination],
  'position-nouns': [position],
};

/** Word groups the first (main) generator of a topic needs; undefined for topics without generators. */
export const templateNeeds = (topicId: string): WordCategory[] | undefined => TOPIC_TEMPLATES[topicId]?.[0]?.needs;

/** Topics that drill verb conjugation: their formal items need the "Formálne tvary slovies" setting. */
export const VERB_DRILL_TOPICS = new Set(['present-ayo-eoyo', 'negation-an', 'place-eseo', 'destination-e-gayo']);

export const registerAllowed = (topicId: string, register: Register, ctx: Pick<GenContext, 'formalVerbs'>) =>
  register === 'polite' || ctx.formalVerbs || !VERB_DRILL_TOPICS.has(topicId);

/** Up to `count` distinct generated items for a topic (both registers where the template supports them). */
export function generateItems(topicId: string, ctx: GenContext, count: number): Item[] {
  const templates = TOPIC_TEMPLATES[topicId] ?? [];
  const out = new Map<string, Item>();
  const runs = templates.flatMap((t) => t.registers.filter((r) => registerAllowed(topicId, r, ctx)).map((r) => [t, r] as const));
  if (!runs.length) return [];
  for (let attempt = 0; attempt < count * 6 && out.size < count; attempt++) {
    const [t, r] = runs[attempt % runs.length];
    const item = t.make(ctx, r);
    if (item && !out.has(item.id)) out.set(item.id, item);
  }
  return [...out.values()];
}
