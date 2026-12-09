import { useMemo, useState } from 'react';
import { optionText, tilesText, withGiven } from '../../lib/report';
import type { WordScope } from '../../lib/exercises/context';
import { checkBuild, checkChoice } from '../../lib/exercises/questions';
import type { AnswerResult, Choice } from '../../lib/exercises/types';
import { checkTap, checkTrue } from '../../lib/pictures/questions';
import type { PictureQuestion } from '../../lib/pictures/types';
import { updatePrefs, useSceneData } from '../../lib/scenes/store';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import KoreanText from '../exercises/KoreanText';
import { optionClass, Options } from '../exercises/Options';
import TileBuilder from '../exercises/TileBuilder';
import { miniSceneFor } from '../../lib/pictures/mini';
import MiniPicture, { MiniThingList } from './MiniPicture';

const e = sk.exercises;
const t = e.pictures;

/** "Ukázať popisky" switch (saved per device). */
export function LabelsToggle() {
  const { prefs } = useSceneData();
  return (
    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={prefs.labels} onChange={(ev) => updatePrefs({ labels: ev.target.checked })} className="h-4 w-4 accent-indigo-600" />
      {t.labels}
    </label>
  );
}

/** One "Čo je na obrázku" question: picture + prompt + answer (options, Áno / Nie, tap or tiles). */
export default function PictureQuestionView({ q, scope, result, onAnswer }: { q: PictureQuestion; scope: WordScope; result?: AnswerResult; onAnswer: (r: AnswerResult) => void }) {
  const { prefs } = useSceneData();
  const scene = useMemo(() => miniSceneFor(q), [q]);
  // the thing the learner wrongly picked (tapped or named by the chosen option): red after the answer
  const [picked, setPicked] = useState<string | null>(null);
  const answered = !!result;
  const sentenceLabel = (c: Choice) => <KoreanText segs={c.segs} end={c.end} scope={scope} className="text-lg" />;
  const tap = q.type === 'pic-tap' && !answered ? (word: string) => {
    setPicked(word);
    onAnswer(withGiven(checkTap(q, word), word));
  } : undefined;
  const choose = (c: Choice) => {
    setPicked(scene.drawn.find((d) => !q.highlight.includes(d.word) && c.segs.some((s) => s.t === d.word))?.word ?? null);
    onAnswer(withGiven(checkChoice(c), optionText(c)));
  };
  const wrong = answered && !result.correct && picked ? [picked] : [];

  return (
    <div>
      {q.situation && <p className="mb-2 font-medium">{q.situation}</p>}
      <MiniPicture scene={scene} placement={q.placement} labels={prefs.labels} answered={answered} highlight={answered ? q.highlight : []} wrong={wrong} onTap={tap} />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
        <LabelsToggle />
        {scene.focus && !scene.pointer && <span className="text-sm text-indigo-700 dark:text-indigo-300">◌ {t.marked}</span>}
      </div>
      {wrong.length > 0 && <p className="text-sm text-slate-600 dark:text-slate-400">{t.wrongPick}</p>}
      <MiniThingList scene={scene} placement={q.placement} onTap={tap} disabled={answered} />

      {q.prompt.segs.length > 0 && (
        <div className="mt-4">
          {q.type === 'pic-true' && <span className="label mb-1 block">{t.statement}</span>}
          <KoreanText segs={q.prompt.segs} end={q.prompt.end} scope={scope} className="block text-2xl font-semibold" />
          {(answered || q.type === 'pic-describe') && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{q.promptSk}</p>}
        </div>
      )}
      {q.type === 'pic-describe' && <p className="mt-3 text-base font-medium">{q.promptSk}</p>}

      {q.options && <Options options={q.options} answered={answered} onChoose={choose} label={sentenceLabel} />}
      {q.type === 'pic-true' && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <TrueButton key={String(v)} label={v ? e.yes : e.no} answered={answered} isRight={v === q.isTrue} onClick={() => onAnswer(withGiven(checkTrue(q, v), v ? e.yes : e.no))} />
          ))}
        </div>
      )}
      {q.type === 'pic-tap' && !answered && <p className="mt-3 text-sm text-slate-500">{t.tapHint}</p>}
      {q.tiles && <TileBuilder tiles={q.tiles} answered={result} onCheck={(picked) => onAnswer(withGiven(checkBuild({ type: 'build', item: q.item, tiles: q.tiles! }, picked), tilesText(picked)))} />}
    </div>
  );
}

function TrueButton({ label, answered, isRight, onClick }: { label: string; answered: boolean; isRight: boolean; onClick: () => void }) {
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
