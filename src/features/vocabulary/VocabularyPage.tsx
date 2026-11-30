import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Quiz from '../../components/Quiz';
import { accText, Empty, PageHeader, Tabs } from '../../components/ui';
import { meaningQuiz, wordQuiz, type QuizQuestion } from '../../lib/generators';
import { useProgress, visit } from '../../lib/progress';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { LESSONS, toWord, VOCABULARY, vocabItemKey, vocabSessionKey, type VocabEntry } from '../../lib/vocabulary';
import { sk } from '../../strings/sk';
import Flashcards from './Flashcards';
import WordCard from './WordCard';

type Mode = 'list' | 'cards-ko' | 'cards-sk' | 'meaning' | 'words';
const MODES: Mode[] = ['list', 'cards-ko', 'cards-sk', 'meaning', 'words'];

/** Lower-case and strip Slovak diacritics (Latin text only – NFD would split Hangul into jamo). */
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function matches(e: VocabEntry, q: string) {
  if (!q) return true;
  if (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(q)) return e.korean.includes(q.trim());
  const f = fold(q.trim());
  return fold(e.meaning).includes(f) || fold(e.pronunciation).includes(f);
}

/** Old quiz generators record `word:<ko>`; inside the Vocabulary tab progress belongs to the stable course id. */
function withVocabKeys(qs: QuizQuestion[], entries: VocabEntry[]): QuizQuestion[] {
  return qs.map((q) => {
    const e = entries.find((x) => x.korean === q.answer);
    return e ? { ...q, itemKey: vocabItemKey(e.id) } : q;
  });
}

export default function VocabularyPage() {
  const p = useProgress();
  const [params, setParams] = useSearchParams();
  const mode = (MODES.find((m) => m === params.get('mode')) ?? 'list') as Mode;
  const lessonParam = Number(params.get('lekcia'));
  const lesson: number | 'all' = LESSONS.includes(lessonParam) ? lessonParam : 'all';
  const [query, setQuery] = useState('');
  const [hide, setHide] = useState(false);
  const [round, setRound] = useState(0);

  const set = (patch: { mode?: Mode; lekcia?: number | 'all' }) => {
    const next = { mode, lekcia: lesson, ...patch };
    const out: Record<string, string> = {};
    if (next.mode !== 'list') out.mode = next.mode;
    if (next.lekcia !== 'all') out.lekcia = String(next.lekcia);
    setParams(out, { replace: true });
  };

  const entries = useMemo(
    () => VOCABULARY.filter((e) => (lesson === 'all' || e.lesson === lesson) && matches(e, query)),
    [lesson, query],
  );

  const scopeTitle = lesson === 'all' ? sk.lesson.all : sk.lesson.full(lesson);
  const sessionKey = vocabSessionKey(lesson);

  const questions = useMemo(() => {
    if (mode !== 'meaning' && mode !== 'words') return [];
    const words = entries.map(toWord);
    const pool = words.length >= 6 ? words : VOCABULARY.map(toWord);
    const n = Math.min(10, words.length);
    const qs = mode === 'words' ? wordQuiz(words, n, 4, 'intermediate', pool) : meaningQuiz(words, n, 4, 'beginner', pool);
    return withVocabKeys(qs, entries);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, mode, round]);

  useEffect(() => {
    visit({ key: 'vocabulary', title: sk.vocabulary.title, subtitle: scopeTitle, path: `${ROUTES.vocabulary}${lesson === 'all' ? '' : `?lekcia=${lesson}`}` });
  }, [lesson, scopeTitle]);

  return (
    <div>
      <PageHeader title={sk.vocabulary.title} subtitle={sk.vocabulary.subtitle} />

      {/* lesson filter */}
      <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-2 pb-1">
          {(['all', ...LESSONS] as const).map((l) => {
            const s = p.sessions[vocabSessionKey(l)];
            const active = l === lesson;
            return (
              <button
                key={l}
                onClick={() => set({ lekcia: l })}
                className={cn(
                  'shrink-0 rounded-xl border px-3 py-2 text-left text-sm transition',
                  active
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200'
                    : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900',
                )}
              >
                <span className="block font-semibold">{l === 'all' ? sk.lesson.all : sk.lesson.title(l)}</span>
                <span className="block text-xs text-slate-500">
                  {l === 'all' ? sk.common.words(VOCABULARY.length) : sk.lesson.week(l)}
                  {s && <span className={cn('ml-1', accText(s.best))}>· {s.best} %</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={sk.vocabulary.search}
        className="mb-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        aria-label={sk.vocabulary.search}
      />

      <Tabs
        tabs={[
          { id: 'list', label: sk.vocabulary.modes.list },
          { id: 'cards-ko', label: sk.vocabulary.modes.cardsKoSk },
          { id: 'cards-sk', label: sk.vocabulary.modes.cardsSkKo },
          { id: 'meaning', label: sk.vocabulary.modes.meaning },
          { id: 'words', label: sk.vocabulary.modes.words },
        ]}
        value={mode}
        onChange={(m) => set({ mode: m })}
      />

      {mode === 'list' &&
        (entries.length === 0 ? (
          <Empty>{sk.vocabulary.noResults}</Empty>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-500">{sk.common.words(entries.length)}</span>
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                {sk.vocabulary.hideTranslations}
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {entries.map((e) => (
                <WordCard key={e.id} e={e} hide={hide} />
              ))}
            </div>
            <p className="mt-6 text-xs text-slate-400">{sk.common.pronunciationHint}</p>
          </>
        ))}

      {(mode === 'cards-ko' || mode === 'cards-sk') && (
        <Flashcards
          entries={entries}
          direction={mode === 'cards-ko' ? 'ko-sk' : 'sk-ko'}
          sessionKey={sessionKey}
          sessionTitle={`${scopeTitle} – ${mode === 'cards-ko' ? sk.vocabulary.modes.cardsKoSk : sk.vocabulary.modes.cardsSkKo}`}
        />
      )}

      {(mode === 'meaning' || mode === 'words') &&
        (entries.length === 0 ? (
          <Empty>{sk.vocabulary.noResults}</Empty>
        ) : (
          <Quiz
            key={`${lesson}-${mode}-${query}`}
            questions={questions}
            area="vocabulary"
            sessionKey={sessionKey}
            sessionTitle={sk.vocabulary.quizTitle(scopeTitle, mode)}
            intro={sk.vocabulary.quizIntro[mode]}
            onRestart={() => setRound((r) => r + 1)}
          />
        ))}
    </div>
  );
}
