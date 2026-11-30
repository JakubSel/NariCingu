import { useEffect, useMemo, useState } from 'react';
import PlayButton from '../../components/PlayButton';
import { PronunciationText } from '../../components/Pronunciation';
import { Empty, ProgressBar } from '../../components/ui';
import { play } from '../../lib/audio';
import { recordAnswer, recordSession } from '../../lib/progress';
import { useSettings } from '../../lib/settings';
import { shuffle } from '../../lib/utils';
import { vocabItemKey, type VocabEntry } from '../../lib/vocabulary';
import { sk } from '../../strings/sk';
import { WORD_RATE } from './WordCard';

export type CardDirection = 'ko-sk' | 'sk-ko';

interface Props {
  entries: VocabEntry[];
  direction: CardDirection;
  sessionKey: string;
  sessionTitle: string;
}

/** Flip cards in both directions. "Viem / Ešte neviem" is recorded per word (stable vocab id). */
export default function Flashcards({ entries, direction, sessionKey, sessionTitle }: Props) {
  const settings = useSettings();
  const [deck, setDeck] = useState(() => shuffle(entries));
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [unknown, setUnknown] = useState<VocabEntry[]>([]);

  // new selection (lesson / search / direction) -> new deck
  const key = useMemo(() => entries.map((e) => e.id).join('|') + direction, [entries, direction]);
  useEffect(() => {
    setDeck(shuffle(entries));
    setIdx(0);
    setFlipped(false);
    setUnknown([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const card = deck[idx];
  const done = idx >= deck.length;

  // KR -> SK: play the word right away; SK -> KR: play it once the card is flipped
  useEffect(() => {
    if (!card || !settings.autoplay) return;
    if (direction === 'ko-sk' ? !flipped : flipped) play({ text: card.korean, rate: WORD_RATE });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card, flipped]);

  if (!entries.length) return <Empty>{sk.vocabulary.cards.empty}</Empty>;

  function answer(known: boolean) {
    recordAnswer({ area: 'vocabulary', correct: known, itemKey: vocabItemKey(card.id) });
    const nextUnknown = known ? unknown : [...unknown, card];
    setUnknown(nextUnknown);
    setFlipped(false);
    if (idx + 1 >= deck.length) recordSession(sessionKey, sessionTitle, deck.length - nextUnknown.length, deck.length);
    setIdx(idx + 1);
  }

  function restart(cards: VocabEntry[]) {
    setDeck(shuffle(cards));
    setIdx(0);
    setUnknown([]);
    setFlipped(false);
  }

  if (done) {
    const known = deck.length - unknown.length;
    return (
      <div className="card mx-auto max-w-md p-6 text-center">
        <div className="text-4xl">{known === deck.length ? '🎉' : '💪'}</div>
        <h2 className="mt-2 text-xl font-bold">{sk.vocabulary.cards.doneTitle}</h2>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{sk.vocabulary.cards.result(known, deck.length)}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {unknown.length > 0 && (
            <button className="btn-primary" onClick={() => restart(unknown)}>
              {sk.vocabulary.cards.repeatUnknown(unknown.length)}
            </button>
          )}
          <button className="btn-secondary" onClick={() => restart(entries)}>
            {sk.vocabulary.cards.again}
          </button>
        </div>
      </div>
    );
  }

  const front =
    direction === 'ko-sk' ? <span className="ko text-4xl font-bold sm:text-5xl">{card.korean}</span> : <span className="text-2xl font-bold sm:text-3xl">{card.meaning}</span>;
  const back =
    direction === 'ko-sk' ? (
      <span className="text-2xl font-bold">{card.meaning}</span>
    ) : (
      <span className="ko text-4xl font-bold">{card.korean}</span>
    );

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-3 flex items-center gap-3 text-sm text-slate-500">
        <ProgressBar value={(idx / deck.length) * 100} />
        <span className="shrink-0 tabular-nums">{sk.vocabulary.cards.counter(idx + 1, deck.length)}</span>
      </div>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="card card-hover flex min-h-[14rem] w-full flex-col items-center justify-center gap-3 p-6 text-center"
        aria-label={sk.vocabulary.cards.tapToFlip}
      >
        {front}
        {flipped ? (
          <span className="flex flex-col items-center gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
            {back}
            <PronunciationText pronunciation={card.pronunciation} alt={card.pronunciationAlt} />
          </span>
        ) : (
          <span className="text-xs text-slate-400">{sk.vocabulary.cards.tapToFlip}</span>
        )}
      </button>
      <div className="mt-4 flex items-center justify-center gap-2">
        {(direction === 'ko-sk' || flipped) && <PlayButton text={card.korean} rate={WORD_RATE} title={sk.common.play} />}
        {flipped && (
          <>
            <button className="btn-secondary" onClick={() => answer(false)}>
              {sk.vocabulary.cards.dontKnow}
            </button>
            <button className="btn-primary" onClick={() => answer(true)}>
              {sk.vocabulary.cards.know}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
