import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/ui';
import { LAYOUTS } from '../../data/pictures/layouts';
import { ALL_COURSE_WORDS } from '../../lib/exercises/context';
import { visit } from '../../lib/progress';
import { pictureSession, pictureTypeLesson, pictureTypeTaught } from '../../lib/pictures/questions';
import { useLevel, useSettings } from '../../lib/settings';
import { newSeed, reportSettings } from '../../lib/report';
import { seeded } from '../../lib/utils';
import { PICTURE_TYPES, type LayoutId, type PictureType } from '../../lib/pictures/types';
import { ROUTES } from '../../lib/routes';
import { PICTURE_LENGTHS, updatePrefs, useSceneData } from '../../lib/scenes/store';
import { sk } from '../../strings/sk';
import ExerciseTabs from '../exercises/ExerciseTabs';
import Session, { type SessionSource } from '../exercises/Session';
import { Chip, TypeList } from '../exercises/setup-parts';

const e = sk.exercises;
const t = e.pictures;
const toggle = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[];

/** "Čo je na obrázku": choose pictures, question types and length, then a calm session with feedback. */
export default function PicturesPage() {
  const { prefs } = useSceneData();
  const [session, setSession] = useState<{ source: SessionSource; key: number; seed: string } | null>(null);
  const settings = useSettings();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => visit({ key: 'pictures', title: t.title, path: ROUTES.pictures }), []);

  const level = useLevel();
  const inPictures = PICTURE_TYPES.filter((ty) => prefs.pictures.some((l) => LAYOUTS[l].types.includes(ty)));
  // types needing untaught grammar are hidden, listed below with their week
  const offered = inPictures.filter((ty) => pictureTypeTaught(ty, level));
  const later = inPictures.filter((ty) => !pictureTypeTaught(ty, level));
  const usable = prefs.pictureTypes.filter((ty) => offered.includes(ty));
  const blocked = !prefs.pictures.length ? t.noPictures : !usable.length ? t.noTypes : null;

  const start = () => {
    const seed = newSeed();
    const questions = pictureSession(prefs.pictures, usable, prefs.pictureLength, seeded(seed), level);
    if (!questions.length) return setError(t.noTypes);
    setError(null);
    setSession({ source: { kind: 'fixed', questions, startLevel: 1 }, key: Date.now(), seed });
  };

  if (session)
    return (
      <div className="mx-auto max-w-2xl">
        <Session
          key={session.key}
          source={session.source}
          words={ALL_COURSE_WORDS}
          report={{ where: 'pictures', seed: session.seed, settings: reportSettings(level, settings, { pictures: prefs.pictures, types: usable, length: prefs.pictureLength }) }}
          onAgain={start}
          onExit={() => setSession(null)}
        />
      </div>
    );

  return (
    <div className="max-w-2xl">
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <ExerciseTabs />
      <section className="card space-y-5 p-4 sm:p-6">
        <div>
          <h3 className="label mb-2">{t.which}</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LAYOUT_IDS.map((l) => (
              <Chip key={l} on={prefs.pictures.includes(l)} onClick={() => updatePrefs({ pictures: toggle(prefs.pictures, l) })} className="min-h-[44px]">
                {t.names[l]}
              </Chip>
            ))}
          </div>
        </div>
        <TypeList title={t.types} all={offered} selected={prefs.pictureTypes} onToggle={(ty: PictureType) => updatePrefs({ pictureTypes: toggle(prefs.pictureTypes, ty) })} />
        {later.length > 0 && (
          <p className="-mt-2 text-xs text-slate-500">
            {sk.level.lockedTypes} {later.map((ty) => `${e.types[ty].title} (${sk.level.notTaughtFrom(sk.lesson.tag(pictureTypeLesson(ty)))})`).join(', ')}
          </p>
        )}
        <div>
          <h3 className="label mb-2">{t.length}</h3>
          <div className="grid grid-cols-3 gap-2">
            {PICTURE_LENGTHS.map((n) => (
              <Chip key={n} on={prefs.pictureLength === n} onClick={() => updatePrefs({ pictureLength: n })} className="min-h-[44px]">
                {n}
              </Chip>
            ))}
          </div>
        </div>
        {(blocked || error) && <p className="text-sm text-rose-600 dark:text-rose-400">{blocked ?? error}</p>}
        <button type="button" className="btn-primary w-full py-3 text-base" disabled={!!blocked} onClick={start}>
          {t.start}
        </button>
      </section>
    </div>
  );
}
