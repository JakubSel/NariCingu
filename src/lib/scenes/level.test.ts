import { describe, expect, it } from 'vitest';
import { SCENES } from '../../data/scenes/index.ts';
import { LAYOUTS } from '../../data/pictures/layouts.ts';
import { acceptedTexts, render } from '../exercises/segments.ts';
import type { Seg } from '../exercises/types.ts';
import { fullForm } from '../grammar/dropped.ts';
import { segNeeds, untaughtTopics } from '../grammar/needs.ts';
import { isTopicTaught, LATEST_LESSON, type Level } from '../level.ts';
import { pictureSession } from '../pictures/questions.ts';
import { PICTURE_TYPES, type LayoutId } from '../pictures/types.ts';
import { seeded } from '../utils.ts';
import { lineTaught, MIN_SCENE_ASKS, sceneExchanges } from './level.ts';
import { askChoices, checkAskBuild, sceneAskCount, sceneLock, startScene, type Playthrough } from './play.ts';
import type { AboutMe } from './store.ts';
import type { RAsk } from './types.ts';

const ABOUT: AboutMe = { name: '지수', country: '슬로바키아', job: '학생', city: '브라티슬라바', partner: 'f' };
const at = (knownLesson: number, extraParticles = false): Level => ({ knownLesson, extraParticles });
const seg = (s: string): Seg[] => s.split(' ').map((t) => (t.startsWith('+') ? { t: t.slice(1), join: true } : { t }));
const asks = (p: Playthrough) => p.turns.filter((t): t is RAsk => t.kind === 'ask');

describe('scenes at the level „Prebraté po lekciu“', () => {
  it('groups lead-in lines, the question and its replies into one exchange', () => {
    const town = SCENES.find((s) => s.id === 'town')!;
    const ex = sceneExchanges(town.turns);
    // every turn is in exactly one exchange, in order
    expect(ex.flat()).toEqual(town.turns.map((_, i) => i));
    // "어디에 가요?" + the ask "go" + the reply "저도 시내에 가요!"
    expect(ex[0]).toEqual([0, 1, 2]);
    for (const group of ex) expect(group.filter((i) => town.turns[i].kind !== 'line').length).toBeLessThanOrEqual(1);
  });

  for (const known of [4, 5, 6, 7, LATEST_LESSON]) {
    it(`asks only taught grammar after lesson ${known} (T${known + 3})`, () => {
      const level = at(known);
      for (const scene of SCENES) {
        if (sceneLock(scene, level)) continue;
        for (const jokes of ['all', 'none'] as const)
          for (const twice of [false, true]) {
            const play = startScene(scene, { about: ABOUT, twice, jokes, level, rnd: seeded(`lv-${scene.id}-${known}-${jokes}-${twice}`) });
            for (const t of play.turns) {
              const where = `${scene.id}:${t.key} at ${known}`;
              if (t.kind === 'line') {
                expect(lineTaught(t.segs, level), `${where} ${render(t.segs)}`).toBe(true);
                continue;
              }
              expect(t.topics.every((x) => isTopicTaught(x, level)), where).toBe(true);
              for (const a of t.answers) expect(untaughtTopics(segNeeds(a.segs), level), `${where} ${render(a.segs)}`).toEqual([]);
              for (const w of t.wrong) expect(untaughtTopics(segNeeds(w.segs), level), `${where} ${render(w.segs)}`).toEqual([]);
              // a question still has something to choose from
              expect(askChoices(t, 0, seeded('c')).length, where).toBeGreaterThanOrEqual(2);
            }
          }
      }
    });
  }

  it('locks a scene with too few questions and names the week that unlocks it', () => {
    for (const scene of SCENES) {
      for (const known of [1, 4, 7]) {
        const lock = sceneLock(scene, at(known));
        expect(!!lock, `${scene.id} at ${known}`).toBe(sceneAskCount(scene, at(known)) < MIN_SCENE_ASKS);
        if (lock && lock.unlock !== 'extra') expect(sceneAskCount(scene, at(lock.unlock))).toBeGreaterThanOrEqual(MIN_SCENE_ASKS);
      }
      // every scene is open at the latest lesson
      expect(sceneLock(scene, at(LATEST_LESSON)), scene.id).toBeNull();
    }
    // the town trip needs 에 가요 / 에서 / positions (T11)
    expect(sceneLock(SCENES.find((s) => s.id === 'town')!, at(7))).toEqual({ unlock: 8 });
  });

  it('glosses the teacher’s formal 갑니다', () => {
    const classroom = SCENES.find((s) => s.id === 'classroom')!;
    const lines = Array.from({ length: 12 }, (_, k) => startScene(classroom, { about: ABOUT, twice: false, jokes: 'none', rnd: seeded(`bye-${k}`) }))
      .flatMap((p) => p.turns)
      .filter((t) => t.kind === 'line' && render(t.segs).includes('갑니다'));
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l.kind === 'line' && l.note).toContain('formálny tvar slovesa 가다 (hovorovo 가요)');
  });
});

describe('dropped particles', () => {
  it('puts back the particle a spoken sentence drops', () => {
    expect(render(fullForm(seg('네, 책 있어요'))!)).toBe('네, 책이 있어요');
    expect(render(fullForm(seg('커피 +하고 물 주세요'))!)).toBe('커피하고 물을 주세요');
    expect(fullForm(seg('책 +이 있어요'))).toBeNull();
    expect(fullForm(seg('여기 있어요'))).toBeNull();
    // only particles the learner has covered
    expect(fullForm(seg('커피 주세요'), at(6))).toBeNull();
  });

  it('always accepts the full sentence', () => {
    expect(acceptedTexts({ segs: seg('커피 주세요'), end: '.', slots: [] })).toContain('커피를 주세요');
    const market = SCENES.find((s) => s.id === 'market')!;
    const play = startScene(market, { about: ABOUT, twice: false, jokes: 'none', rnd: seeded('m') });
    const want = asks(play).find((a) => a.id === 'want')!;
    const full = fullForm(want.answers[0].segs)!;
    expect(checkAskBuild(want, full.map((s, i) => ({ key: `k${i}`, seg: s }))).correct).toBe(true);
  });
});

describe('Slovak sentences', () => {
  const PLURALS = /\b(je|Je|Toto je|Tamto je)( tam)? (okuliare|hodiny|noviny|peniaze|nožnice)/;
  const texts = (p: Playthrough) =>
    p.turns.flatMap((t) => (t.kind === 'line' ? [t.sk, t.note ?? ''] : [t.task, ...t.answers.map((a) => a.sk), ...t.wrong.map((w) => w.sk ?? '')]));

  it('agree with plural-only nouns in pictures', () => {
    const layouts = Object.keys(LAYOUTS) as LayoutId[];
    for (let k = 0; k < 40; k++)
      for (const q of pictureSession(layouts, PICTURE_TYPES, 16, seeded(`sk-${k}`))) {
        const all = [q.promptSk, q.item.sk, q.item.why ?? '', ...(q.options ?? []).map((o) => (o as { sk?: string }).sk ?? '')];
        for (const s of all) expect(s, q.item.id).not.toMatch(PLURALS);
      }
  });

  it('use proper forms in scenes', () => {
    for (const scene of SCENES)
      for (const country of ['슬로바키아', '일본', '미국'])
        for (const twice of [false, true]) {
          const play = startScene(scene, { about: { ...ABOUT, country }, twice, jokes: 'all', rnd: seeded(`sk-${scene.id}-${country}`) });
          for (const s of texts(play)) {
            expect(s, scene.id).not.toMatch(/z krajiny (?!si|ste)/);
            // a sentence after "Nie!" starts with a capital letter
            expect(s, scene.id).not.toMatch(/[.!?] \p{Ll}/u);
          }
        }
  });
});
