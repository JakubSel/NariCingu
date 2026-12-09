import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from '../../components/Icons';
import { PageHeader } from '../../components/ui';
import { TRAPS } from '../../data/exercises/traps';
import { menuTopics, topicChip, topicTitle, TOPIC_MENU, visibleChips, type TopicGroupId } from '../../data/exercises/topic-menu';
import { grammarTopic } from '../../data/grammar/topics';
import { isTopicTaught, topicLesson, type Level } from '../../lib/level';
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
import { buildSession, missingTopics, PARTICLE_POOL_TOPICS, PICTURE_POOL_TOPICS, stepSource, topicNeeds, topicPool, VERB_POOL_TOPICS } from '../../lib/exercises/session';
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
import { useLevel, useSettings } from '../../lib/settings';
import { cn, seeded } from '../../lib/utils';
import { sk } from '../../strings/sk';
import Session, { type SessionSource } from './Session';
import { newSeed, reportSettings } from '../../lib/report';
import ExerciseTabs from './ExerciseTabs';
import { Chip, TypeList } from './setup-parts';
import { PICTURE_TYPES } from '../../lib/pictures/types';
import { useCollapsed } from './setup-ui';

const e = sk.exercises;
const s = e.setup;

const toggle = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const lessonTag = (topicId: string) => {
  const lesson = topicLesson(topicId);
  return lesson === 'extra' ? sk.level.outside : sk.lesson.tag(lesson);
};
/** Course lessons up to „Prebraté po lekciu“. */
const taughtLessons = (level: Level) => COURSE_LESSONS.filter((n) => n <= level.knownLesson);
const groupNames = (cats: readonly WordCategory[]) => cats.map((c) => s.categories[c].toLowerCase()).join(', ');
const chipLabel = (topicId: string) => topicChip(topicId)?.label ?? topicId;

const Chevron = ({ open }: { open: boolean }) => <ChevronRight width={18} height={18} className={cn('shrink-0 transition-transform', open && 'rotate-90')} aria-hidden="true" />;

type SectionId = 1 | 2 | 3;
const SECTIONS: { n: SectionId; key: 'what' | 'words' | 'kinds' }[] = [
  { n: 1, key: 'what' },
  { n: 2, key: 'words' },
  { n: 3, key: 'kinds' },
];

/**
 * One numbered setup section. Phones show one section at a time (steps with Späť / Ďalej);
 * wide screens show all three, each collapsible to a one-line summary.
 */
function SetupSection({
  n,
  title,
  hint,
  summary,
  collapsed,
  current,
  onToggle,
  onStep,
  children,
}: {
  n: SectionId;
  title: string;
  hint: string;
  summary: string;
  collapsed: boolean;
  current: boolean;
  onToggle: () => void;
  onStep: (n: SectionId) => void;
  children: React.ReactNode;
}) {
  const body = `setup-section-${n}`;
  return (
    <section className={cn('card p-4 sm:p-5', !current && 'hidden md:block')} aria-labelledby={`${body}-title`}>
      <div className="flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-600 text-sm font-bold text-white" aria-hidden="true">
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${body}-title`} className="font-bold leading-7">
            <span className="sr-only">{n} · </span>
            {title}
          </h2>
          {collapsed && <p className="hidden truncate text-sm text-slate-500 md:block">{summary}</p>}
        </div>
        <button type="button" className="btn-ghost hidden h-11 shrink-0 gap-1 px-2 text-xs md:inline-flex" aria-expanded={!collapsed} aria-controls={body} onClick={onToggle}>
          {collapsed ? s.expand : s.collapse}
          <Chevron open={!collapsed} />
        </button>
      </div>
      <div id={body} className={cn('mt-3', collapsed && 'md:hidden')}>
        <p className="mb-3 text-sm text-slate-500">{hint}</p>
        {children}
        <div className="mt-5 flex gap-2 md:hidden">
          {n > 1 && (
            <button type="button" className="btn-secondary px-4 py-2.5" onClick={() => onStep((n - 1) as SectionId)}>
              <ChevronLeft width={16} height={16} aria-hidden="true" /> {s.back}
            </button>
          )}
          {n < 3 && (
            <button type="button" className="btn-secondary ml-auto px-4 py-2.5" onClick={() => onStep((n + 1) as SectionId)}>
              {s.next} <ChevronRight width={16} height={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** "Čo chcem precvičiť": presets, topic groups (collapsible) with chips, missing-words warnings. */
function TopicSection({
  setup,
  formalVerbs,
  level,
  missing,
  failed,
  collapsed,
  onToggleGroup,
  onChange,
  onFill,
}: {
  setup: ExerciseSetup;
  formalVerbs: boolean;
  level: Level;
  missing: Set<string>;
  failed: Set<string>;
  collapsed: ReadonlySet<string>;
  onToggleGroup: (id: string) => void;
  onChange: (topics: string[]) => void;
  onFill: (topicId: string) => void;
}) {
  const preset = (group?: TopicGroupId) => onChange(menuTopics(formalVerbs, group).filter((t) => isTopicTaught(t, level)));
  return (
    <>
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
      <div className="space-y-3">
        {TOPIC_MENU.map((g) => {
          const chips = visibleChips(formalVerbs)(g);
          const open = !collapsed.has(`group:${g.id}`);
          const chosen = chips.filter((c) => setup.topics.includes(c.topicId) && isTopicTaught(c.topicId, level)).length;
          const id = `topic-group-${g.id}`;
          return (
            <div key={g.id}>
              <button type="button" className="flex min-h-[44px] w-full items-center gap-2 text-left" aria-expanded={open} aria-controls={id} onClick={() => onToggleGroup(`group:${g.id}`)}>
                <Chevron open={open} />
                <span className="label flex-1">{g.title}</span>
                <span className={cn('text-xs tabular-nums', chosen ? 'font-semibold text-indigo-600 dark:text-indigo-400' : 'text-slate-400')}>{s.selectedOf(chosen, chips.length)}</span>
              </button>
              {open && (
                <div id={id} className="mt-1 grid grid-cols-2 gap-2">
                  {chips.map((c) => {
                    const taught = isTopicTaught(c.topicId, level);
                    const on = taught && setup.topics.includes(c.topicId);
                    const tag = lessonTag(c.topicId);
                    const lesson = topicLesson(c.topicId);
                    return (
                      <Chip
                        key={c.topicId}
                        on={on}
                        disabled={!taught}
                        onClick={() => onChange(toggle(setup.topics, c.topicId))}
                        className={cn('flex w-full items-start gap-1.5 px-2.5 text-left sm:px-3', on && missing.has(c.topicId) && '!border-amber-500')}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block leading-snug">{c.label}</span>
                          <span className="ko block text-xs font-normal opacity-80">{c.pattern}</span>
                          {!taught && lesson !== 'extra' && <span className="block text-xs font-normal">{sk.level.notTaught}</span>}
                        </span>
                        {tag && <span className="shrink-0 rounded-md bg-white/70 px-1 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">{tag}</span>}
                      </Chip>
                    );
                  })}
                </div>
              )}
              {open && chips.some((c) => topicLesson(c.topicId) === 'extra' && !isTopicTaught(c.topicId, level)) && <p className="mt-2 text-xs text-slate-500">{sk.level.outsideHint}</p>}
              {chips
                .filter((c) => setup.topics.includes(c.topicId) && isTopicTaught(c.topicId, level) && missing.has(c.topicId))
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
          );
        })}
      </div>
    </>
  );
}

/** "Ktoré slovíčka": lessons (by week, theme and sample words), word groups, known filter, live count. */
function WordsSection({ words, count, level, onChange }: { words: WordChoice; count: number; level: Level; onChange: (w: WordChoice) => void }) {
  const taught = taughtLessons(level);
  const allLessons = taught.every((n) => words.lessons.includes(n));
  const allCats = words.categories.length === WORD_CATEGORIES.length;
  const counts = categoryCounts(words.lessons);
  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="label">{s.byLesson}</h3>
        <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => onChange({ ...words, lessons: allLessons ? [] : [...COURSE_LESSONS] })}>
          {allLessons ? s.none : s.all}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {COURSE_LESSONS.map((n) => (
          <Chip
            key={n}
            on={n <= level.knownLesson && words.lessons.includes(n)}
            disabled={n > level.knownLesson}
            onClick={() => onChange({ ...words, lessons: toggle(words.lessons, n).sort((a, b) => a - b) })}
            className="text-left"
          >
            <span className="block">
              {sk.lesson.tag(n)} · {sk.lesson.theme(n)}
              {n > level.knownLesson && <span className="font-normal"> · {sk.level.notTaught}</span>}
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
    </>
  );
}

/** "Druh cvičení": exercise types (+ particle / verb types when relevant), length, and the step-by-step mode. */
function KindsSection({
  setup,
  withParticles,
  withVerbs,
  withPictures,
  stepsBlocked,
  onChange,
  onSteps,
}: {
  setup: ExerciseSetup;
  withParticles: boolean;
  withVerbs: boolean;
  withPictures: boolean;
  stepsBlocked: boolean;
  onChange: (s: ExerciseSetup) => void;
  onSteps: () => void;
}) {
  return (
    <div className="space-y-5">
      <TypeList title={s.types} all={EXERCISE_TYPES} selected={setup.types} onToggle={(t) => onChange({ ...setup, types: toggle(setup.types, t) })} />
      {withParticles && (
        <TypeList title={s.particleTypes} hint={s.particleTypesHint} all={PARTICLE_TYPES} selected={setup.particleTypes} onToggle={(t) => onChange({ ...setup, particleTypes: toggle(setup.particleTypes, t) })} />
      )}
      {withVerbs && <TypeList title={s.verbTypes} hint={s.verbTypesHint} all={VERB_TYPES} selected={setup.verbTypes} onToggle={(t) => onChange({ ...setup, verbTypes: toggle(setup.verbTypes, t) })} />}
      {withPictures && (
        <TypeList title={s.pictureTypes} hint={s.pictureTypesHint} all={PICTURE_TYPES} selected={setup.pictureTypes} onToggle={(t) => onChange({ ...setup, pictureTypes: toggle(setup.pictureTypes, t) })} />
      )}

      <div>
        <h3 className="label mb-2">{s.length}</h3>
        <div className="grid grid-cols-3 gap-2">
          {SESSION_LENGTHS.map((n) => (
            <Chip key={n} on={setup.length === n} onClick={() => onChange({ ...setup, length: n })}>
              {n}
            </Chip>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <h3 className="mb-1 font-semibold">🧩 {s.steps}</h3>
        <p className="mb-3 text-sm text-slate-500">{s.stepsHint}</p>
        <h4 className="label mb-2">{s.startLevel}</h4>
        <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={s.startLevel}>
          {SYLLABLE_LEVELS.map((l) => (
            <Chip key={l} on={setup.startLevel === l} onClick={() => onChange({ ...setup, startLevel: l })} className="px-1">
              {l}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">{e.syllables.levels[setup.startLevel]}</p>
        <button type="button" className="btn-secondary mt-3 w-full py-2.5" disabled={stepsBlocked} onClick={onSteps}>
          {s.steps}
        </button>
      </div>
    </div>
  );
}

/** Summary, missing-words warning and Začať, sticky above the bottom navigation. */
function StartBar({ summary, warning, reason, blocked, onStart }: { summary: string; warning: string | null; reason: string | null; blocked: boolean; onStart: () => void }) {
  return (
    <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] z-10 mt-4 md:bottom-[max(1rem,env(safe-area-inset-bottom,0px))]">
      <div className="rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="text-sm font-semibold tabular-nums">{summary}</p>
            {warning && <p className="text-xs text-amber-700 dark:text-amber-300">{warning}</p>}
            {reason && <p className="text-xs text-rose-600 dark:text-rose-400">{reason}</p>}
          </div>
          <button type="button" className="btn-primary shrink-0 px-5 py-2.5 text-base" disabled={blocked} onClick={onStart}>
            {s.start}
          </button>
        </div>
      </div>
    </div>
  );
}

function SetupForm({
  setup,
  formalVerbs,
  level,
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
  level: Level;
  count: number;
  missing: Set<string>;
  failed: Set<string>;
  onChange: (s: ExerciseSetup) => void;
  onFill: (topicId: string) => void;
  onStart: () => void;
  onSteps: () => void;
  error: string | null;
}) {
  const [collapsed, toggleCollapsed] = useCollapsed();
  const [step, setStep] = useState<SectionId>(1);
  const top = useRef<HTMLDivElement>(null);
  const active = activeTopics(setup, formalVerbs, level);
  const withParticles = active.some((t) => PARTICLE_POOL_TOPICS.has(t));
  const withVerbs = active.some((t) => VERB_POOL_TOPICS.has(t));
  const withPictures = active.some((t) => PICTURE_POOL_TOPICS.has(t));
  const missingActive = active.filter((t) => missing.has(t));
  const blockedCommon = !active.length ? s.noTopics : count === 0 ? s.noWords : missingActive.length ? s.missingBlock : null;
  const typeCount = setup.types.length + (withParticles ? setup.particleTypes.length : 0) + (withVerbs ? setup.verbTypes.length : 0) + (withPictures ? setup.pictureTypes.length : 0);
  const blocked = blockedCommon ?? (typeCount === 0 ? s.noTypes : null);

  const w = setup.words;
  const summaries: Record<SectionId, string> = {
    1: active.length ? `${s.topicsN(active.length)}: ${active.slice(0, 3).map(chipLabel).join(', ')}${active.length > 3 ? '…' : ''}` : s.noTopics,
    2: [
      s.wordsN(count),
      taughtLessons(level).every((n) => w.lessons.includes(n)) ? s.allLessons : w.lessons.filter((n) => n <= level.knownLesson).map((n) => sk.lesson.tag(n)).join(', '),
      w.categories.length === WORD_CATEGORIES.length ? s.allCategories : w.categories.map((c) => s.categories[c]).join(', '),
      ...(w.known !== 'all' ? [s.knowns[w.known]] : []),
    ].join(' · '),
    3: `${s.typesN(typeCount)} · ${s.questionsN(setup.length)}`,
  };
  const go = (n: SectionId) => {
    setStep(n);
    top.current?.scrollIntoView({ block: 'start' });
  };
  const section = (n: SectionId, key: 'what' | 'words' | 'kinds', title: string, hint: string, children: React.ReactNode) => (
    <SetupSection key={key} n={n} title={title} hint={hint} summary={summaries[n]} collapsed={collapsed.has(`section:${key}`)} current={step === n} onToggle={() => toggleCollapsed(`section:${key}`)} onStep={go}>
      {children}
    </SetupSection>
  );

  return (
    <div ref={top} className="scroll-mt-20">
      <ol className="mb-3 grid grid-cols-3 gap-2 md:hidden" aria-label={e.title}>
        {SECTIONS.map(({ n, key }) => (
          <li key={key}>
            <button
              type="button"
              aria-current={step === n ? 'step' : undefined}
              onClick={() => go(n)}
              className={cn(
                'flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-sm font-semibold',
                step === n ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 text-slate-500 dark:border-slate-700',
              )}
            >
              <span className="tabular-nums">{n}</span>
              <span className="truncate">{s.short[key]}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="space-y-4">
        {section(
          1,
          'what',
          s.what,
          s.whatHint,
          <TopicSection
            setup={setup}
            formalVerbs={formalVerbs}
            level={level}
            missing={missing}
            failed={failed}
            collapsed={collapsed}
            onToggleGroup={toggleCollapsed}
            onChange={(topics) => onChange({ ...setup, topics })}
            onFill={onFill}
          />,
        )}
        {section(2, 'words', s.words, s.wordsHint, <WordsSection words={setup.words} count={count} level={level} onChange={(words) => onChange({ ...setup, words })} />)}
        {section(3, 'kinds', s.kinds, s.kindsHint, <KindsSection setup={setup} withParticles={withParticles} withVerbs={withVerbs} withPictures={withPictures} stepsBlocked={!!blockedCommon} onChange={onChange} onSteps={onSteps} />)}
      </div>

      <StartBar
        summary={[s.topicsN(active.length), s.wordsN(count), s.typesN(typeCount)].join(' · ')}
        warning={missingActive.length ? s.missingBar(missingActive.slice(0, 3).map(chipLabel).join(', '), Math.max(0, missingActive.length - 3)) : null}
        reason={missingActive.length ? null : (blocked ?? error)}
        blocked={!!blocked}
        onStart={onStart}
      />
    </div>
  );
}

function StatsPanel() {
  const data = useExerciseData();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const top = topTraps(data, 6);
  // „Porozumenie“: misread scenes (believing a joke) – a separate category, not a grammar trap
  const comprehension = data.comprehension?.n ?? 0;
  const any = top.length > 0 || comprehension > 0;
  const topicName = (id: string) => topicTitle(id) ?? grammarTopic(id)?.title;
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-bold">{e.stats.title}</h2>
      {!any ? (
        <p className="text-sm text-slate-500">{e.stats.empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {top.map((t) => {
            const topics = (t.topics.length ? t.topics : TRAPS[t.id].topicId ? [TRAPS[t.id].topicId] : []).map(topicName).filter(Boolean).slice(0, 2);
            return (
              <li key={t.id}>
                <details className="group rounded-xl border border-slate-200 px-3 py-0.5 dark:border-slate-700">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-sm">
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
          {comprehension > 0 && (
            <li>
              <details className="group rounded-xl border border-slate-200 px-3 py-0.5 dark:border-slate-700">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-sm">
                  <span className="block min-w-0 flex-1 font-medium">{e.stats.comprehension}</span>
                  <span className="chip shrink-0 tabular-nums text-amber-700 dark:text-amber-300">{e.stats.times(comprehension)}</span>
                </summary>
                <p className="ko mt-2 text-sm text-slate-600 dark:text-slate-400">{e.stats.comprehensionExplain}</p>
              </details>
            </li>
          )}
        </ul>
      )}
      {any &&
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

/** Selected topics that are available with the current settings (Formálne tvary only with the setting, only taught topics). */
function activeTopics(setup: ExerciseSetup, formalVerbs: boolean, level: Level): string[] {
  const visible = new Set(menuTopics(formalVerbs));
  return setup.topics.filter((t) => visible.has(t) && isTopicTaught(t, level));
}

export default function ExercisesPage() {
  const data = useExerciseData();
  const settings = useSettings();
  const level = useLevel();
  const progress = useProgress();
  const [setup, setSetup] = useState<ExerciseSetup>(data.setup);
  const [session, setSession] = useState<{ source: SessionSource; words: WordScope; key: number; seed: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<Set<string>>(new Set());

  useEffect(() => visit({ key: 'exercises', title: e.title, path: ROUTES.exercises }), []);

  const vocabProgress = progress.items as Record<string, WordProgress>;
  // lessons after „Prebraté po lekciu“ stay chosen in the setup but are left out
  const scopeOf = (w: WordChoice) => wordScope(selectedWords({ ...w, lessons: w.lessons.filter((n) => n <= level.knownLesson) }, vocabProgress));
  const words = useMemo(() => scopeOf(setup.words), [setup.words, vocabProgress, level.knownLesson]);
  const contextFor = (w: WordScope, rnd?: () => number) =>
    makeContext({ words: w, names: settings.exerciseNames, unknownWords: settings.unknownWords, formalVerbs: settings.formalVerbs, level, rnd });
  const active = activeTopics(setup, settings.formalVerbs, level);
  const missing = useMemo(
    () => new Set(words.size ? missingTopics(active, contextFor(words, seeded('setup'))) : active),
    [active.join(), words, settings.exerciseNames, settings.unknownWords, settings.formalVerbs, level.knownLesson, level.extraParticles],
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
    const seed = newSeed();
    const ctx = contextFor(words, seeded(seed));
    const questions = buildSession({ setup: { ...setup, topics: active }, ctx, stats: exerciseStore.get() });
    if (!questions.length) {
      setError(s.empty);
      return;
    }
    setSession({ source: { kind: 'fixed', questions, startLevel: setup.startLevel }, words, key: Date.now(), seed });
  };

  const steps = () => {
    const seed = newSeed();
    const ctx = contextFor(words, seeded(seed));
    const source = stepSource({ pool: topicPool(active, ctx), stats: exerciseStore.get(), rnd: ctx.rnd });
    if (!source.size) {
      setError(s.noSteps);
      return;
    }
    setSession({ source: { kind: 'steps', next: source.next, startLevel: setup.startLevel }, words, key: Date.now(), seed });
  };

  if (session)
    return (
      <div className="mx-auto max-w-2xl">
        <Session
          key={session.key}
          source={session.source}
          words={session.words}
          report={{
            where: session.source.kind === 'steps' ? 'exercises:steps' : 'exercises',
            seed: session.seed,
            settings: reportSettings(level, settings, { topics: active, types: setup.types, particleTypes: setup.particleTypes, verbTypes: setup.verbTypes, words: setup.words, length: setup.length }),
          }}
          onAgain={session.source.kind === 'steps' ? steps : start}
          onExit={() => setSession(null)}
        />
      </div>
    );

  return (
    <div>
      <PageHeader title={e.title} subtitle={e.subtitle} />
      <ExerciseTabs />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <SetupForm
            setup={setup}
            formalVerbs={settings.formalVerbs}
            level={level}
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
