import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from '../../components/Icons';
import { PageHeader } from '../../components/ui';
import type { Chapter } from '../../data/grammar/chapters';
import { grammarTopic } from '../../data/grammar/topics';
import { useProgress, visit } from '../../lib/progress';
import { grammarPath, ROUTES } from '../../lib/routes';
import { sk } from '../../strings/sk';
import ParticlePicker from './ParticlePicker';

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
        </div>
        <div className="min-w-0 lg:col-span-2">
          <div className="lg:sticky lg:top-6">
            <ParticlePicker />
          </div>
        </div>
      </div>
    </div>
  );
}
