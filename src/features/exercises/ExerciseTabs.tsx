import { NavLink } from 'react-router-dom';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import LevelPicker from './LevelPicker';

const t = sk.exercises.tabs;
const TABS = [
  { to: ROUTES.exercises, label: t.sentences, end: true },
  { to: ROUTES.scenes, label: t.scenes, end: false },
  { to: ROUTES.pictures, label: t.pictures, end: false },
];

/** Vety · Scénky · Obrázky – the three kinds of exercises – and „Prebraté po lekciu“ under them. */
export default function ExerciseTabs() {
  return (
    <>
    <nav aria-label={t.label} className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/70">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              'flex min-h-[44px] items-center justify-center rounded-xl px-2 text-sm font-semibold transition',
              isActive ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
    <LevelPicker className="mb-5 rounded-2xl border border-slate-200 px-3 py-2 dark:border-slate-700" hint={false} />
    </>
  );
}
