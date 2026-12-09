// „Nahlásiť problém“: the copied JSON names the question (item id, seed, settings, options, answer), and the
// same seed draws the same session again.

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ReportButton from '../components/ReportButton';
import { SCENES } from '../data/scenes';
import { makeContext } from './exercises/context';
import { checkMeaning, makeQuestion } from './exercises/questions';
import { buildSession, topicPool } from './exercises/session';
import { DEFAULT_SETUP } from './exercises/store';
import { FULL_LEVEL } from './level';
import { pictureSession } from './pictures/questions';
import { PICTURE_TYPES } from './pictures/types';
import { copyText, makeReport, questionReport, reportSettings, reportText, withGiven, type ReportBase } from './report';
import { askChoices, startScene } from './scenes/play';
import { seeded } from './utils';
import type { SentenceItem } from './exercises/types';

const SETTINGS = { exerciseNames: 'textbook', unknownWords: false, formalVerbs: false };
const BASE: ReportBase = { where: 'exercises', seed: 'abc123', n: 3, settings: reportSettings(FULL_LEVEL, SETTINGS, { topics: ['negation-an'] }) };

describe('Nahlásiť problém', () => {
  it('describes a question: item, seed, settings, options in the order shown, the answer', () => {
    const ctx = makeContext({ names: 'textbook', unknownWords: false, rnd: seeded('report') });
    const item = topicPool(['negation-an'], ctx).map((e) => e.item).find((i): i is SentenceItem => i.kind === 'sentence' && !!i.meanings)!;
    const q = makeQuestion(item, 'meaning', seeded('q'))!;
    if (q.type !== 'meaning') throw new Error('meaning');
    const wrong = q.options.find((o) => !o.correct)!;
    const r = questionReport(q, BASE, withGiven(checkMeaning(wrong), wrong.sk));
    expect(r).toMatchObject({ where: 'exercises', seed: 'abc123', n: 3, type: 'meaning', item: item.id, settings: { level: FULL_LEVEL, names: 'textbook', topics: ['negation-an'] } });
    expect(r.shown?.ko).toMatch(/안/);
    expect(r.options).toHaveLength(q.options.length);
    expect(r.options!.filter((o) => o.startsWith('✓ '))).toEqual([`✓ ${item.sk}`]);
    expect(r.answer).toEqual({ given: wrong.sk, correct: false, trap: wrong.trap });
    const text = reportText(r);
    expect(JSON.parse(text)).toEqual(r);
    expect(text.length).toBeLessThan(1500);
    expect(text).not.toContain('\n');
  });

  it('describes picture and tile questions', () => {
    const qs = pictureSession(['classroom', 'room', 'street', 'cafe'], [...PICTURE_TYPES], 30, seeded('pics'), FULL_LEVEL);
    for (const q of qs) {
      const r = questionReport(q, { ...BASE, where: 'pictures' }, undefined);
      expect(r.item).toMatch(/^p:/);
      expect(r.shown?.ko, q.type).toBeTruthy();
      expect(r.shown?.sk, q.type).toBeTruthy();
      expect((r.options?.length ?? 0) + (r.tiles?.length ?? 0) > 0 || q.type === 'pic-true' || q.type === 'pic-tap', q.type).toBe(true);
      expect(r.answer).toBeUndefined();
    }
  });

  it('the same seed draws the same exercise session, picture session and scene again', () => {
    const session = (seed: string) => {
      const ctx = makeContext({ names: 'textbook', unknownWords: false, rnd: seeded(seed) });
      return buildSession({ setup: { ...DEFAULT_SETUP, topics: ['negation-an', 'itda-eopda', 'demonstratives'] }, ctx, stats: { traps: {}, items: {} } as never }).map((q) => `${q.type}|${q.item.id}|${JSON.stringify(questionReport(q, BASE).options)}`);
    };
    expect(session('s1')).toEqual(session('s1'));
    expect(session('s1')).not.toEqual(session('s2'));
    const pics = (seed: string) => pictureSession(['classroom', 'room'], [...PICTURE_TYPES], 10, seeded(seed), FULL_LEVEL).map((q) => questionReport(q, BASE));
    expect(pics('p1')).toEqual(pics('p1'));
    const about = { name: '지수', country: '슬로바키아', job: '학생', city: '브라티슬라바', partner: 'f' } as const;
    const scene = (seed: string) => {
      const play = startScene(SCENES[0], { about, twice: false, level: FULL_LEVEL, rnd: seeded(seed) });
      return play.turns.map((t) => (t.kind === 'ask' ? `${t.id}:${askChoices(t, 0, seeded(`${seed}:${t.key}:o0`)).map((c) => c.sk).join('/')}` : t.key));
    };
    expect(scene('x')).toEqual(scene('x'));
  });

  it('marks tiles with their traps and keeps the answer of a scene attempt', () => {
    const r = makeReport({ ...BASE, where: 'scene:cafe', type: 'scene-build', item: 'order' }, { tiles: [{ key: 'a', seg: { t: '커피' } }, { key: 'b', seg: { t: '를' }, trap: 'ending-object' }] }, { correct: false, given: '커피 를' });
    expect(r.tiles).toEqual(['커피', '를 (ending-object)']);
    expect(r.answer).toEqual({ given: '커피 를', correct: false });
  });

  it('falls back when there is no clipboard, and the button has a 44 px target', async () => {
    expect(await copyText('x')).toBe(false);
    const html = renderToStaticMarkup(<ReportButton build={() => makeReport({ ...BASE, type: 'judge', item: 'x' }, {})} />);
    expect(html).toContain('Nahlásiť problém');
    expect(html).toContain('min-h-[44px]');
  });
});
