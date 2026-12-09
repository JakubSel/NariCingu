import { useState, type ReactNode } from 'react';
import { checkBuild, checkChoice, checkError, checkJudge, checkMeaning } from '../../lib/exercises/questions';
import type { AnswerResult, BuildQuestion, Choice, ErrorQuestion, Question } from '../../lib/exercises/types';
import { render } from '../../lib/exercises/segments';
import { pronounce } from '../../lib/pronunciation';
import PlayButton from '../../components/PlayButton';
import { PronunciationText } from '../../components/Pronunciation';
import { cn } from '../../lib/utils';
import type { WordScope } from '../../lib/exercises/context';
import { sk } from '../../strings/sk';
import { NAME_SETS } from '../../data/exercises/names';
import KoreanText from './KoreanText';
import { ContrastQuestion, RolesQuestion } from './ParticleQuestions';
import { PictureCue, Scene } from './Scene';
import { optionClass, Options } from './Options';
import { VerbBackQuestion, VerbBuildQuestion, VerbFormQuestion, VerbRuleQuestion } from './VerbQuestions';
import SyllableQuestion from './SyllableQuestion';
import TileBuilder from './TileBuilder';
import PictureQuestionView from '../pictures/PictureQuestionView';
import { optionText, tilesText, withGiven } from '../../lib/report';

const e = sk.exercises;

interface Props {
  q: Question;
  scope: WordScope;
  result?: AnswerResult;
  onAnswer: (r: AnswerResult) => void;
}

function Meaning({ text }: { text: string }) {
  return (
    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
      <span className="font-medium">{e.meaning}</span> {text}
    </p>
  );
}

function Context({ q, scope }: { q: Question; scope: WordScope }) {
  if (q.item.kind !== 'sentence' || !q.item.context) return null;
  const c = q.item.context;
  return (
    <div className="mb-3 rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
      <span className="text-sm text-slate-500">{c.label}</span> <KoreanText segs={c.segs} end={c.end} scope={scope} className="text-lg font-semibold" />
    </div>
  );
}

const Gap = ({ text }: { text?: string }) => (
  <span className={cn('mx-0.5 inline-block min-w-[2.5em] border-b-2 text-center', text ? 'border-indigo-500 text-indigo-700 dark:text-indigo-300' : 'border-slate-400 text-transparent')}>
    {text ?? e.gap}
  </span>
);

/** „Čo znamená veta?“: the Korean sentence with audio and a pronunciation toggle. */
function SentencePrompt({ q, scope }: { q: Extract<Question, { type: 'meaning' }>; scope: WordScope }) {
  const [showPron, setShowPron] = useState(false);
  const s = q.item.sentence;
  const text = render(s.segs, s.end);
  const p = showPron ? pronounce(text) : null;
  return (
    <div>
      <KoreanText segs={s.segs} end={s.end} scope={scope} className="block text-2xl font-semibold" />
      {p && <PronunciationText pronunciation={p.pronunciation} alt={p.alt} className="block break-words" />}
      <div className="-ml-1 mt-1 flex flex-wrap items-center gap-1">
        <PlayButton text={text} size="sm" variant="ghost" title={sk.exercises.scenes.play} />
        <button
          type="button"
          aria-pressed={showPron}
          onClick={() => setShowPron(!showPron)}
          className={cn(
            'min-h-[44px] min-w-[44px] rounded-lg px-2 text-xs font-semibold transition',
            showPron ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800',
          )}
        >
          {sk.exercises.scenes.pronunciation}
        </button>
      </div>
    </div>
  );
}

function Build({ q, result, onAnswer }: Props & { q: BuildQuestion }) {
  return <TileBuilder tiles={q.tiles} answered={result} onCheck={(picked) => onAnswer(withGiven(checkBuild(q, picked), tilesText(picked)))} />;
}

function FindError({ q, result, onAnswer }: Props & { q: ErrorQuestion }) {
  const [tapped, setTapped] = useState<number | null>(null);
  const answered = !!result;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {q.shown.map((s, i) =>
        s.t ? (
          <button
            key={i}
            type="button"
            disabled={answered}
            onClick={() => {
              setTapped(i);
              onAnswer(withGiven(checkError(q, i), s.t));
            }}
            className={cn(
              'ko rounded-lg border-2 px-3 py-2 text-lg font-semibold transition',
              !answered && 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900',
              answered && i === q.wrongAt && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15',
              answered && i === tapped && i !== q.wrongAt && 'border-rose-500 bg-rose-50 dark:bg-rose-500/15',
              answered && i !== q.wrongAt && i !== tapped && 'border-slate-200 opacity-60 dark:border-slate-700',
            )}
          >
            {s.t}
          </button>
        ) : null,
      )}
    </div>
  );
}

export default function QuestionView(props: Props) {
  const { q, scope, result, onAnswer } = props;
  const answered = !!result;
  const type = e.types[q.type];
  const sentenceLabel = (c: Choice) => <KoreanText segs={c.segs} end={c.end} scope={scope} className="text-lg" />;

  let body: ReactNode;
  switch (q.type) {
    case 'judge':
    case 'p-judge':
      body = (
        <>
          <Context q={q} scope={scope} />
          <KoreanText segs={q.shown} end={q.item.sentence.end} scope={scope} className="block text-2xl font-semibold" />
          <Meaning text={q.item.sk} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[true, false].map((v) => {
              const isRight = v === q.isCorrect;
              return (
                <JudgeButton key={String(v)} label={v ? e.yes : e.no} answered={answered} isRight={isRight} onClick={() => onAnswer(withGiven(checkJudge(q, v), v ? e.yes : e.no))} />
              );
            })}
          </div>
        </>
      );
      break;
    case 'fill':
    case 'distance':
    case 'p-fill':
    case 'p-situation':
    case 'v-fill':
      body = (
        <>
          {q.type === 'distance' && q.item.scene && (
            <div className="mb-4">
              <Scene scene={q.item.scene} />
            </div>
          )}
          {q.type === 'p-situation' && <p className="mb-3 text-base font-medium">{q.item.situation}</p>}
          <Context q={q} scope={scope} />
          <KoreanText
            segs={q.item.sentence.segs}
            end={q.item.sentence.end}
            scope={scope}
            gapAt={q.gapAt}
            gap={<Gap text={answered ? q.item.sentence.segs[q.gapAt].t : undefined} />}
            className="block text-2xl font-semibold"
          />
          {q.type !== 'distance' && <Meaning text={q.item.sk} />}
          <Options options={q.options} answered={answered} grid onChoose={(c) => onAnswer(withGiven(checkChoice(c), optionText(c)))} label={(c) => <span className="ko text-xl font-semibold">{c.segs[0].t}</span>} />
        </>
      );
      break;
    case 'translate':
      body = (
        <>
          <Context q={q} scope={scope} />
          <p className="text-xl font-semibold">{q.item.sk}</p>
          <Options options={q.options} answered={answered} onChoose={(c) => onAnswer(withGiven(checkChoice(c), optionText(c)))} label={sentenceLabel} />
        </>
      );
      break;
    case 'meaning':
      body = (
        <>
          <Context q={q} scope={scope} />
          <SentencePrompt q={q} scope={scope} />
          <Options options={q.options} answered={answered} onChoose={(c) => onAnswer(withGiven(checkMeaning(c), c.sk))} label={(c) => <span className="text-base">{c.sk}</span>} />
        </>
      );
      break;
    case 'build':
    case 'p-build':
      body = (
        <>
          <Context q={q} scope={scope} />
          <p className="text-xl font-semibold">{q.item.sk}</p>
          <Build {...props} q={q} />
        </>
      );
      break;
    case 'error':
    case 'v-error':
      body = (
        <>
          <Context q={q} scope={scope} />
          <Meaning text={q.item.sk} />
          <FindError {...props} q={q} />
        </>
      );
      break;
    case 'answer': {
      const name = q.item.question.segs[0]?.t ?? '';
      const isPerson = Object.values(NAME_SETS).some((set) => set.some((p) => name.startsWith(p.name)));
      body = (
        <>
          <div className="mb-4">
            <PictureCue cue={q.item.cue} who={isPerson ? name : undefined} />
          </div>
          <KoreanText segs={q.item.question.segs} end={q.item.question.end} scope={scope} className="block text-2xl font-semibold" />
          <Meaning text={q.item.sk} />
          <Options options={q.options} answered={answered} onChoose={(c) => onAnswer(withGiven(checkChoice(c), optionText(c)))} label={sentenceLabel} />
        </>
      );
      break;
    }
    case 'p-roles':
      body = <RolesQuestion q={q} scope={scope} result={result} onAnswer={onAnswer} />;
      break;
    case 'p-contrast':
      body = <ContrastQuestion q={q} scope={scope} result={result} onAnswer={onAnswer} />;
      break;
    case 'v-form':
      body = <VerbFormQuestion q={q} result={result} onAnswer={onAnswer} />;
      break;
    case 'v-back':
      body = <VerbBackQuestion q={q} result={result} onAnswer={onAnswer} />;
      break;
    case 'v-rule':
      body = <VerbRuleQuestion q={q} result={result} onAnswer={onAnswer} />;
      break;
    case 'v-build':
      body = <VerbBuildQuestion q={q} result={result} onAnswer={onAnswer} />;
      break;
    case 'syllables':
      // from step 2 on the particle matters: show the situation / question that decides it
      body = q.task ? (
        <>
          {q.task.level >= 2 && q.item.situation && <p className="mb-3 text-base font-medium">{q.item.situation}</p>}
          {q.task.level >= 2 && <Context q={q} scope={scope} />}
          <SyllableQuestion task={q.task} sk={q.item.sk} scope={scope} result={result} onAnswer={onAnswer} />
        </>
      ) : null;
      break;
    case 'pic-where':
    case 'pic-what':
    case 'pic-has':
    case 'pic-two':
    case 'pic-true':
    case 'pic-tap':
    case 'pic-describe':
    case 'pic-this':
    case 'pic-say':
      body = <PictureQuestionView q={q} scope={scope} result={result} onAnswer={onAnswer} />;
      break;
    case 'transform':
      body = (
        <>
          <p className="mb-2 font-semibold text-indigo-700 dark:text-indigo-300">{e.transform[q.item.instruction]}</p>
          <KoreanText segs={q.item.from.segs} end={q.item.from.end} scope={scope} className="block text-2xl font-semibold" />
          <Meaning text={q.item.sk} />
          <Options options={q.options} answered={answered} onChoose={(c) => onAnswer(withGiven(checkChoice(c), optionText(c)))} label={sentenceLabel} />
        </>
      );
      break;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="font-bold">{type.title}</h2>
        <span className={cn('chip', q.item.register === 'formal' && 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300')}>
          {q.item.register === 'formal' ? e.formal : e.polite}
        </span>
      </div>
      <p className="mb-4 text-sm text-slate-500">{type.hint}</p>
      {body}
    </div>
  );
}

function JudgeButton({ label, answered, isRight, onClick }: { label: string; answered: boolean; isRight: boolean; onClick: () => void }) {
  const [chosen, setChosen] = useState(false);
  const state = !answered ? 'idle' : isRight ? 'correct' : chosen ? 'wrong' : 'dim';
  return (
    <button
      type="button"
      disabled={answered}
      onClick={() => {
        setChosen(true);
        onClick();
      }}
      className={cn(optionClass(state), 'text-center text-lg font-semibold')}
    >
      {label}
    </button>
  );
}
