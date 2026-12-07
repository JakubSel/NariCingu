// Values of scene variables ({d1}, {f1} …): Korean word and the Slovak forms the translations need
// (n = nominative, a = accusative, one = "one piece of it").

import type { VarOption } from '../../lib/scenes/types.ts';

export const DRINKS: readonly VarOption[] = [
  { ko: '커피', sk: { n: 'káva', a: 'kávu' } },
  { ko: '주스', sk: { n: 'džús', a: 'džús' } },
  { ko: '콜라', sk: { n: 'kola', a: 'kolu' } },
  { ko: '우유', sk: { n: 'mlieko', a: 'mlieko' } },
  { ko: '물', sk: { n: 'voda', a: 'vodu' } },
];

export const FRUITS: readonly VarOption[] = [
  { ko: '사과', sk: { n: 'jablko', a: 'jablko', one: 'jedno jablko' } },
  { ko: '딸기', sk: { n: 'jahoda', a: 'jahodu', one: 'jednu jahodu' } },
  { ko: '바나나', sk: { n: 'banán', a: 'banán', one: 'jeden banán' } },
  { ko: '오렌지', sk: { n: 'pomaranč', a: 'pomaranč', one: 'jeden pomaranč' } },
];

/** Jobs (course words) for "Are you a …?" questions; never the learner's own job. */
export const JOBS: readonly VarOption[] = [
  { ko: '의사', sk: { n: 'lekár / lekárka' } },
  { ko: '요리사', sk: { n: 'kuchár / kuchárka' } },
  { ko: '기자', sk: { n: 'novinár / novinárka' } },
  { ko: '군인', sk: { n: 'vojak / vojačka' } },
  { ko: '회사원', sk: { n: 'zamestnanec vo firme' } },
  { ko: '은행원', sk: { n: 'bankový úradník / úradníčka' } },
  { ko: '배우', sk: { n: 'herec / herečka' } },
];

/** Jobs that can be drawn as a badge next to a person (scene G). */
export const PEOPLE_JOBS: readonly VarOption[] = [
  { ko: '의사', sk: { n: 'lekár / lekárka' } },
  { ko: '요리사', sk: { n: 'kuchár / kuchárka' } },
  { ko: '가수', sk: { n: 'spevák / speváčka' } },
];

/** OpenMoji badge of a job in the people picture (bundled code points). */
export const JOB_BADGE: Record<string, { code: string; sk: string }> = {
  의사: { code: '1F3E5', sk: 'pri nemocnici' },
  요리사: { code: '1F37D', sk: 's tanierom a príborom' },
  가수: { code: '1F3A4', sk: 's mikrofónom' },
  선생님: { code: '1F4DA', sk: 's knihami' },
};
