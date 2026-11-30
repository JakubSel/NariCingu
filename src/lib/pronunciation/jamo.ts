// Hangul syllable <-> jamo conversion. Pure, no dependencies (also used by Node scripts).

export const INITIALS = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
export const VOWELS = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
export const FINALS = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

const BASE = 0xac00;
const LAST = 0xd7a3;

export interface Syllable {
  ini: string;
  vow: string;
  fin: string;
}

export function isSyllable(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return c >= BASE && c <= LAST;
}

export function decompose(ch: string): Syllable | null {
  if (!ch || !isSyllable(ch)) return null;
  const code = ch.charCodeAt(0) - BASE;
  return {
    ini: INITIALS[Math.floor(code / 588)],
    vow: VOWELS[Math.floor((code % 588) / 28)],
    fin: FINALS[code % 28],
  };
}

export function compose({ ini, vow, fin }: Syllable): string {
  const i = INITIALS.indexOf(ini);
  const v = VOWELS.indexOf(vow);
  const f = FINALS.indexOf(fin);
  if (i < 0 || v < 0 || f < 0) throw new Error(`Invalid jamo: ${ini}${vow}${fin}`);
  return String.fromCharCode(BASE + i * 588 + v * 28 + f);
}

/** Last Hangul syllable of the word, ignoring trailing punctuation and spaces. */
function lastSyllable(word: string): Syllable | null {
  const chars = [...word];
  for (let i = chars.length - 1; i >= 0; i--) {
    const s = decompose(chars[i]);
    if (s) return s;
  }
  return null;
}

/** True when the word ends in a final consonant (받침). */
export function hasBatchim(word: string): boolean {
  return !!lastSyllable(word)?.fin;
}

/** True when the word ends in ㄹ 받침 (matters for particles like (으)로). */
export function endsInRieul(word: string): boolean {
  return lastSyllable(word)?.fin === 'ㄹ';
}
