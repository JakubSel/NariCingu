// Which parts of the exercise setup are collapsed (sections "1 · 2 · 3" and topic groups).
// A per-device UI preference: versioned, and never allowed to break the page (try/catch).

import { useState } from 'react';

const KEY = 'naricingu:exercises:ui';
const VERSION = 1;

export function loadCollapsed(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Set<string> {
  try {
    const d = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (d?.v === VERSION && Array.isArray(d.collapsed)) return new Set(d.collapsed.filter((x: unknown): x is string => typeof x === 'string'));
  } catch {
    // unreadable – start with everything open
  }
  return new Set();
}

export function saveCollapsed(collapsed: ReadonlySet<string>, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(KEY, JSON.stringify({ v: VERSION, collapsed: [...collapsed] }));
  } catch {
    // storage full or blocked – the choice just is not remembered
  }
}

/** Collapsed ids, remembered on this device. */
export function useCollapsed(): [ReadonlySet<string>, (id: string) => void] {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => loadCollapsed());
  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      saveCollapsed(next);
      return next;
    });
  return [collapsed, toggle];
}
