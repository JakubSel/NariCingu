import { useEffect, useState } from 'react';
import { EyeIcon } from '../../components/Icons';
import PlayButton from '../../components/PlayButton';
import { Derivation, PronunciationText, RuleChips } from '../../components/Pronunciation';
import { accText } from '../../components/ui';
import { attach } from '../../lib/grammar/forms';
import { pronounce } from '../../lib/pronunciation';
import { accuracy, useProgress } from '../../lib/progress';
import { vocabItemKey, type VocabEntry } from '../../lib/vocabulary';
import { sk } from '../../strings/sk';

/** Speech rate multiplier for single words (global rate × 0.9 ≈ 0.8 by default). */
export const WORD_RATE = 0.9;

/** "It is X" sentence for nouns: 우산이에요 / 의자예요; for countries the nationality: 중국 사람이에요. */
export function copulaSentence(e: VocabEntry): { label: string; korean: string } | null {
  if (e.type === 'country') return { label: sk.vocabulary.nationality, korean: `${e.korean} 사람이에요` };
  if (e.type === 'noun' || e.type === 'profession')
    return { label: sk.vocabulary.itIs, korean: attach(e.korean, 'copula') };
  return null;
}

export default function WordCard({ e, hide }: { e: VocabEntry; hide: boolean }) {
  const p = useProgress();
  const [revealed, setRevealed] = useState(false);
  const acc = accuracy(p.items[vocabItemKey(e.id)]);
  const hidden = hide && !revealed;
  const sentence = copulaSentence(e);
  useEffect(() => setRevealed(false), [hide]);

  return (
    <div className="card min-w-0 p-4">
      <div className="flex items-start gap-3">
        <PlayButton text={e.korean} rate={WORD_RATE} title={sk.common.play} />
        <div className="min-w-0 flex-1">
          <div className="ko break-words text-2xl font-bold">{e.korean}</div>
          <PronunciationText pronunciation={e.pronunciation} alt={e.pronunciationAlt} className="block" />
          {hidden ? (
            <button className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 dark:text-indigo-400" onClick={() => setRevealed(true)}>
              <EyeIcon width={14} height={14} /> {sk.vocabulary.showTranslation}
            </button>
          ) : (
            <div className="mt-1 font-medium text-slate-700 dark:text-slate-300">{e.meaning}</div>
          )}
        </div>
        {acc !== null && <span className={`chip shrink-0 ${accText(acc)}`}>{acc} %</span>}
      </div>
      {/* voicing applies to almost every word, so it is left out here (still shown in the Rules tab) */}
      <Derivation text={e.korean} result={pronounce(e.korean)} className="mt-2" />
      <RuleChips rules={pronounce(e.korean).sequence.filter((r) => r !== 'voicing' && e.rules.includes(r))} className="mt-3" />
      {sentence && (
        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
          <PlayButton text={sentence.korean} size="sm" variant="ghost" title={sk.common.play} />
          <div className="min-w-0">
            <span className="text-slate-500">{sentence.label} </span>
            <span className="ko font-medium">{sentence.korean}</span>
            <span className="ml-1.5 text-xs text-slate-400">[ {pronounce(sentence.korean).pronunciation} ]</span>
          </div>
        </div>
      )}
    </div>
  );
}
