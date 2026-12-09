import { useMemo } from 'react';
import type { NameSet } from '../data/exercises/names';
import { levelOf, type Level } from './level';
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
  /** „Prebraté po lekciu“: last course lesson taught in class; null = always the latest lesson in the data. */
  knownLesson: number | null;
  /** „Doplnkové častice (mimo kurzu)“: particle pages from the learner's own notes may be practised. */
  extraParticles: boolean;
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
  knownLesson: null,
  extraParticles: false,
}));

export const useSettings = settingsStore.use;

/** What the learner has covered (setting „Prebraté po lekciu“ and the extra particles switch). */
export function useLevel(): Level {
  const { knownLesson, extraParticles } = settingsStore.use();
  // one object per value: scenes are dealt again when the level changes, not on every render
  return useMemo(() => levelOf({ knownLesson, extraParticles }), [knownLesson, extraParticles]);
}
export const currentLevel = (): Level => levelOf(settingsStore.get());

export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set((s) => ({ ...s, ...patch }));
}
