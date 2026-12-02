import { useState } from 'react';
import PlayButton from '../../components/PlayButton';
import { PronunciationText } from '../../components/Pronunciation';
import { attach, CONTRACTED_SUBJECT, pickerForms } from '../../lib/grammar/forms';
import { hasBatchim, pronounce } from '../../lib/pronunciation';
import { sk } from '../../strings/sk';

const t = sk.grammar.helper;

function Row({ label, forms }: { label: string; forms: string[] }) {
  return (
    <li className="py-2">
      <div className="text-xs text-slate-500">{label}</div>
      {forms.length === 0 && <p className="ko text-sm text-slate-600 dark:text-slate-400">{t.noTopic}</p>}
      {forms.map((korean) => {
        const p = pronounce(korean);
        return (
          <div key={korean} className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <PlayButton text={korean} size="sm" variant="ghost" title={sk.common.play} />
            <span className="ko text-lg font-semibold">{korean}</span>
            <PronunciationText pronunciation={p.pronunciation} alt={p.alt} />
          </div>
        );
      })}
    </li>
  );
}

/** Type a noun, see its particle forms (contractions such as 제가, 누가, 이게 included). */
export default function ParticlePicker({ initial = '' }: { initial?: string }) {
  const [noun, setNoun] = useState(initial);
  const word = noun.trim();
  const valid = /^[가-힣]+( [가-힣]+)*$/.test(word);
  const contracted = valid && (word in CONTRACTED_SUBJECT || /^[이그저]것$/.test(word));

  return (
    <section className="card p-5">
      <h2 className="font-bold">{t.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
      <input
        lang="ko"
        value={noun}
        onChange={(e) => setNoun(e.target.value)}
        placeholder={t.placeholder}
        className="ko mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg dark:border-slate-700 dark:bg-slate-800"
        aria-label={t.title}
      />
      {word && !valid && <p className="mt-2 text-sm text-slate-500">{t.invalid}</p>}
      {valid && (
        <>
          <p className="mt-3 text-sm">
            <span className="ko font-semibold">{word}</span> – {hasBatchim(word) ? t.batchim : t.noBatchim}
          </p>
          {contracted && <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">{t.contracted}</p>}
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            <Row label={t.rows.topic} forms={pickerForms(word, 'topic')} />
            <Row label={t.rows.subject} forms={pickerForms(word, 'subject')} />
            <Row label={t.rows.object} forms={pickerForms(word, 'object')} />
          </ul>
          <details className="mt-2">
            <summary className="cursor-pointer text-sm font-medium text-indigo-600 dark:text-indigo-400">{t.more}</summary>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              <Row label={t.rows.copula} forms={[attach(word, 'copula')]} />
              <Row label={t.rows.negation} forms={[`${attach(word, 'subject')} 아니에요`]} />
              <Row label={t.rows.and} forms={[attach(word, 'and')]} />
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
