import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { SCENES } from '../../data/scenes';
import { visit } from '../../lib/progress';
import { ROUTES, scenePath } from '../../lib/routes';
import { citySk, countrySk, jobSk } from '../../lib/scenes/fill';
import { updatePrefs, useSceneData } from '../../lib/scenes/store';
import { sceneLock } from '../../lib/scenes/play';
import { useLevel, useSettings } from '../../lib/settings';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import ExerciseTabs from '../exercises/ExerciseTabs';
import { Chip } from '../exercises/setup-parts';
import AboutForm from './AboutForm';
import { DifficultySwitch, Hearts } from './parts';

const t = sk.exercises.scenes;

/** Scénky: „O mne“, preferences and the list of scenes with the best sympathy reached. */
export default function ScenesPage() {
  const { about, best, prefs } = useSceneData();
  const level = useLevel();
  const settings = useSettings();
  const [editing, setEditing] = useState(false);
  useEffect(() => visit({ key: 'scenes', title: t.title, path: ROUTES.scenes }), []);

  return (
    <div className="max-w-2xl">
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <ExerciseTabs />

      <section className="card mb-4 p-4 sm:p-6" aria-labelledby="about-title">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="about-title" className="text-lg font-bold">
            {t.about}
          </h2>
          {about && !editing && (
            <button type="button" className="btn-ghost min-h-[44px]" onClick={() => setEditing(true)}>
              {t.edit}
            </button>
          )}
        </div>
        {!about || editing ? (
          <AboutForm about={about} onDone={() => setEditing(false)} />
        ) : (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
            {[
              [t.name, about.name],
              [t.country, `${about.country} (${countrySk(about.country)})`],
              [t.job, `${about.job} (${jobSk(about.job)})`],
              [t.city, `${about.city} (${citySk(about.city)})`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-slate-500">{k}</dt>
                <dd className="ko font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="card mb-4 space-y-3 p-4 sm:p-6">
        <DifficultySwitch />
        <Chip on={prefs.autoplay} onClick={() => updatePrefs({ autoplay: !prefs.autoplay })} className="min-h-[44px] w-full sm:w-auto">
          {prefs.autoplay ? '🔊 ' : '🔈 '}
          {t.autoplay}
        </Chip>
        <Chip on={prefs.translation} onClick={() => updatePrefs({ translation: !prefs.translation })} className="min-h-[44px] w-full sm:ml-2 sm:w-auto">
          {t.translation}
          <span className="block text-xs font-normal opacity-80">{t.translationHint}</span>
        </Chip>
        {settings.exerciseNames === 'twice' && <p className="text-sm text-slate-600 dark:text-slate-400">{t.twiceOn}</p>}
      </section>

      {!about && <p className="mb-3 text-sm font-medium text-amber-700 dark:text-amber-300">{t.needAbout}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {SCENES.map((s, i) => {
          const b = best[s.id];
          const lock = sceneLock(s, level);
          const body = (
            <>
              <span className="text-3xl" aria-hidden>
                {s.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">
                  {String.fromCharCode(65 + i)}. {s.title}
                </span>
                <span className="block text-sm text-slate-600 dark:text-slate-400">{s.intro}</span>
                <span className="mt-1 block text-sm">
                  {lock ? (
                    <span className="font-medium text-slate-500">🔒 {lock.unlock === 'extra' ? sk.level.lockedSceneExtra : sk.level.lockedScene(sk.lesson.tag(lock.unlock))}</span>
                  ) : b === undefined ? (
                    <span className="text-slate-500">{t.notPlayed}</span>
                  ) : (
                    <Hearts n={b} label={t.best(b)} small />
                  )}
                </span>
              </span>
            </>
          );
          return (
            <li key={s.id}>
              {about && !lock ? (
                <Link to={scenePath(s.id)} className="card card-hover flex min-h-[44px] items-start gap-3 p-4">
                  {body}
                </Link>
              ) : (
                <div className={cn('card flex items-start gap-3 p-4 opacity-60')} aria-disabled>
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
