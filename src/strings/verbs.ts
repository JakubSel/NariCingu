// Slovak texts of the verb conjugation: rule names, step explanations, form names, helper and exercises.
// Kept apart from sk.ts because the step texts are functions of the engine's step data.

import type { IrregularKind, VerbForm, VerbRuleId, VerbStep } from '../lib/verbs/conjugate.ts';

/** Short rule names: rule chips and the options of "Ktoré pravidlo?". */
export const VERB_RULE_SK: Record<VerbRuleId, string> = {
  stem: 'Kmeň = slovníkový tvar bez 다',
  'ending-a': 'V poslednej slabike kmeňa je ㅏ alebo ㅗ → 아요',
  'ending-eo': 'V poslednej slabike kmeňa je iná samohláska → 어요',
  'ending-hae': 'Kmeň končí na 하 → 해요',
  'merge-same': 'Rovnaké samohlásky splynú: 가 + 아요 → 가요',
  'merge-ae': 'ㅐ + 어 splynie: 보내 + 어요 → 보내요',
  'merge-wa': 'ㅗ + 아 → ㅘ: 보 + 아요 → 봐요',
  'merge-wo': 'ㅜ + 어 → ㅝ: 배우 + 어요 → 배워요',
  'merge-yeo': 'ㅣ + 어 → ㅕ: 마시 + 어요 → 마셔요',
  'merge-wae': 'ㅚ + 어 → ㅙ: 되 + 어요 → 돼요',
  'question-intonation': 'Otázka v 해요체 = rovnaký tvar so stúpavou intonáciou',
  'formal-mnida': 'Kmeň končí na samohlásku → ㅂ니다 / ㅂ니까',
  'formal-seumnida': 'Kmeň končí na spoluhlásku → 습니다 / 습니까',
  copula: '이다: 이에요 / 예요, formálne 입니다',
  aniyeyo: '아니다 → 아니에요',
  'irregular-eu': 'Nepravidelné: ㅡ vypadne (쓰다 → 써요)',
  'irregular-l': 'Nepravidelné: ㄹ vypadne pred ㅂ (알다 → 압니다)',
  'irregular-b': 'Nepravidelné: ㅂ → 우 (춥다 → 추워요)',
  'irregular-d': 'Nepravidelné: ㄷ → ㄹ (듣다 → 들어요)',
  'irregular-s': 'Nepravidelné: ㅅ vypadne (낫다 → 나아요)',
  'irregular-reu': 'Nepravidelné: 르 → ㄹ라 / ㄹ러 (모르다 → 몰라요)',
};

export const IRREGULAR_SK: Record<IrregularKind, string> = {
  eu: 'ㅡ-nepravidelné',
  l: 'ㄹ-sloveso',
  b: 'ㅂ-nepravidelné',
  d: 'ㄷ-nepravidelné',
  s: 'ㅅ-nepravidelné',
  reu: '르-nepravidelné',
};

export const VERB_FORM_SK: Record<VerbForm, string> = {
  polite: 'neformálne zdvorilo (해요체)',
  politeQuestion: 'neformálne zdvorilo – otázka',
  formal: 'formálne (합쇼체)',
  formalQuestion: 'formálne – otázka',
};

/** One line of the step-by-step explanation. */
export function stepSk(s: VerbStep): string {
  switch (s.kind) {
    case 'stem':
      return `${s.from} → kmeň ${s.to} (odtrhni 다)`;
    case 'ending':
      if (s.rule === 'ending-hae') return `kmeň končí na 하 → pridaj 여요: ${s.to}`;
      if (s.rule === 'formal-mnida') return `kmeň končí na samohlásku → ${s.ending}: ${s.to}`;
      if (s.rule === 'formal-seumnida') return `kmeň končí na spoluhlásku ${s.vowel} → ${s.ending}: ${s.to}`;
      if (s.rule === 'copula') return `${s.from} → ${s.to}`;
      if (s.rule === 'aniyeyo') return `아니다 má tvar 아니에요`;
      return `posledná samohláska kmeňa ${s.vowel} → ${s.ending}: ${s.to}`;
    case 'join':
      return `${s.from} → ${s.to}`;
    case 'contract':
      return `${s.from} → ${s.to} (stiahne sa)`;
    case 'irregular':
      return `${s.from} → ${s.to} (${VERB_RULE_SK[s.rule].replace(/ \(.*\)$/, '')})`;
    case 'question':
      return `otázka: ${s.to} – len stúpavá intonácia`;
  }
}

export const verbSk = {
  exercise: {
    make: (form: VerbForm) => `Utvor tvar: ${VERB_FORM_SK[form]}`,
    rule: 'Prečo je to tak?',
    back: 'Slovníkový tvar?',
    build: (form: VerbForm) => `Poskladaj: ${VERB_FORM_SK[form]}`,
    practice: 'sloveso z príkladov na hodine (mimo slovnej zásoby)',
    steps: 'Postup',
  },
  unusual: (standard: string) => `Správne, ale nezvyčajné – bežne sa hovorí ${standard}.`,
  notTaught: 'Toto sa na hodine ešte nebralo.',
  uncertain: 'Pozor: slovesá na ㅂ, ㄷ, ㅅ alebo ㅎ môžu byť nepravidelné. Over si tvar v slovníku.',
  helper: {
    title: 'Časovanie slovesa',
    subtitle: 'Napíš sloveso v slovníkovom tvare (na -다) a uvidíš kmeň, tvary a postup.',
    placeholder: 'napr. 먹다, 마시다, 공부하다',
    invalid: 'Napíš sloveso v slovníkovom tvare – po kórejsky a na konci 다 (napr. 가다).',
    stem: 'Kmeň',
    steps: 'Postup',
    formalOff: 'Formálne tvary (ㅂ니다 / 습니다) sú doplnok z hodiny.',
  },
};
