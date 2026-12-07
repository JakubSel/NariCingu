import { describe, expect, it } from 'vitest';
import { NAME_SETS } from '../../data/exercises/names';
import { LAYOUTS } from '../../data/pictures/layouts';
import { castLabel } from '../../data/scenes/characters';
import { SCENES } from '../../data/scenes';
import { classifySegs } from '../exercises/known';
import { normalize, render } from '../exercises/segments';
import { exerciseStore, recordExerciseAnswer } from '../exercises/store';
import { COMPREHENSION, type Seg, type TrapId } from '../exercises/types';
import { seeded } from '../utils';
import { expressionFor } from './expressions';
import {
  applyAnswer,
  askChoices,
  askTiles,
  checkAskBuild,
  checkAskChoice,
  initialState,
  isActive,
  MAX_HEARTS,
  mistakeTopic,
  reaction,
  reactionTexts,
  sceneJokes,
  START_HEARTS,
  startScene,
  type Playthrough,
} from './play';
import type { AboutMe } from './store';
import type { AskTurn, RAsk, RLine, SceneDef } from './types';

const ABOUTS: AboutMe[] = [
  { name: '지수', country: '슬로바키아', job: '학생', city: '브라티슬라바', partner: 'f' },
  { name: '민준', country: '일본', job: '선생님', city: '서울', partner: 'm' },
  { name: '카타리나', country: '한국', job: '의사', city: '트르나바', partner: 'f' },
];

/** Every playthrough variant worth checking: abouts × TWICE × jokes, several seeds. */
function playthroughs(scene: SceneDef, seeds = 6): Playthrough[] {
  const out: Playthrough[] = [];
  for (const about of ABOUTS)
    for (const twice of [false, true])
      for (const jokes of ['all', 'none'] as const)
        for (let k = 0; k < seeds; k++) out.push(startScene(scene, { about, twice, jokes, rnd: seeded(`${scene.id}-${about.name}-${twice}-${jokes}-${k}`) }));
  return out;
}
const ALL = SCENES.flatMap((s) => playthroughs(s));

const asks = (p: Playthrough) => p.turns.filter((t): t is RAsk => t.kind === 'ask');
const text = (segs: readonly Seg[]) => normalize(render(segs));
const answerForms = (a: RAsk['answers'][number]) => [a.segs, ...a.variants, ...a.noted.map((n) => n.segs)];

/** Deliberately wrong forms used in wrong options (not words, so the vocabulary check skips them). */
const WRONG_FORMS = new Set(['마시요', '가아요', '사아요', '쇼핑하요', '구경하요', '공부하요', '하요', '아니예요', '운동하요', '왔어요', '사랑하요']);

describe('scene data', () => {
  it('has unique ids and the scenes A–H', () => {
    expect(SCENES.map((s) => s.id)).toEqual(['fanmeeting', 'cafe', 'town', 'dorm', 'classroom', 'market', 'classmate', 'drama']);
  });

  it('starts every scene for every learner, mode and joke choice', () => {
    expect(ALL.length).toBeGreaterThan(500);
    for (const p of ALL) expect(asks(p).length).toBeGreaterThan(0);
  });

  it('has 6–9 user turns without jokes and at most 10 with them', () => {
    for (const scene of SCENES) {
      const ids = (jokes: 'all' | 'none') =>
        Math.max(...ABOUTS.map((about) => new Set(asks(startScene(scene, { about, twice: false, jokes, rnd: seeded('n') })).map((a) => a.id)).size));
      expect(ids('none'), scene.id).toBeGreaterThanOrEqual(6);
      expect(ids('none'), scene.id).toBeLessThanOrEqual(9);
      expect(ids('all'), scene.id).toBeLessThanOrEqual(10);
    }
  });
});

describe('vocabulary rule', () => {
  it('uses only known words, glossed new words, names and personal data', () => {
    for (const p of ALL) {
      const names = Object.values(p.cast).map((m) => m!.name);
      const check = (segs: readonly Seg[], where: string, wrong = false) => {
        for (const tok of classifySegs(segs, names))
          if (tok.kind === 'unknown' && !(wrong && WRONG_FORMS.has(tok.seg.t.replace(/[,.!?…~]+$/u, ''))))
            throw new Error(`${p.scene.id} ${where}: unknown token "${tok.seg.t}" in "${render(segs)}"`);
      };
      for (const t of p.turns) {
        if (t.kind === 'line') check(t.segs, t.key);
        else {
          check(t.hint, `${t.key} hint`);
          for (const a of t.answers) for (const f of answerForms(a)) check(f, `${t.key} answer`);
          for (const w of t.wrong) check(w.segs, `${t.key} wrong`, true);
        }
      }
    }
    for (const r of reactionTexts()) expect(classifySegs(reaction('correct', () => 0).segs).every((x) => x.kind !== 'unknown'), r).toBe(true);
    for (let k = 0; k < 8; k++) for (const kind of ['correct', 'wrong'] as const) expect(classifySegs(reaction(kind, () => k / 8).segs).every((x) => x.kind !== 'unknown')).toBe(true);
  });

  it('expects answers with new words only after a line or hint introduced them', () => {
    for (const p of ALL) {
      const names = Object.values(p.cast).map((m) => m!.name);
      const introduced = new Set<string>(p.placement ? (LAYOUTS[p.placement.layout].newWords ?? []) : []);
      for (const t of p.turns) {
        if (t.kind === 'line') {
          for (const tok of classifySegs(t.segs, names)) if (tok.lex) introduced.add(tok.lex.korean);
          continue;
        }
        for (const tok of classifySegs(t.hint, names)) if (tok.lex) introduced.add(tok.lex.korean);
        for (const a of t.answers)
          for (const f of answerForms(a))
            for (const tok of classifySegs(f, names))
              if (tok.kind === 'new') expect(introduced.has(tok.lex!.korean), `${p.scene.id} ${t.key}: "${tok.seg.t}" in "${render(f)}"`).toBe(true);
      }
    }
  });

  it('never underlines personal data and names', () => {
    for (const p of ALL.slice(0, 200))
      for (const t of p.turns)
        if (t.kind === 'line')
          for (const tok of classifySegs(t.segs)) if (tok.seg.tag === 'personal') expect(tok.kind).toBe('personal');
  });
});

describe('answers', () => {
  it('offers exactly one correct option, and it is an accepted answer', () => {
    for (const p of ALL.slice(0, 300))
      for (const a of asks(p))
        a.answers.forEach((ans, i) => {
          const options = askChoices(a, i, seeded(a.key));
          expect(options.length, `${a.key}`).toBeGreaterThanOrEqual(2);
          expect(options.filter((o) => o.correct)).toHaveLength(1);
          const correct = options.find((o) => o.correct)!;
          expect(text(correct.segs)).toBe(text(ans.segs));
          expect(checkAskChoice(a, correct, i)).toMatchObject({ correct: true, answer: i });
          const accepted = new Set(a.answers.flatMap((x) => answerForms(x).map(text)));
          for (const o of options.filter((x) => !x.correct)) expect(accepted.has(text(o.segs)), `${a.key}: ${render(o.segs)}`).toBe(false);
        });
  });

  it('builds every answer from the tiles and accepts every variant that the tiles allow', () => {
    for (const p of ALL.slice(0, 300))
      for (const a of asks(p)) {
        const tiles = askTiles(a, seeded(a.key));
        a.answers.forEach((ans, i) => {
          for (const form of answerForms(ans)) {
            const pool = [...tiles];
            const picked = [];
            for (const seg of form.filter((x) => x.t)) {
              const at = pool.findIndex((t) => t.seg.t === seg.t);
              if (at < 0) break;
              picked.push(pool.splice(at, 1)[0]);
            }
            const buildable = picked.length === form.filter((x) => x.t).length;
            if (form === ans.segs) expect(buildable, `${a.key}: ${render(form)}`).toBe(true);
            if (buildable) expect(checkAskBuild(a, picked), `${a.key}: ${render(form)}`).toMatchObject({ correct: true, answer: i });
          }
        });
      }
  });

  it('lets open turns lead to different reactions', () => {
    for (const p of ALL.slice(0, 200)) {
      for (const [index, t] of p.turns.entries()) {
        if (t.kind !== 'ask' || t.answers.length < 2) continue;
        const after = t.answers.map((ans) => {
          const flags = ans.set ? [ans.set] : [];
          const lines: string[] = [];
          for (let i = index + 1; i < p.turns.length && p.turns[i].kind === 'line'; i++) if (isActive(p.turns[i], flags)) lines.push(text((p.turns[i] as RLine).segs));
          return lines.join(' | ');
        });
        expect(new Set(after).size, `${p.scene.id} ${t.id}`).toBe(t.answers.length);
      }
    }
  });

  it('fills the endings by the learner’s name, job and country', () => {
    const name = (about: AboutMe) => text(asks(startScene(SCENES[0], { about, twice: false, jokes: 'none', rnd: seeded('e') })).find((a) => a.id === 'name')!.answers[0].segs);
    expect(name(ABOUTS[0])).toBe('제 이름은 지수예요');
    expect(name(ABOUTS[1])).toBe('제 이름은 민준이에요');
    const job = (about: AboutMe) => text(asks(startScene(SCENES[6], { about, twice: false, jokes: 'none', rnd: seeded('e') })).find((a) => a.id === 'job')!.answers[0].segs);
    expect(job(ABOUTS[0])).toBe('학생이에요');
    expect(job(ABOUTS[2])).toBe('의사예요');
    // Korean values inside Slovak notes
    const country = asks(startScene(SCENES[0], { about: ABOUTS[0], twice: false, jokes: 'none', rnd: seeded('e') })).find((a) => a.id === 'country')!;
    expect(country.wrong.map((w) => w.note).join(' ')).toContain('슬로바키아에서 왔어요');
  });

  it('runs the sympathy meter: start 2, +1 on the first try, +0 on the second, never below 0 or above 5', () => {
    const p = startScene(SCENES[0], { about: ABOUTS[0], twice: false, jokes: 'none', rnd: seeded('h') });
    let s = initialState(p);
    expect(s.hearts).toBe(START_HEARTS);
    const given = { segs: [], end: '' as const };
    let guard = 0;
    while (s.index < p.turns.length && guard++ < 100) {
      const t = p.turns[s.index];
      if (t.kind === 'line') {
        s = { ...s, index: s.index + 1 };
        while (s.index < p.turns.length && !isActive(p.turns[s.index], s.flags)) s = { ...s, index: s.index + 1 };
        continue;
      }
      const wrong = applyAnswer(p, s, { correct: false, trap: 'word-order' }, given);
      expect(wrong.outcome).toBe('retry');
      expect(wrong.state.hearts).toBe(s.hearts);
      const second = applyAnswer(p, wrong.state, { correct: true, answer: 0 }, given);
      expect(second.state.hearts).toBe(s.hearts);
      const first = applyAnswer(p, s, { correct: true, answer: 0 }, given);
      expect(first.state.hearts).toBe(Math.min(MAX_HEARTS, s.hearts + 1));
      s = first.state;
    }
    expect(s.hearts).toBe(MAX_HEARTS);
    const r = applyAnswer(p, { ...initialState(p), index: p.turns.findIndex((t) => t.kind === 'ask'), attempt: 2 }, { correct: false }, given);
    expect(r.outcome).toBe('reveal');
  });

  it('counts a mistake under the trap’s topic when the turn practises it', () => {
    const a = asks(startScene(SCENES[1], { about: ABOUTS[0], twice: false, jokes: 'none', rnd: seeded('t') })).find((x) => x.id === 'order')!;
    expect(mistakeTopic(a, 'ending-and')).toBe('hago-wa-gwa');
    expect(mistakeTopic(a, 'word-order')).toBe('juseyo');
  });
});

describe('TWICE mode and the K-drama scene', () => {
  it('keeps the members’ true facts and shows the role-play label', () => {
    const twiceNames = new Map(NAME_SETS.twice.map((m) => [m.name, m]));
    for (const p of ALL.filter((x) => x.scene.id !== 'drama')) {
      for (const m of Object.values(p.cast)) {
        if (!m!.twice) continue;
        expect(m!.country).toBe(twiceNames.get(m!.name)!.nationality);
        expect(castLabel(m!)).toMatch(/ · hrá /);
      }
      const check = asks(p).find((a) => a.id === 'joke-check');
      const member = p.cast.classmate;
      if (check && member) expect(text(check.answers[0].segs)).toContain(`${member.country} 사람`);
    }
  });

  it('never casts a TWICE member in the K-drama scene', () => {
    const twice = new Set(NAME_SETS.twice.map((m) => m.name));
    for (const p of ALL.filter((x) => x.scene.id === 'drama'))
      for (const m of Object.values(p.cast)) {
        expect(m!.twice).toBe(false);
        expect(twice.has(m!.name)).toBe(false);
        expect(['서준', '하은']).toContain(m!.name);
      }
  });
});

describe('jokes', () => {
  it('are optional: they appear in some playthroughs and not in others', () => {
    for (const scene of SCENES) {
      const jokes = sceneJokes(scene);
      expect(jokes.length, scene.id).toBeGreaterThanOrEqual(1);
      expect(jokes.length, scene.id).toBeLessThanOrEqual(2);
      const seen = new Map(jokes.map((j) => [j, new Set<boolean>()]));
      for (let k = 0; k < 40; k++) {
        const p = startScene(scene, { about: ABOUTS[1], twice: false, rnd: seeded(`j${k}`) });
        for (const j of jokes) seen.get(j)!.add(p.jokes.includes(j));
      }
      for (const j of jokes) expect(seen.get(j)!.size, `${scene.id} ${j}`).toBe(2);
    }
  });

  it('are resolved within 1–2 lines and followed by a user turn', () => {
    for (const scene of SCENES)
      for (const j of sceneJokes(scene)) {
        const group = scene.turns.filter((t) => t.joke === j);
        expect(group.some((t) => t.kind === 'line' && t.mood === 'playful'), `${scene.id} ${j}`).toBe(true);
        const first = group.findIndex((t) => t.kind === 'line');
        const ask = group.findIndex((t, i) => i > first && t.kind !== 'line');
        expect(ask, `${scene.id} ${j}: a user turn follows the joke`).toBeGreaterThan(first);
        expect(ask - first, `${scene.id} ${j}: lines before the check`).toBeLessThanOrEqual(3);
        // the check is part of the joke and is never used without it
        expect(group[ask].joke).toBe(j);
      }
  });

  it('use the playful face', () => {
    expect(expressionFor({ kind: 'line', mood: 'playful' })).toBe('playful');
  });
});

/** Traps whose wrong option says something else than the answer (yes ↔ no, stay ↔ go, this ↔ that …). */
const MEANING_TRAPS = new Set<TrapId>(['yes-no-polarity', 'goodbye-stay-go', 'from-vs-live', 'distance', 'qw-who-what', 'position-word', 'copula-vs-itda', 'cue-mismatch']);
const askTurns = (scene: SceneDef) => scene.turns.filter((t): t is AskTurn => t.kind === 'ask');

describe('translations („Zobraziť preklad“)', () => {
  it('gives every option that means something else its own Slovak meaning', () => {
    for (const scene of SCENES)
      for (const t of askTurns(scene))
        for (const x of t.wrong) if (!x.trap || MEANING_TRAPS.has(x.trap)) expect(x.sk, `${scene.id} ${t.id}: ${x.ko}`).toBeTruthy();
    // picture turns: the generated alternatives carry their meaning too
    for (const p of ALL)
      for (const a of asks(p))
        for (const x of a.wrong) if (x.trap && MEANING_TRAPS.has(x.trap) && a.highlight) expect(x.sk, `${p.scene.id} ${a.id}: ${text(x.segs)}`).toBeTruthy();
  });

  it('shows every option with a translation, filled and never a placeholder', () => {
    for (const p of ALL)
      for (const a of asks(p))
        a.answers.forEach((_, i) => {
          for (const o of askChoices(a, i, seeded(`${a.key}-${i}`))) {
            expect(o.sk, `${p.scene.id} ${a.id}`).toBeTruthy();
            expect(o.sk).not.toMatch(/[{}]/);
          }
        });
  });

  it('names an intent for every answer of an open turn (Ľahšie never falls back to a translation)', () => {
    for (const scene of SCENES) for (const t of askTurns(scene)) if (t.answers.length > 1) for (const a of t.answers) expect(a.intent, `${scene.id} ${t.id}`).toBeTruthy();
  });
});

describe('misreadings (believing a joke)', () => {
  it('explain the meaning, have no grammar trap and belong to a joke', () => {
    let n = 0;
    for (const scene of SCENES)
      for (const t of askTurns(scene))
        for (const x of t.wrong) {
          if (x.misread) {
            n++;
            expect(x.trap, `${scene.id} ${t.id}`).toBeUndefined();
            expect(x.note, `${scene.id} ${t.id}`).toBeTruthy();
            expect(t.joke, `${scene.id} ${t.id}`).toBeTruthy();
          }
          // in a joke turn, an option without a grammar trap is a misreading
          if (t.joke && !x.trap) expect(x.misread, `${scene.id} ${t.id}: ${x.ko}`).toBe(true);
        }
    expect(n).toBeGreaterThanOrEqual(5);
  });

  it('name who joked and the true fact („Momo žartovala – v skutočnosti je Japonka.“)', () => {
    const momo = NAME_SETS.twice.find((m) => m.nationality === '일본')!;
    let seen = 0;
    for (const p of ALL)
      for (const a of asks(p))
        for (const x of a.wrong.filter((w) => w.misread)) {
          expect(x.note).not.toMatch(/[{}|]/);
          const m = p.cast[a.who]!;
          if (a.id !== 'hundred') expect(x.note).toContain(m.female ? 'žartovala' : 'žartoval ');
          if (a.id === 'joke-check' && m.name === momo.name) {
            expect(x.note).toContain(`${m.sk} žartovala`);
            expect(x.note).toContain('v skutočnosti je Japonka');
            seen++;
          }
        }
    expect(seen).toBeGreaterThan(0);
  });

  it('count under „Porozumenie“, never under a grammar trap – in Ľahšie and in Ťažšie', () => {
    const p = ALL.find((x) => x.scene.id === 'town' && x.jokes.includes('money'))!;
    const a = asks(p).find((x) => x.id === 'money')!;
    const misread = a.wrong.find((x) => x.misread)!;
    const option = askChoices(a, 0, seeded('m')).find((o) => o.misread);
    const chose = checkAskChoice(a, option ?? { segs: misread.segs, end: '.', correct: false, sk: '', misread: true }, 0);
    expect(chose).toMatchObject({ correct: false, misread: true });
    expect(chose.trap).toBeUndefined();
    const built = checkAskBuild(a, misread.segs.map((seg, i) => ({ key: `t${i}`, seg })));
    expect(built).toMatchObject({ correct: false, misread: true });
    expect(mistakeTopic(a, undefined, true)).toBe(COMPREHENSION);

    exerciseStore.reset();
    recordExerciseAnswer('s:town:money', false, undefined, COMPREHENSION);
    expect(exerciseStore.get().traps).toEqual({});
    expect(exerciseStore.get().comprehension?.n).toBe(1);
    exerciseStore.reset();
  });
});

describe('the fan cheer', () => {
  it('accepts both 사랑해요! and 감사합니다! as the last line of scene A', () => {
    const p = ALL.find((x) => x.scene.id === 'fanmeeting')!;
    const all = asks(p);
    const cheer = all[all.length - 1];
    expect(cheer.id).toBe('cheer');
    const tiles = askTiles(cheer, seeded('c'));
    for (const want of ['사랑해요!', '감사합니다!']) {
      const picked = tiles.filter((t) => t.seg.t === want);
      expect(checkAskBuild(cheer, picked.slice(0, 1)).correct, want).toBe(true);
    }
  });
});
