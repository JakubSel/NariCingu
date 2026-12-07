import { useSyncExternalStore } from 'react';

/**
 * Simple reactive store persisted in localStorage.
 * `merge` combines the defaults with the saved data (shallow by default), so new fields get
 * their default value and previously saved data is kept.
 */
export function createStore<T extends object>(
  key: string,
  initial: () => T,
  merge: (defaults: T, saved: Partial<T>) => T = (d, s) => ({ ...d, ...s }),
) {
  let state: T = load();
  const listeners = new Set<() => void>();

  function load(): T {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return merge(initial(), JSON.parse(raw));
    } catch {
      /* corrupted data or blocked localStorage */
    }
    return initial();
  }

  function set(updater: (s: T) => T) {
    state = updater(state);
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* ignore – e.g. private window */
    }
    listeners.forEach((l) => l());
  }

  function subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }

  return {
    get: () => state,
    set,
    replace: (next: Partial<T>) => set(() => merge(initial(), next)),
    reset: () => set(initial),
    subscribe,
    // the same snapshot on the server (render tests use react-dom/server)
    use: (): T => useSyncExternalStore(subscribe, () => state, () => state),
  };
}
