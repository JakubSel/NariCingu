import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import PlayButton from '../../components/PlayButton';
import { Derivation, PronunciationText, RuleChips } from '../../components/Pronunciation';
import { PageHeader } from '../../components/ui';
import { RULE_GROUPS, RULE_SECTIONS, ruleSection, type RuleSection } from '../../data/pronunciation-rules';
import { pronounce } from '../../lib/pronunciation';
import { markSeen, visit } from '../../lib/progress';
import { ASSIMILATION_EXERCISE, listeningPath, ROUTES, ruleAnchor, rulePath } from '../../lib/routes';
import { VOCABULARY } from '../../lib/vocabulary';
import { sk } from '../../strings/sk';
import { WORD_RATE } from '../vocabulary/WordCard';

const MAX_COURSE_EXAMPLES = 6;

interface Row {
  korean: string;
  meaning: string;
  note?: string;
  fromCourse?: boolean;
}

function rowsFor(section: RuleSection): Row[] {
  const fixed: Row[] = section.examples;
  if (!section.ruleId) return fixed;
  const seen = new Set(fixed.map((r) => r.korean));
  const course = VOCABULARY.filter((e) => e.rules.includes(section.ruleId!) && !seen.has(e.korean))
    .slice(0, MAX_COURSE_EXAMPLES)
    .map((e) => ({ korean: e.korean, meaning: e.meaning, fromCourse: true }));
  return [...fixed, ...course];
}

function ExampleRow({ row }: { row: Row }) {
  const p = pronounce(row.korean);
  return (
    <li className="flex items-start gap-3 py-2.5">
      <PlayButton text={row.korean} rate={WORD_RATE} size="sm" title={sk.common.play} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="ko text-lg font-bold">{row.korean}</span>
          <span className="text-slate-400">→</span>
          {p.hangul !== row.korean && <span className="ko font-semibold text-slate-500">[{p.hangul}]</span>}
          <PronunciationText pronunciation={p.pronunciation} alt={p.alt} />
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-400">
          {row.meaning}
          {row.fromCourse && <span className="chip ml-2 bg-emerald-50 px-1.5 py-0 text-[10px] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{sk.rules.fromCourse}</span>}
        </div>
        {row.note && <div className="mt-0.5 text-xs text-amber-700 dark:text-amber-300">{row.note}</div>}
        <Derivation text={row.korean} result={p} className="mt-0.5 text-xs" />
      </div>
    </li>
  );
}

function RuleCard({ section }: { section: RuleSection }) {
  const rows = useMemo(() => rowsFor(section), [section]);
  return (
    <section id={ruleAnchor(section.id)} className="card scroll-mt-20 p-5">
      <h3 className="text-lg font-bold">
        {section.name}
        {section.term && <span className="ml-1.5 font-normal text-slate-500">({section.term})</span>}
      </h3>
      <dl className="mt-3 space-y-2 text-sm leading-relaxed">
        <div>
          <dt className="label">{sk.rules.when}</dt>
          <dd className="text-slate-700 dark:text-slate-300">{section.when}</dd>
        </div>
        <div>
          <dt className="label">{sk.rules.what}</dt>
          <dd className="text-slate-700 dark:text-slate-300">{section.what}</dd>
        </div>
      </dl>
      <div className="mt-4 flex gap-4 border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
        <span>
          {sk.rules.written} → {sk.rules.pronounced}
        </span>
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {rows.map((r) => (
          <ExampleRow key={r.korean} row={r} />
        ))}
      </ul>
    </section>
  );
}

function TryIt() {
  const [text, setText] = useState('');
  const hasHangul = /[가-힣]/.test(text);
  const r = useMemo(() => (hasHangul ? pronounce(text) : null), [text, hasHangul]);

  return (
    <section className="card mb-6 p-5">
      <h2 className="mb-3 font-bold">{sk.rules.tryTitle}</h2>
      <input
        lang="ko"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={sk.rules.tryPlaceholder}
        className="ko w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg dark:border-slate-700 dark:bg-slate-800"
        aria-label={sk.rules.tryTitle}
      />
      <div className="mt-3 min-h-[3rem]" aria-live="polite">
        {!text.trim() ? (
          <p className="text-sm text-slate-500">{sk.rules.tryEmpty}</p>
        ) : !r ? (
          <p className="text-sm text-slate-500">{sk.rules.tryNoHangul}</p>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <PlayButton text={text} rate={WORD_RATE} size="sm" title={sk.common.play} />
              {r.hangul !== text.trim() && <span className="ko text-lg font-semibold text-slate-500">[{r.hangul}]</span>}
              <PronunciationText pronunciation={r.pronunciation} alt={r.alt} className="text-base" />
            </div>
            <Derivation text={text.trim()} result={r} />
            {r.rules.length ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-500">{sk.rules.tryFired}</span>
                <RuleChips rules={r.sequence} />
              </div>
            ) : (
              <p className="text-sm text-slate-500">{sk.rules.tryNoRules}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default function RulesPage() {
  const { ruleId } = useParams();
  const location = useLocation();

  useEffect(() => {
    visit({ key: 'rules', title: sk.rules.title, path: ROUTES.rules });
  }, []);

  // /pravidla/<id>: scroll to the rule (after the layout's scroll-to-top on navigation)
  useEffect(() => {
    if (!ruleId) return;
    const section = ruleSection(ruleId);
    if (section) markSeen(`rule:${section.id}`);
    const t = setTimeout(() => document.getElementById(ruleAnchor(section?.id ?? ruleId))?.scrollIntoView({ block: 'start' }), 50);
    return () => clearTimeout(t);
  }, [ruleId, location.key]);

  return (
    <div>
      <PageHeader
        title={sk.rules.title}
        subtitle={sk.rules.subtitle}
        right={
          <Link to={listeningPath(ASSIMILATION_EXERCISE)} className="btn-secondary">
            {sk.rules.practiceListening}
          </Link>
        }
      />
      <TryIt />

      <nav className="card mb-8 p-5" aria-label={sk.rules.contents}>
        <h2 className="mb-3 font-bold">{sk.rules.contents}</h2>
        <div className="space-y-3">
          {RULE_GROUPS.map((g) => (
            <div key={g.id}>
              <div className="label mb-1.5">{g.title}</div>
              <div className="flex flex-wrap gap-1.5">
                {RULE_SECTIONS.filter((s) => s.group === g.id).map((s) => (
                  <Link key={s.id} to={rulePath(s.id)} className="chip hover:bg-indigo-50 dark:hover:bg-indigo-500/10">
                    {s.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {RULE_GROUPS.map((g) => (
        <div key={g.id} className="mb-10">
          <h2 className="text-xl font-bold">{g.title}</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600 dark:text-slate-400">{g.intro}</p>
          <div className="space-y-4">
            {RULE_SECTIONS.filter((s) => s.group === g.id).map((s) => (
              <RuleCard key={s.id} section={s} />
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-400">{sk.common.pronunciationHint}</p>
    </div>
  );
}
