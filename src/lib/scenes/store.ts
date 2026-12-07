// Per-device storage of Scénky and Obrázky: the learner's "O mne" data, best hearts per scene and
// preferences. Read defensively: every field is validated, unknown or broken values fall back to defaults.

import { LAYOUTS } from '../../data/pictures/layouts.ts';
import { PICTURE_TYPES, type LayoutId, type PictureType } from '../pictures/types.ts';
import { SCENES_KEY } from '../storage/migrate.ts';
import { createStore } from '../store';

/** "O mne": used for the personal slots of the scenes (name in Hangul, course words, city). */
export interface AboutMe {
  /** Name written in Hangul (decides 이에요 / 예요, 은 / 는). */
  name: string;
  /** Country (course word or 슬로바키아). */
  country: string;
  /** Profession (course word). */
  job: string;
  /** City: from the glossed list or typed in Hangul. */
  city: string;
  /** The partner of the K-drama scene: 서준 (on) or 하은 (ona). */
  partner: 'm' | 'f';
}

export type Difficulty = 'easy' | 'hard';
export const PICTURE_LENGTHS = [10, 15, 20] as const;

export interface ScenePrefs {
  /** Ľahšie (choose the answer) / Ťažšie (build it from tiles). */
  difficulty: Difficulty;
  /** "Postavy hovoria nahlas": character lines are read aloud. */
  autoplay: boolean;
  /** "Zobraziť preklad": the Slovak translation under character lines and answer options (off: none at all). */
  translation: boolean;
  /** "Ukázať popisky" in pictures. */
  labels: boolean;
  /** Obrázky page: chosen pictures, types and length. */
  pictures: LayoutId[];
  pictureTypes: PictureType[];
  pictureLength: (typeof PICTURE_LENGTHS)[number];
}

export interface SceneData {
  v: 1;
  about: AboutMe | null;
  /** Best sympathy (hearts 0–5) per scene id. */
  best: Record<string, number>;
  prefs: ScenePrefs;
}

const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[];
export const DEFAULT_PREFS: ScenePrefs = {
  difficulty: 'easy',
  autoplay: false,
  translation: false,
  labels: false,
  pictures: [...LAYOUT_IDS],
  pictureTypes: [...PICTURE_TYPES],
  pictureLength: 10,
};

const empty = (): SceneData => ({ v: 1, about: null, best: {}, prefs: { ...DEFAULT_PREFS } });

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown, max = 40) => (typeof x === 'string' && x.trim() && x.length <= max ? x.trim() : null);
const listOf = <T>(x: unknown, all: readonly T[], fallback: T[]): T[] => (Array.isArray(x) ? all.filter((v) => x.includes(v)) : fallback);

export function sanitizeAbout(x: unknown): AboutMe | null {
  if (!isObj(x)) return null;
  const name = str(x.name);
  const country = str(x.country);
  const job = str(x.job);
  const city = str(x.city);
  if (!name || !country || !job || !city) return null;
  return { name, country, job, city, partner: x.partner === 'm' ? 'm' : 'f' };
}

export function sanitizePrefs(x: unknown): ScenePrefs {
  const p = isObj(x) ? x : {};
  return {
    difficulty: p.difficulty === 'hard' ? 'hard' : 'easy',
    autoplay: p.autoplay === true,
    translation: p.translation === true,
    labels: p.labels === true,
    pictures: listOf<LayoutId>(p.pictures, LAYOUT_IDS, DEFAULT_PREFS.pictures),
    pictureTypes: listOf<PictureType>(p.pictureTypes, PICTURE_TYPES, DEFAULT_PREFS.pictureTypes),
    pictureLength: PICTURE_LENGTHS.includes(p.pictureLength as never) ? (p.pictureLength as ScenePrefs['pictureLength']) : 10,
  };
}

export function mergeSceneData(_defaults: SceneData, saved: Partial<SceneData>): SceneData {
  const best: Record<string, number> = {};
  if (isObj(saved.best))
    for (const [id, n] of Object.entries(saved.best)) if (typeof n === 'number' && n >= 0 && n <= 5) best[id] = Math.round(n);
  return { v: 1, about: sanitizeAbout(saved.about), best, prefs: sanitizePrefs(saved.prefs) };
}

export const sceneStore = createStore<SceneData>(SCENES_KEY, empty, mergeSceneData);
export const useSceneData = sceneStore.use;

export function saveAbout(about: AboutMe) {
  sceneStore.set((d) => ({ ...d, about }));
}

export function updatePrefs(patch: Partial<ScenePrefs>) {
  sceneStore.set((d) => ({ ...d, prefs: { ...d.prefs, ...patch } }));
}

/** Keeps the best result of a scene. */
export function recordHearts(sceneId: string, hearts: number) {
  sceneStore.set((d) => ((d.best[sceneId] ?? -1) >= hearts ? d : { ...d, best: { ...d.best, [sceneId]: hearts } }));
}
