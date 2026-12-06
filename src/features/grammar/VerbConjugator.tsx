import { useMemo, useState } from 'react';
import PlayButton from '../../components/PlayButton';
import { PronunciationText, RuleChips } from '../../components/Pronunciation';
import { conjugateSpoken, isFormalForm, VERB_FORMS, VerbError, type SpokenConjugation } from '../../lib/verbs';
import { sk } from '../../strings/sk';
import { IRREGULAR_SK, stepSk, VERB_FORM_SK, verbSk } from '../../strings/verbs';

const t = verbSk.helper;

function conjugateAll(input: string): SpokenConjugation[] | null {
  try {
    return VERB_FORMS.map((f) => conjugateSpoken(input, f));
  } catch (e) {
    if (e instanceof VerbError) return null;
    throw e;
  }
}

function FormRow({ c }: { c: SpokenConjugation }) {
  const question = c.form === 'politeQuestion' || c.form === 'formalQuestion';
  const shown = c.result + (question ? '?' : '');
  return (
    <li className="py-2">
      <div className="text-xs text-slate-500">
        {VERB_FORM_SK[c.form]}
        {isFormalForm(c.form) && <span className="ml-1 chip">{sk.grammar.classNote}</span>}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <PlayButton text={shown} size="sm" variant="ghost" title={sk.common.play} />
        <span className="ko text-lg font-semibold">{shown}</span>
        <PronunciationText pronunciation={c.pronunciation} />
      </div>
      <RuleChips rules={c.pronunciationRules} className="mt-1" />
      {c.unusual.length > 0 && (
        <p className="mt-1 text-xs text-slate-500">
          <span className="ko">{c.unusual.join(', ')}</span> – {verbSk.unusual(c.result)}
        </p>
      )}
      {!c.taught && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{verbSk.notTaught}</p>}
      <details className="mt-1">
        <summary className="cursor-pointer text-sm font-medium text-indigo-600 dark:text-indigo-400">{t.steps}</summary>
        <ol className="ko mt-1 list-decimal space-y-0.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {c.steps.map((s, i) => (
            <li key={i}>{stepSk(s)}</li>
          ))}
        </ol>
      </details>
    </li>
  );
}

/** Type a verb in dictionary form, see its stem, polite and formal forms with steps and pronunciation. */
export default function VerbConjugator({ initial = '' }: { initial?: string }) {
  const [text, setText] = useState(initial);
  const input = text.trim();
  const forms = useMemo(() => (input ? conjugateAll(input) : null), [input]);
  const first = forms?.[0];

  return (
    <section className="card p-5">
      <h2 className="font-bold">{t.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
      <input
        lang="ko"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t.placeholder}
        className="ko mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg dark:border-slate-700 dark:bg-slate-800"
        aria-label={t.title}
      />
      {input && !forms && <p className="mt-2 text-sm text-slate-500">{t.invalid}</p>}
      {first && forms && (
        <>
          <p className="mt-3 text-sm">
            {t.stem}: <span className="ko font-semibold">{first.stem}</span>
            <span className="ko text-slate-500"> ({first.dictionary} → {first.stem})</span>
            {first.irregular && <span className="ml-2 chip">{IRREGULAR_SK[first.irregular]}</span>}
          </p>
          {first.uncertain && <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">{verbSk.uncertain}</p>}
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {forms.map((c) => (
              <FormRow key={c.form} c={c} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
