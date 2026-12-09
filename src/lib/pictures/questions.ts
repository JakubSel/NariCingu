// "Čo je na obrázku": the eight question types, made from a placement. Every question carries a
// SentenceItem (the correct sentence with accepted variants and trap slots), so options, tiles,
// feedback and statistics work exactly as in the other exercises.

import { capitalize, PLURAL_SK, POSITION_NOUNS, skAccusative, skNoun } from '../../data/exercises/slovak.ts';
import { LAYOUTS } from '../../data/pictures/layouts.ts';
import { lexByKorean, withRefs } from '../exercises/context.ts';
import { buildQuestion, sentenceChoices } from '../exercises/questions.ts';
import { j, w } from '../exercises/segments.ts';
import type { AnswerResult, Register, Seg, Sentence, SentenceItem, Slot, TrapId } from '../exercises/types.ts';
import { trapTaught } from '../exercises/level-filter.ts';
import { needsTaught, segNeeds } from '../grammar/needs.ts';
import { FULL_LEVEL, isTopicTaught, unlockLesson, type Level } from '../level.ts';
import { attach, formalPresent, particle, politePresent, swappedParticle } from '../grammar/forms.ts';
import { shuffle } from '../utils.ts';
import { isInPicture, layoutOf, locations, occupied, placeItems, refObjects, samePos, thingAt, wordsInPicture, zoneOf } from './place.ts';
import { stageTarget, type Layout, type LayoutId, type Placement, type PictureQuestion, type PictureType, type Pos, type Stage } from './types.ts';

export type { PictureQuestion };

/**
 * Topics a question type needs before it may be asked („Prebraté po lekciu“): the position questions wait for
 * Pozície, „Toto alebo tamto“ for the demonstratives and formal 입니다.
 */
export const PICTURE_NEEDS: Record<PictureType, string[]> = {
  'pic-where': ['itda-eopda', 'location-eodi-e', 'position-nouns', 'question-words'],
  'pic-what': ['itda-eopda', 'position-nouns', 'question-words', 'subject-i-ga'],
  'pic-has': ['itda-eopda', 'subject-i-ga'],
  'pic-two': ['itda-eopda', 'hago-wa-gwa', 'question-words', 'subject-i-ga'],
  'pic-true': ['itda-eopda', 'position-nouns', 'subject-i-ga'],
  'pic-tap': ['itda-eopda', 'position-nouns', 'question-words'],
  'pic-describe': ['itda-eopda', 'position-nouns', 'subject-i-ga'],
  'pic-this': ['demonstratives', 'formal-imnida', 'question-words', 'topic-eun-neun'],
  'pic-say': ['demonstratives', 'formal-imnida', 'topic-eun-neun'],
};

/** May the type be asked at the level? */
export const pictureTypeTaught = (type: PictureType, level: Level) => PICTURE_NEEDS[type].every((t) => isTopicTaught(t, level));

/** Week (lesson) from which a picture type can be asked. */
export const pictureTypeLesson = (type: PictureType) => unlockLesson(PICTURE_NEEDS[type]);

/** Wrong options and tiles that test untaught grammar are left out. */
export function limitPictureQuestion(q: PictureQuestion, level: Level): PictureQuestion {
  const ok = (trap: TrapId | undefined, segs: Seg[]) => trapTaught(trap, level) && needsTaught(segNeeds(segs), level);
  return {
    ...q,
    ...(q.options ? { options: q.options.filter((o) => o.correct || ok(o.trap, o.segs)) } : {}),
    ...(q.tiles ? { tiles: q.tiles.filter((t) => !t.trap || ok(t.trap, [t.seg])) } : {}),
  };
}

/** Grammar topic of each question type (statistics, feedback link, setup). */
export const PICTURE_TOPIC: Record<PictureType, string> = {
  'pic-where': 'location-eodi-e',
  'pic-what': 'position-nouns',
  'pic-has': 'itda-eopda',
  'pic-two': 'hago-wa-gwa',
  'pic-true': 'position-nouns',
  'pic-tap': 'position-nouns',
  'pic-describe': 'position-nouns',
  'pic-this': 'demonstratives',
  'pic-say': 'demonstratives',
};


// ---------------------------------------------------------------------------
// Slovak forms

const EXTRA_NOUNS: Record<string, { loc: string; ins: string; gen: string; building?: true }> = {
  옷장: { loc: 'šatníku', ins: 'šatníkom', gen: 'šatníka' },
  창문: { loc: 'okne', ins: 'oknom', gen: 'okna' },
  테이블: { loc: 'stole', ins: 'stolom', gen: 'stola' },
  카운터: { loc: 'pulte', ins: 'pultom', gen: 'pultu' },
  복사기: { loc: 'kopírke', ins: 'kopírkou', gen: 'kopírky' },
  컴퓨터: { loc: 'počítači', ins: 'počítačom', gen: 'počítača' },
  서점: { loc: 'kníhkupectve', ins: 'kníhkupectvom', gen: 'kníhkupectva', building: true },
  커피숍: { loc: 'kaviarni', ins: 'kaviarňou', gen: 'kaviarne', building: true },
  식당: { loc: 'reštaurácii', ins: 'reštauráciou', gen: 'reštaurácie', building: true },
  가게: { loc: 'obchode', ins: 'obchodom', gen: 'obchodu', building: true },
  병원: { loc: 'nemocnici', ins: 'nemocnicou', gen: 'nemocnice', building: true },
  미용실: { loc: 'kaderníctve', ins: 'kaderníctvom', gen: 'kaderníctva', building: true },
};
const NOUNS = { ...POSITION_NOUNS, ...EXTRA_NOUNS };

/** Slovak nouns where the vocabulary meaning is not the one the picture shows. */
const SK_NOUN: Record<string, string> = { 차: 'auto', 시계: 'hodiny', 컵: 'hrnček', 모자: 'čiapka', 휴대폰: 'mobil', 의자: 'stolička', 테이블: 'stôl', 카운터: 'pult', 책상: 'stôl' };

export const skName = (word: string) => SK_NOUN[word] ?? skNoun(lexByKorean(word)?.meaning ?? word);
const isAre = (word: string) => (PLURAL_SK.has(skName(word)) ? 'sú' : 'je');

/** "na posteli", "pod stolom", "vedľa banky" … */
export function placeSk(ref: string, pos: string): string {
  const n = NOUNS[ref] ?? { loc: skName(ref), ins: skName(ref), gen: skName(ref) };
  if (pos === '위') return `na ${n.loc}`;
  if (pos === '옆') return `vedľa ${n.gen}`;
  if (pos === '앞') return `pred ${n.ins}`;
  if (pos === '뒤') return `za ${n.ins}`;
  return `pod ${n.ins}`;
}

// ---------------------------------------------------------------------------
// sentence helpers

const word = (t: string) => withRefs([w(t)])[0];
const OTHER_POS: Record<Pos, Pos[]> = { 위: ['밑', '앞', '옆'], 밑: ['위', '옆', '앞'], 앞: ['뒤', '옆', '위'], 뒤: ['앞', '옆'], 옆: ['앞', '뒤', '위'] };

/** "{ref} {pos}에" segments. */
const where = (ref: string, pos: string): Seg[] => [word(ref), w(pos), j('에')];
const has = (reg: Register, yes = true, question = false) => (reg === 'polite' ? politePresent(yes ? '있다' : '없다') : formalPresent(yes ? '있다' : '없다', question));

/** 밑 ↔ 아래 variants of a segment list. */
function underVariants(segs: Seg[]): Seg[][] {
  const i = segs.findIndex((s) => s.t === '밑' || s.t === '아래');
  if (i < 0) return [];
  return [segs.map((s, k) => (k === i ? w(s.t === '밑' ? '아래' : '밑') : s))];
}

function item(m: { type: PictureType; layout: LayoutId; register: Register; sk: string; why: string; noteId?: string }, sentence: Sentence): SentenceItem {
  return {
    kind: 'sentence',
    id: `p:${m.layout}:${m.type}`,
    topicId: PICTURE_TOPIC[m.type],
    lessonIds: [],
    register: m.register,
    why: m.why,
    source: 'gen',
    sk: m.sk,
    sentence: { ...sentence, segs: withRefs(sentence.segs), variants: sentence.variants?.map(withRefs) },
  };
}

const pick = <T>(arr: readonly T[], rnd: () => number): T | undefined => (arr.length ? arr[Math.floor(rnd() * arr.length)] : undefined);

/** Present words that can be a reference (non-decor objects). */
const refWords = (p: Placement) => refObjects(p).map((o) => p.objects[o.id]);

/** Things a picture plausibly could have but this placement does not (for "X이/가 있어요?" – 아니요). */
const ABSENT_EXTRA: Record<LayoutId, string[]> = {
  room: ['냉장고', '에어컨', '컴퓨터', '텔레비전'],
  classroom: ['시계', '텔레비전', '냉장고', '침대'],
  street: ['차', '꽃', '의자'],
  cafe: ['화장실', '텔레비전', '컴퓨터'],
};
function absentWords(layout: Layout, p: Placement): string[] {
  const candidates = [
    ...Object.values(layout.items).flat(),
    ...layout.objects.flatMap((o) => (o.optional && o.word ? [o.word] : (o.words ?? []))),
    ...ABSENT_EXTRA[layout.id],
  ];
  return [...new Set(candidates)].filter((x) => !isInPicture(p, x) && lexByKorean(x));
}

/** Known words only (no glossed new words) – for answers the learner builds or picks. */
const known = (layout: Layout) => (x: string) => !(layout.newWords ?? []).includes(x) && !lexByKorean(x)?.extra;

// ---------------------------------------------------------------------------
// the question types

/** `target` (scenes): the thing to ask about (where / has), the reference (what) or 'near' / 'far' (this). */
type Maker = (layout: Layout, p: Placement, rnd: () => number, target?: string) => PictureQuestion | null;

/** X이/가 어디에 있어요? → {ref} {pos}에 있어요. */
const whereQ: Maker = (layout, p, rnd, target) => {
  const candidates = target ? [target] : [...p.items.map((i) => i.word), ...layout.objects.filter((o) => o.words).map((o) => p.objects[o.id])];
  const thing = pick(candidates.filter((x) => x && locations(p, x).length > 0), rnd);
  if (!thing) return null;
  const locs = locations(p, thing);
  const [main, ...others] = locs;
  const segs = [...where(main.ref, main.pos), w('있어요')];
  const otherRefs = refWords(p).filter((r) => r !== thing && !locs.some((l) => l.ref === r));
  // alternatives that say something else carry their own Slovak meaning (scenes: „Zobraziť preklad“)
  const isAt = (ref: string, pos: string) => `${capitalize(isAre(thing))} ${placeSk(ref, pos)}.`;
  const slots: Slot[] = [
    { at: 1, alts: OTHER_POS[main.pos].map((x) => ({ segs: [w(x)], trap: 'position-word' as const, sk: isAt(main.ref, x) })) },
    { at: 2, alts: [{ segs: [j('에서')], trap: 'location-e' }] },
    { at: 0, alts: shuffle(otherRefs, rnd).slice(0, 2).map((r) => ({ segs: [word(r)], trap: 'cue-mismatch' as const, sk: isAt(r, main.pos) })) },
  ];
  const variants = [...underVariants(segs), ...others.map((l) => [...where(l.ref, l.pos), w('있어요')]), ...locs.map((l) => [word(thing), j(particle(thing, 'subject')), ...where(l.ref, l.pos), w('있어요')])];
  const it = item(
    { type: 'pic-where', layout: layout.id, register: 'polite', sk: `${capitalize(isAre(thing))} ${placeSk(main.ref, main.pos)}.`, why: `${main.ref} ${main.pos}에 = ${placeSk(main.ref, main.pos)}: najprv vec, potom pozičné slovo, potom 에. Pri 있어요 dostane miesto časticu 에.` },
    { segs, end: '.', variants, slots },
  );
  return {
    type: 'pic-where',
    item: it,
    placement: p,
    prompt: { segs: withRefs([w(thing), j(particle(thing, 'subject')), w('어디'), j('에'), w('있어요')]), end: '?' },
    promptSk: `Kde ${isAre(thing)} ${skName(thing)}?`,
    options: sentenceChoices(it.sentence, rnd),
    mark: [],
    highlight: [thing],
  };
};

/** Occupied place with a known thing (for what / true / tap / describe). */
const occupiedKnown = (layout: Layout, p: Placement, rnd: () => number) => pick(occupied(p).filter((o) => known(layout)(o.word)), rnd);

/** "v izbe", "v triede" … */
export const PLACE_SK: Record<string, string> = { 방: 'v izbe', 교실: 'v triede', 시내: 'v meste', 커피숍: 'v kaviarni' };

/** {ref} {pos}에 X이/가 있어요. – the full statement about one thing. */
function statement(thing: string, ref: string, pos: string): Seg[] {
  return [...where(ref, pos), word(thing), j(particle(thing, 'subject')), w('있어요')];
}
const statementSk = (thing: string, ref: string, pos: string) => `${capitalize(placeSk(ref, pos))} ${isAre(thing)} ${skName(thing)}.`;

/** {ref} {pos}에 뭐가 있어요? → X이/가 있어요. */
const whatQ: Maker = (layout, p, rnd, target) => {
  const o = target ? pick(occupied(p).filter((x) => x.ref === target && known(layout)(x.word)), rnd) : occupiedKnown(layout, p, rnd);
  if (!o) return null;
  const others = wordsInPicture(p).filter((x) => x !== o.word && x !== o.ref);
  const segs = [word(o.word), j(particle(o.word, 'subject')), w('있어요')];
  const it = item(
    { type: 'pic-what', layout: layout.id, register: 'polite', sk: `${capitalize(isAre(o.word))} tam ${skName(o.word)}.`, why: `Vec, ktorá niekde je, dostane časticu podmetu 이 / 가: ${attach(o.word, 'subject')} 있어요.` },
    {
      segs,
      end: '.',
      variants: [statement(o.word, o.ref, o.pos), ...underVariants(statement(o.word, o.ref, o.pos))],
      slots: [
        // another thing keeps its own correct particle: one mistake per option
        { at: 0, len: 2, alts: shuffle(others, rnd).slice(0, 2).map((x) => ({ segs: [word(x), j(particle(x, 'subject'))], trap: 'cue-mismatch' as const, sk: `${capitalize(isAre(x))} tam ${skName(x)}.` })) },
        { at: 1, alts: [{ segs: [j(swappedParticle(o.word, 'subject'))], trap: 'ending-subject' }, { segs: [j(particle(o.word, 'object'))], trap: 'slovak-accusative-with-iss' }] },
      ],
    },
  );
  return {
    type: 'pic-what',
    item: it,
    placement: p,
    prompt: { segs: withRefs([...where(o.ref, o.pos), w('뭐'), j('가'), w('있어요')]), end: '?' },
    promptSk: `Čo je ${placeSk(o.ref, o.pos)}?`,
    options: sentenceChoices(it.sentence, rnd),
    mark: [],
    highlight: [o.word],
  };
};

/** X이/가 있어요? → 네, 있어요. / 아니요, 없어요. */
const hasQ: Maker = (layout, p, rnd, target) => {
  const reg: Register = layout.id === 'classroom' ? 'formal' : 'polite';
  const present = target ? isInPicture(p, target) : rnd() < 0.5;
  const pool = target ? [target] : present ? wordsInPicture(p).filter((x) => known(layout)(x) && x !== layout.place) : absentWords(layout, p).filter(known(layout));
  const thing = pick(pool, rnd);
  if (!thing) return null;
  const yes = present ? '네,' : '아니요,';
  const no = present ? '아니요,' : '네,';
  const verb = has(reg, present);
  const wrongVerb = has(reg, !present);
  const segs = [w(yes), w(verb)];
  /** Slovak meaning of „네 / 아니요, 있어요 / 없어요“. */
  const says = (saysYes: boolean, there: boolean) => `${saysYes ? 'Áno' : 'Nie'}, ${there ? '' : 'nie '}${isAre(thing)} tam.`;
  const slots: Slot[] = [
    { at: 0, alts: [{ segs: [w(no)], trap: 'yes-no-polarity', sk: says(!present, present) }] },
    { at: 1, alts: [{ segs: [w(wrongVerb)], trap: 'yes-no-polarity', sk: says(present, !present) }, ...(reg === 'formal' ? [{ segs: [w(politePresent(present ? '있다' : '없다'))], trap: 'register-mismatch' as const }] : [])] },
    { at: 0, len: 2, alts: [{ segs: [w(no), w(wrongVerb)], trap: 'cue-mismatch', sk: says(!present, !present) }] },
  ];
  const it = item(
    {
      type: 'pic-has',
      layout: layout.id,
      register: reg,
      sk: present ? `Áno, ${isAre(thing)} tam.` : `Nie, nie ${isAre(thing)} tam.`,
      why: present
        ? `${capitalize(skName(thing))} na obrázku ${isAre(thing)} → 네 + ${verb}. 네 ide s kladným slovesom.`
        : `${capitalize(skName(thing))} na obrázku nie ${isAre(thing)} → 아니요 + ${verb}. 아니요 ide so záporným slovesom 없어요.`,
    },
    { segs, end: '.', variants: [[w(yes), word(thing), j(particle(thing, 'subject')), w(verb)]], slots },
  );
  return {
    type: 'pic-has',
    item: it,
    placement: p,
    prompt: { segs: withRefs([w(layout.place), j('에'), w(thing), j(particle(thing, 'subject')), w(has(reg, true, true))]), end: '?' },
    promptSk: `${capitalize(isAre(thing))} tam ${skName(thing)}?`,
    options: sentenceChoices(it.sentence, rnd),
    mark: [],
    highlight: present ? [thing] : [],
  };
};

/** 방에 뭐가 있어요? → A하고 B이/가 있어요. */
const twoQ: Maker = (layout, p, rnd) => {
  const pool = shuffle(wordsInPicture(p).filter(known(layout)), rnd);
  const [a, b] = pool;
  const absent = pick(absentWords(layout, p).filter(known(layout)), rnd);
  if (!a || !b || !absent) return null;
  const tail = (x: string) => [j(particle(x, 'subject')), w('있어요')];
  const segs = [word(a), j('하고'), word(b), ...tail(b)];
  const variants: Seg[][] = [
    [word(b), j('하고'), word(a), ...tail(a)],
    [word(a), j(particle(a, 'and')), word(b), ...tail(b)],
    [word(b), j(particle(b, 'and')), word(a), ...tail(a)],
  ];
  const it = item(
    { type: 'pic-two', layout: layout.id, register: 'polite', sk: `${capitalize(isAre(a))} tam ${skName(a)} a ${skName(b)}.`, why: `Dve veci spojí 하고 (alebo 와 / 과 podľa 받침). Častica 이 / 가 sa pridá až za druhú vec: ${attach(b, 'subject')}.` },
    {
      segs,
      end: '.',
      variants,
      slots: [
        { at: 1, alts: [{ segs: [j(swappedParticle(a, 'and'))], trap: 'ending-and' }] },
        { at: 2, len: 2, alts: [{ segs: [word(absent), j(particle(absent, 'subject'))], trap: 'cue-mismatch', sk: `${capitalize(isAre(a))} tam ${skName(a)} a ${skName(absent)}.` }] },
        { at: 3, alts: [{ segs: [j(particle(b, 'object'))], trap: 'slovak-accusative-with-iss' }, { segs: [j(swappedParticle(b, 'subject'))], trap: 'ending-subject' }] },
      ],
    },
  );
  return {
    type: 'pic-two',
    item: it,
    placement: p,
    prompt: { segs: withRefs([w(layout.place), j('에'), w('뭐'), j('가'), w('있어요')]), end: '?' },
    promptSk: `Čo je ${PLACE_SK[layout.place]}?`,
    options: sentenceChoices(it.sentence, rnd),
    mark: [],
    highlight: [a, b],
  };
};

/** Pravda alebo nie? – a statement about the picture. */
const trueQ: Maker = (layout, p, rnd) => {
  const o = occupiedKnown(layout, p, rnd);
  if (!o) return null;
  const correct = statement(o.word, o.ref, o.pos);
  const it = item({ type: 'pic-true', layout: layout.id, register: 'polite', sk: statementSk(o.word, o.ref, o.pos), why: `Na obrázku ${isAre(o.word)} ${skName(o.word)} ${placeSk(o.ref, o.pos)} = ${o.ref} ${o.pos}에.` }, { segs: correct, end: '.', variants: underVariants(correct), slots: [] });
  if (rnd() < 0.5) return { type: 'pic-true', item: it, placement: p, prompt: { segs: it.sentence.segs, end: '.' }, promptSk: statementSk(o.word, o.ref, o.pos), isTrue: true, mark: [], highlight: [o.word] };
  // false: another position at the same reference, or another thing
  const otherPos = OTHER_POS[o.pos].filter((x) => thingAt(p, o.ref, x) !== o.word);
  const otherThing = (layout.items[o.slot.kind] ?? []).filter((x) => x !== o.word && known(layout)(x));
  const byPos = otherPos.length > 0 && (rnd() < 0.5 || !otherThing.length);
  const shownPos = byPos ? pick(otherPos, rnd)! : o.pos;
  const shownThing = byPos ? o.word : pick(otherThing, rnd)!;
  return {
    type: 'pic-true',
    item: it,
    placement: p,
    prompt: { segs: withRefs(statement(shownThing, o.ref, shownPos)), end: '.' },
    promptSk: statementSk(shownThing, o.ref, shownPos),
    isTrue: false,
    trap: byPos ? 'position-word' : 'cue-mismatch',
    mark: [],
    highlight: [o.word],
  };
};

/** Ťukni na obrázok: {ref} {pos}에 뭐가 있어요? – tap the thing. */
const tapQ: Maker = (layout, p, rnd) => {
  const o = occupiedKnown(layout, p, rnd);
  if (!o) return null;
  const segs = statement(o.word, o.ref, o.pos);
  const it = item({ type: 'pic-tap', layout: layout.id, register: 'polite', sk: statementSk(o.word, o.ref, o.pos), why: `${o.ref} ${o.pos}에 = ${placeSk(o.ref, o.pos)}.` }, { segs, end: '.', variants: underVariants(segs), slots: [] });
  return {
    type: 'pic-tap',
    item: it,
    placement: p,
    prompt: { segs: withRefs([...where(o.ref, o.pos), w('뭐'), j('가'), w('있어요')]), end: '?' },
    promptSk: `Čo je ${placeSk(o.ref, o.pos)}?`,
    target: o.word,
    mark: [],
    highlight: [o.word],
  };
};

/** Opíš: the marked thing → build "{ref} {pos}에 X이/가 있어요." from tiles. */
const describeQ: Maker = (layout, p, rnd) => {
  const o = occupiedKnown(layout, p, rnd);
  if (!o) return null;
  const segs = statement(o.word, o.ref, o.pos);
  const subjectFirst = [word(o.word), j(particle(o.word, 'subject')), ...where(o.ref, o.pos), w('있어요')];
  const it = item(
    { type: 'pic-describe', layout: layout.id, register: 'polite', sk: statementSk(o.word, o.ref, o.pos), why: `Najprv miesto (${o.ref} ${o.pos}에), potom vec s 이 / 가 (${attach(o.word, 'subject')}) a nakoniec 있어요.` },
    {
      segs,
      end: '.',
      variants: [...underVariants(segs), subjectFirst, ...underVariants(subjectFirst)],
      slots: [
        { at: 1, alts: OTHER_POS[o.pos].slice(0, 2).map((x) => ({ segs: [w(x)], trap: 'position-word' as const, sk: statementSk(o.word, o.ref, x) })) },
        { at: 2, alts: [{ segs: [j('에서')], trap: 'location-e' }] },
        { at: 4, alts: [{ segs: [j(particle(o.word, 'object'))], trap: 'slovak-accusative-with-iss' }] },
      ],
    },
  );
  const q = buildQuestion(it, 'build', rnd);
  return { type: 'pic-describe', item: it, placement: p, prompt: { segs: [], end: '' }, promptSk: statementSk(o.word, o.ref, o.pos), tiles: q.tiles, mark: [o.word], highlight: [o.word] };
};

/** Things of the classroom that can stand on the stage (known words with a picture). */
const stageWords = (layout: Layout, p: Placement, zone: 'near' | 'far') => wordsInPicture(p).filter((x) => zoneOf(p, x) === zone && known(layout)(x) && lexByKorean(x) && x !== '책상');

/** "Učiteľka ukazuje na …": the situation of a stage question. */
const SITUATION: Record<Stage['target'], string> = {
  near: 'Učiteľka ukazuje na vec pri sebe.',
  listener: 'Učiteľka ukazuje na vec pri študentovi, s ktorým hovorí.',
  far: 'Učiteľka ukazuje na vec ďaleko od seba.',
};
const DEM: Record<Stage['target'], string> = { near: '이것', listener: '그것', far: '저것' };
const DEM_SK: Record<Stage['target'], string> = { near: 'Toto', listener: 'To', far: 'Tamto' };
const DEM_WHY: Record<Stage['target'], string> = {
  near: '이것 = toto, vec pri tom, kto hovorí (pri učiteľke)',
  listener: '그것 = to, vec pri tom, s kým hovoríš (pri študentovi)',
  far: '저것 = tamto, vec ďaleko od oboch',
};

/** Classroom: the teacher points and asks 이것은 / 저것은 무엇입니까? → X입니다. (near = 이것, far = 저것) */
const thisQ: Maker = (layout, p, rnd, distance) => {
  if (layout.id !== 'classroom') return null;
  const near = pick(stageWords(layout, p, 'near'), rnd);
  const far = pick(stageWords(layout, p, 'far'), rnd);
  if (!near || !far) return null;
  const isNear = distance ? distance === 'near' : rnd() < 0.5;
  const target: Stage['target'] = isNear ? 'near' : 'far';
  const [thing, other] = isNear ? [near, far] : [far, near];
  const it = item(
    {
      type: 'pic-this',
      layout: layout.id,
      register: 'formal',
      sk: `${DEM_SK[target]} ${isAre(thing)} ${skName(thing)}.`,
      why: `Učiteľka ukazuje na ${skAccusative(skName(thing))} – ${isAre(thing)} ${isNear ? 'pri nej' : 'ďaleko od nej'}, preto ${DEM[target]}. ${DEM_WHY[target]}. Formálna otázka 입니까? → formálna odpoveď 입니다.`,
      noteId: 'distance',
    },
    {
      segs: [word(thing), j('입니다')],
      end: '.',
      slots: [
        { at: 0, alts: [{ segs: [word(other)], trap: 'distance', sk: `${DEM_SK[target]} ${isAre(other)} ${skName(other)}.`, note: isNear ? `${capitalize(skName(other))} ${isAre(other)} ďaleko – na to by učiteľka povedala 저것.` : `${capitalize(skName(other))} ${isAre(other)} pri učiteľke – na to by povedala 이것.` }] },
        { at: 1, alts: [{ segs: [j(particle(thing, 'copula'))], trap: 'register-mismatch' }, { segs: [j('입니까')], trap: 'imnida-question' }] },
      ],
    },
  );
  return {
    type: 'pic-this',
    item: it,
    placement: p,
    prompt: { segs: [w(DEM[target]), j('은'), w('무엇'), j('입니까')], end: '?' },
    promptSk: `Čo je ${isNear ? 'toto' : 'tamto'}?`,
    situation: SITUATION[target],
    stage: { near, far, target },
    options: sentenceChoices(it.sentence, rnd),
    mark: [thing],
    highlight: [thing],
  };
};

/** „Čo povie učiteľ?“: the teacher points at a thing and tells the student what it is – 이것은 / 그것은 / 저것은 X입니다. */
const sayQ: Maker = (layout, p, rnd) => {
  if (layout.id !== 'classroom') return null;
  const near = pick(stageWords(layout, p, 'near'), rnd);
  const far = pick(stageWords(layout, p, 'far'), rnd);
  // the student's thing: another classroom thing (not in the room picture, it is on the student's desk)
  const listener = pick((layout.items.item ?? []).filter((x) => x !== near && x !== far && known(layout)(x) && lexByKorean(x)), rnd);
  if (!near || !far || !listener) return null;
  const target = pick(['near', 'listener', 'far'] as const, rnd)!;
  const stage: Stage = { near, listener, far, target };
  const thing = stageTarget(stage);
  const dems = (['near', 'listener', 'far'] as const).filter((d) => d !== target);
  const otherThing = pick([near, listener, far].filter((x) => x !== thing), rnd)!;
  const it = item(
    {
      type: 'pic-say',
      layout: layout.id,
      register: 'formal',
      sk: `${DEM_SK[target]} ${isAre(thing)} ${skName(thing)}.`,
      why: `${DEM_WHY[target]}. Učiteľka hovorí formálne: ${DEM[target]}은 ${thing}입니다.`,
      noteId: 'distance',
    },
    {
      segs: [w(DEM[target]), j('은'), word(thing), j('입니다')],
      end: '.',
      slots: [
        { at: 0, alts: dems.map((d) => ({ segs: [w(DEM[d])], trap: 'distance' as const, sk: `${DEM_SK[d]} ${isAre(thing)} ${skName(thing)}.`, note: `${capitalize(skName(thing))} ${isAre(thing)} ${target === 'near' ? 'pri učiteľke' : target === 'listener' ? 'pri študentovi' : 'ďaleko od oboch'} – ${DEM[target]}.` })) },
        { at: 2, alts: [{ segs: [word(otherThing)], trap: 'cue-mismatch', sk: `${DEM_SK[target]} ${isAre(otherThing)} ${skName(otherThing)}.` }] },
      ],
    },
  );
  return {
    type: 'pic-say',
    item: it,
    placement: p,
    prompt: { segs: [], end: '' },
    promptSk: SITUATION[target],
    situation: SITUATION[target],
    stage,
    options: sentenceChoices(it.sentence, rnd),
    mark: [thing],
    highlight: [thing],
  };
};

const MAKERS: Record<PictureType, Maker> = {
  'pic-where': whereQ,
  'pic-what': whatQ,
  'pic-has': hasQ,
  'pic-two': twoQ,
  'pic-true': trueQ,
  'pic-tap': tapQ,
  'pic-describe': describeQ,
  'pic-this': thisQ,
  'pic-say': sayQ,
};

/** A question of the type about the placement (null when this placement cannot make it). */
export function pictureQuestionFor(type: PictureType, p: Placement, rnd: () => number, target?: string): PictureQuestion | null {
  const layout = layoutOf(p);
  if (!layout.types.includes(type)) return null;
  return MAKERS[type](layout, p, rnd, target);
}

/** A question of the type on a new random placement of the layout (a few tries). */
export function makePictureQuestion(type: PictureType, layoutId: LayoutId, rnd: () => number): PictureQuestion | null {
  const layout = LAYOUTS[layoutId];
  if (!layout.types.includes(type)) return null;
  for (let i = 0; i < 8; i++) {
    const q = pictureQuestionFor(type, placeItems(layout, rnd), rnd);
    if (q) return q;
  }
  return null;
}

/** Layouts that offer a question type. */
export const layoutsFor = (type: PictureType): LayoutId[] => (Object.values(LAYOUTS) as Layout[]).filter((l) => l.types.includes(type)).map((l) => l.id);

// ---------------------------------------------------------------------------
// checking (choices and tiles are checked with checkChoice / checkBuild)

export function checkTrue(q: PictureQuestion, saysTrue: boolean): AnswerResult {
  return saysTrue === q.isTrue ? { correct: true } : { correct: false, trap: q.isTrue ? 'cue-mismatch' : q.trap };
}

/** Tapped word: correct when it is the target; a thing at the same reference is a position mistake. */
export function checkTap(q: PictureQuestion, tapped: string): AnswerResult {
  if (tapped === q.target) return { correct: true };
  const target = locations(q.placement, q.target!)[0];
  const at = locations(q.placement, tapped)[0];
  return { correct: false, trap: target && at && at.ref === target.ref && !samePos(at.pos, target.pos) ? 'position-word' : 'cue-mismatch' };
}

/**
 * A session of the Obrázky page: (picture, type) pairs rotate in shuffled rounds, so every chosen picture
 * and type comes up evenly.
 */
/** A question of a taught type, without untaught distractors; null when too few options are left. */
export function taughtPictureQuestion(type: PictureType, layout: LayoutId, rnd: () => number, level: Level): PictureQuestion | null {
  if (!pictureTypeTaught(type, level)) return null;
  const q = makePictureQuestion(type, layout, rnd);
  if (!q) return null;
  const limited = limitPictureQuestion(q, level);
  return limited.options && limited.options.length < 2 ? null : limited;
}

export function pictureSession(layouts: readonly LayoutId[], types: readonly PictureType[], length: number, rnd: () => number, level: Level = FULL_LEVEL): PictureQuestion[] {
  const combos = layouts.flatMap((l) => LAYOUTS[l].types.filter((t) => types.includes(t) && pictureTypeTaught(t, level)).map((t) => [l, t] as const));
  const out: PictureQuestion[] = [];
  let order: (typeof combos)[number][] = [];
  for (let guard = 0; out.length < length && combos.length && guard < length * 6; guard++) {
    if (!order.length) order = shuffle(combos, rnd);
    const [l, t] = order.shift()!;
    const q = taughtPictureQuestion(t, l, rnd, level);
    if (q) out.push(q);
  }
  return out;
}
