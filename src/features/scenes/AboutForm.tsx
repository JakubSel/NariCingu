import { useState } from 'react';
import { ABOUT_CITIES, ABOUT_COUNTRIES, ABOUT_JOBS, isHangulText } from '../../data/scenes/about';
import { citySk, countrySk, jobSk } from '../../lib/scenes/fill';
import { saveAbout, type AboutMe } from '../../lib/scenes/store';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';

const t = sk.exercises.scenes;
const OTHER = '__other';
const field = 'mt-1 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900';

/** „O mne“: name and city in Hangul, country and job from course words, the K-drama partner. */
export default function AboutForm({ about, onDone }: { about: AboutMe | null; onDone?: () => void }) {
  const [name, setName] = useState(about?.name ?? '');
  const [country, setCountry] = useState(about?.country ?? '슬로바키아');
  const [job, setJob] = useState(about?.job ?? '학생');
  const listed = !about || ABOUT_CITIES.includes(about.city);
  const [city, setCity] = useState(listed ? (about?.city ?? '브라티슬라바') : OTHER);
  const [ownCity, setOwnCity] = useState(listed ? '' : (about?.city ?? ''));
  const [partner, setPartner] = useState<'m' | 'f'>(about?.partner ?? 'f');
  const [tried, setTried] = useState(false);

  const nameOk = isHangulText(name) && name.trim().length <= 12;
  const cityValue = city === OTHER ? ownCity.trim() : city;
  const cityOk = city !== OTHER || (isHangulText(ownCity) && ownCity.trim().length <= 20);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!nameOk || !cityOk) return;
    saveAbout({ name: name.trim(), country, job, city: cityValue, partner });
    onDone?.();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600 dark:text-slate-400">{t.aboutHint}</p>
      <label className="block text-sm font-semibold">
        {t.name}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.namePlaceholder}
          lang="ko"
          autoComplete="off"
          aria-invalid={tried && !nameOk}
          className={cn(field, 'ko text-lg font-normal')}
        />
        {tried && !nameOk && <span className="mt-1 block font-normal text-rose-600 dark:text-rose-400">{t.nameError}</span>}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          {t.country}
          <select value={country} onChange={(e) => setCountry(e.target.value)} className={cn(field, 'font-normal')}>
            {ABOUT_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c} – {countrySk(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          {t.job}
          <select value={job} onChange={(e) => setJob(e.target.value)} className={cn(field, 'font-normal')}>
            {ABOUT_JOBS.map((j) => (
              <option key={j} value={j}>
                {j} – {jobSk(j)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-semibold">
        {t.city}
        <select value={city} onChange={(e) => setCity(e.target.value)} className={cn(field, 'font-normal')}>
          {ABOUT_CITIES.map((c) => (
            <option key={c} value={c}>
              {c} – {citySk(c)}
            </option>
          ))}
          <option value={OTHER}>{t.cityOther}</option>
        </select>
      </label>
      {city === OTHER && (
        <label className="block text-sm font-semibold">
          <span className="sr-only">{t.cityOther}</span>
          <input
            value={ownCity}
            onChange={(e) => setOwnCity(e.target.value)}
            placeholder={t.cityPlaceholder}
            lang="ko"
            autoComplete="off"
            aria-invalid={tried && !cityOk}
            className={cn(field, 'ko text-lg font-normal')}
          />
          {tried && !cityOk && <span className="mt-1 block font-normal text-rose-600 dark:text-rose-400">{t.cityError}</span>}
        </label>
      )}
      <fieldset>
        <legend className="text-sm font-semibold">{t.partner}</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {(['m', 'f'] as const).map((p) => (
            <label key={p} className={cn('flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 px-3', partner === p ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' : 'border-slate-200 dark:border-slate-700')}>
              <input type="radio" name="partner" checked={partner === p} onChange={() => setPartner(p)} className="accent-indigo-600" />
              <span className="ko">{p === 'm' ? t.partnerM : t.partnerF}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" className="btn-primary w-full py-3 text-base">
        {t.save}
      </button>
    </form>
  );
}
