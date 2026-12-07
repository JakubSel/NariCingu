import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS, mergeSceneData, sanitizeAbout, sanitizePrefs, type SceneData } from './store';

const empty: SceneData = { v: 1, about: null, best: {}, prefs: { ...DEFAULT_PREFS } };

describe('scenes store', () => {
  it('keeps a valid „O mne“ and drops broken ones', () => {
    const about = { name: '지수', country: '슬로바키아', job: '학생', city: '트르나바', partner: 'm' };
    expect(sanitizeAbout(about)).toEqual(about);
    expect(sanitizeAbout({ ...about, partner: 'x' })?.partner).toBe('f');
    expect(sanitizeAbout({ ...about, name: '' })).toBeNull();
    expect(sanitizeAbout({ ...about, city: 42 })).toBeNull();
    expect(sanitizeAbout('nonsense')).toBeNull();
    expect(sanitizeAbout({ ...about, name: 'x'.repeat(100) })).toBeNull();
  });

  it('cleans preferences', () => {
    expect(sanitizePrefs(null)).toEqual(DEFAULT_PREFS);
    const p = sanitizePrefs({ difficulty: 'hard', autoplay: true, labels: 'yes', pictures: ['room', 'moon'], pictureTypes: ['pic-tap', 'x'], pictureLength: 7 });
    expect(p).toEqual({ ...DEFAULT_PREFS, difficulty: 'hard', autoplay: true, labels: false, pictures: ['room'], pictureTypes: ['pic-tap'], pictureLength: 10 });
  });

  it('keeps „Zobraziť preklad“ off unless it was switched on', () => {
    expect(DEFAULT_PREFS.translation).toBe(false);
    expect(sanitizePrefs({ translation: true }).translation).toBe(true);
    expect(sanitizePrefs({ translation: 'yes' }).translation).toBe(false);
    expect(sanitizePrefs({}).translation).toBe(false);
  });

  it('keeps only sensible best hearts', () => {
    const d = mergeSceneData(empty, { best: { cafe: 4, town: 9, dorm: -1, drama: 2.6, market: 'x' } as never });
    expect(d.best).toEqual({ cafe: 4, drama: 3 });
    expect(mergeSceneData(empty, {} as never)).toEqual(empty);
  });
});
