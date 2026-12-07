import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/ui';
import { TRAPS } from '../../data/exercises/traps';
import { menuTopics, topicTitle, TOPIC_MENU, visibleChips, type TopicGroupId } from '../../data/exercises/topic-menu';
import { grammarTopic } from '../../data/grammar/topics';
import {
  COURSE_LESSONS,
  KNOWN_FILTERS,
  makeContext,
  SESSION_LENGTHS,
  WORD_CATEGORIES,
  type ExerciseSetup,
  type WordCategory,
  type WordChoice,
  type WordScope,
} from '../../lib/exercises/context';
import { buildSession, missingTopics, PARTICLE_POOL_TOPICS, stepSource, topicNeeds, topicPool, VERB_POOL_TOPICS } from '../../lib/exercises/session';
import { exerciseStore, resetExerciseStats, saveSetup, topTraps, useExerciseData } from '../../lib/exercises/store';
import {
  EXERCISE_TYPES,
  PARTICLE_TYPES,
  SYLLABLE_LEVELS,
  VERB_TYPES,
  type ExerciseType,
  type ParticleType,
  type VerbType,
} from '../../lib/exercises/types';
import { categoryCounts, fillWords, lessonSamples, selectedWords, wordScope, type WordProgress } from '../../lib/exercises/words';
import { useProgress, visit } from '../../lib/progress';
import { ROUTES } from '../../lib/routes';
import { useSettings } from '../../lib/settings';
import { cn, seeded } from '../../lib/utils';
import { sk } from '../../strings/sk';
import Session, { type SessionSource } from './Session';

const e = sk.exercises;
const s = e.setup;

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

const toggle = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const lessonTag = (topicId: string) => {
  const lesson = grammarTopic(topicId)?.lesson;
  return lesson != null ? sk.lesson.tag(lesson) : null;
};
const groupNames = (cats: readonly WordCategory[]) => cats.map((c) => s.categories[c].toLowerCase()).join(', ');

/** "Čo chcem precvičiť": topic chips by meaning, quick presets, missing-words warnings. */
function TopicCard({
  setup,
  formalVerbs,
  missing,
  failed,
  onChange,
  onFill,
}: {
  setup: ExerciseSetup;
  formalVerbs: boolean;
  missing: Set<string>;
  failed: Set<string>;
  onChange: (topics: string[]) => void;
  onFill: (topicId: string) => void;
}) {
  const preset = (group?: TopicGroupId) => onChange(menuTopics(formalVerbs, group));
  return (
    <section className="card p-5">
      <h2 className="mb-1 font-bold">{s.what}</h2>
      <p className="mb-3 text-sm text-slate-500">{s.whatHint}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={() => preset()}>
          {s.presets.all}
        </button>
        <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={() => preset('particles')}>
          {s.presets.particles}
        </button>
        <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={() => preset('verbs')}>
          {s.presets.verbs}
        </button>
        <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => onChange([])}>
          {s.presets.clear}
        </button>
      </div>
      <div className="space-y-4">
        {TOPIC_MENU.map((g) => (
          <div key={g.id}>
            <h3 className="label mb-2">{g.title}</h3>
            <div className="grid grid-cols-2 gap-2">
              {visibleChips(formalVerbs)(g).map((c) => {
                const on = setup.topics.includes(c.topicId);
                const tag = lessonTag(c.topicId);
                return (
                  <Chip
                    key={c.topicId}
                    on={on}
                    onClick={() => onChange(toggle(setup.topics, c.topicId))}
                    className={cn('flex w-full items-start gap-1.5 px-2.5 text-left sm:px-3', on && missing.has(c.topicId) && '!border-amber-500')}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug">{c.label}</span>
                      <span className="ko block text-xs font-normal opacity-80">{c.pattern}</span>
                    </span>
                    {tag && <span className="shrink-0 rounded-md bg-white/70 px-1 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">{tag}</span>}
                  </Chip>
                );
              })}
            </div>
            {visibleChips(formalVerbs)(g)
              .filter((c) => setup.topics.includes(c.topicId) && missing.has(c.topicId))
              .map((c) => (
                <div key={c.topicId} className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200" role="status">
                  <p>
                    <span className="font-semibold">{c.label}:</span> {failed.has(c.topicId) ? s.fillFailed : s.missing(groupNames(topicNeeds(c.topicId)))}
                  </p>
                  {!failed.has(c.topicId) && (
                    <button type="button" className="mt-1.5 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300" onClick={() => onFill(c.topicId)}>
                      {s.fill}
                    </button>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** "Ktoré slovíčka": lessons (by week, theme and sample words), word groups, known filter, live count. */
function WordsCard({ words, count, onChange }: { words: WordChoice; count: number; onChange: (w: WordChoice) => void }) {
  const allLessons = words.lessons.length === COURSE_LESSONS.length;
  const allCats = words.categories.length === WORD_CATEGORIES.length;
  const counts = categoryCounts(words.lessons);
  return (
    <section className="card p-5">
      <h2 className="mb-1 font-bold">{s.words}</h2>
      <p className="mb-3 text-sm text-slate-500">{s.wordsHint}</p>

      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="label">{s.byLesson}</h3>
        <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => onChange({ ...words, lessons: allLessons ? [] : [...COURSE_LESSONS] })}>
          {allLessons ? s.none : s.all}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {COURSE_LESSONS.map((n) => (
          <Chip key={n} on={words.lessons.includes(n)} onClick={() => onChange({ ...words, lessons: toggle(words.lessons, n).sort((a, b) => a - b) })} className="text-left">
            <span className="block">
              {sk.lesson.tag(n)} · {sk.lesson.theme(n)}
            </span>
            <span className="ko block truncate text-xs font-normal opacity-75">{lessonSamples(n).join(', ')}…</span>
          </Chip>
        ))}
      </div>

      <div className="mb-2 mt-4 flex items-center justify-between gap-2">
        <h3 className="label">{s.byCategory}</h3>
        <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => onChange({ ...words, categories: allCats ? [] : [...WORD_CATEGORIES] })}>
          {allCats ? s.none : s.all}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {WORD_CATEGORIES.map((c) => (
          <Chip key={c} on={words.categories.includes(c)} onClick={() => onChange({ ...words, categories: WORD_CATEGORIES.filter((x) => (x === c ? !words.categories.includes(c) : words.categories.includes(x))) })}>
            {s.categories[c]} <span className="font-normal opacity-70">({counts[c]})</span>
          </Chip>
        ))}
      </div>

      <h3 className="label mb-2 mt-4">{s.known}</h3>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={s.known}>
        {KNOWN_FILTERS.map((k) => (
          <Chip key={k} on={words.known === k} onClick={() => onChange({ ...words, known: k })}>
            {s.knowns[k]}
          </Chip>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">{s.knownHint}</p>

      <p className="mt-4 font-semibold tabular-nums" aria-live="polite">
        {s.count(count)}
      </p>
    </section>
  );
}

function SetupForm({
  setup,
  formalVerbs,
  count,
  missing,
  failed,
  onChange,
  onFill,
  onStart,
  onSteps,
  error,
}: {
  setup: ExerciseSetup;
  formalVerbs: boolean;
  count: number;
  missing: Set<string>;
  failed: Set<string>;
  onChange: (s: ExerciseSetup) => void;
  onFill: (topicId: string) => void;
  onStart: () => void;
  onSteps: () => void;
  error: string | null;
}) {
  const active = activeTopics(setup, formalVerbs);
  const withParticles = active.some((t) => PARTICLE_POOL_TOPICS.has(t));
  const withVerbs = active.some((t) => VERB_POOL_TOPICS.has(t));
  const blockedCommon = !active.length ? s.noTopics : count === 0 ? s.noWords : active.some((t) => missing.has(t)) ? s.missingBlock : null;
  const noTypes = !setup.types.length && !(withParticles && setup.particleTypes.length) && !(withVerbs && setup.verbTypes.length);
  const blocked = blockedCommon ?? (noTypes ? s.noTypes : null);

  return (
    <div className="space-y-4">
      <TopicCard setup={setup} formalVerbs={formalVerbs} missing={missing} failed={failed} onChange={(topics) => onChange({ ...setup, topics })} onFill={onFill} />
      <WordsCard words={setup.words} count={count} onChange={(words) => onChange({ ...setup, words })} />

      <TypeList title={s.types} all={EXERCISE_TYPES} selected={setup.types} onToggle={(t) => onChange({ ...setup, types: toggle(setup.types, t) })} />
      {withParticles && (
        <TypeList title={s.particleTypes} hint={s.particleTypesHint} all={PARTICLE_TYPES} selected={setup.particleTypes} onToggle={(t) => onChange({ ...setup, particleTypes: toggle(setup.particleTypes, t) })} />
      )}
      {withVerbs && <TypeList title={s.verbTypes} hint={s.verbTypesHint} all={VERB_TYPES} selected={setup.verbTypes} onToggle={(t) => onChange({ ...setup, verbTypes: toggle(setup.verbTypes, t) })} />}

      <section className="card p-5">
        <h2 className="mb-3 font-bold">{s.length}</h2>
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
        {s.start}
      </button>

      <section className="card p-5">
        <h2 className="mb-1 font-bold">🧩 {s.steps}</h2>
        <p className="mb-3 text-sm text-slate-500">{s.stepsHint}</p>
        <h3 className="label mb-2">{s.startLevel}</h3>
        <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={s.startLevel}>
          {SYLLABLE_LEVELS.map((l) => (
            <Chip key={l} on={setup.startLevel === l} onClick={() => onChange({ ...setup, startLevel: l })} className="px-1">
              {l}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">{e.syllables.levels[setup.startLevel]}</p>
        <button type="button" className="btn-secondary mt-3 w-full py-2.5" disabled={!!blockedCommon} onClick={onSteps}>
          {s.steps}
        </button>
      </section>
    </div>
  );
}

function StatsPanel() {
  const data = useExerciseData();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const top = topTraps(data, 6);
  const topicName = (id: string) => topicTitle(id) ?? grammarTopic(id)?.title;
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-bold">{e.stats.title}</h2>
      {top.length === 0 ? (
        <p className="text-sm text-slate-500">{e.stats.empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {top.map((t) => {
            const topics = (t.topics.length ? t.topics : TRAPS[t.id].topicId ? [TRAPS[t.id].topicId] : []).map(topicName).filter(Boolean).slice(0, 2);
            return (
              <li key={t.id}>
                <details className="group rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700">
                  <summary className="flex cursor-pointer list-none items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{TRAPS[t.id].title}</span>
                      {topics.length > 0 && <span className="block text-xs text-slate-500">{topics.join(' · ')}</span>}
                    </span>
                    <span className="chip shrink-0 tabular-nums text-rose-600 dark:text-rose-400">{e.stats.times(t.n)}</span>
                  </summary>
                  <p className="ko mt-2 text-sm text-slate-600 dark:text-slate-400">{TRAPS[t.id].explain}</p>
                </details>
              </li>
            );
          })}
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

/** Selected topics that are available with the current settings (Formálne tvary only with the setting). */
function activeTopics(setup: ExerciseSetup, formalVerbs: boolean): string[] {
  const visible = new Set(menuTopics(formalVerbs));
  return setup.topics.filter((t) => visible.has(t));
}

export default function ExercisesPage() {
  const data = useExerciseData();
  const settings = useSettings();
  const progress = useProgress();
  const [setup, setSetup] = useState<ExerciseSetup>(data.setup);
  const [session, setSession] = useState<{ source: SessionSource; words: WordScope; key: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<Set<string>>(new Set());

  useEffect(() => visit({ key: 'exercises', title: e.title, path: ROUTES.exercises }), []);

  const vocabProgress = progress.items as Record<string, WordProgress>;
  const scopeOf = (w: WordChoice) => wordScope(selectedWords(w, vocabProgress));
  const words = useMemo(() => scopeOf(setup.words), [setup.words, vocabProgress]);
  const contextFor = (w: WordScope, rnd?: () => number) =>
    makeContext({ words: w, names: settings.exerciseNames, unknownWords: settings.unknownWords, formalVerbs: settings.formalVerbs, rnd });
  const active = activeTopics(setup, settings.formalVerbs);
  const missing = useMemo(
    () => new Set(words.size ? missingTopics(active, contextFor(words, seeded('setup'))) : active),
    [active.join(), words, settings.exerciseNames, settings.unknownWords, settings.formalVerbs],
  );

  const change = (next: ExerciseSetup) => {
    setSetup(next);
    setError(null);
    setFailed(new Set());
    saveSetup(next);
  };

  const fill = (topicId: string) => {
    const covered = (w: WordChoice) => {
      const scope = scopeOf(w);
      return scope.size > 0 && missingTopics([topicId], contextFor(scope, seeded('setup'))).length === 0;
    };
    const next = fillWords(setup.words, topicNeeds(topicId), covered);
    if (next) change({ ...setup, words: next });
    else setFailed(new Set([...failed, topicId]));
  };

  const start = () => {
    const ctx = contextFor(words);
    const questions = buildSession({ setup: { ...setup, topics: active }, ctx, stats: exerciseStore.get() });
    if (!questions.length) {
      setError(s.empty);
      return;
    }
    setSession({ source: { kind: 'fixed', questions, startLevel: setup.startLevel }, words, key: Date.now() });
  };

  const steps = () => {
    const ctx = contextFor(words);
    const source = stepSource({ pool: topicPool(active, ctx), stats: exerciseStore.get(), rnd: ctx.rnd });
    if (!source.size) {
      setError(s.noSteps);
      return;
    }
    setSession({ source: { kind: 'steps', next: source.next, startLevel: setup.startLevel }, words, key: Date.now() });
  };

  if (session)
    return (
      <div className="mx-auto max-w-2xl">
        <Session
          key={session.key}
          source={session.source}
          words={session.words}
          onAgain={session.source.kind === 'steps' ? steps : start}
          onExit={() => setSession(null)}
        />
      </div>
    );

  return (
    <div>
      <PageHeader title={e.title} subtitle={e.subtitle} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <SetupForm
            setup={setup}
            formalVerbs={settings.formalVerbs}
            count={words.size}
            missing={missing}
            failed={failed}
            onChange={change}
            onFill={fill}
            onStart={start}
            onSteps={steps}
            error={error}
          />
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
