import { describe, expect, it } from 'vitest';
import { attach, demonstrative, formalPresent, particle, pickerForms, politePresent, swappedParticle, wrongPolitePresent } from './forms.ts';

describe('particles', () => {
  it.each([
    ['학생', 'topic', '학생은'],
    ['의사', 'topic', '의사는'],
    ['우산', 'subject', '우산이'],
    ['의자', 'subject', '의자가'],
    ['저', 'subject', '제가'],
    ['나', 'subject', '내가'],
    ['누구', 'subject', '누가'],
    ['이거', 'subject', '이게'],
    ['뭐', 'subject', '뭐가'],
    ['누구', 'object', '누구를'],
    ['마이클', 'subject', '마이클이'],
    ['마이클', 'object', '마이클을'],
    ['저', 'topic', '저는'],
    ['책', 'and', '책과'],
    ['의자', 'and', '의자와'],
    ['마이클', 'topic', '마이클은'],
    ['마이클', 'copula', '마이클이에요'],
    ['커피', 'object', '커피를'],
    ['물', 'object', '물을'],
  ] as const)('%s + %s → %s', (w, k, out) => {
    expect(attach(w, k)).toBe(out);
  });

  it('swaps consonant and vowel forms', () => {
    expect(swappedParticle('학생', 'copula')).toBe('예요');
    expect(swappedParticle('의사', 'and')).toBe('과');
    expect(particle('스포츠 센터', 'topic')).toBe('는');
  });
});

describe('particle picker', () => {
  it.each([
    ['책', 'topic', ['책은']],
    ['의자', 'subject', ['의자가']],
    ['저', 'subject', ['제가']],
    ['저', 'topic', ['저는']],
    ['이것', 'subject', ['이것이', '이게']],
    ['이거', 'topic', ['이건', '이거는']],
    ['그거', 'object', ['그걸', '그거를']],
    ['누구', 'topic', []],
    ['누구', 'subject', ['누가']],
    ['뭐', 'subject', ['뭐가']],
  ] as const)('%s %s', (word, kind, forms) => {
    expect(pickerForms(word, kind)).toEqual(forms);
  });
});

describe('demonstratives', () => {
  it('contracts 것 forms', () => {
    expect(demonstrative('near', 'subject')).toEqual({ full: '이것이', short: '이게' });
    expect(demonstrative('listener', 'topic')).toEqual({ full: '그것은', short: '그건', shortAlt: '그거는' });
    expect(demonstrative('far', 'alone').short).toBe('저거');
    expect(demonstrative('near', 'object').short).toBe('이걸');
  });
});

describe('verb forms', () => {
  it.each([
    ['가다', '가요', '갑니다'],
    ['보다', '봐요', '봅니다'],
    ['먹다', '먹어요', '먹습니다'],
    ['읽다', '읽어요', '읽습니다'],
    ['마시다', '마셔요', '마십니다'],
    ['배우다', '배워요', '배웁니다'],
    ['공부하다', '공부해요', '공부합니다'],
    ['쉬다', '쉬어요', '쉽니다'],
    ['가르치다', '가르쳐요', '가르칩니다'],
    ['자다', '자요', '잡니다'],
    ['만나다', '만나요', '만납니다'],
    ['있다', '있어요', '있습니다'],
    ['없다', '없어요', '없습니다'],
    ['살다', '살아요', '삽니다'],
    ['보내다', '보내요', '보냅니다'],
  ])('%s → %s / %s', (dict, polite, formal) => {
    expect(politePresent(dict)).toBe(polite);
    expect(formalPresent(dict)).toBe(formal);
  });

  it('builds formal questions', () => {
    expect(formalPresent('있다', true)).toBe('있습니까');
    expect(formalPresent('자다', true)).toBe('잡니까');
  });

  it('produces the typical wrong ending', () => {
    expect(wrongPolitePresent('먹다')).toBe('먹아요');
    expect(wrongPolitePresent('살다')).toBe('살어요');
    expect(wrongPolitePresent('공부하다')).toBe('공부하요');
    expect(wrongPolitePresent('마시다')).toBeNull();
  });
});
