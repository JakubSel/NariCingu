import { useState } from 'react';
import PlayButton from '../../components/PlayButton';
import { attach } from '../../lib/grammar/forms';
import { hasBatchim, pronounce } from '../../lib/pronunciation';
import { sk } from '../../strings/sk';

/** Particle forms chosen by 받침. Pure – exported for tests. */
export function particleForms(noun: string) {
  const r = sk.grammar.helper.rows;
  return [
    { label: r.topic, korean: attach(noun, 'topic') },
    { label: r.subject, korean: attach(noun, 'subject') },
    { label: r.copula, korean: attach(noun, 'copula') },
    { label: r.negation, korean: `${attach(noun, 'subject')} 아니에요` },
    { label: r.object, korean: attach(noun, 'object') },
    { label: r.and, korean: attach(noun, 'and') },
  ];
}

export default function ParticleHelper({ initial = '' }: { initial?: string }) {
  const [noun, setNoun] = useState(initial);
  const word = noun.trim();
  const valid = /^[가-힣]+$/.test(word);

  return (
    <section className="card p-5">
      <h2 className="font-bold">{sk.grammar.helper.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{sk.grammar.helper.subtitle}</p>
      <input
        lang="ko"
        value={noun}
        onChange={(e) => setNoun(e.target.value)}
        placeholder={sk.grammar.helper.placeholder}
        className="ko mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg dark:border-slate-700 dark:bg-slate-800"
        aria-label={sk.grammar.helper.title}
      />
      {word && !valid && <p className="mt-2 text-sm text-slate-500">{sk.grammar.helper.invalid}</p>}
      {valid && (
        <>
          <p className="mt-3 text-sm">
            <span className="ko font-semibold">{word}</span> – {hasBatchim(word) ? sk.grammar.helper.batchim : sk.grammar.helper.noBatchim}
          </p>
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {particleForms(word).map((f) => (
              <li key={f.label} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <PlayButton text={f.korean} size="sm" variant="ghost" title={sk.common.play} />
                <span className="ko min-w-[7rem] text-lg font-semibold">{f.korean}</span>
                <span className="text-xs text-indigo-600 dark:text-indigo-400">[ {pronounce(f.korean).pronunciation} ]</span>
                <span className="w-full text-xs text-slate-500 sm:ml-auto sm:w-auto">{f.label}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
