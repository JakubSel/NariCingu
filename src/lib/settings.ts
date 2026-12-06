import type { NameSet } from '../data/exercises/names';
import { createStore } from './store';

export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  theme: Theme;
  rate: number;
  voiceURI: string;
  autoplay: boolean;
  level: string;
  /** Show the pronunciation (romanization) under quiz options before answering. */
  showHints: boolean;
  /** Names used in exercise sentences. */
  exerciseNames: NameSet;
  /** Allow (at most one) word outside the course vocabulary in exercise sentences. */
  unknownWords: boolean;
  /** Formal verb forms (-ㅂ니다 / -습니다) in verb exercises – a class addition, off by default. */
  formalVerbs: boolean;
}

export const settingsStore = createStore<Settings>('naricingu:settings', () => ({
  theme: 'system',
  rate: 0.9,
  voiceURI: '',
  autoplay: true,
  level: 'beginner',
  showHints: false,
  exerciseNames: 'textbook',
  unknownWords: true,
  formalVerbs: false,
}));

export const useSettings = settingsStore.use;

export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set((s) => ({ ...s, ...patch }));
}
