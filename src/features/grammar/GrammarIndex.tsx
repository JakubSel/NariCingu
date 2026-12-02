import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from '../../components/Icons';
import { PageHeader } from '../../components/ui';
import { GRAMMAR_TOPICS } from '../../data/grammar/topics';
import { useProgress, visit } from '../../lib/progress';
import { grammarPath, ROUTES } from '../../lib/routes';
import { sk } from '../../strings/sk';
import { CHAPTERS } from '../../data/grammar/chapters';
import ParticlePicker from './ParticlePicker';

export default function GrammarIndex() {
  const p = useProgress();
  // chapter pages without a lesson are listed only in their chapter
  const byLesson = GRAMMAR_TOPICS.filter((t) => t.lesson !== null || !t.chapter);
  // lessons in course order, "Doplnky z hodín" (lesson null) last
  const lessons = [...new Set(byLesson.map((t) => t.lesson))].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
  useEffect(() => visit({ key: 'grammar', title: sk.grammar.title, path: ROUTES.grammar }), []);

  return (
    <div>
      <PageHeader title={sk.grammar.title} subtitle={sk.grammar.subtitle} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 space-y-6 lg:col-span-3">
          {CHAPTERS.map((c) => (
            <section key={c.id}>
              <h2 className="label mb-2">{sk.grammar.chapter.label}</h2>
              <Link to={grammarPath(c.id)} className="card card-hover flex items-center gap-3 border-indigo-200 p-4 dark:border-indigo-500/40">
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{c.title}</span>
                  <span className="ko block text-sm text-slate-500">{c.subtitle}</span>
                </span>
                <span className="chip shrink-0">
                  {c.pages.filter((id) => p.seen[`grammar:${id}`]).length} / {c.pages.length}
                </span>
                <ChevronRight />
              </Link>
            </section>
          ))}
          {lessons.map((l) => {
            const topics = byLesson.filter((t) => t.lesson === l);
            return (
              <section key={l}>
                <h2 className="label mb-2">{sk.lesson.group(l)}</h2>
                {l === null && <p className="mb-2 text-sm text-slate-500">{sk.grammar.supplementIntro}</p>}
                <div className="space-y-2">
                  {topics.map((t) => (
                    <Link key={t.id} to={grammarPath(t.id)} className="card card-hover flex items-center gap-3 p-4">
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{t.title}</span>
                        <span className="ko block truncate text-sm text-slate-500">{t.pattern}</span>
                      </span>
                      {t.chapter && <span className="chip shrink-0">{CHAPTERS.find((c) => c.id === t.chapter)?.title}</span>}
                      {p.seen[`grammar:${t.id}`] && <span className="chip shrink-0 text-emerald-600 dark:text-emerald-400">✓</span>}
                      <ChevronRight className="shrink-0 text-slate-400" />
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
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
