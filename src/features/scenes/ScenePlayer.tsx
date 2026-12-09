import { droppedText } from '../../components/DroppedNote';
import MiniPicture from '../pictures/MiniPicture';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import PlayButton from '../../components/PlayButton';
import { SCENES, sceneById } from '../../data/scenes';
import type { CastMember, CharacterId } from '../../data/scenes/characters';
import { play as speak } from '../../lib/audio';
import { ALL_COURSE_WORDS } from '../../lib/exercises/context';
import { newWords } from '../../lib/exercises/known';
import { render } from '../../lib/exercises/segments';
import { recordExerciseAnswer } from '../../lib/exercises/store';
import type { End, Seg, Tile } from '../../lib/exercises/types';
import type { Placement } from '../../lib/pictures/types';
import { ROUTES, scenePath } from '../../lib/routes';
import { expressionFor, type Expression } from '../../lib/scenes/expressions';
import {
  advance,
  applyAnswer,
  askChoices,
  askTiles,
  checkAskBuild,
  checkAskChoice,
  initialState,
  isFinished,
  mistakeTopic,
  nextIndex,
  reaction,
  sceneItemId,
  sceneLock,
  startScene,
  type AskChoice,
  type AskResult,
  type PlayState,
  type Playthrough,
} from '../../lib/scenes/play';
import { recordHearts, useSceneData, type AboutMe } from '../../lib/scenes/store';
import type { Prop, RAsk, SceneDef } from '../../lib/scenes/types';
import { useLevel, useSettings } from '../../lib/settings';
import type { Level } from '../../lib/level';
import { cn, seeded } from '../../lib/utils';
import ReportButton from '../../components/ReportButton';
import { makeReport, newSeed, reportSettings, type ReportBase } from '../../lib/report';
import type { AnswerResult } from '../../lib/exercises/types';
import { sk } from '../../strings/sk';
import KoreanText from '../exercises/KoreanText';
import TileBuilder from '../exercises/TileBuilder';
import { InsideButton } from '../exercises/WordPopover';
import {
  BubbleText,
  CastSmiley,
  CharacterBubble,
  DifficultySwitch,
  Explanation,
  Hearts,
  MyBubble,
  PropView,
  Rain,
  RevealContext,
  revealedAfter,
  toggleRevealed,
  TranslationToggle,
  useTranslation,
  type Revealed,
} from './parts';
import { useReducedMotion } from './Smiley';

const t = sk.exercises.scenes;

type Entry =
  | { kind: 'line'; id: string; who: CharacterId; segs: Seg[]; end: End; sk: string; face: Expression; prop?: Prop; note?: string; askKey?: string }
  | { kind: 'me'; id: string; segs: Seg[]; end: End; sk?: string; wrong: boolean }
  | { kind: 'explain'; id: string; tone: 'wrong' | 'info'; trap?: string; note?: string; topicId?: string; misread?: boolean; reveal?: { segs: Seg[]; end: End; sk: string } };

/** /cvicenia/scenky/:id – one scene as a chat. */
export default function ScenePlayer() {
  const { id = '' } = useParams();
  const scene = sceneById(id);
  const { about } = useSceneData();
  const settings = useSettings();
  const level = useLevel();
  const [run, setRun] = useState(0);
  if (!scene)
    return (
      <div className="max-w-2xl">
        <p className="mb-4">{t.notFound}</p>
        <Link to={ROUTES.scenes} className="btn-secondary">
          {t.back}
        </Link>
      </div>
    );
  if (!about || sceneLock(scene, level)) return <Navigate to={ROUTES.scenes} replace />;
  return <Run key={`${scene.id}-${run}`} scene={scene} about={about} level={level} twice={settings.exerciseNames === 'twice' && !scene.drama} onAgain={() => setRun((r) => r + 1)} />;
}

function Run({ scene, about, level, twice, onAgain }: { scene: SceneDef; about: AboutMe; level: Level; twice: boolean; onAgain: () => void }) {
  const { prefs } = useSceneData();
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const settings = useSettings();
  // „Nahlásiť problém“: the scene and its options are drawn from this seed
  const seed = useMemo(newSeed, []);
  const play = useMemo(() => startScene(scene, { about, twice, level, rnd: seeded(seed) }), [scene, about, twice, level, seed]);
  const [last, setLast] = useState<{ key: string; result: AnswerResult } | null>(null);
  const [ps, setPs] = useState<PlayState>(() => initialState(play));
  const [log, setLog] = useState<Entry[]>([]);
  const [faces, setFaces] = useState<Partial<Record<CharacterId, { e: Expression; beat: number }>>>({});
  const [phase, setPhase] = useState<'title' | 'run' | 'end'>(scene.drama ? 'title' : 'run');
  const [answered, setAnswered] = useState<Record<string, string[]>>({});
  // translations revealed with „Preklad“ in this turn; never part of the answer (hearts, statistics)
  const [revealed, setRevealed] = useState<Revealed>([]);
  const reveal = useMemo(() => ({ revealed, toggle: (key: string) => setRevealed((r) => toggleRevealed(r, key)) }), [revealed]);
  const bottom = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const uid = () => `e${seq.current++}`;

  const setFace = (who: CharacterId, e: Expression) => setFaces((f) => ({ ...f, [who]: { e, beat: (f[who]?.beat ?? 0) + 1 } }));
  const faceOf = (who: CharacterId): Expression => faces[who]?.e ?? 'neutral';

  // character lines appear one after another
  useEffect(() => {
    if (phase !== 'run') return;
    if (isFinished(play, ps)) {
      recordHearts(scene.id, ps.hearts);
      setPhase('end');
      return;
    }
    const turn = play.turns[ps.index];
    if (turn.kind !== 'line') return;
    const timer = setTimeout(
      () => {
        const face = expressionFor({ kind: 'line', mood: turn.mood });
        setFace(turn.who, face);
        const askKey = turn.prop?.kind === 'picture' ? turn.key.replace(/-q$/, '') : undefined;
        setLog((l) => [...l, { kind: 'line', id: uid(), who: turn.who, segs: turn.segs, end: turn.end, sk: turn.sk, face, prop: turn.prop, note: turn.note, askKey }]);
        if (prefs.autoplay) void speak({ text: render(turn.segs, turn.end) });
        setPs((s) => advance(play, s));
      },
      log.length === 0 ? 250 : 800,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ps, phase]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [log.length, ps.index, reduced]);

  const ask = phase === 'run' && !isFinished(play, ps) && play.turns[ps.index].kind === 'ask' ? (play.turns[ps.index] as RAsk) : null;

  const onAnswer = (a: RAsk, result: AskResult, given: { segs: Seg[]; end: End }, aim: number) => {
    const misread = !result.correct && !!result.misread;
    // a misreading (believing a joke) is not a grammar mistake: it counts under „Porozumenie“
    const trap = result.correct || misread ? undefined : result.trap;
    const topicId = mistakeTopic(a, trap, misread);
    recordExerciseAnswer(sceneItemId(scene.id, a.id), result.correct, trap, topicId);
    setLast({ key: a.key, result: { correct: result.correct, ...(trap ? { trap } : {}), given: render(given.segs, given.end) } });
    const { state, outcome } = applyAnswer(play, ps, result, given, aim);
    const entries: Entry[] = [{ kind: 'me', id: uid(), segs: given.segs, end: given.end, wrong: !result.correct, ...(result.correct ? { sk: a.answers[result.answer ?? aim].sk } : {}) }];
    if (outcome === 'correct') {
      setFace(a.who, 'happy');
      const next = play.turns[nextIndex(play, ps.index, state.flags)];
      if (!(next?.kind === 'line' && next.reply)) {
        const r = reaction('correct', Math.random);
        entries.push({ kind: 'line', id: uid(), who: a.who, segs: r.segs, end: r.end, sk: r.sk, face: 'happy' });
      }
      // a colloquial answer without a particle (커피 주세요): show the full sentence too
      const full = droppedText(given.segs, given.end, level);
      const note = [result.note, full].filter(Boolean).join(' ');
      if (note) entries.push({ kind: 'explain', id: uid(), tone: 'info', note });
    } else if (outcome === 'retry') {
      setFace(a.who, expressionFor({ kind: 'wrong', attempt: 1 }));
      const r = reaction('wrong', Math.random);
      entries.push({ kind: 'line', id: uid(), who: a.who, segs: r.segs, end: r.end, sk: r.sk, face: 'confused', ...(r.emoji ? { prop: { kind: 'emoji', text: r.emoji, label: t.puzzled } as Prop } : {}) });
      entries.push({ kind: 'explain', id: uid(), tone: 'wrong', trap, note: result.note, topicId, misread });
    } else {
      setFace(a.who, expressionFor({ kind: 'wrong', attempt: 2 }));
      const right = a.answers[aim] ?? a.answers[0];
      entries.push({ kind: 'explain', id: uid(), tone: 'wrong', trap, note: [result.note, a.why].filter(Boolean).join(' '), topicId, misread, reveal: { segs: right.segs, end: right.end, sk: right.sk } });
    }
    if (outcome !== 'retry' && a.highlight) setAnswered((x) => ({ ...x, [a.key]: a.highlight! }));
    setLog((l) => [...l, ...entries]);
    // the turn is over: revealed translations hide again (a retry is still the same turn)
    setRevealed((r) => revealedAfter(r, outcome));
    setPs(state);
  };

  const castOf = (who: CharacterId) => play.cast[who]!;
  const main = castOf(play.roles[0]);

  if (phase === 'title' && scene.drama)
    return (
      <div className="relative mx-auto max-w-2xl overflow-hidden rounded-2xl bg-slate-900 p-8 text-center text-white">
        <Rain />
        <p className="relative text-sm uppercase tracking-widest text-indigo-200">{scene.title}</p>
        <h1 className="relative mt-2 text-2xl font-bold">{scene.drama.title}</h1>
        <div className="relative mx-auto my-6 w-28">
          <CastSmiley member={main} expression="shy" />
        </div>
        <p className="relative mb-6 text-indigo-100">{scene.intro}</p>
        <button type="button" className="btn-primary relative px-6 py-3 text-base" onClick={() => setPhase('run')}>
          {t.dramaStart}
        </button>
      </div>
    );

  if (phase === 'end') return <EndScreen play={play} ps={ps} log={log} onAgain={onAgain} onNext={() => navigate(scenePath(SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length].id))} />;

  return (
    <div className="relative mx-auto max-w-2xl">
      {scene.drama && <Rain fixed />}
      <header className="sticky top-0 z-10 -mx-1 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-b-xl bg-white/90 px-1 py-2 backdrop-blur dark:bg-slate-950/90">
        <Link to={ROUTES.scenes} className="btn-ghost min-h-[44px] px-2 text-sm">
          ← {t.back}
        </Link>
        <h1 className="text-base font-bold">{scene.title}</h1>
        <Hearts n={ps.hearts} label={t.hearts(ps.hearts)} />
      </header>
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">{scene.intro}</p>

      <RevealContext.Provider value={reveal}>
        <div className="space-y-3" aria-live="polite">
          {log.map((entry) => {
            if (entry.kind === 'line')
              return <LineBubble key={entry.id} revealKey={entry.id} line={entry} member={castOf(entry.who)} placement={play.placement} highlight={entry.askKey ? answered[entry.askKey] : undefined} />;
            if (entry.kind === 'me')
              return (
                <MyBubble key={entry.id} wrong={entry.wrong}>
                  <BubbleText segs={entry.segs} end={entry.end} sk={entry.sk} />
                </MyBubble>
              );
            return <Explanation key={entry.id} tone={entry.tone} trap={entry.trap} note={entry.note} topicId={entry.topicId} misread={entry.misread} reveal={entry.reveal} />;
          })}
        </div>

        {ask && (
          <AskPanel
            key={`${ask.key}-${ps.attempt}`}
            play={play}
            ask={ask}
            face={faceOf(ask.who)}
            beat={faces[ask.who]?.beat ?? 0}
            onFace={(e) => setFace(ask.who, e)}
            onAnswer={onAnswer}
            report={{
              seed: `${seed}:${ps.attempt}`,
              base: {
                where: `scene:${scene.id}`,
                seed,
                n: play.turns.slice(0, ps.index + 1).filter((x) => x.kind === 'ask').length,
                settings: reportSettings(level, settings, { difficulty: prefs.difficulty, attempt: ps.attempt }),
              },
              last: last?.key === ask.key ? last.result : undefined,
            }}
          />
        )}
      </RevealContext.Provider>
      <div ref={bottom} className="h-4" />
    </div>
  );
}

/** A character line; its translation is behind its own „Preklad“ button (or always shown, see `useTranslation`). */
export function LineBubble({
  line,
  revealKey,
  member,
  placement,
  highlight,
}: {
  line: { segs: Seg[]; end: End; sk: string; face: Expression; prop?: Prop; note?: string };
  revealKey: string;
  member: CastMember;
  placement?: Placement;
  highlight?: string[];
}) {
  return (
    <CharacterBubble member={member} expression={line.face} prop={line.prop && <PropView prop={line.prop} placement={placement} highlight={highlight} />}>
      <BubbleText segs={line.segs} end={line.end} sk={line.sk} revealKey={revealKey} />
      {line.note && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{line.note}</p>}
    </CharacterBubble>
  );
}

/** The current user turn: the live face, the task, then options (Ľahšie) or tiles (Ťažšie). */
export function AskPanel({
  play,
  ask,
  face,
  beat,
  onFace,
  onAnswer,
  report,
}: {
  play: Playthrough;
  ask: RAsk;
  face: Expression;
  beat: number;
  onFace: (e: Expression) => void;
  onAnswer: (a: RAsk, r: AskResult, given: { segs: Seg[]; end: End }, aim: number) => void;
  /** „Nahlásiť problém“: the seed of the options, where the question is, the previous attempt. */
  report?: { seed: string; base: ReportBase; last?: AnswerResult };
}) {
  const { prefs } = useSceneData();
  const open = ask.answers.length > 1;
  const [intent, setIntent] = useState<number | null>(open ? null : 0);
  const [incomplete, setIncomplete] = useState(false);
  const rnd = (k: string) => (report ? seeded(`${report.seed}:${ask.key}:${k}`) : Math.random);
  const options = useMemo(() => (intent === null ? [] : askChoices(ask, intent, rnd(`o${intent}`))), [ask, intent]);
  const tiles = useMemo(() => askTiles(ask, rnd('t')), [ask]);
  const member = play.cast[ask.who]!;

  const choose = (c: AskChoice) => onAnswer(ask, checkAskChoice(ask, c, intent ?? 0), { segs: c.segs, end: c.end }, intent ?? 0);
  const build = (picked: Tile[]) => {
    const r = checkAskBuild(ask, picked);
    if (r.incomplete) return setIncomplete(true);
    onAnswer(ask, r, { segs: picked.map((x) => x.seg), end: '' }, r.answer ?? 0);
  };

  return (
    <section className="mt-5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-500/30 dark:bg-indigo-500/5 sm:p-4" aria-label={ask.task}>
      <div className="flex items-start gap-3">
        <div className="w-20 shrink-0 sm:w-24">
          <CastSmiley member={member} expression={face} beat={beat} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{ask.task}</p>
          {ask.scene && play.placement && (
            // the question's picture stays next to the answer (the chat bubble may scroll away on a phone)
            <MiniPicture scene={ask.scene} placement={play.placement} labels={prefs.labels} className="mt-2 max-w-[18rem]" />
          )}
          {ask.hint.length > 0 && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.hint} <KoreanText segs={ask.hint} scope={ALL_COURSE_WORDS} className="text-base font-semibold" />
            </p>
          )}
          <div className="mt-2">
            <DifficultySwitch compact />
          </div>
        </div>
      </div>

      {prefs.difficulty === 'easy' ? (
        intent === null ? (
          <div className="mt-3">
            <p className="label mb-2">{t.choose}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {ask.answers.map((a, i) => (
                <button key={i} type="button" className="btn-secondary min-h-[44px] justify-center" onClick={() => setIntent(i)}>
                  {a.intent}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {options.map((o, i) => (
              <OptionRow key={i} option={o} onChoose={() => choose(o)} />
            ))}
            {open && (
              <button type="button" className="btn-ghost min-h-[44px] self-start text-sm" onClick={() => setIntent(null)}>
                ← {t.otherIntent}
              </button>
            )}
          </div>
        )
      ) : (
        <>
          <TileBuilder
            tiles={tiles}
            onCheck={build}
            onChange={(picked) => {
              setIncomplete(false);
              onFace(picked.length ? expressionFor({ kind: 'building' }) : 'neutral');
            }}
          />
          {incomplete && <p className="mt-2 text-sm font-medium text-amber-700 dark:text-amber-300">{t.incomplete}</p>}
        </>
      )}
      {report && (
        <ReportButton
          build={() =>
            makeReport(
              { ...report.base, type: prefs.difficulty === 'easy' ? 'scene-choose' : 'scene-build', item: ask.id, shown: { sk: [ask.task, intent !== null && open ? ask.answers[intent].intent : undefined].filter(Boolean).join(' – '), ...(ask.hint.length ? { ko: render(ask.hint, '') } : {}) } },
              prefs.difficulty === 'easy' ? { options } : { tiles },
              report.last,
            )
          }
        />
      )}
    </section>
  );
}

function EndScreen({ play, ps, log, onAgain, onNext }: { play: Playthrough; ps: PlayState; log: Entry[]; onAgain: () => void; onNext: () => void }) {
  const names = Object.values(play.cast).map((m) => m!.name);
  const shown = log.flatMap((e) => (e.kind === 'line' ? e.segs : []));
  const hints = play.turns.flatMap((x) => (x.kind === 'ask' ? x.hint : []));
  const words = newWords([...shown, ...hints], names);
  const main = play.cast[play.roles[0]]!;
  const drama = play.scene.drama;
  return (
    <div className={cn('relative mx-auto max-w-2xl overflow-hidden rounded-2xl p-5 sm:p-8', drama ? 'bg-slate-900 text-white' : 'card')}>
      {drama && <Rain />}
      <div className="relative text-center">
        <p className="text-sm uppercase tracking-widest opacity-70">{play.scene.title}</p>
        <h1 className="mt-1 text-2xl font-bold">{drama ? drama.end : t.end}</h1>
        <div className="mx-auto my-4 w-24">
          <CastSmiley member={main} expression={ps.hearts >= 4 ? (drama ? 'shy' : 'happy') : ps.hearts >= 2 ? 'neutral' : 'sad'} />
        </div>
        <p className="label mb-1">{t.sympathy}</p>
        <Hearts n={ps.hearts} label={t.hearts(ps.hearts)} />
      </div>

      <section className="relative mt-6">
        <h2 className="mb-2 font-bold">{t.mistakes}</h2>
        {ps.mistakes.length === 0 ? (
          <p className="text-sm">{t.noMistakes}</p>
        ) : (
          <ul className="space-y-2">
            {ps.mistakes.map((m, i) => (
              <li key={i} className={cn('rounded-xl p-3 text-sm', drama ? 'bg-slate-800' : 'bg-slate-50 dark:bg-slate-900')}>
                <p className="font-semibold">{m.task}</p>
                <p className="ko mt-1 text-rose-600 line-through dark:text-rose-400">{render(m.given.segs, m.given.end)}</p>
                <p className="ko text-emerald-700 dark:text-emerald-400">✓ {render(m.correct.segs, m.correct.end)}</p>
                {m.note && <p className="mt-1 opacity-80">{m.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="relative mt-6">
        <h2 className="mb-2 font-bold">{t.newWords}</h2>
        {words.length === 0 ? (
          <p className="text-sm">{t.noNewWords}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {words.map((w) => (
              <li key={w.korean} className={cn('flex items-center gap-2 rounded-xl p-2', drama ? 'bg-slate-800' : 'bg-slate-50 dark:bg-slate-900')}>
                <PlayButton text={w.korean} size="sm" variant="ghost" />
                <span className="ko font-semibold">{w.korean}</span>
                <span className="text-sm opacity-80">– {w.meaning}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="relative mt-6 grid gap-2 sm:grid-cols-3">
        <button type="button" className="btn-primary min-h-[44px]" onClick={onAgain}>
          {t.again}
        </button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={onNext}>
          {t.nextScene}
        </button>
        <Link to={ROUTES.scenes} className="btn-ghost min-h-[44px] justify-center">
          {t.back}
        </Link>
      </div>
    </div>
  );
}

/** Key of an option's translation within the turn (options are drawn anew on a retry, the text stays). */
export const optionRevealKey = (o: AskChoice) => `opt:${render(o.segs, o.end)}`;

/** One option of "Vyber odpoveď" with its own „Preklad“ button beside it (not inside: a button within a button). */
function OptionRow({ option: o, onChoose }: { option: AskChoice; onChoose: () => void }) {
  const tr = useTranslation(optionRevealKey(o));
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onChoose}
        className="min-h-[44px] min-w-0 flex-1 rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left text-lg transition hover:border-indigo-300 active:scale-[0.99] dark:border-slate-700 dark:bg-slate-900"
      >
        <InsideButton.Provider value={true}>
          <KoreanText segs={o.segs} end={o.end} scope={ALL_COURSE_WORDS} />
        </InsideButton.Provider>
        {tr.shown && (
          <span data-translation className="mt-0.5 block text-sm text-slate-600 dark:text-slate-300">
            {o.sk}
          </span>
        )}
      </button>
      {!tr.always && <TranslationToggle on={tr.shown} onClick={tr.toggle} of={render(o.segs, o.end)} />}
    </div>
  );
}
