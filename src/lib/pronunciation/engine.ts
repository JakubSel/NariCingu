// Hangul -> Slovak-friendly phonetic transcription.
//
// Pipeline per word (space-separated chunk), on a working copy of the syllables:
//   A. boundary rules: ㅎ (aspiration / h-drop), palatalization, liaison (incl. double finals)
//   B. neutralization of the remaining finals to the 7 representative sounds
//   C. ㄹ assimilation (lateralization, ㄹ -> ㄴ)
//   D. nasalization
//   E. tensing
//   F. Latin transcription (voicing, ㄹ r/l, ㅅ -> š, vowels)
// Rules are applied inside a word only, never across spaces.

import { compose, decompose, type Syllable } from './jamo.ts';

export type RuleId =
  | 'final-seven'
  | 'liaison'
  | 'nasalization'
  | 'tensing'
  | 'aspiration'
  | 'h-drop'
  | 'lateralization'
  | 'r-to-n'
  | 'palatalization'
  | 'ui-vowel'
  | 'voicing'
  | 'double-final'
  | 'n-insertion';

/** Rules in order of importance for learners (also the order of sections in the Rules tab). */
export const RULE_ORDER: readonly RuleId[] = [
  'final-seven',
  'liaison',
  'nasalization',
  'tensing',
  'aspiration',
  'h-drop',
  'lateralization',
  'r-to-n',
  'palatalization',
  'ui-vowel',
  'voicing',
  'double-final',
  'n-insertion',
];

export interface Override {
  /** Pronounced form written in Hangul (e.g. 태권도 -> 태꿘도). Composes with particles: 태권도를 -> 태꿘도를. */
  respell?: string;
  /** Exact transcription for the whole word; wins over everything. */
  pronunciation?: string;
  alt?: string;
  rules?: RuleId[];
}

export type Overrides = Record<string, Override>;

export interface PronunciationResult {
  /** Careful (standard) pronunciation, e.g. "hak-sseŋ". */
  pronunciation: string;
  /** Colloquial / fast-speech form when it differs, e.g. 은행 -> "ŭ-neŋ". */
  alt?: string;
  /** Pronounced form in Hangul, e.g. 한국말 -> 한궁말. */
  hangul: string;
  /** Rules that changed the sound (careful or colloquial form), in RULE_ORDER. */
  rules: RuleId[];
}

/* ---------- tables ---------- */

const INITIAL_LATIN: Record<string, string> = {
  ㄱ: 'k', ㄲ: 'kk', ㄴ: 'n', ㄷ: 't', ㄸ: 'tt', ㄹ: 'r', ㅁ: 'm', ㅂ: 'p', ㅃ: 'pp', ㅅ: 's',
  ㅆ: 'ss', ㅇ: '', ㅈ: 'č', ㅉ: 'čč', ㅊ: 'čh', ㅋ: 'kh', ㅌ: 'th', ㅍ: 'ph', ㅎ: 'h',
};
const VOICED_LATIN: Record<string, string> = { ㄱ: 'g', ㄷ: 'd', ㅂ: 'b', ㅈ: 'dž' };
const VOWEL_LATIN: Record<string, string> = {
  ㅏ: 'a', ㅐ: 'e', ㅑ: 'ja', ㅒ: 'je', ㅓ: 'ŏ', ㅔ: 'e', ㅕ: 'jŏ', ㅖ: 'je', ㅗ: 'o', ㅘ: 'wa', ㅙ: 'we',
  ㅚ: 'we', ㅛ: 'jo', ㅜ: 'u', ㅝ: 'wŏ', ㅞ: 'we', ㅟ: 'wi', ㅠ: 'ju', ㅡ: 'ŭ', ㅢ: 'ŭi', ㅣ: 'i',
};
const FINAL_LATIN: Record<string, string> = { ㄱ: 'k', ㄴ: 'n', ㄷ: 't', ㄹ: 'l', ㅁ: 'm', ㅂ: 'p', ㅇ: 'ŋ' };

const Y_VOWELS = new Set(['ㅑ', 'ㅒ', 'ㅕ', 'ㅖ', 'ㅛ', 'ㅠ']);
const SONORANT_FINALS = new Set(['ㄴ', 'ㄹ', 'ㅁ', 'ㅇ']);
const STOP_FINALS = new Set(['ㄱ', 'ㄷ', 'ㅂ']);
const TENSE: Record<string, string> = { ㄱ: 'ㄲ', ㄷ: 'ㄸ', ㅂ: 'ㅃ', ㅅ: 'ㅆ', ㅈ: 'ㅉ' };
const ASPIRATE: Record<string, string> = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅂ: 'ㅍ', ㅈ: 'ㅊ' };
const NASAL: Record<string, string> = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' };

/** Double final -> [stays in this syllable, moves to the next one] (liaison). */
const SPLIT: Record<string, [string, string]> = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'],
  ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅄ: ['ㅂ', 'ㅅ'],
};
/** Double final before a consonant -> the single sound that is pronounced (basic cases). */
const DOUBLE_NEUTRAL: Record<string, string> = {
  ㄳ: 'ㄱ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄺ: 'ㄱ', ㄻ: 'ㅁ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㄿ: 'ㅂ', ㅀ: 'ㄹ', ㅄ: 'ㅂ',
};
/** Single final -> one of the 7 representative sounds. */
const NEUTRAL: Record<string, string> = {
  ㄱ: 'ㄱ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄴ: 'ㄴ', ㄷ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ',
  ㅎ: 'ㄷ', ㄹ: 'ㄹ', ㅁ: 'ㅁ', ㅂ: 'ㅂ', ㅍ: 'ㅂ', ㅇ: 'ㅇ',
};
/** Final consonant meeting a following ㅎ -> aspirated initial (remainder stays as final). */
const FINAL_PLUS_H: Record<string, [string, string]> = {
  ㄱ: ['', 'ㅋ'], ㄲ: ['', 'ㅋ'], ㅋ: ['', 'ㅋ'], ㄺ: ['ㄹ', 'ㅋ'],
  ㄷ: ['', 'ㅌ'], ㅅ: ['', 'ㅌ'], ㅆ: ['', 'ㅌ'], ㅌ: ['', 'ㅌ'], ㅈ: ['', 'ㅊ'], ㅊ: ['', 'ㅊ'], ㄵ: ['ㄴ', 'ㅊ'],
  ㅂ: ['', 'ㅍ'], ㅍ: ['', 'ㅍ'], ㄼ: ['ㄹ', 'ㅍ'],
};

/* ---------- phonological passes ---------- */

interface Work extends Syllable {
  /** Following ㄱㄷㅅㅈ becomes tense (verb stems ending in ㄵ ㄻ, ㄺ before ㄱ). */
  tenseNext?: boolean;
}

function applyRules(input: Syllable[], dropH: boolean, rules: Set<RuleId>): Work[] {
  const s: Work[] = input.map((x) => ({ ...x }));
  const n = s.length;

  // A. ㅎ, palatalization, liaison
  for (let i = 0; i < n - 1; i++) {
    const a = s[i];
    const b = s[i + 1];

    if (a.fin === 'ㅎ' || a.fin === 'ㄶ' || a.fin === 'ㅀ') {
      const rest = a.fin === 'ㅎ' ? '' : a.fin === 'ㄶ' ? 'ㄴ' : 'ㄹ';
      if (a.fin !== 'ㅎ') rules.add('double-final');
      if (ASPIRATE[b.ini] && b.ini !== 'ㅂ') {
        b.ini = ASPIRATE[b.ini];
        a.fin = rest;
        rules.add('aspiration');
      } else if (b.ini === 'ㅅ') {
        b.ini = 'ㅆ';
        a.fin = rest;
        rules.add('tensing');
      } else if (b.ini === 'ㅇ') {
        a.fin = rest;
        rules.add('h-drop');
      } else if (b.ini === 'ㄴ') {
        a.fin = rest || 'ㄴ';
        if (!rest) rules.add('nasalization');
      }
    } else if (b.ini === 'ㅎ' && a.fin) {
      const plusH = FINAL_PLUS_H[a.fin];
      if (plusH) {
        if (a.fin === 'ㄷ' && b.vow === 'ㅣ') {
          b.ini = 'ㅊ';
          rules.add('palatalization');
        } else {
          b.ini = plusH[1];
        }
        if (a.fin.length && DOUBLE_NEUTRAL[a.fin]) rules.add('double-final');
        a.fin = plusH[0];
        rules.add('aspiration');
      } else if (dropH && SONORANT_FINALS.has(a.fin)) {
        b.ini = 'ㅇ';
        rules.add('h-drop');
      }
    }

    if (b.ini === 'ㅇ' && b.vow === 'ㅣ' && (a.fin === 'ㄷ' || a.fin === 'ㅌ' || a.fin === 'ㄾ')) {
      b.ini = a.fin === 'ㄷ' ? 'ㅈ' : 'ㅊ';
      a.fin = a.fin === 'ㄾ' ? 'ㄹ' : '';
      rules.add('palatalization');
    }

    if (b.ini === 'ㅇ' && a.fin && a.fin !== 'ㅇ') {
      const split = SPLIT[a.fin];
      if (split) {
        [a.fin, b.ini] = split;
        rules.add('double-final');
      } else {
        b.ini = a.fin;
        a.fin = '';
      }
      rules.add('liaison');
    }
  }

  // B. neutralization
  for (let i = 0; i < n; i++) {
    const a = s[i];
    if (!a.fin) continue;
    const next = s[i + 1];
    if (DOUBLE_NEUTRAL[a.fin]) {
      rules.add('double-final');
      if (a.fin === 'ㄺ' && next?.ini === 'ㄱ') {
        a.fin = 'ㄹ';
        a.tenseNext = true;
      } else {
        if (a.fin === 'ㄵ' || a.fin === 'ㄻ') a.tenseNext = true;
        a.fin = DOUBLE_NEUTRAL[a.fin];
      }
    } else if (NEUTRAL[a.fin] !== a.fin) {
      a.fin = NEUTRAL[a.fin];
      rules.add('final-seven');
    }
  }

  // C. ㄹ assimilation
  for (let i = 0; i < n - 1; i++) {
    const a = s[i];
    const b = s[i + 1];
    if (b.ini === 'ㄹ') {
      if (a.fin === 'ㄴ') {
        a.fin = 'ㄹ';
        rules.add('lateralization');
      } else if (a.fin === 'ㅁ' || a.fin === 'ㅇ' || STOP_FINALS.has(a.fin)) {
        b.ini = 'ㄴ';
        rules.add('r-to-n');
      }
    } else if (a.fin === 'ㄹ' && b.ini === 'ㄴ') {
      b.ini = 'ㄹ';
      rules.add('lateralization');
    }
  }

  // D. nasalization
  for (let i = 0; i < n - 1; i++) {
    const a = s[i];
    const b = s[i + 1];
    if (STOP_FINALS.has(a.fin) && (b.ini === 'ㄴ' || b.ini === 'ㅁ')) {
      a.fin = NASAL[a.fin];
      rules.add('nasalization');
    }
  }

  // E. tensing
  for (let i = 0; i < n - 1; i++) {
    const a = s[i];
    const b = s[i + 1];
    const tenses = STOP_FINALS.has(a.fin) ? TENSE[b.ini] : a.tenseNext && b.ini !== 'ㅂ' ? TENSE[b.ini] : undefined;
    if (tenses) {
      b.ini = tenses;
      rules.add('tensing');
    }
  }

  return s;
}

/* ---------- Latin transcription ---------- */

function toLatin(s: Work[], rules: Set<RuleId>, colloquial = false): string {
  return s
    .map((syl, i) => {
      const prev = i > 0 ? s[i - 1] : undefined;
      const prevVoiced = !!prev && (prev.fin === '' || SONORANT_FINALS.has(prev.fin));

      let ini: string;
      let vow = VOWEL_LATIN[syl.vow];
      if (VOICED_LATIN[syl.ini] && prevVoiced) {
        ini = VOICED_LATIN[syl.ini];
        rules.add('voicing');
      } else if (syl.ini === 'ㄹ') {
        ini = prev?.fin === 'ㄹ' ? 'l' : 'r';
      } else if ((syl.ini === 'ㅅ' || syl.ini === 'ㅆ') && (syl.vow === 'ㅣ' || Y_VOWELS.has(syl.vow))) {
        ini = syl.ini === 'ㅅ' ? 'š' : 'šš';
      } else {
        ini = INITIAL_LATIN[syl.ini];
      }

      // š / č already contain the "j" glide: 셔 -> šŏ, 져 -> čŏ
      if (/[šč]/.test(ini) && Y_VOWELS.has(syl.vow)) vow = vow.replace(/^j/, '');
      // ㅖ after a consonant is a plain e: 시계 -> ši-ge
      if (syl.vow === 'ㅖ' && syl.ini !== 'ㅇ') vow = 'e';
      // 예 inside a word (의자예요) is je in careful speech, but usually e in everyday speech
      if (colloquial && syl.vow === 'ㅖ' && syl.ini === 'ㅇ' && i > 0) vow = 'e';
      // ㅢ: ŭi only at the start of a word without a consonant; otherwise i
      if (syl.vow === 'ㅢ' && (i > 0 || syl.ini !== 'ㅇ')) {
        vow = 'i';
        rules.add('ui-vowel');
      }

      return ini + vow + (syl.fin ? FINAL_LATIN[syl.fin] ?? '' : '');
    })
    .join('-');
}

/* ---------- public API ---------- */

function findOverride(chunk: string, overrides: Overrides): [string, Override] | undefined {
  let best: [string, Override] | undefined;
  for (const [key, ov] of Object.entries(overrides)) {
    if (!ov.respell && chunk !== key) continue;
    if (chunk.startsWith(key) && (!best || key.length > best[0].length)) best = [key, ov];
  }
  return best;
}

interface Piece {
  latin: string;
  alt: string;
  hangul: string;
}

function transcribeRun(run: string, rules: Set<RuleId>): Piece {
  const syls = [...run].map((ch) => decompose(ch)!);
  const careful = applyRules(syls, false, rules);
  // The colloquial pass only contributes h-drop; its knock-on effects (e.g. liaison in 으냉) are not reported.
  const colloquialRules = new Set<RuleId>();
  const colloquial = applyRules(syls, true, colloquialRules);
  if (colloquialRules.has('h-drop')) rules.add('h-drop');
  return {
    latin: toLatin(careful, rules),
    alt: toLatin(colloquial, new Set(), true),
    hangul: careful.map(compose).join(''),
  };
}

function transcribeChunk(chunk: string, overrides: Overrides, rules: Set<RuleId>): Piece {
  const ov = findOverride(chunk, overrides);
  if (ov?.[1].pronunciation && ov[0] === chunk) {
    ov[1].rules?.forEach((r) => rules.add(r));
    return { latin: ov[1].pronunciation, alt: ov[1].alt ?? ov[1].pronunciation, hangul: ov[1].respell ?? chunk };
  }
  let text = chunk;
  if (ov?.[1].respell) {
    text = ov[1].respell + chunk.slice(ov[0].length);
    ov[1].rules?.forEach((r) => rules.add(r));
  }
  // Hangul runs are transcribed; punctuation and other characters pass through unchanged.
  const out: Piece = { latin: '', alt: '', hangul: '' };
  for (const part of text.split(/([가-힣]+)/)) {
    if (!part) continue;
    const p = /[가-힣]/.test(part) ? transcribeRun(part, rules) : { latin: part, alt: part, hangul: part };
    out.latin += p.latin;
    out.alt += p.alt;
    out.hangul += p.hangul;
  }
  if (ov?.[1].alt && ov[0] === chunk) out.alt = ov[1].alt;
  return out;
}

/**
 * Transcribe Korean text. Words (space-separated) are processed independently.
 * Overrides win over the engine (see src/data/pronunciation-overrides.json).
 */
export function pronounce(text: string, overrides: Overrides = {}): PronunciationResult {
  const rules = new Set<RuleId>();
  const pieces = text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((chunk) => transcribeChunk(chunk, overrides, rules));
  const pronunciation = pieces.map((p) => p.latin).join(' ');
  const alt = pieces.map((p) => p.alt).join(' ');
  return {
    pronunciation,
    alt: alt !== pronunciation ? alt : undefined,
    hangul: pieces.map((p) => p.hangul).join(' '),
    rules: RULE_ORDER.filter((r) => rules.has(r)),
  };
}
