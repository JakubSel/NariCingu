// Particle exercises: items (hand-written + generated), questions and their checks.

import { CONTRAST_SPECS, PARTICLE_SPECS, type ContrastSpec, type ParticleSpec } from '../../data/exercises/particle-items.ts';
import { JOB_SK, LOCATIVE_SK, capitalize, skAccusative, skNoun, DRINKS, PLURAL_SK } from '../../data/exercises/slovak.ts';
import { CONTAINERS } from '../../data/exercises/lexicon.ts';
import { jobClaimOk, NAME_SETS, type Person } from '../../data/exercises/names.ts';
import type { TrapId } from '../../data/exercises/traps.ts';
import { breakdown, particleRole, SENTENCE_ROLES, type SentenceRole } from '../grammar/breakdown.ts';
import { attach, formalPresent, particle, politePresent, QUESTION_WORDS, swappedParticle } from '../grammar/forms.ts';
import { shuffle } from '../utils.ts';
import { Picker, withRefs, type GenContext, type Lex, type WordCategory } from './context.ts';
import { dropUnknownSlots, ending, lessonsOf } from './generators.ts';
import { handItem } from './hand.ts';
import { buildQuestion, gapChoices, gapSlots, judgeQuestion, mergedSlot, wrongVariants } from './questions.ts';
import { j, parseSegs, render, w } from './segments.ts';
import type { Alternative, AnswerResult, ContrastItem, ParticleRole, ParticleType, Question, Register, Seg, Sentence, SentenceItem, Slot } from './types.ts';

export type ParticleItem = SentenceItem | ContrastItem;

/** Lesson in which each particle is introduced. */
export const PARTICLE_LESSON: Record<ParticleRole, number> = { topic: 2, subject: 4, object: 7 };
const ROLES = Object.keys(PARTICLE_LESSON) as ParticleRole[];
const isParticleRole = (r: SentenceRole | undefined): r is ParticleRole => !!r && ROLES.includes(r as ParticleRole);

const ENDING_TRAP: Record<ParticleRole, TrapId> = { topic: 'ending-topic', subject: 'ending-subject', object: 'ending-object' };

/**
 * Wrong forms that are wrong in every context: the other 받침 form, and a role that makes the sentence
 * ungrammatical. 은/는 ↔ 이/가 and 을/를 → 은/는 are never included – those are grammatical (see nuance.ts).
 */
function autoSlot(segs: readonly Seg[], at: number): Slot | null {
  const role = particleRole(segs[at]);
  const word = segs[at - 1];
  if (!segs[at].join || !isParticleRole(role) || !word || QUESTION_WORDS.includes(word.t)) return null;
  const alts: Alternative[] = [{ segs: [j(swappedParticle(word.t, role))], trap: ENDING_TRAP[role] }];
  if (role === 'object') alts.push({ segs: [j(particle(word.t, 'subject'))], trap: 'particle-role-object' });
  else {
    const existence = /^(있|없)/.test(segs[at + 1]?.t ?? '');
    alts.push({ segs: [j(particle(word.t, 'object'))], trap: role === 'subject' && existence ? 'slovak-accusative-with-iss' : 'particle-role-object' });
  }
  return { at, alts };
}

/** Other natural word orders: phrases before an action verb or before 있어요 with a place may be swapped. */
function orderVariants(segs: readonly Seg[]): Seg[][] {
  const chunks = breakdown(segs);
  const head = chunks.slice(0, -1);
  const roles = head.map((c) => c.role);
  const free = roles.includes('object') || (roles.includes('place') && roles.includes('subject') && !roles.includes('topic'));
  if (head.length !== 2 || !free) return [];
  return [[...head[1].segs, ...head[0].segs, ...chunks[2].segs]];
}

const rolesOf = (segs: readonly Seg[]) => [...new Set(segs.map(particleRole).filter(isParticleRole))];

/** Adds automatic slots, word orders and the particle data to a sentence item. */
function finish(item: SentenceItem, min: number, extra: Pick<SentenceItem, 'situation' | 'gap'> & { names?: ParticleSpec['names'] } = {}): SentenceItem {
  const { segs } = item.sentence;
  const auto = segs.flatMap((_, i) => (extra.gap !== undefined && i !== extra.gap ? [] : (autoSlot(segs, i) ?? [])));
  const sentence: Sentence = dropUnknownSlots({
    ...item.sentence,
    slots: [...auto, ...item.sentence.slots],
    variants: [...(item.sentence.variants ?? []), ...(extra.gap === undefined ? orderVariants(segs) : [])],
  });
  const roles = rolesOf(segs);
  return {
    ...item,
    sentence,
    ...(extra.situation ? { situation: extra.situation, gap: extra.gap } : {}),
    particle: {
      roles,
      trapIds: [...new Set(sentence.slots.flatMap((s) => s.alts.map((a) => a.trap)))],
      minLesson: Math.max(min, ...roles.map((r) => PARTICLE_LESSON[r])),
      ...(extra.names ? { names: extra.names } : {}),
    },
  };
}

function handParticleItem(s: ParticleSpec): SentenceItem {
  const item = handItem({ ...s, n: 0, register: s.register ?? 'polite' });
  return finish({ ...item, id: `p:${s.slug}` }, s.min, { situation: s.situation, gap: s.gap, names: s.names });
}

function contrastItem(id: string, s: Omit<ContrastSpec, 'slug'>, source: 'hand' | 'gen'): ContrastItem {
  const pair = s.pair.map((p) => ({ segs: withRefs(parseSegs(p.ko)), end: p.end, sk: p.sk })) as ContrastItem['pair'];
  return {
    kind: 'contrast',
    id,
    topicId: s.topicId,
    lessonIds: lessonsOf(s.topicId, pair.map((p) => p.segs)),
    register: 'polite',
    why: s.why,
    source,
    pair,
    particle: { roles: ['topic', 'subject'], trapIds: ['contrast-nuance'], minLesson: Math.max(s.min, PARTICLE_LESSON.subject) },
  };
}

export const HAND_PARTICLE_ITEMS: ParticleItem[] = [
  ...PARTICLE_SPECS.map(handParticleItem),
  ...CONTRAST_SPECS.map((s) => contrastItem(`p:${s.slug}`, s, 'hand')),
];

// ---------------------------------------------------------------------------
// generators

const lexSeg = (l: Lex) => w(l.korean, l.ref);
const nom = (l: Lex) => skNoun(l.meaning);
const acc = (l: Lex) => skAccusative(nom(l));
const name = (p: Person) => w(`${p.name} 씨`);
const jobName = (l: Lex, p: Person) => JOB_SK[l.korean][p.female ? 1 : 0];
const withP = (s: Seg, role: ParticleRole) => [s, j(particle(s.t, role))];
const course = { allowExtra: false };

interface GenSpec {
  template: string;
  topicId: string;
  min: number;
  register: Register;
  sk: string;
  segs: Seg[];
  why: string;
  situation?: string;
  gap?: number;
  slots?: Slot[];
  context?: SentenceItem['context'];
}

function gen(g: GenSpec): SentenceItem {
  const item: SentenceItem = {
    kind: 'sentence',
    id: `g:p:${g.template}:${g.register}:${render(g.segs)}`,
    topicId: g.topicId,
    lessonIds: lessonsOf(g.topicId, [g.segs, g.context?.segs ?? []]),
    register: g.register,
    why: g.why,
    source: 'gen',
    sk: g.sk,
    sentence: { segs: g.segs, end: '.', slots: g.slots ?? [] },
    ...(g.context ? { context: g.context } : {}),
  };
  return finish(item, g.min, { situation: g.situation, gap: g.gap });
}

type Gen = (pk: Picker, reg: Register) => ParticleItem | null;

const existence = (has: boolean, reg: Register) => (reg === 'polite' ? politePresent(has ? '있다' : '없다') : formalPresent(has ? '있다' : '없다'));
const copula = (word: string, reg: Register) => (reg === 'polite' ? particle(word, 'copula') : '입니다');

const pickJob = (pk: Picker, p: Person, positive: boolean) => pk.word('job', (l) => !!JOB_SK[l.korean]?.[p.female ? 1 : 0] && jobClaimOk(p, l.korean, positive), course);

const GENERATORS = {
  identity: (pk, reg) => {
    const p = pk.person();
    const job = p && pickJob(pk, p, true);
    if (!p || !job) return null;
    return gen({ template: 'identity', topicId: 'topic-eun-neun', min: 2, register: reg, sk: `${p.sk} je ${jobName(job, p)}.`, segs: [...withP(name(p), 'topic'), lexSeg(job), j(copula(job.korean, reg))], why: 'Hovoríš o niekom, kto je téma vety → 은/는.' });
  },
  negation: (pk, reg) => {
    const p = pk.person();
    const job = p && pickJob(pk, p, false);
    if (!p || !job) return null;
    return gen({ template: 'negation', topicId: 'subject-i-ga', min: 4, register: reg, sk: `${p.sk} nie je ${jobName(job, p)}.`, segs: [...withP(name(p), 'topic'), ...withP(lexSeg(job), 'subject'), w(reg === 'polite' ? '아니에요' : '아닙니다')], why: `${job.korean} ${ending(job.korean)} → ${attach(job.korean, 'subject')}.` });
  },
  have: (pk, reg) => {
    const p = pk.person();
    const thing = pk.word('thing', () => true, course);
    if (!p || !thing) return null;
    const has = pk.chance(0.6);
    return gen({ template: 'have', topicId: 'particle-contractions', min: 5, register: reg, sk: `${p.sk} ${has ? 'má' : 'nemá'} ${acc(thing)}.`, segs: [...withP(name(p), 'topic'), ...withP(lexSeg(thing), 'subject'), w(existence(has, reg))], why: `Majiteľ je téma, vec pri ${existence(has, reg)} je podmet → ${attach(thing.korean, 'subject')}. V slovenčine je to 4. pád, v kórejčine nie.` });
  },
  container: (pk, reg) => {
    const c = pk.word(null, (l) => l.korean in CONTAINERS);
    const content = c && pk.word(pk.oneOf(CONTAINERS[c.korean]), (l) => !(l.korean in CONTAINERS), course);
    if (!c || !content) return null;
    return gen({ template: 'container', topicId: 'subject-i-ga', min: 5, register: reg, sk: `${capitalize(LOCATIVE_SK[c.korean])} ${PLURAL_SK.has(nom(content)) ? 'sú' : 'je'} ${nom(content)}.`, segs: [lexSeg(c), j('에'), ...withP(lexSeg(content), 'subject'), w(existence(true, reg))], why: `Miesto má 에, vec, ktorá tam je, má 이/가 → ${attach(content.korean, 'subject')}.` });
  },
  object: (pk, reg) => {
    const p = pk.person();
    const food = pk.word('food', () => true, course);
    if (!p || !food) return null;
    const drink = DRINKS.has(food.korean);
    const dict = drink ? '마시다' : '먹다';
    return gen({ template: 'object', topicId: 'object-eul-reul', min: 7, register: reg, sk: `${p.sk} ${drink ? 'pije' : 'jedáva'} ${acc(food)}.`, segs: [...withP(name(p), 'topic'), ...withP(lexSeg(food), 'object'), w(reg === 'polite' ? politePresent(dict) : formalPresent(dict))], why: `„Koho? Čo?“ – predmet → ${attach(food.korean, 'object')}.` });
  },
  'sit-what': (pk) => {
    const c = pk.word(null, (l) => l.korean in CONTAINERS);
    const content = c && pk.word(pk.oneOf(CONTAINERS[c.korean]), (l) => !(l.korean in CONTAINERS), course);
    if (!c || !content) return null;
    const topic = { segs: [j(particle(content.korean, 'topic'))], trap: 'topic-vs-subject-answer' as const };
    return gen({
      template: 'sit-what', topicId: 'topic-or-subject', min: 5, register: 'polite',
      situation: 'Niekto sa pýta „čo?“. Odpovedz.',
      context: { label: 'Otázka:', segs: [lexSeg(c), j('에'), w('뭐'), j('가'), w('있어요')], end: '?' },
      sk: `Je tam ${nom(content)}.`.replace('Je tam', PLURAL_SK.has(nom(content)) ? 'Sú tam' : 'Je tam'),
      segs: [...withP(lexSeg(content), 'subject'), w('있어요')], gap: 1, slots: [{ at: 1, alts: [topic] }],
      why: `Odpoveď na 뭐가? je nová informácia → ${attach(content.korean, 'subject')}.`,
    });
  },
  'sit-intro': (pk) => {
    const p = pk.person();
    const job = p && pickJob(pk, p, true);
    if (!p || !job) return null;
    const seg = name(p);
    return gen({
      template: 'sit-intro', topicId: 'topic-or-subject', min: 2, register: 'polite',
      situation: 'Predstavuješ niekoho novým ľuďom a hovoríš, čo robí.',
      sk: `${p.sk} je ${jobName(job, p)}.`,
      segs: [...withP(seg, 'topic'), lexSeg(job), j(copula(job.korean, 'polite'))], gap: 1,
      slots: [{ at: 1, alts: [{ segs: [j(particle(seg.t, 'subject'))], trap: 'topic-vs-subject', note: '이/가 by odpovedalo na otázku „kto?“.' }] }],
      why: 'Predstavenie = hovoríš o niekom → 은/는.',
    });
  },
  'sit-pair': (pk) => {
    const a = pk.word('thing', () => true, course);
    const b = pk.word('thing', () => true, course);
    if (!a || !b) return null;
    return gen({
      template: 'sit-pair', topicId: 'topic-or-subject', min: 5, register: 'polite',
      situation: 'Porovnávaš dve veci: prvú máš, druhú nie. Povedz to ako protiklad.',
      sk: `${capitalize(acc(a))} mám. ${capitalize(acc(b))} nemám.`,
      segs: [...withP(lexSeg(a), 'topic'), w('있어요.'), ...withP(lexSeg(b), 'topic'), w('없어요')], gap: 4,
      slots: [{ at: 4, alts: [{ segs: [j(particle(b.korean, 'subject'))], trap: 'contrast-nuance', note: 'V protiklade majú obe veci 은/는.' }] }],
      why: 'Dve veci v protiklade → 은/는 pri oboch.',
    });
  },
  contrast: (pk) => {
    const thing = pk.word('thing', () => true, course);
    if (!thing) return null;
    const has = pk.chance(0.6);
    const verb = existence(has, 'polite');
    const ko = (role: ParticleRole) => `${thing.korean.replace(/ /g, '_')} +${particle(thing.korean, role)} ${verb}`;
    const obj = acc(thing);
    return contrastItem(`g:p:contrast:${render(parseSegs(ko('subject')))}`, {
      topicId: 'topic-or-subject', min: 5,
      pair: [
        { ko: ko('subject'), end: '.', sk: `${has ? 'Mám' : 'Nemám'} ${obj}. (neutrálne)` },
        { ko: ko('topic'), end: '.', sk: `${capitalize(obj)} ${has ? 'mám – ale niečo iné nie.' : 'nemám – ale niečo iné áno.'}` },
      ],
      why: '이/가 = neutrálne tvrdenie, 은/는 = protiklad.',
    }, 'gen');
  },
} satisfies Record<string, Gen>;

/**
 * What each particle generator practises and the word groups it needs (see TemplateDef in generators.ts).
 * A test checks that the generated items carry the declared topic.
 */
export const PARTICLE_GENERATORS: Record<keyof typeof GENERATORS, { topicId: string; needs: WordCategory[] }> = {
  identity: { topicId: 'topic-eun-neun', needs: ['people'] },
  negation: { topicId: 'subject-i-ga', needs: ['people'] },
  have: { topicId: 'particle-contractions', needs: ['things'] },
  container: { topicId: 'subject-i-ga', needs: ['things'] },
  object: { topicId: 'object-eul-reul', needs: ['food'] },
  'sit-what': { topicId: 'topic-or-subject', needs: ['things'] },
  'sit-intro': { topicId: 'topic-or-subject', needs: ['people'] },
  'sit-pair': { topicId: 'topic-or-subject', needs: ['things'] },
  contrast: { topicId: 'topic-or-subject', needs: ['things'] },
};

/** Word groups of the first particle generator of a topic. */
export const particleNeeds = (topicId: string): WordCategory[] | undefined => Object.values(PARTICLE_GENERATORS).find((g) => g.topicId === topicId)?.needs;

/** Only particles introduced by `known` may appear, also among the wrong forms. */
export function limitToLesson(item: SentenceItem, known: number): SentenceItem {
  const introduced = (s: Seg) => {
    const r = particleRole(s);
    return !isParticleRole(r) || PARTICLE_LESSON[r] <= known;
  };
  const slots = item.sentence.slots
    .map((sl) => ({ ...sl, alts: sl.alts.filter((a) => a.segs.every(introduced)) }))
    .filter((sl) => sl.alts.length);
  return { ...item, sentence: { ...item.sentence, slots } };
}

const segsOf = (i: ParticleItem) => (i.kind === 'contrast' ? i.pair.flatMap((p) => p.segs) : [...i.sentence.segs, ...(i.context?.segs ?? [])]);

/** All particle items for a generator context. */
export function particlePool(ctx: GenContext, perTemplate = 8): ParticleItem[] {
  const known = ctx.knownLesson;
  const textbook = ctx.people === NAME_SETS.textbook;
  const hand = HAND_PARTICLE_ITEMS.filter(
    (i) => (!i.particle?.names || (i.particle.names === 'textbook') === textbook) && (ctx.unknownWords || !segsOf(i).some((s) => s.ref?.startsWith('x:'))),
  );
  const out = new Map<string, ParticleItem>(hand.map((i) => [i.id, i]));
  for (const make of Object.values(GENERATORS))
    for (let n = 0; n < perTemplate; n++) {
      const item = make(new Picker(ctx), n % 2 ? 'formal' : 'polite');
      if (item) out.set(item.id, item);
    }
  return [...out.values()].filter((i) => i.particle!.minLesson <= known).map((i) => (i.kind === 'sentence' ? limitToLesson(i, known) : i));
}

// ---------------------------------------------------------------------------
// questions

const assignable = (item: SentenceItem) => {
  const roles = breakdown(item.sentence.segs).map((c) => c.role);
  return roles.length >= 2 && roles.every((r) => (SENTENCE_ROLES as readonly string[]).includes(r));
};

export function particleTypes(item: ParticleItem): ParticleType[] {
  if (item.kind === 'contrast') return ['p-contrast'];
  const s = item.sentence;
  if (item.gap !== undefined) return gapSlots(s).some((sl) => sl.at === item.gap) ? ['p-situation'] : [];
  const types: ParticleType[] = [];
  if (gapSlots(s).length) types.push('p-fill');
  if (wrongVariants(s).length) types.push('p-judge');
  if (assignable(item)) types.push('p-roles');
  types.push('p-build');
  return types;
}

export function makeParticleQuestion(item: ParticleItem, type: ParticleType, rnd: () => number): Question | null {
  if (!particleTypes(item).includes(type)) return null;
  if (item.kind === 'contrast') {
    const swap = rnd() < 0.5;
    return { type: 'p-contrast', item, shown: swap ? [1, 0] : [0, 1], meanings: shuffle([0, 1], rnd) };
  }
  const s = item.sentence;
  switch (type) {
    case 'p-fill':
    case 'p-situation': {
      const slots = gapSlots(s);
      const at = type === 'p-situation' ? item.gap! : slots[Math.floor(rnd() * slots.length)].at;
      const options = gapChoices(s, mergedSlot(s, at), rnd);
      return options.length > 1 ? { type, item, gapAt: at, options } : null;
    }
    case 'p-judge':
      return judgeQuestion(item, 'p-judge', rnd);
    case 'p-build':
      return buildQuestion(item, 'p-build', rnd);
    case 'p-roles':
      return { type, item, chunks: breakdown(s.segs) };
    default:
      return null;
  }
}

/** "Čo sa zmení?": `picked[k]` = meaning index chosen for the k-th shown sentence. */
export function checkContrast(q: Extract<Question, { type: 'p-contrast' }>, picked: number[]): AnswerResult {
  return q.shown.every((sentence, k) => picked[k] === sentence) ? { correct: true } : { correct: false, trap: 'contrast-nuance' };
}

/** "Rozober vetu": one role per phrase. */
export function checkRoles(q: Extract<Question, { type: 'p-roles' }>, picked: SentenceRole[]): AnswerResult {
  const wrong = q.chunks.map((c, i) => [c.role, picked[i]] as const).filter(([a, b]) => a !== b);
  if (!wrong.length) return { correct: true };
  const pairs = wrong.map((x) => [...x].sort().join('+'));
  if (pairs.includes('subject+topic')) return { correct: false, trap: 'topic-vs-subject' };
  if (wrong.some((x) => x.includes('object') && x.some((r) => r === 'topic' || r === 'subject'))) return { correct: false, trap: 'particle-role-object' };
  return { correct: false };
}
