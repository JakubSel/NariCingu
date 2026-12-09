import DroppedNote from '../../components/DroppedNote';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import PlayButton from '../../components/PlayButton';
import { PronunciationText } from '../../components/Pronunciation';
import { TRAPS } from '../../data/exercises/traps';
import { grammarTopic } from '../../data/grammar/topics';
import { CHARACTERS, castLabel, type CastMember } from '../../data/scenes/characters';
import { JOB_BADGE } from '../../data/scenes/pools';
import { ALL_COURSE_WORDS } from '../../lib/exercises/context';
import { render } from '../../lib/exercises/segments';
import type { End, Seg } from '../../lib/exercises/types';
import { skName } from '../../lib/pictures/questions';
import type { Placement } from '../../lib/pictures/types';
import { pronounce } from '../../lib/pronunciation';
import { grammarPath } from '../../lib/routes';
import type { Expression } from '../../lib/scenes/expressions';
import { updatePrefs, useSceneData } from '../../lib/scenes/store';
import type { Prop } from '../../lib/scenes/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import KoreanText from '../exercises/KoreanText';
import { openMojiSrc, pictureSrc } from '../exercises/Picture';
import { Chip } from '../exercises/setup-parts';
import { LabelsToggle } from '../pictures/PictureQuestionView';
import MiniPicture, { MiniThingList } from '../pictures/MiniPicture';
import Smiley from './Smiley';

const t = sk.exercises.scenes;

/** Sympathy: ❤️ × n out of 5. */
export function Hearts({ n, label, small }: { n: number; label: string; small?: boolean }) {
  return (
    <span role="img" aria-label={label} className={cn('inline-flex gap-0.5 leading-none', small ? 'text-sm' : 'text-lg')}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} aria-hidden className={cn(i >= n && 'opacity-30 grayscale')}>
          ❤️
        </span>
      ))}
    </span>
  );
}

/** Ľahšie (choose) / Ťažšie (build from tiles). */
export function DifficultySwitch({ compact }: { compact?: boolean }) {
  const { prefs } = useSceneData();
  return (
    <div role="group" aria-label={t.difficulty} className="grid grid-cols-2 gap-2">
      {(['easy', 'hard'] as const).map((d) => (
        <Chip key={d} on={prefs.difficulty === d} onClick={() => updatePrefs({ difficulty: d })} className="min-h-[44px]">
          {d === 'easy' ? t.easy : t.hard}
          {!compact && <span className="block text-xs font-normal opacity-80">{d === 'easy' ? t.easyHint : t.hardHint}</span>}
        </Chip>
      ))}
    </div>
  );
}

/** A smiley of a cast member. */
export function CastSmiley({ member, expression, beat, still, className }: { member: CastMember; expression: Expression; beat?: number; still?: boolean; className?: string }) {
  const def = CHARACTERS[member.role];
  return <Smiley expression={expression} name={member.sk} female={member.female} accessory={def.accessory} face={def.face} beat={beat} still={still} className={className} />;
}

export function Toggle({ on, onClick, children, label, className }: { on: boolean; onClick: () => void; children: ReactNode; label?: string; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'min-h-[44px] min-w-[44px] shrink-0 rounded-lg px-2 text-xs font-semibold transition',
        className, on ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800',
      )}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// translations: hidden by default, revealed per bubble or option with „Preklad“ until the turn ends

/** Keys of the bubbles and options whose translation the learner revealed in the current turn. */
export type Revealed = readonly string[];

/** What the „Preklad“ button does: show / hide the translation of one bubble or option (nothing else). */
export const toggleRevealed = (r: Revealed, key: string): Revealed => (r.includes(key) ? r.filter((k) => k !== key) : [...r, key]);

/** Revealed translations after an answer: a retry keeps them (same turn), otherwise the next turn starts hidden. */
export const revealedAfter = (r: Revealed, outcome: 'correct' | 'retry' | 'reveal'): Revealed => (outcome === 'retry' ? r : []);

/** Reveal state of the current turn (the player clears it when a turn ends). */
export const RevealContext = createContext<{ revealed: Revealed; toggle: (key: string) => void }>({ revealed: [], toggle: () => {} });

/**
 * The translation of one bubble or option: always shown with „Vždy zobraziť preklady“, else behind its own „Preklad“
 * button. Without a `key` (the learner's own bubble, the revealed answer) it is feedback and simply shown.
 */
export function useTranslation(key?: string) {
  const { prefs } = useSceneData();
  const { revealed, toggle } = useContext(RevealContext);
  const always = prefs.translation || key === undefined;
  return { always, shown: always || revealed.includes(key!), toggle: () => key !== undefined && toggle(key) };
}

/** The „Preklad“ button of a bubble or option. */
export function TranslationToggle({ on, onClick, of }: { on: boolean; onClick: () => void; of?: string }) {
  return (
    <Toggle on={on} onClick={onClick} label={of ? `${t.reveal}: ${of}` : undefined}>
      {t.reveal}
    </Toggle>
  );
}

/**
 * Korean text of a bubble with audio, pronunciation and the translation (see `useTranslation`; `revealKey` identifies
 * the bubble within the turn).
 */
export function BubbleText({ segs, end, sk: skText, emoji, revealKey }: { segs: Seg[]; end: End; sk?: string; emoji?: string; revealKey?: string }) {
  const [showPron, setShowPron] = useState(false);
  const tr = useTranslation(revealKey);
  const text = render(segs, end);
  const p = showPron ? pronounce(text) : null;
  return (
    <div>
      <div className="text-lg font-semibold leading-snug">
        <KoreanText segs={segs} end={end} scope={ALL_COURSE_WORDS} />
        {emoji && <span aria-hidden> {emoji}</span>}
      </div>
      {p && <PronunciationText pronunciation={p.pronunciation} alt={p.alt} className="block break-words" />}
      {skText && tr.shown && (
        <div data-translation className="text-sm text-slate-600 dark:text-slate-300">
          {skText}
        </div>
      )}
      <div className="-mb-1 -ml-1 mt-1 flex flex-wrap items-center gap-1">
        <PlayButton text={text} size="sm" variant="ghost" title={t.play} />
        <Toggle on={showPron} onClick={() => setShowPron(!showPron)}>
          {t.pronunciation}
        </Toggle>
        {skText && !tr.always && <TranslationToggle on={tr.shown} onClick={tr.toggle} />}
      </div>
    </div>
  );
}

/** Character bubble on the left: small smiley, name · role, the line and its prop. */
export function CharacterBubble({ member, expression, children, prop }: { member: CastMember; expression: Expression; children: ReactNode; prop?: ReactNode }) {
  return (
    <div className="flex items-end gap-2">
      <div className="flex w-12 shrink-0 flex-col items-center sm:w-14">
        <CastSmiley member={member} expression={expression} still />
      </div>
      <div className="min-w-0 max-w-[85%]">
        <div className="mb-0.5 text-xs font-semibold text-slate-500">{castLabel(member)}</div>
        <div className="rounded-2xl rounded-bl-md bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          {children}
          {prop}
        </div>
      </div>
    </div>
  );
}

/** The learner's bubble on the right. */
export function MyBubble({ children, wrong }: { children: ReactNode; wrong?: boolean }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%]">
        <div className="mb-0.5 text-right text-xs font-semibold text-slate-500">{t.you}</div>
        <div
          className={cn(
            'rounded-2xl rounded-br-md px-3 py-2 shadow-sm',
            wrong ? 'bg-rose-50 ring-1 ring-rose-300 dark:bg-rose-500/15 dark:ring-rose-500/40' : 'bg-indigo-50 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:ring-indigo-500/30',
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/** Things drawn with a line: the scene picture, a thing, an emoji or the two people of scene G. */
export function PropView({ prop, placement, highlight }: { prop: Prop; placement?: Placement; highlight?: string[] }) {
  const { prefs } = useSceneData();
  if (prop.kind === 'picture' && placement)
    return (
      <div className="mt-2 -mx-1">
        <MiniPicture scene={prop.scene} placement={placement} labels={prefs.labels} answered={!!highlight} highlight={highlight} />
        <LabelsToggle />
        <MiniThingList scene={prop.scene} placement={placement} />
      </div>
    );
  if (prop.kind === 'thing') {
    const src = pictureSrc(prop.word);
    return src ? (
      <div className="mt-2 inline-flex rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200 dark:bg-slate-100 dark:ring-slate-600">
        <img src={src} alt={skName(prop.word)} className="h-12 w-12" />
      </div>
    ) : null;
  }
  if (prop.kind === 'emoji')
    return (
      <div className="mt-1 text-4xl" role="img" aria-label={prop.label}>
        {prop.text}
      </div>
    );
  if (prop.kind === 'people') {
    const near = JOB_BADGE['선생님'];
    const far = JOB_BADGE[prop.far];
    const teacher = CHARACTERS.teacher;
    const badge = (code: string, size: string) => {
      const src = openMojiSrc(code);
      return src ? <img src={src} alt="" className={cn('rounded-full bg-white p-0.5 ring-1 ring-slate-300', size)} /> : null;
    };
    return (
      <figure className="mt-2 flex items-end justify-between gap-4 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900/60" role="img" aria-label={t.people(near.sk, far?.sk ?? '')}>
        <div className="flex flex-col items-center">
          <div className="flex items-end gap-1">
            <div className="w-16">
              <Smiley expression="neutral" name="" female={teacher.female} accessory="glasses" face={['#e5e7eb', '#94a3b8']} still />
            </div>
            {badge(near.code, 'h-8 w-8')}
          </div>
          <span className="text-xs text-slate-500">{t.nearYou}</span>
        </div>
        <div className="flex flex-col items-center opacity-90">
          <div className="flex items-end gap-1">
            <div className="w-9">
              <Smiley expression="neutral" name="" female face={['#d1fae5', '#6ee7b7']} still />
            </div>
            {far && badge(far.code, 'h-6 w-6')}
          </div>
          <span className="text-xs text-slate-500">{t.farAway}</span>
        </div>
      </figure>
    );
  }
  return null;
}

/**
 * Trap explanation, item note, the correct answer (after the second try) and a link to the grammar topic. A misreading
 * (believing a joke) is explained by its meaning under „Porozumenie“, without a trap or a grammar link.
 */
export function Explanation({
  trap,
  note,
  topicId,
  reveal,
  tone,
  misread,
}: {
  trap?: string;
  note?: string;
  topicId?: string;
  reveal?: { segs: Seg[]; end: End; sk: string };
  tone: 'wrong' | 'info';
  misread?: boolean;
}) {
  const tr = trap && !misread ? TRAPS[trap as keyof typeof TRAPS] : undefined;
  const topic = topicId && !misread ? grammarTopic(topicId) : undefined;
  return (
    <div
      role="status"
      className={cn(
        'animate-fadein rounded-2xl border p-3 text-sm',
        tone === 'wrong' ? 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10' : 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10',
      )}
    >
      {reveal && (
        <div className="mb-2">
          <div className="label mb-1">{t.revealed}</div>
          <BubbleText segs={reveal.segs} end={reveal.end} sk={reveal.sk} />
          <DroppedNote segs={reveal.segs} end={reveal.end} className="mt-1" />
        </div>
      )}
      {misread && note && (
        <p>
          <span className="font-semibold">{t.comprehension}:</span> {note}
        </p>
      )}
      {tr && (
        <p>
          <span className="font-semibold">{tr.title}:</span> {tr.explain}
        </p>
      )}
      {note && !misread && <p className={cn(tr && 'mt-1')}>{note}</p>}
      {!reveal && tone === 'wrong' && <p className="mt-1 font-semibold">{t.tryAgain}</p>}
      {topic && tone === 'wrong' && (
        <p className="mt-1">
          {t.grammar}{' '}
          <Link to={grammarPath(topic.id)} className="font-semibold text-indigo-700 underline dark:text-indigo-300">
            {topic.title}
          </Link>
        </p>
      )}
    </div>
  );
}

/** Gentle CSS rain of the K-drama scene (static with reduced motion). */
export function Rain({ fixed }: { fixed?: boolean }) {
  const drops = Array.from({ length: 28 }, (_, i) => ({ left: (i * 37) % 100, top: (i * 61) % 90, delay: ((i * 53) % 100) / 100, dur: 0.9 + ((i * 29) % 40) / 100 }));
  return (
    <div aria-hidden className={cn('pointer-events-none inset-0 overflow-hidden', fixed ? 'fixed z-0 opacity-60' : 'absolute rounded-2xl')}>
      {drops.map((d, i) => (
        <span key={i} className="rain-drop" style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s`, ['--top' as string]: `${d.top}%` }} />
      ))}
    </div>
  );
}
