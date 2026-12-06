import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/ui';
import { TRAPS } from '../../data/exercises/traps';
import { COURSE_LESSONS, makeContext, SESSION_LENGTHS, type ExerciseSetup, type VocabScope } from '../../lib/exercises/context';
import { buildSession, sessionTopics } from '../../lib/exercises/session';
import { exerciseStore, resetExerciseStats, saveSetup, topTraps, useExerciseData } from '../../lib/exercises/store';
import { EXERCISE_TYPES, PARTICLE_TYPES, VERB_TYPES, type ExerciseType, type ParticleType, type Question, type VerbType } from '../../lib/exercises/types';
import { visit } from '../../lib/progress';
import { ROUTES } from '../../lib/routes';
import { useSettings } from '../../lib/settings';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import Session from './Session';

const e = sk.exercises;
const SCOPES: VocabScope[] = ['all', 'upTo', 'only'];

function Chip({ on, onClick, children, className }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'rounded-xl border-2 px-3 py-2 text-sm font-semibold transition',
        on ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
        className,
      )}
    >
      {children}
    </button>
  );
}

function TypeList<T extends ExerciseType | ParticleType | VerbType>({ title, hint, all, selected, onToggle }: { title: string; hint?: string; all: readonly T[]; selected: T[]; onToggle: (t: T) => void }) {
  return (
    <section className="card p-5">
      <h2 className="mb-1 font-bold">{title}</h2>
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {all.map((t) => (
          <label key={t} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <input type="checkbox" checked={selected.includes(t)} onChange={() => onToggle(t)} className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{e.types[t].title}</span>
              <span className="block text-xs text-slate-500">{e.types[t].hint}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}

function SetupForm({ setup, onChange, onStart, error }: { setup: ExerciseSetup; onChange: (s: ExerciseSetup) => void; onStart: () => void; error: string | null }) {
  const topics = sessionTopics(setup);
  const toggleLesson = (n: number) =>
    onChange({ ...setup, lessons: setup.lessons.includes(n) ? setup.lessons.filter((l) => l !== n) : [...setup.lessons, n].sort((a, b) => a - b) });
  const toggleType = (t: ExerciseType) => onChange({ ...setup, types: setup.types.includes(t) ? setup.types.filter((x) => x !== t) : [...setup.types, t] });
  const toggleParticleType = (t: ParticleType) =>
    onChange({ ...setup, particleTypes: setup.particleTypes.includes(t) ? setup.particleTypes.filter((x) => x !== t) : [...setup.particleTypes, t] });
  const toggleVerbType = (t: VerbType) => onChange({ ...setup, verbTypes: setup.verbTypes.includes(t) ? setup.verbTypes.filter((x) => x !== t) : [...setup.verbTypes, t] });
  const allLessons = setup.lessons.length === COURSE_LESSONS.length;
  const drill = setup.particles || setup.verbs;
  const blocked = drill
    ? (setup.particles && !setup.particleTypes.length) || (setup.verbs && !setup.verbTypes.length)
      ? e.setup.noTypes
      : null
    : !topics.length
      ? e.setup.noTopics
      : !setup.types.length
        ? e.setup.noTypes
        : null;

  return (
    <div className="space-y-4">
      <section className="card p-5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="font-bold">{e.setup.lessons}</h2>
          <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => onChange({ ...setup, lessons: allLessons ? [] : [...COURSE_LESSONS] })}>
            {allLessons ? e.setup.none : e.setup.all}
          </button>
        </div>
        <p className="mb-3 text-sm text-slate-500">{e.setup.lessonsHint}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {COURSE_LESSONS.map((n) => (
            <Chip key={n} on={setup.lessons.includes(n)} onClick={() => toggleLesson(n)} className="text-left">
              <span className="block">{sk.lesson.title(n)}</span>
              <span className="block text-xs font-normal opacity-75">{sk.lesson.week(n)}</span>
            </Chip>
          ))}
          <Chip on={setup.supplement} onClick={() => onChange({ ...setup, supplement: !setup.supplement })} className="col-span-2 text-left sm:col-span-1">
            <span className="block">📝 {e.setup.supplement}</span>
            <span className="block text-xs font-normal opacity-75">이게 · 누구 · 어디</span>
          </Chip>
        </div>
        <Chip on={setup.particles} onClick={() => onChange({ ...setup, particles: !setup.particles })} className="mt-2 w-full text-left">
          <span className="block">
            🏷️ {e.setup.particles} <span className="ko">은/는 · 이/가 · 을/를</span>
          </span>
          <span className="block text-xs font-normal opacity-75">{e.setup.particlesHint}</span>
        </Chip>
        <Chip on={setup.verbs} onClick={() => onChange({ ...setup, verbs: !setup.verbs })} className="mt-2 w-full text-left">
          <span className="block">
            🔤 {e.setup.verbs} <span className="ko">먹다 → 먹어요</span>
          </span>
          <span className="block text-xs font-normal opacity-75">{e.setup.verbsHint}</span>
        </Chip>
        {setup.particles && setup.verbs && <p className="mt-2 text-xs text-slate-500">{e.setup.drillsBoth}</p>}
        {!drill && <p className="mt-3 text-xs text-slate-500">{e.setup.topics(topics.length)}</p>}
      </section>

      <section className="card p-5">
        <h2 className="mb-1 font-bold">{e.setup.scope}</h2>
        <p className="mb-3 text-sm text-slate-500">{e.setup.scopeHint}</p>
        <div className="space-y-2" role="radiogroup" aria-label={e.setup.scope}>
          {SCOPES.map((s) => (
            <label key={s} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
              <input type="radio" name="scope" checked={setup.scope === s} onChange={() => onChange({ ...setup, scope: s })} className="h-4 w-4 accent-indigo-600" />
              <span className="text-sm font-medium">{e.setup.scopes[s]}</span>
            </label>
          ))}
        </div>
      </section>

      {!drill && <TypeList title={e.setup.types} all={EXERCISE_TYPES} selected={setup.types} onToggle={toggleType} />}
      {(setup.particles || (!drill && topics.length > 0)) && (
        <TypeList title={e.setup.particleTypes} hint={setup.particles ? undefined : e.setup.particleShare} all={PARTICLE_TYPES} selected={setup.particleTypes} onToggle={toggleParticleType} />
      )}
      {(setup.verbs || (!drill && topics.length > 0)) && (
        <TypeList title={e.setup.verbTypes} hint={setup.verbs ? undefined : e.setup.verbShare} all={VERB_TYPES} selected={setup.verbTypes} onToggle={toggleVerbType} />
      )}

      <section className="card p-5">
        <h2 className="mb-3 font-bold">{e.setup.length}</h2>
        <div className="grid grid-cols-3 gap-2">
          {SESSION_LENGTHS.map((n) => (
            <Chip key={n} on={setup.length === n} onClick={() => onChange({ ...setup, length: n })}>
              {n}
            </Chip>
          ))}
        </div>
      </section>

      {(blocked || error) && <p className="text-sm text-rose-600 dark:text-rose-400">{blocked ?? error}</p>}
      <button type="button" className="btn-primary w-full py-3 text-base" disabled={!!blocked} onClick={onStart}>
        {e.setup.start}
      </button>
    </div>
  );
}

function StatsPanel() {
  const data = useExerciseData();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const top = topTraps(data, 6);
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-bold">{e.stats.title}</h2>
      {top.length === 0 ? (
        <p className="text-sm text-slate-500">{e.stats.empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {top.map((t) => (
            <li key={t.id}>
              <details className="group rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 font-medium">{TRAPS[t.id].title}</span>
                  <span className="chip shrink-0 tabular-nums text-rose-600 dark:text-rose-400">{e.stats.times(t.n)}</span>
                </summary>
                <p className="ko mt-2 text-sm text-slate-600 dark:text-slate-400">{TRAPS[t.id].explain}</p>
              </details>
            </li>
          ))}
        </ul>
      )}
      {top.length > 0 &&
        (!confirm ? (
          <button type="button" className="btn-ghost mt-3 px-2 py-1.5 text-sm text-rose-600 dark:text-rose-400" onClick={() => setConfirm(true)}>
            {e.stats.reset}
          </button>
        ) : (
          <div className="mt-3 rounded-xl bg-rose-50 p-3 text-sm dark:bg-rose-500/10" role="alertdialog" aria-label={e.stats.confirm}>
            <p className="mb-2">{e.stats.confirm}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700"
                onClick={() => {
                  resetExerciseStats();
                  setConfirm(false);
                  setMsg(e.stats.done);
                }}
              >
                {e.stats.yes}
              </button>
              <button type="button" className="btn-ghost px-3 py-1.5" onClick={() => setConfirm(false)}>
                {e.stats.cancel}
              </button>
            </div>
          </div>
        ))}
      {msg && <p className="mt-2 text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
    </section>
  );
}

export default function ExercisesPage() {
  const data = useExerciseData();
  const settings = useSettings();
  const [setup, setSetup] = useState<ExerciseSetup>(data.setup);
  const [session, setSession] = useState<{ questions: Question[]; scope: Set<number>; key: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => visit({ key: 'exercises', title: e.title, path: ROUTES.exercises }), []);

  const change = (s: ExerciseSetup) => {
    setSetup(s);
    setError(null);
    saveSetup(s);
  };

  const start = useMemo(
    () => () => {
      const ctx = makeContext({ setup, names: settings.exerciseNames, unknownWords: settings.unknownWords, formalVerbs: settings.formalVerbs });
      const questions = buildSession({ setup, ctx, stats: exerciseStore.get() });
      if (!questions.length) {
        setError(e.setup.empty);
        return;
      }
      setSession({ questions, scope: ctx.scope, key: Date.now() });
    },
    [setup, settings.exerciseNames, settings.unknownWords, settings.formalVerbs],
  );

  if (session)
    return (
      <div className="mx-auto max-w-2xl">
        <Session key={session.key} questions={session.questions} scope={session.scope} onAgain={start} onExit={() => setSession(null)} />
      </div>
    );

  return (
    <div>
      <PageHeader title={e.title} subtitle={e.subtitle} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <SetupForm setup={setup} onChange={change} onStart={start} error={error} />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <div className="lg:sticky lg:top-6">
            <StatsPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
