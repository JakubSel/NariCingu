// „Zobraziť preklad“: with the setting off, no Slovak translation of a character line or an answer option is
// rendered for any turn (Ľahšie and Ťažšie); with it on, every line and option shows it.

import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, describe, expect, it } from 'vitest';
import { SCENES } from '../../data/scenes';
import { askChoices, startScene, type Playthrough } from '../../lib/scenes/play';
import { sceneStore, updatePrefs, type AboutMe } from '../../lib/scenes/store';
import type { RAsk, RLine } from '../../lib/scenes/types';
import { seeded } from '../../lib/utils';
import { AskPanel, LineBubble } from './ScenePlayer';

const ABOUT: AboutMe = { name: '지수', country: '슬로바키아', job: '학생', city: '브라티슬라바', partner: 'f' };
const plays: Playthrough[] = SCENES.flatMap((scene) => [false, true].map((twice) => startScene(scene, { about: ABOUT, twice, jokes: 'all', rnd: seeded(`tr-${scene.id}-${twice}`) })));

/** The markup escapes these characters. */
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const html = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

const line = (p: Playthrough, t: RLine) => html(<LineBubble line={{ ...t, face: 'neutral' }} member={p.cast[t.who]!} placement={p.placement} />);
const ask = (p: Playthrough, a: RAsk) => html(<AskPanel play={p} ask={a} face="neutral" beat={0} onFace={() => {}} onAnswer={() => {}} />);

/** Every Slovak translation of a turn: the line, or the answers and wrong options of an ask. */
function translations(a: RAsk | RLine): string[] {
  if (a.kind === 'line') return [a.sk];
  return [...a.answers.map((x) => x.sk), ...a.wrong.flatMap((x) => (x.sk ? [x.sk] : []))];
}

/** Texts a turn shows anyway (the task, the intents of an open turn) – not translations. */
const shownAnyway = (a: RAsk) => [a.task, ...a.answers.map((x) => x.intent ?? '')].join(' ');

afterAll(() => sceneStore.reset());

describe('„Zobraziť preklad“', () => {
  it('is off by default', () => {
    sceneStore.reset();
    expect(sceneStore.get().prefs.translation).toBe(false);
  });

  it('off: no translation text is rendered for any turn, in Ľahšie and in Ťažšie', () => {
    let checked = 0;
    for (const difficulty of ['easy', 'hard'] as const) {
      updatePrefs({ translation: false, difficulty });
      for (const p of plays)
        for (const t of p.turns) {
          const out = t.kind === 'line' ? line(p, t) : ask(p, t);
          for (const sk of translations(t)) {
            if (t.kind === 'ask' && shownAnyway(t).includes(sk)) continue;
            expect(out, `${p.scene.id} ${t.key} (${difficulty}): ${sk}`).not.toContain(escape(sk));
            checked++;
          }
        }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('off: there is no button that reveals the translation during a turn', () => {
    updatePrefs({ translation: false, difficulty: 'easy' });
    const p = plays[0];
    const first = p.turns.find((t): t is RLine => t.kind === 'line')!;
    expect(line(p, first)).not.toContain('>Preklad<');
  });

  it('on: the translation is shown under every character line and every answer option', () => {
    updatePrefs({ translation: true, difficulty: 'easy' });
    for (const p of plays)
      for (const t of p.turns) {
        if (t.kind === 'line') {
          expect(line(p, t), `${p.scene.id} ${t.key}`).toContain(escape(t.sk));
          continue;
        }
        if (t.answers.length > 1) continue; // open turns show the intents first
        const out = ask(p, t);
        expect(out, `${p.scene.id} ${t.key}`).toContain(escape(t.answers[0].sk));
        // every option shows its meaning (its own, or the one of the answer it aims at)
        const options = askChoices(t, 0, seeded('x'));
        expect(out.split('data-translation').length - 1, `${p.scene.id} ${t.key}`).toBe(options.length);
      }
  });
});
