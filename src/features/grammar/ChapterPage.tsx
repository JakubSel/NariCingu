import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from '../../components/Icons';
import { PageHeader } from '../../components/ui';
import type { Chapter, Glossary } from '../../data/grammar/chapters';
import { grammarTopic } from '../../data/grammar/topics';
import { useProgress, visit } from '../../lib/progress';
import { grammarPath, ROUTES } from '../../lib/routes';
import { sk } from '../../strings/sk';
import ParticlePicker from './ParticlePicker';
import VerbConjugator from './VerbConjugator';

/** Index of a Gramatika chapter: its pages, links to topics elsewhere and particles still to come. */
export default function ChapterPage({ chapter }: { chapter: Chapter }) {
  const p = useProgress();
  useEffect(
    () => visit({ key: `grammar:${chapter.id}`, title: chapter.title, subtitle: sk.grammar.title, path: grammarPath(chapter.id) }),
    [chapter],
  );

  return (
    <div>
      <PageHeader back={ROUTES.grammar} eyebrow={sk.grammar.chapter.label} title={chapter.title} subtitle={chapter.subtitle} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 space-y-6 lg:col-span-3">
          {chapter.glossary && <GlossaryBox glossary={chapter.glossary} />}
          <ol className="space-y-2">
            {chapter.pages.map((id, i) => {
              const t = grammarTopic(id)!;
              return (
                <li key={id}>
                  <Link to={grammarPath(id)} className="card card-hover flex items-center gap-3 p-4">
                    <span className="w-6 shrink-0 text-center font-bold text-indigo-600 dark:text-indigo-400">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{t.title}</span>
                      <span className="ko block truncate text-sm text-slate-500">{t.pattern}</span>
                    </span>
                    {p.seen[`grammar:${id}`] && <span className="chip shrink-0 text-emerald-600 dark:text-emerald-400">✓</span>}
                    <ChevronRight />
                  </Link>
                </li>
              );
            })}
          </ol>
          {chapter.links.length > 0 && (
            <section>
              <h2 className="label mb-2">{sk.grammar.chapter.links}</h2>
              <div className="space-y-2">
                {chapter.links.map((l) => (
                  <Link key={l.topicId} to={grammarPath(l.topicId)} className="card card-hover flex items-center gap-3 p-4">
                    <span className="min-w-0 flex-1">
                      <span className="ko block font-bold">{l.particle}</span>
                      <span className="block text-sm text-slate-500">{grammarTopic(l.topicId)!.title}</span>
                    </span>
                    <ChevronRight />
                  </Link>
                ))}
              </div>
            </section>
          )}
          {chapter.reserved.length > 0 && (
            <section>
              <h2 className="label mb-2">{sk.grammar.chapter.reserved}</h2>
              <div className="flex flex-wrap gap-2">
                {chapter.reserved.map((r) => (
                  <span key={r} className="chip ko">
                    {r}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
        <div className="min-w-0 lg:col-span-2">
          <div className="lg:sticky lg:top-6">
            {chapter.helper === 'verbs' ? <VerbConjugator /> : <ParticlePicker />}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Terms of the chapter: term → particle → Korean name → Slovak analogy, plus short notes. */
function GlossaryBox({ glossary }: { glossary: Glossary }) {
  return (
    <section className="card p-4">
      <h2 className="mb-3 font-bold">{glossary.title}</h2>
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead>
            <tr className="text-slate-500">
              {glossary.headers.map((h) => (
                <th key={h} className="px-1 pb-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {glossary.rows.map((r) => (
              <tr key={r[0]} className="border-t border-slate-100 align-top dark:border-slate-800">
                {r.map((c, i) => (
                  <td key={i} className={i === 0 ? 'px-1 py-2 font-bold' : i < 3 ? 'ko px-1 py-2' : 'px-1 py-2 text-slate-600 dark:text-slate-300'}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
        {glossary.notes.map((n) => (
          <li key={n}>• {n}</li>
        ))}
      </ul>
    </section>
  );
}
