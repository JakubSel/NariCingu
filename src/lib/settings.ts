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
}

export const settingsStore = createStore<Settings>('naricingu:settings', () => ({
  theme: 'system',
  rate: 0.9,
  voiceURI: '',
  autoplay: true,
  level: 'beginner',
  showHints: false,
}));

export const useSettings = settingsStore.use;

export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set((s) => ({ ...s, ...patch }));
}
