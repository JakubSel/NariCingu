import DroppedNote from '../../components/DroppedNote';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import PlayButton from '../../components/PlayButton';
import { PronunciationText, RuleChips } from '../../components/Pronunciation';
import { PageHeader } from '../../components/ui';
import { chapterById } from '../../data/grammar/chapters';
import { grammarTopic, GRAMMAR_TOPICS, topicGroup } from '../../data/grammar/topics';
import { notesForTopic } from '../../data/grammar/notes';
import type { ClassNote, FormTable, GrammarExample } from '../../data/grammar/types';
import { ALL_COURSE_WORDS, withRefs } from '../../lib/exercises/context';
import { parseSegs } from '../../lib/exercises/segments';
import { pronounce } from '../../lib/pronunciation';
import { markSeen, visit } from '../../lib/progress';
import { grammarPath, ROUTES } from '../../lib/routes';
import { vocabEntry } from '../../lib/vocabulary';
import NotFound from '../../pages/NotFound';
import { sk } from '../../strings/sk';
import KoreanText from '../exercises/KoreanText';
import ChapterPage from './ChapterPage';
import ParticlePicker from './ParticlePicker';
import SentenceBreakdown from './SentenceBreakdown';

/** Grammar pages mark only words outside the whole course. */
const COURSE_SCOPE = ALL_COURSE_WORDS;

function Table({ table }: { table: FormTable }) {
  return (
    <div className="min-w-0">
      {table.caption && <div className="label mb-1.5">{table.caption}</div>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60">
            <tr>
              {table.headers.map((h, i) => (
                <th key={i} className="px-3 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {table.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} className={`ko px-3 py-2 ${j === 1 ? 'font-semibold text-indigo-700 dark:text-indigo-300' : ''}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Examples({ examples }: { examples: GrammarExample[] }) {
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {examples.map((ex) => {
        const p = pronounce(ex.korean);
        const segs = ex.parts ? withRefs(parseSegs(ex.parts)) : undefined;
        return (
          <li key={ex.id} className="flex items-start gap-3 py-3">
            <PlayButton text={ex.korean} size="sm" title={sk.common.play} />
            <div className="min-w-0 flex-1">
              {segs ? <KoreanText segs={segs} scope={COURSE_SCOPE} className="block text-lg font-semibold" /> : <div className="ko text-lg font-semibold">{ex.korean}</div>}
              <PronunciationText pronunciation={p.pronunciation} alt={p.alt} className="block break-words" />
              <div className="text-sm text-slate-600 dark:text-slate-400">{ex.translation}</div>
              {ex.note && <div className="ko mt-0.5 text-xs text-amber-700 dark:text-amber-300">{ex.note}</div>}
              <DroppedNote segs={segs ?? ex.korean.replace(/[.?!]$/, '').split(' ').map((t) => ({ t }))} className="mt-0.5" />
              {segs && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs font-medium text-indigo-600 dark:text-indigo-400">{sk.grammar.breakdown.title}</summary>
                  <SentenceBreakdown segs={segs} className="mt-2" />
                </details>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** "Doplnok z hodiny" – a class note, visually distinct from the textbook-based explanation. */
export function ClassNoteBox({ note, compact = false }: { note: ClassNote; compact?: boolean }) {
  return (
    <aside
      id={`note-${note.id}`}
      className={`scroll-mt-20 rounded-2xl border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 ${compact ? 'p-3' : 'p-4'}`}
    >
      <div className="label mb-1 text-amber-700 dark:text-amber-300">📝 {sk.grammar.classNote}</div>
      <div className="mb-1.5 font-bold">{note.title}</div>
      <div className="ko space-y-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {note.body.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </div>
      {note.table && (
        <div className="mt-3">
          <Table table={note.table} />
        </div>
      )}
    </aside>
  );
}

export default function GrammarTopicPage() {
  const { id = '' } = useParams();
  const chapter = chapterById(id);
  return chapter ? <ChapterPage chapter={chapter} /> : <TopicPage key={id} id={id} />;
}

function TopicPage({ id }: { id: string }) {
  const topic = grammarTopic(id);

  useEffect(() => {
    if (!topic) return;
    markSeen(`grammar:${topic.id}`);
    visit({ key: `grammar:${topic.id}`, title: topic.title, subtitle: sk.grammar.title, path: grammarPath(topic.id) });
  }, [topic]);

  if (!topic) return <NotFound />;
  const chapter = chapterById(topic.chapter);
  // inside a chapter the next page of the chapter, otherwise the next course topic
  const next = chapter ? grammarTopic(chapter.pages[chapter.pages.indexOf(topic.id) + 1] ?? '') : GRAMMAR_TOPICS[GRAMMAR_TOPICS.indexOf(topic) + 1];
  const seeAlso = (topic.seeAlso ?? []).map(grammarTopic).filter((t) => !!t);
  const words = topic.relatedVocabularyIds.map(vocabEntry).filter((e) => !!e);
  const notes = notesForTopic(topic.id);

  return (
    <div className="max-w-3xl">
      <PageHeader back={chapter ? grammarPath(chapter.id) : ROUTES.grammar} eyebrow={chapter && topic.lesson !== null ? `${chapter.title} · ${topicGroup(topic)}` : topicGroup(topic)} title={topic.title} />

      <div className="card mb-4 p-5">
        <div className="label mb-1">{sk.grammar.pattern}</div>
        <div className="ko text-xl font-bold text-indigo-700 dark:text-indigo-300">{topic.pattern}</div>
        <div className="mt-4 space-y-2 leading-relaxed text-slate-700 dark:text-slate-300">
          {topic.explanation.map((t, i) => (
            <p key={i} className="ko">
              {t}
            </p>
          ))}
        </div>
      </div>

      {notes.length > 0 && (
        <div className="mb-4 space-y-3">
          {notes.map((n) => (
            <ClassNoteBox key={n.id} note={n} />
          ))}
        </div>
      )}

      {topic.formRules.length > 0 && (
        <section className="card mb-4 space-y-4 p-5">
        <h2 className="font-bold">{sk.grammar.forms}</h2>
        {topic.formRules.map((t, i) => (
          <Table key={i} table={t} />
        ))}
      </section>
      )}

      {chapter && (topic.id === 'particles-intro' || topic.id === 'particle-contractions') && (
        <div className="mb-4">
          <ParticlePicker initial={topic.id === 'particles-intro' ? '책' : '저'} />
        </div>
      )}

      {topic.examples.length > 0 && (
        <section className="card mb-4 p-5">
          <h2 className="mb-1 font-bold">{sk.grammar.examples}</h2>
          <Examples examples={topic.examples} />
        </section>
      )}

      {topic.sections?.map((x) => (
        <section key={x.title} className="card mb-4 p-5">
          <h2 className="ko mb-2 font-bold">{x.title}</h2>
          <div className="ko space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {x.body.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
          <Examples examples={x.examples} />
        </section>
      ))}

      <section className="card mb-4 p-5">
        <h2 className="mb-2 font-bold">{sk.grammar.mistakes}</h2>
        <ul className="ko list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {topic.commonMistakes.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </section>

      {(topic.relatedRuleIds.length > 0 || words.length > 0) && (
        <section className="card mb-4 space-y-4 p-5">
          {topic.relatedRuleIds.length > 0 && (
            <div>
              <h2 className="mb-2 font-bold">{sk.grammar.relatedRules}</h2>
              <RuleChips rules={topic.relatedRuleIds} />
            </div>
          )}
          {words.length > 0 && (
            <div>
              <h2 className="mb-2 font-bold">{sk.grammar.relatedWords}</h2>
              <div className="flex flex-wrap gap-2">
                {words.map((w) => (
                  <span key={w!.id} className="chip">
                    <span className="ko font-semibold">{w!.korean}</span>
                    <span className="text-slate-500">{w!.meaning}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {seeAlso.length > 0 && (
        <section className="card mb-4 p-5">
          <h2 className="mb-2 font-bold">{sk.grammar.seeAlso}</h2>
          <div className="flex flex-wrap gap-2">
            {seeAlso.map((t) => (
              <Link key={t!.id} to={grammarPath(t!.id)} className="chip ko hover:text-indigo-600">
                {t!.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      {next && (
        <div className="flex justify-end">
          <Link to={grammarPath(next.id)} className="btn-primary">
            {chapter ? sk.grammar.chapter.nextPage : sk.grammar.next}: {next.title} →
          </Link>
        </div>
      )}
    </div>
  );
}
