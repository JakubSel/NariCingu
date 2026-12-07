import { describe, expect, it } from 'vitest';
import { loadCollapsed, saveCollapsed } from './setup-ui.ts';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('remembered collapsed setup sections', () => {
  it('saves and loads the collapsed ids', () => {
    const st = memory();
    saveCollapsed(new Set(['section:words', 'group:verbs']), st);
    expect([...loadCollapsed(st)].sort()).toEqual(['group:verbs', 'section:words']);
  });

  it('ignores broken or foreign data and never throws', () => {
    const st = memory();
    st.setItem('naricingu:exercises:ui', '{not json');
    expect(loadCollapsed(st).size).toBe(0);
    st.setItem('naricingu:exercises:ui', JSON.stringify({ v: 99, collapsed: ['x'] }));
    expect(loadCollapsed(st).size).toBe(0);
    st.setItem('naricingu:exercises:ui', JSON.stringify({ v: 1, collapsed: ['ok', 3, null] }));
    expect([...loadCollapsed(st)]).toEqual(['ok']);
    const full = { setItem: () => { throw new Error('quota'); } };
    expect(() => saveCollapsed(new Set(['a']), full)).not.toThrow();
  });
});
