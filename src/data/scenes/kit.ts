// Turns that several scenes share (introductions, yes / no with 안, greetings).

import type { AskTurn, RoleRef } from '../../lib/scenes/types.ts';

/** 이름이 뭐예요? → 제 이름은 {name}이에요/예요. */
export const nameAsk = (who: RoleRef): AskTurn => ({
  kind: 'ask',
  id: 'name',
  who,
  task: 'Povedz, ako sa voláš.',
  topics: ['introductions', 'copula-ieyo'],
  answers: [{ ko: '제 이름 +은 {name} +(이에요).', sk: 'Volám sa {name}.', variants: ['{name} +(이에요).', '저 +는 {name} +(이에요).'] }],
  wrong: [
    { ko: '제 이름 +은 {name} +(!이에요).', trap: 'ending-copula' },
    { ko: '제 이름 +는 {name} +(이에요).', trap: 'ending-topic' },
    { ko: '저 이름 +은 {name} +(이에요).', trap: 'je-possessive' },
  ],
});

/** 만나서 반가워요. → 저도 만나서 반가워요. */
export const niceAsk = (who: RoleRef): AskTurn => ({
  kind: 'ask',
  id: 'nice',
  who,
  task: 'Odpovedz, že aj teba teší.',
  topics: ['introductions'],
  answers: [{ ko: '저도_만나서_반가워요.', sk: 'Aj mňa teší.' }],
  wrong: [
    { ko: '안녕히_가세요.', sk: 'Dovidenia (choď v pokoji).', trap: 'goodbye-stay-go', note: 'Ešte sa nelúčite – práve ste sa zoznámili.' },
    { ko: '감사합니다.', sk: 'Ďakujem.', note: '감사합니다 = ďakujem. Na 만나서 반가워요 odpovieš 저도 만나서 반가워요 („aj mňa teší“).' },
  ],
});

/** X에 가요? → 네, X에 가요. / 아니요, X에 안 가요. (open, sets `flag` for yes) */
export const goAsk = (id: string, who: RoleRef, place: string, placeSk: string, flag: string): AskTurn => ({
  kind: 'ask',
  id,
  who,
  task: `Odpovedz, či ideš ${placeSk}.`,
  topics: ['negation-an', 'destination-e-gayo'],
  answers: [
    { ko: `네, ${place} +에 가요.`, sk: `Áno, idem ${placeSk}.`, intent: 'Áno', set: flag, variants: ['네, 가요.'] },
    { ko: `아니요, ${place} +에 안 가요.`, sk: `Nie, nejdem ${placeSk}.`, intent: 'Nie', variants: ['아니요, 안 가요.'] },
  ],
  wrong: [
    { ko: `네, ${place} +에 안 가요.`, sk: `Áno, nejdem ${placeSk}.`, trap: 'yes-no-polarity' },
    { ko: `아니요, ${place} +에 가요.`, sk: `Nie, idem ${placeSk}.`, trap: 'yes-no-polarity' },
    { ko: `아니요, 안 ${place} +에 가요.`, trap: 'an-position', for: 1 },
    { ko: `네, ${place} +에서 가요.`, trap: 'e-vs-eseo', for: 0 },
    { ko: `네, ${place} +에 가아요.`, trap: 'verb-missing-contraction', for: 0 },
  ],
});

/** Agreeing with a plan: 네, 좋아요! */
export const agreeAsk = (id: string, who: RoleRef, task = 'Súhlas.'): AskTurn => ({
  kind: 'ask',
  id,
  who,
  task,
  hint: '좋아요',
  topics: ['introductions'],
  answers: [{ ko: '네, 좋아요!', sk: 'Áno, super!' }],
  wrong: [
    { ko: '아니요, 좋아요!', sk: 'Nie, super!', trap: 'yes-no-polarity' },
    { ko: '네, 안녕히_가세요.', sk: 'Áno, dovidenia (choď v pokoji).', trap: 'goodbye-stay-go', note: 'Ešte sa nelúčite.' },
  ],
});
