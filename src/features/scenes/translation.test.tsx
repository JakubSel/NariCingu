// Translations in Scénky: hidden by default, revealed per bubble or option with its own „Preklad“ button until the
// turn ends; „Vždy zobraziť preklady“ shows them all and hides the buttons.
//
// The tests render with react-dom/server (no DOM in this project), so a press is simulated with `toggleRevealed`,
// exactly what the button's onClick does in the player.

import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, describe, expect, it } from 'vitest';
import { SCENES } from '../../data/scenes';
import { askChoices, startScene, type Playthrough } from '../../lib/scenes/play';
import { sceneStore, updatePrefs, type AboutMe } from '../../lib/scenes/store';
import type { RAsk, RLine } from '../../lib/scenes/types';
import { render } from '../../lib/exercises/segments';
import { seeded } from '../../lib/utils';
import { RevealContext, revealedAfter, toggleRevealed, type Revealed } from './parts';
import { AskPanel, LineBubble } from './ScenePlayer';

const ABOUT: AboutMe = { name: '지수', country: '슬로바키아', job: '학생', city: '브라티슬라바', partner: 'f' };
const plays: Playthrough[] = SCENES.flatMap((scene) => [false, true].map((twice) => startScene(scene, { about: ABOUT, twice, jokes: 'all', rnd: seeded(`tr-${scene.id}-${twice}`) })));

/** The markup escapes these characters. */
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const html = (node: ReactNode, revealed: Revealed = []) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <RevealContext.Provider value={{ revealed, toggle: () => {} }}>{node}</RevealContext.Provider>
    </MemoryRouter>,
  );
const count = (out: string, s: string) => out.split(s).length - 1;

const lineEl = (p: Playthrough, t: RLine) => <LineBubble key={t.key} revealKey={t.key} line={{ ...t, face: 'neutral' }} member={p.cast[t.who]!} placement={p.placement} />;
const askEl = (p: Playthrough, a: RAsk) => <AskPanel play={p} ask={a} face="neutral" beat={0} onFace={() => {}} onAnswer={() => {}} />;
const lines = (p: Playthrough) => p.turns.filter((t): t is RLine => t.kind === 'line');
const singleAsks = (p: Playthrough) => p.turns.filter((t): t is RAsk => t.kind === 'ask' && t.answers.length === 1);

/** Every Slovak translation of a turn: the line, or the answers and wrong options of an ask. */
function translations(a: RAsk | RLine): string[] {
  if (a.kind === 'line') return [a.sk];
  return [...a.answers.map((x) => x.sk), ...a.wrong.flatMap((x) => (x.sk ? [x.sk] : []))];
}
/** Texts a turn shows anyway (the task, the intents of an open turn) – not translations. */
const shownAnyway = (a: RAsk) => [a.task, ...a.answers.map((x) => x.intent ?? '')].join(' ');

const PRESSED = 'aria-pressed="true"';
const BUTTON = '>Preklad</button>';

afterAll(() => sceneStore.reset());

describe('translations in Scénky', () => {
  it('„Vždy zobraziť preklady“ is off by default', () => {
    sceneStore.reset();
    expect(sceneStore.get().prefs.translation).toBe(false);
  });

  it('setting off, no button pressed: no translation text is rendered for any turn (Ľahšie and Ťažšie)', () => {
    let checked = 0;
    for (const difficulty of ['easy', 'hard'] as const) {
      updatePrefs({ translation: false, difficulty });
      for (const p of plays)
        for (const t of p.turns) {
          const out = html(t.kind === 'line' ? lineEl(p, t) : askEl(p, t));
          expect(count(out, 'data-translation'), `${p.scene.id} ${t.key}`).toBe(0);
          for (const sk of translations(t)) {
            if (t.kind === 'ask' && shownAnyway(t).includes(sk)) continue;
            expect(out, `${p.scene.id} ${t.key} (${difficulty}): ${sk}`).not.toContain(escape(sk));
            checked++;
          }
        }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('setting off: every character bubble and every option has its own „Preklad“ button, tiles have none', () => {
    updatePrefs({ translation: false, difficulty: 'easy' });
    for (const p of plays) {
      for (const t of lines(p)) {
        const out = html(lineEl(p, t));
        expect(count(out, BUTTON), `${p.scene.id} ${t.key}`).toBe(1);
        expect(out).toContain('aria-pressed="false"');
      }
      for (const a of singleAsks(p)) expect(count(html(askEl(p, a)), BUTTON), `${p.scene.id} ${a.key}`).toBe(askChoices(a, 0, seeded('n')).length);
    }
    updatePrefs({ difficulty: 'hard' });
    for (const p of plays) for (const a of singleAsks(p)) expect(count(html(askEl(p, a)), BUTTON), `${p.scene.id} ${a.key} (tiles)`).toBe(0);
  });

  it('pressing one bubble’s button reveals only that bubble’s translation; pressing again hides it', () => {
    updatePrefs({ translation: false, difficulty: 'easy' });
    for (const p of plays) {
      const all = lines(p);
      const chat = <>{all.map((t) => lineEl(p, t))}</>;
      const target = all[Math.min(2, all.length - 1)];
      const pressed = toggleRevealed([], target.key);
      const out = html(chat, pressed);
      expect(count(out, 'data-translation'), p.scene.id).toBe(1);
      expect(count(out, PRESSED)).toBe(1);
      expect(out).toContain(escape(target.sk));
      for (const other of all) if (other.sk !== target.sk && !target.sk.includes(other.sk)) expect(out).not.toContain(escape(other.sk));
      expect(count(html(chat, toggleRevealed(pressed, target.key)), 'data-translation')).toBe(0);
    }
  });

  it('pressing one option’s button reveals only that option’s translation', () => {
    updatePrefs({ translation: false, difficulty: 'easy' });
    for (const p of plays)
      for (const a of singleAsks(p)) {
        const answer = a.answers[0];
        const out = html(askEl(p, a), toggleRevealed([], `opt:${render(answer.segs, answer.end)}`));
        expect(count(out, 'data-translation'), `${p.scene.id} ${a.key}`).toBe(1);
        // (the Ľahšie chip of the panel is pressed too, so count the pressed „Preklad“ buttons)
        expect(count(out, 'aria-pressed="true" aria-label="Preklad:')).toBe(1);
        expect(out).toContain(escape(answer.sk));
      }
  });

  it('keeps a revealed translation for the rest of the turn; the next turn starts hidden', () => {
    const r = toggleRevealed([], 'e1');
    expect(revealedAfter(r, 'retry')).toEqual(['e1']);
    expect(revealedAfter(r, 'correct')).toEqual([]);
    expect(revealedAfter(r, 'reveal')).toEqual([]);
  });

  it('setting on: every line and option shows its translation and there are no buttons', () => {
    updatePrefs({ translation: true, difficulty: 'easy' });
    for (const p of plays) {
      for (const t of lines(p)) {
        const out = html(lineEl(p, t));
        expect(out, `${p.scene.id} ${t.key}`).toContain(escape(t.sk));
        expect(count(out, BUTTON)).toBe(0);
      }
      for (const a of singleAsks(p)) {
        const out = html(askEl(p, a));
        expect(out, `${p.scene.id} ${a.key}`).toContain(escape(a.answers[0].sk));
        expect(count(out, 'data-translation')).toBe(askChoices(a, 0, seeded('x')).length);
        expect(count(out, BUTTON)).toBe(0);
      }
    }
  });
});
