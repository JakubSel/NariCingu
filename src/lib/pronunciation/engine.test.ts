import { describe, expect, it } from 'vitest';
import overridesJson from '../../data/pronunciation-overrides.json';
import { pronounce, type Overrides, type RuleId } from './engine.ts';
import { compose, decompose, hasBatchim } from './jamo.ts';

const overrides = overridesJson as Overrides;
const p = (w: string) => pronounce(w, overrides);

// Golden list from the course brief. 텔레비전 deliberately uses "thel-le" (ㄹㄹ split like 콜라 / 신라).
const GOLDEN: [string, string, string?][] = [
  ['학생', 'hak-sseŋ'],
  ['식당', 'šik-ttaŋ'],
  ['극장', 'kŭk-ččaŋ'],
  ['국적', 'kuk-ččŏk'],
  ['잡지', 'čap-čči'],
  ['옷장', 'ot-ččaŋ'],
  ['숙제', 'suk-čče'],
  ['독일', 'to-gil'],
  ['군인', 'ku-nin'],
  ['사람이에요', 'sa-ra-mi-e-jo'],
  ['입니다', 'im-ni-da'],
  ['아닙니다', 'a-nim-ni-da'],
  ['감사합니다', 'kam-sa-ham-ni-da'],
  ['한국말', 'han-guŋ-mal'],
  ['좋아요', 'čo-a-jo'],
  ['좋지만', 'čo-čhi-man'],
  ['백화점', 'pe-khwa-džŏm'],
  ['신라', 'šil-la'],
  ['종로', 'čoŋ-no'],
  ['같이', 'ka-čhi'],
  ['의자', 'ŭi-dža'],
  ['회의', 'hwe-i'],
  ['시계', 'ši-ge'],
  ['콜라', 'khol-la'],
  ['텔레비전', 'thel-le-bi-džŏn'],
  ['바지', 'pa-dži'],
  ['구두', 'ku-du'],
  ['있어요', 'i-ssŏ-jo'],
  ['없어요', 'ŏp-ssŏ-jo'],
  ['꽃이', 'kko-čhi'],
  ['마이클이', 'ma-i-khŭ-ri'],
  ['선생님', 'sŏn-seŋ-nim'],
  ['영국', 'jŏŋ-guk'],
  ['러시아', 'rŏ-ši-a'],
  ['은행', 'ŭn-heŋ', 'ŭ-neŋ'],
  ['전화번호', 'čŏn-hwa-bŏn-ho', 'čŏ-nwa-bŏ-no'],
  // additional cases from the rule table
  ['옷이', 'o-ši'],
  ['한국어', 'han-gu-gŏ'],
  ['작년', 'čaŋ-njŏn'],
  ['있습니다', 'it-ssŭm-ni-da'],
  ['축하', 'čhu-kha'],
  ['일하다', 'il-ha-da', 'i-ra-da'],
  ['연락', 'jŏl-lak'],
  ['설날', 'sŏl-lal'],
  ['국립', 'kuŋ-nip'],
  ['읽다', 'ik-tta'],
  ['읽어요', 'il-gŏ-jo'],
  ['앉다', 'an-tta'],
  ['앉아요', 'an-dža-jo'],
  ['꽃', 'kkot'],
  ['좋습니다', 'čo-ssŭm-ni-da'],
  ['마셔요', 'ma-šŏ-jo'],
  ['가르쳐요', 'ka-rŭ-čhŏ-jo'],
  ['회사원', 'hwe-sa-wŏn'],
  ['우산이에요', 'u-sa-ni-e-jo'],
  ['의자예요', 'ŭi-dža-je-jo', 'ŭi-dža-e-jo'],
  ['책을 읽다', 'čhe-gŭl ik-tta'],
  ['뭐예요?', 'mwŏ-je-jo?', 'mwŏ-e-jo?'],
  ['쉬다', 'swi-da'],
  ['커피숍', 'khŏ-phi-šop'],
  // overrides
  ['태권도', 'the-kkwŏn-do'],
  ['태권도를 배우다', 'the-kkwŏn-do-rŭl pe-u-da'],
  ['물가', 'mul-kka'],
  ['꽃잎', 'kkon-nip'],
];

describe('pronounce – golden list', () => {
  it.each(GOLDEN)('%s -> %s', (word, expected, alt) => {
    const r = p(word);
    expect(r.pronunciation).toBe(expected);
    expect(r.alt).toBe(alt);
  });
});

describe('pronounce – reported rules', () => {
  const cases: [string, RuleId[], RuleId[]?][] = [
    // [word, rules that must be reported, rules that must NOT be reported]
    ['학생', ['tensing'], ['liaison', 'nasalization', 'voicing']],
    ['입니다', ['nasalization'], ['tensing']],
    ['사람이에요', ['liaison'], ['nasalization']],
    ['옷장', ['final-seven', 'tensing']],
    ['꽃', ['final-seven']],
    ['한국말', ['nasalization', 'voicing']],
    ['좋아요', ['h-drop'], ['aspiration']],
    ['좋지만', ['aspiration'], ['h-drop']],
    ['백화점', ['aspiration', 'voicing']],
    ['신라', ['lateralization']],
    ['종로', ['r-to-n'], ['lateralization']],
    ['국립', ['r-to-n', 'nasalization']],
    ['같이', ['palatalization'], ['liaison']],
    ['회의', ['ui-vowel']],
    ['의자', ['voicing'], ['ui-vowel']],
    ['바지', ['voicing']],
    ['없어요', ['double-final', 'liaison', 'tensing']],
    ['은행', ['h-drop']],
    ['꽃잎', ['n-insertion']],
    ['나라', [], ['liaison', 'voicing', 'final-seven']],
  ];
  it.each(cases)('%s', (word, must, mustNot = []) => {
    const { rules } = p(word);
    must.forEach((r) => expect(rules).toContain(r));
    mustNot.forEach((r) => expect(rules).not.toContain(r));
  });

  it('reports rules in importance order', () => {
    expect(p('없어요').rules).toEqual(['liaison', 'tensing', 'double-final']);
  });
});

describe('pronounce – step-by-step derivation', () => {
  /** "옷장 → [옫장] (koncová ㅅ = t) → [옫짱] (po t je ㅈ napäté)" */
  const chain = (word: string) => [word, ...p(word).steps.map((s) => `[${s.hangul}] (${s.note})`)].join(' → ');

  const GOLDEN_STEPS: [string, string, RuleId[]][] = [
    ['옷장', '옷장 → [옫장] (koncová ㅅ = t) → [옫짱] (po t je ㅈ napäté)', ['final-seven', 'tensing']],
    ['옷이', '옷이 → [오시] (ㅅ sa presunie do ďalšej slabiky)', ['liaison']],
    ['꽃집', '꽃집 → [꼳집] (koncová ㅊ = t) → [꼳찝] (po t je ㅈ napäté)', ['final-seven', 'tensing']],
    ['낮잠', '낮잠 → [낟잠] (koncová ㅈ = t) → [낟짬] (po t je ㅈ napäté)', ['final-seven', 'tensing']],
    ['숙제', '숙제 → [숙쩨] (po k je ㅈ napäté)', ['tensing']],
    ['국적', '국적 → [국쩍] (po k je ㅈ napäté)', ['tensing']],
    ['없어요', '없어요 → [업서요] (z ㅄ ostáva ㅂ; ㅅ sa presunie do ďalšej slabiky) → [업써요] (po p je ㅅ napäté)', ['double-final', 'liaison', 'tensing']],
    ['한국말', '한국말 → [한궁말] (koncové k pred ㅁ → ŋ (ㅇ))', ['nasalization', 'voicing']],
    ['읽다', '읽다 → [익다] (z koncovky ㄺ zaznie len ㄱ = k) → [익따] (po k je ㄷ napäté)', ['double-final', 'tensing']],
  ];
  it.each(GOLDEN_STEPS)('%s', (word, expected, sequence) => {
    expect(chain(word)).toBe(expected);
    expect(p(word).sequence).toEqual(sequence);
  });

  it('ends with the pronounced form and lists every reported rule', () => {
    for (const [word] of GOLDEN) {
      const r = p(word);
      if (r.steps.length) expect(r.steps[r.steps.length - 1].hangul).toBe(r.hangul);
      expect([...r.sequence].sort()).toEqual([...r.rules].sort());
    }
  });

  it('tracks words of a sentence one after another', () => {
    expect(p('옷장 있어요').steps.map((s) => s.hangul)).toEqual(['옫장 있어요', '옫짱 있어요', '옫짱 이써요']);
  });

  it('shows dictionary respellings as one step', () => {
    expect(p('태권도').steps).toEqual([{ hangul: '태꿘도', rules: ['tensing'], note: 'výslovnosť podľa slovníka (výnimka)' }]);
  });
});

describe('pronounce – other behaviour', () => {
  it('reads the possessive particle 의 as e in the overridden phrases', () => {
    expect(p('선생님의 책').pronunciation).toBe('sŏn-seŋ-ni-me čhek');
    expect(p('미나 씨의 가방').pronunciation).toMatch(/šši-e /);
  });

  it('returns the pronounced Hangul form', () => {
    expect(p('한국말').hangul).toBe('한궁말');
    expect(p('학생').hangul).toBe('학쌩');
    expect(p('같이').hangul).toBe('가치');
  });

  it('does not apply rules across spaces', () => {
    expect(p('밥 먹어요').pronunciation).toBe('pap mŏ-gŏ-jo');
  });

  it('passes non-Hangul characters through', () => {
    expect(p('물 주세요.').pronunciation).toBe('mul ču-se-jo.');
    expect(p('').pronunciation).toBe('');
  });

  it('exact pronunciation overrides win over the engine', () => {
    expect(pronounce('학생', { 학생: { pronunciation: 'x', rules: ['voicing'] } })).toMatchObject({
      pronunciation: 'x',
      rules: ['voicing'],
    });
  });
});

describe('jamo', () => {
  it('round-trips syllables', () => {
    for (const ch of '한국말없앉읽의') expect(compose(decompose(ch)!)).toBe(ch);
  });
  it('detects 받침', () => {
    expect(hasBatchim('우산')).toBe(true);
    expect(hasBatchim('의자')).toBe(false);
    expect(hasBatchim('선생님?')).toBe(true);
  });
});
