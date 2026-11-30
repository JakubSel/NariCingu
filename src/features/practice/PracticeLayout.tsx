import { NavLink, Outlet } from 'react-router-dom';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';

const TABS = [
  { to: ROUTES.pronunciation, label: sk.practice.tabs.pronunciation },
  { to: ROUTES.listening, label: sk.practice.tabs.listening },
  { to: ROUTES.writing, label: sk.practice.tabs.writing },
];

/** "Precvičovanie": the pronunciation trainer, listening training and writing as sub-sections. */
export default function PracticeLayout() {
  return (
    <div>
      <nav aria-label={sk.practice.title} className="mb-5">
        <div className="inline-flex w-full gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900 sm:w-auto">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                cn(
                  'flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-center text-sm font-semibold transition sm:flex-none',
                  isActive
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200',
                )
              }
            >
              {t.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <Outlet />
    </div>
  );
}
