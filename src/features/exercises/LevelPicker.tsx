import { useId } from 'react';
import { LATEST_LESSON } from '../../lib/level';
import { COURSE_LESSONS } from '../../lib/exercises/context';
import { updateSettings, useSettings } from '../../lib/settings';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';

const t = sk.level;

/** „Prebraté po lekciu“: the last week taught in class (Nastavenia and the top of Cvičenia). */
export default function LevelPicker({ className, hint = true }: { className?: string; hint?: boolean }) {
  const s = useSettings();
  const id = useId();
  const value = s.knownLesson ?? LATEST_LESSON;
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {t.label}
      </label>
      <select
        id={id}
        value={value}
        // the latest lesson is stored as null, so a new lesson in the data is picked up automatically
        onChange={(ev) => updateSettings({ knownLesson: Number(ev.target.value) === LATEST_LESSON ? null : Number(ev.target.value) })}
        className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 sm:flex-none"
      >
        {COURSE_LESSONS.map((n) => (
          <option key={n} value={n}>
            {t.option(sk.lesson.tag(n), sk.lesson.theme(n))}
            {n === LATEST_LESSON ? ` (${t.latest})` : ''}
          </option>
        ))}
      </select>
      {hint && <p className="w-full text-xs text-slate-500">{t.hint}</p>}
    </div>
  );
}
