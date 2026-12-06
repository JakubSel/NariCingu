import { describe, expect, it } from 'vitest';
import vocabulary from '../../data/vocabulary.json';
import { acceptedForms, conjugate, irregularKind, splitVerb, stemOf, VerbError, wrongForms } from './conjugate.ts';

const polite = (d: string) => conjugate(d, 'polite');
const formal = (d: string) => conjugate(d, 'formal');

describe('stem', () => {
  it.each([
    ['먹다', '먹'],
    ['공부하다', '공부하'],
    ['옷을 사다', '사'],
    ['잘 지내다', '지내'],
  ])('%s → %s', (d, s) => expect(stemOf(d)).toBe(s));

  it('keeps the phrase prefix', () => {
    expect(splitVerb('커피를 마시다')).toEqual({ prefix: '커피를 ', dictionary: '마시다' });
    expect(conjugate('커피를 마시다', 'polite').result).toBe('커피를 마셔요');
  });

  it('rejects input that is not a dictionary form', () => {
    expect(() => conjugate('먹어요', 'polite')).toThrow(VerbError);
    expect(() => conjugate('다', 'polite')).toThrow(VerbError);
    expect(() => conjugate('eat', 'polite')).toThrow(VerbError);
  });
});

// Golden table: every course verb, the contraction verbs of the week 10 handout and the task examples.
describe('golden forms', () => {
  it.each([
    // dictionary, polite, formal, formal question
    ['자다', '자요', '잡니다', '잡니까'],
    ['일하다', '일해요', '일합니다', '일합니까'],
    ['사다', '사요', '삽니다', '삽니까'],
    ['보다', '봐요', '봅니다', '봅니까'],
    ['먹다', '먹어요', '먹습니다', '먹습니까'],
    ['읽다', '읽어요', '읽습니다', '읽습니까'],
    ['공부하다', '공부해요', '공부합니다', '공부합니까'],
    ['운동하다', '운동해요', '운동합니다', '운동합니까'],
    ['만나다', '만나요', '만납니다', '만납니까'],
    ['배우다', '배워요', '배웁니다', '배웁니까'],
    ['마시다', '마셔요', '마십니다', '마십니까'],
    ['하다', '해요', '합니다', '합니까'],
    ['쉬다', '쉬어요', '쉽니다', '쉽니까'],
    ['아르바이트하다', '아르바이트해요', '아르바이트합니다', '아르바이트합니까'],
    ['요리하다', '요리해요', '요리합니다', '요리합니까'],
    ['가르치다', '가르쳐요', '가르칩니다', '가르칩니까'],
    ['구경하다', '구경해요', '구경합니다', '구경합니까'],
    ['쇼핑하다', '쇼핑해요', '쇼핑합니다', '쇼핑합니까'],
    ['지내다', '지내요', '지냅니다', '지냅니까'],
    ['사랑하다', '사랑해요', '사랑합니다', '사랑합니까'],
    ['알다', '알아요', '압니다', '압니까'],
    // handout contraction examples
    ['가다', '가요', '갑니다', '갑니까'],
    ['오다', '와요', '옵니다', '옵니까'],
    ['들어오다', '들어와요', '들어옵니다', '들어옵니까'],
    ['켜다', '켜요', '켭니다', '켭니까'],
    ['서다', '서요', '섭니다', '섭니까'],
    ['펴다', '펴요', '폅니다', '폅니까'],
    ['보내다', '보내요', '보냅니다', '보냅니까'],
    ['내다', '내요', '냅니다', '냅니까'],
    ['깨다', '깨요', '깹니다', '깹니까'],
    ['주다', '줘요', '줍니다', '줍니까'],
    ['두다', '둬요', '둡니다', '둡니까'],
    ['꾸다', '꿔요', '꿉니다', '꿉니까'],
    ['기다리다', '기다려요', '기다립니다', '기다립니까'],
    // task examples and existence verbs
    ['되다', '돼요', '됩니다', '됩니까'],
    ['있다', '있어요', '있습니다', '있습니까'],
    ['없다', '없어요', '없습니다', '없습니까'],
    ['살다', '살아요', '삽니다', '삽니까'],
    ['아니다', '아니에요', '아닙니다', '아닙니까'],
  ])('%s → %s / %s / %s', (d, p, f, fq) => {
    expect(polite(d).result).toBe(p);
    expect(conjugate(d, 'politeQuestion').result).toBe(p);
    expect(formal(d).result).toBe(f);
    expect(conjugate(d, 'formalQuestion').result).toBe(fq);
  });

  it('every course verb conjugates and is marked with its head', () => {
    const verbs = vocabulary.entries.filter((e) => e.type === 'verb');
    expect(verbs.length).toBeGreaterThan(15);
    for (const v of verbs) {
      expect((v as { head?: string }).head, v.korean).toBeTruthy();
      expect(() => conjugate(v.korean, 'polite')).not.toThrow();
    }
  });
});

describe('copula 이다', () => {
  it.each([
    ['학생 이다', 'polite', '학생이에요'],
    ['의사 이다', 'polite', '의사예요'],
    ['학생 이다', 'formal', '학생입니다'],
    ['의사 이다', 'formalQuestion', '의사입니까'],
  ] as const)('%s (%s) → %s', (d, f, r) => expect(conjugate(d, f).result).toBe(r));
});

describe('unusual but correct forms (accepted, never distractors)', () => {
  it.each([
    ['보다', '보아요'],
    ['배우다', '배우어요'],
    ['마시다', '마시어요'],
    ['주다', '주어요'],
    ['보내다', '보내어요'],
    ['되다', '되어요'],
    ['하다', '하여요'],
    ['공부하다', '공부하여요'],
  ])('%s: %s', (d, u) => {
    expect(polite(d).unusual).toContain(u);
    expect(wrongForms(d, 'polite').map((w) => w.form)).not.toContain(u);
  });

  it.each(['가다', '오다', '들어오다', '서다', '켜다', '먹다', '쉬다'])('%s has no unusual form', (d) => {
    expect(polite(d).unusual).toEqual([]);
  });
});

describe('wrong forms and traps', () => {
  const traps = (d: string, f: Parameters<typeof wrongForms>[1] = 'polite') => Object.fromEntries(wrongForms(d, f).map((w) => [w.form, w.trap]));

  it('harmony', () => {
    expect(traps('먹다')['먹아요']).toBe('ayo-eoyo');
    expect(traps('가다')['가어요']).toBe('ayo-eoyo');
  });
  it('missing obligatory contraction', () => {
    expect(traps('가다')['가아요']).toBe('verb-missing-contraction');
    expect(traps('오다')['오아요']).toBe('verb-missing-contraction');
    expect(traps('서다')['서어요']).toBe('verb-missing-contraction');
  });
  it('하다', () => {
    expect(traps('하다')['하아요']).toBe('verb-haeyo');
    expect(traps('공부하다')['공부하어요']).toBe('verb-haeyo');
  });
  it('formal 받침 choice', () => {
    expect(traps('먹다', 'formal')['먹ㅂ니다']).toBe('verb-formal-batchim');
    expect(traps('가다', 'formal')['가습니다']).toBe('verb-formal-batchim');
    expect(traps('가다', 'formalQuestion')['가습니까']).toBe('verb-formal-batchim');
  });
  it('register and dictionary form', () => {
    expect(traps('먹다')['먹습니다']).toBe('register-mismatch');
    expect(traps('먹다', 'formal')['먹어요']).toBe('register-mismatch');
    expect(traps('먹다')['먹다']).toBe('verb-dictionary-form');
  });
  it('never offers an accepted form as wrong', () => {
    for (const d of ['가다', '보다', '먹다', '마시다', '배우다', '하다', '공부하다', '오다', '쉬다', '보내다', '알다', '아니다']) {
      for (const f of ['polite', 'formal', 'formalQuestion'] as const) {
        const ok = acceptedForms(conjugate(d, f));
        for (const w of wrongForms(d, f)) expect(ok, `${d} ${f} ${w.form}`).not.toContain(w.form);
      }
    }
  });
});

describe('steps and rules', () => {
  it('먹다 → stem 먹 → ㅓ → 어요 → 먹어요', () => {
    const c = polite('먹다');
    expect(c.steps.map((s) => [s.kind, s.from, s.to])).toEqual([
      ['stem', '먹다', '먹'],
      ['ending', '먹', '먹 + 어요'],
      ['join', '먹 + 어요', '먹어요'],
    ]);
    expect(c.steps[1].vowel).toBe('ㅓ');
    expect(c.rules).toEqual(['stem', 'ending-eo']);
  });
  it('마시다 shows the contraction', () => {
    const c = polite('마시다');
    expect(c.steps[c.steps.length - 1]).toMatchObject({ kind: 'contract', rule: 'merge-yeo', from: '마시 + 어요', to: '마셔요' });
  });
  it('하다 goes through 여요', () => {
    expect(polite('공부하다').steps.map((s) => s.to)).toEqual(['공부하', '공부하 + 여요', '공부해요']);
  });
  it('formal steps', () => {
    expect(formal('가다').steps.map((s) => s.rule)).toEqual(['stem', 'formal-mnida', 'formal-mnida']);
    expect(formal('먹다').steps.map((s) => s.to)).toEqual(['먹', '먹 + 습니다', '먹습니다']);
  });
  it('question in 해요체 = intonation', () => {
    expect(conjugate('가다', 'politeQuestion').rules).toContain('question-intonation');
  });
});

describe('irregulars (implemented, not taught yet)', () => {
  it.each([
    ['쓰다', 'eu', '써요', '씁니다'],
    ['바쁘다', 'eu', '바빠요', '바쁩니다'],
    ['크다', 'eu', '커요', '큽니다'],
    ['모르다', 'reu', '몰라요', '모릅니다'],
    ['부르다', 'reu', '불러요', '부릅니다'],
    ['춥다', 'b', '추워요', '춥습니다'],
    ['돕다', 'b', '도와요', '돕습니다'],
    ['듣다', 'd', '들어요', '듣습니다'],
    ['걷다', 'd', '걸어요', '걷습니다'],
    ['낫다', 's', '나아요', '낫습니다'],
    ['짓다', 's', '지어요', '짓습니다'],
  ])('%s (%s) → %s / %s', (d, kind, p, f) => {
    expect(irregularKind(d)).toBe(kind);
    expect(polite(d).result).toBe(p);
    expect(polite(d).taught).toBe(false);
    expect(polite(d).unusual).toEqual([]);
    expect(formal(d).result).toBe(f);
  });

  it('ㄹ drop only in the formal form (알다 stays out of formal questions)', () => {
    expect(polite('알다').taught).toBe(true);
    expect(formal('알다').taught).toBe(false);
    expect(formal('알다').irregular).toBe('l');
    expect(formal('살다').result).toBe('삽니다');
  });

  it('regular look-alikes', () => {
    expect(polite('입다').result).toBe('입어요');
    expect(polite('받다').result).toBe('받아요');
    expect(polite('웃다').result).toBe('웃어요');
    expect(polite('입다').uncertain).toBe(false);
    expect(polite('줍다').uncertain).toBe(true); // not listed: may be irregular
  });

  it('되다 is correct but its contraction is not taught', () => {
    expect(polite('되다').taught).toBe(false);
  });
});
