// Characters of the scenes: a role (named in Slovak), a drawn accessory, face colours for the light and
// the dark theme, and a textbook person. With the TWICE setting a TWICE member may play the role
// (role-play, "Momo · hrá baristku"); the K-drama partners are always fictional.

import { NAME_SETS } from '../exercises/names';
import { shuffle } from '../../lib/utils';

export type Accessory = 'star-mic' | 'cap' | 'headphones' | 'glasses' | 'headscarf' | 'beanie' | 'scarf';

export type CharacterId = 'idol' | 'barista' | 'friend' | 'roommate' | 'teacher' | 'seller' | 'classmate' | 'partner-m' | 'partner-f';

export interface CharacterDef {
  id: CharacterId;
  /** Slovak role: feminine, masculine, and the feminine accusative ("hrá baristku"). */
  role: { f: string; m: string; acc: string };
  accessory: Accessory;
  /** Face colour in the light and the dark theme. */
  face: [string, string];
  /** Textbook person playing the role. */
  name: string;
  sk: string;
  female: boolean;
  /** May be played by a TWICE member in TWICE mode. */
  twice: boolean;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  idol: { id: 'idol', role: { f: 'idolka', m: 'idol', acc: 'idolku' }, accessory: 'star-mic', face: ['#fcd5e5', '#d58fae'], name: '지연', sk: 'Džijon', female: true, twice: true },
  barista: { id: 'barista', role: { f: 'baristka', m: 'barista', acc: 'baristku' }, accessory: 'cap', face: ['#ffe2b8', '#d9a35f'], name: '민수', sk: 'Minsu', female: false, twice: true },
  friend: { id: 'friend', role: { f: 'kamarátka', m: 'kamarát', acc: 'kamarátku' }, accessory: 'beanie', face: ['#c8f0d8', '#6fb48c'], name: '유진', sk: 'Judžin', female: true, twice: true },
  roommate: { id: 'roommate', role: { f: 'spolubývajúca', m: 'spolubývajúci', acc: 'spolubývajúcu' }, accessory: 'headphones', face: ['#cfe3ff', '#7d9fd6'], name: '정우', sk: 'Džongu', female: false, twice: true },
  teacher: { id: 'teacher', role: { f: 'učiteľka', m: 'učiteľ', acc: 'učiteľku' }, accessory: 'glasses', face: ['#fff3a8', '#c9b54a'], name: '수진', sk: 'Sudžin', female: true, twice: true },
  seller: { id: 'seller', role: { f: 'predavačka', m: 'predavač', acc: 'predavačku' }, accessory: 'headscarf', face: ['#ffd0c2', '#d9846c'], name: '미나', sk: 'Mina', female: true, twice: true },
  classmate: { id: 'classmate', role: { f: 'spolužiačka', m: 'spolužiak', acc: 'spolužiačku' }, accessory: 'beanie', face: ['#e3d4ff', '#9a83cf'], name: '준호', sk: 'Džunho', female: false, twice: true },
  'partner-m': { id: 'partner-m', role: { f: 'postava z kdrámy', m: 'postava z kdrámy', acc: 'postavu z kdrámy' }, accessory: 'scarf', face: ['#d4f1f4', '#6fb1b8'], name: '서준', sk: 'Sodžun', female: false, twice: false },
  'partner-f': { id: 'partner-f', role: { f: 'postava z kdrámy', m: 'postava z kdrámy', acc: 'postavu z kdrámy' }, accessory: 'scarf', face: ['#ffdfe9', '#d68aa3'], name: '하은', sk: 'Haun', female: true, twice: false },
};

/** Names of the fictional characters (never new words). */
export const CHARACTER_NAMES = [...new Set(Object.values(CHARACTERS).map((c) => c.name))];

/** Who plays a role in one playthrough. */
export interface CastMember {
  role: CharacterId;
  def: CharacterDef;
  name: string;
  sk: string;
  female: boolean;
  /** A TWICE member plays the role ("Momo · hrá baristku"). */
  twice: boolean;
  /** True country (course word) of the person: TWICE facts stay true. */
  country: string;
  /** True job (course word) of a TWICE member: 가수. */
  job?: string;
}

export type Cast = Partial<Record<CharacterId, CastMember>>;

const textbookMember = (def: CharacterDef): CastMember => ({ role: def.id, def, name: def.name, sk: def.sk, female: def.female, twice: false, country: '한국' });

/**
 * Casts the roles of one playthrough. With TWICE mode on every role that allows it is played by a
 * random TWICE member, never the same member twice in a scene; the K-drama partners stay fictional.
 */
export function castScene(roles: readonly CharacterId[], twiceMode: boolean, rnd: () => number): Cast {
  const free = shuffle(NAME_SETS.twice, rnd);
  const cast: Cast = {};
  for (const role of roles) {
    const def = CHARACTERS[role];
    const p = twiceMode && def.twice ? free.pop() : undefined;
    cast[role] = p ? { role, def, name: p.name, sk: p.sk, female: p.female, twice: true, country: p.nationality ?? '한국', job: p.job } : textbookMember(def);
  }
  return cast;
}

/** Slovak caption under a character: "Momo · hrá baristku" or "Minsu · barista". */
export function castLabel(m: CastMember): string {
  if (m.twice) return `${m.sk} · hrá ${m.def.role.acc}`;
  return `${m.sk} · ${m.female ? m.def.role.f : m.def.role.m}`;
}
