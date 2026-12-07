import type { KeyboardEvent, ReactNode } from 'react';
import { PERSON_PICTURE } from '../../data/exercises/lexicon';
import { layoutOf, locations, slotById } from '../../lib/pictures/place';
import { placeSk, skName } from '../../lib/pictures/questions';
import type { Box, PicObject, Placement } from '../../lib/pictures/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import { openMojiSrc, pictureSrc } from '../exercises/Picture';
import { ICONS, SHAPES } from './shapes';

const t = sk.exercises.pictures;

/** Radius of a placed thing's badge and the size of tap areas (in picture units; ≥ 44 px on a phone). */
const BADGE = 24;
const HIT = 66;

interface Props {
  placement: Placement;
  /** "Ukázať popisky": Korean word under every thing. */
  labels?: boolean;
  /** Marked during the question (dashed ring). */
  mark?: string[];
  /** Highlighted after answering (green ring). */
  highlight?: string[];
  /** Makes every thing tappable (Ťukni na obrázok). */
  onTap?: (word: string) => void;
  className?: string;
}

/** Text alternative of a thing: "mobil (휴대폰) – na posteli (침대 위)". */
export function describeThing(p: Placement, word: string): string {
  const [loc] = locations(p, word);
  const name = `${skName(word)} (${word})`;
  return loc ? `${name} – ${placeSk(loc.ref, loc.pos)} (${loc.ref} ${loc.pos})` : name;
}

function Ring({ box, kind }: { box: Box; kind: 'mark' | 'highlight' }) {
  return (
    <rect
      x={box.x - 6}
      y={box.y - 6}
      width={box.w + 12}
      height={box.h + 12}
      rx={10}
      className={kind === 'mark' ? 'pic-mark' : 'pic-highlight motion-safe:animate-pulse'}
    />
  );
}

/** A tappable group (or a plain one when the picture is not interactive). */
function Thing({ label, onTap, hit, children }: { label: string; onTap?: () => void; hit: Box; children: ReactNode }) {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onTap?.();
    }
  };
  return (
    <g role={onTap ? 'button' : 'img'} aria-label={label} tabIndex={onTap ? 0 : undefined} onClick={onTap} onKeyDown={onTap ? onKey : undefined} className={cn(onTap && 'cursor-pointer focus:outline-none [&:focus-visible>.pic-hit]:stroke-indigo-500')}>
      {children}
      {onTap && <rect x={hit.x} y={hit.y} width={hit.w} height={hit.h} rx={8} className="pic-hit" />}
    </g>
  );
}

function Label({ x, y, text }: { x: number; y: number; text: string }) {
  const w = text.length * 15 + 12;
  return (
    <g aria-hidden>
      <rect x={x - w / 2} y={y - 13} width={w} height={20} rx={6} className="pic-label-bg" />
      <text x={x} y={y + 2} textAnchor="middle" className="pic-label ko">
        {text}
      </text>
    </g>
  );
}

/** The drawn picture: objects, placed things, labels, marks and highlights. Scales to the width of the screen. */
export default function PictureView({ placement: p, labels, mark = [], highlight = [], onTap, className }: Props) {
  const layout = layoutOf(p);
  const present = layout.objects.filter((o) => p.objects[o.id] !== undefined);
  const placed = p.items.map((i) => ({ ...i, slot: slotById(layout, i.slot) }));
  const behind = placed.filter((i) => i.slot.pos === '뒤');
  const front = placed.filter((i) => i.slot.pos !== '뒤' && i.slot.kind !== 'door');
  const doors = placed.filter((i) => i.slot.kind === 'door');
  const tap = (word: string) => (onTap ? () => onTap(word) : undefined);
  const ringFor = (word: string): 'mark' | 'highlight' | null => (highlight.includes(word) ? 'highlight' : mark.includes(word) ? 'mark' : null);

  const object = (o: PicObject) => {
    const word = p.objects[o.id];
    const ring = o.decor ? null : ringFor(word);
    return (
      <Thing key={o.id} label={`${skName(word)} (${word})`} onTap={o.decor ? undefined : tap(word)} hit={o.box}>
        {SHAPES[o.shape]?.(o.box, word)}
        {ring && <Ring box={o.box} kind={ring} />}
      </Thing>
    );
  };

  const thing = (i: (typeof placed)[number]) => {
    const { x, y } = i.slot.at;
    const src = pictureSrc(i.word);
    const ring = ringFor(i.word);
    const box = { x: x - BADGE, y: y - BADGE, w: BADGE * 2, h: BADGE * 2 };
    return (
      <Thing key={i.word} label={describeThing(p, i.word)} onTap={tap(i.word)} hit={{ x: x - HIT / 2, y: y - HIT / 2, w: HIT, h: HIT }}>
        <circle cx={x} cy={y} r={BADGE} className="pic-badge" />
        {src ? <image href={src} x={x - 19} y={y - 19} width={38} height={38} /> : <g transform={`translate(${x} ${y}) scale(1.25) translate(${-x} ${-y})`}>{ICONS[i.word]?.(x, y)}</g>}
        {ring && <Ring box={box} kind={ring} />}
      </Thing>
    );
  };

  const door = (i: (typeof placed)[number]) => {
    const { x, y } = i.slot.at;
    const box = { x: x - 26, y: y - 58, w: 52, h: 116 };
    const ring = ringFor(i.word);
    const sign = openMojiSrc('1F6BB');
    return (
      <Thing key={i.word} label={describeThing(p, i.word)} onTap={tap(i.word)} hit={box}>
        <rect {...{ x: box.x, y: box.y, width: box.w, height: box.h }} rx={3} className="pic-door pic-line" />
        <circle cx={x + 16} cy={y + 4} r={3} className="pic-dark" />
        <rect x={x - 15} y={y - 48} width={30} height={30} rx={6} className="pic-badge" />
        {sign && <image href={sign} x={x - 13} y={y - 46} width={26} height={26} />}
        {ring && <Ring box={box} kind={ring} />}
      </Thing>
    );
  };

  const groundY = layout.id === 'street' ? 214 : layout.id === 'classroom' ? 150 : 222;
  const teacher = layout.speaker && openMojiSrc(PERSON_PICTURE);

  return (
    <figure className={cn('mx-auto w-full max-w-xl', className)}>
      <svg viewBox={`0 0 ${layout.width} ${layout.height}`} className="block h-auto w-full select-none overflow-visible rounded-2xl" role="group" aria-label={t.picture(t.placeSk[layout.id])}>
        <rect x={0} y={0} width={layout.width} height={groundY} className={layout.id === 'street' ? 'pic-sky' : 'pic-wall'} />
        <rect x={0} y={groundY} width={layout.width} height={layout.height - groundY} className={layout.id === 'street' ? 'pic-sidewalk' : 'pic-floor'} />
        {layout.id === 'street' && <rect x={0} y={246} width={layout.width} height={layout.height - 246} className="pic-road" />}
        {doors.map(door)}
        {behind.map(thing)}
        {present.map(object)}
        {front.map(thing)}
        {teacher && layout.speaker && (
          <g role="img" aria-label={t.teacher}>
            <circle cx={layout.speaker.x} cy={layout.speaker.y} r={30} className="pic-badge" />
            <image href={teacher} x={layout.speaker.x - 26} y={layout.speaker.y - 28} width={52} height={52} />
          </g>
        )}
        {labels && (
          <>
            {present
              .filter((o) => !o.decor && o.shape !== 'building')
              .map((o) => <Label key={o.id} x={o.labelAt?.x ?? o.box.x + o.box.w / 2} y={o.labelAt?.y ?? Math.min(o.box.y + o.box.h + 16, layout.height - 10)} text={p.objects[o.id]} />)}
            {placed.map((i) => <Label key={i.word} x={i.slot.at.x} y={i.slot.at.y + (i.slot.kind === 'door' ? 72 : BADGE + 6)} text={i.word} />)}
          </>
        )}
      </svg>
    </figure>
  );
}

/** "Zoznam vecí na obrázku": every thing as text (answers every question without the picture). */
export function ThingList({ placement: p, onTap, disabled, mark = [] }: { placement: Placement; onTap?: (word: string) => void; disabled?: boolean; mark?: string[] }) {
  const layout = layoutOf(p);
  const objects = layout.objects.filter((o) => p.objects[o.id] !== undefined);
  const lots = objects.filter((o) => o.words);
  const rows: { word: string; text: string }[] = [
    ...objects.filter((o) => !o.words && !o.decor).map((o) => ({ word: p.objects[o.id], text: `${skName(p.objects[o.id])} (${p.objects[o.id]})` })),
    ...lots.map((o, i) => ({ word: p.objects[o.id], text: `${i + 1}. ${skName(p.objects[o.id])} (${p.objects[o.id]})` })),
    ...p.items.map((i) => ({ word: i.word, text: describeThing(p, i.word) })),
  ].map((r) => (mark.includes(r.word) ? { ...r, text: `${r.text} – ${t.marked}` } : r));
  return (
    <details className="mt-2 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
      <summary className="min-h-[44px] cursor-pointer py-2.5 font-semibold">{t.list}</summary>
      <ul className="mt-1 space-y-1">
        {rows.map((r) => (
          <li key={r.word}>
            {onTap ? (
              <button type="button" disabled={disabled} onClick={() => onTap(r.word)} className="ko min-h-[44px] w-full rounded-lg px-2 py-2 text-left hover:bg-slate-100 disabled:opacity-60 dark:hover:bg-slate-800">
                {r.text}
              </button>
            ) : (
              <span className="ko block py-1">{r.text}</span>
            )}
          </li>
        ))}
        {objects.some((o) => o.decor) && <li className="py-1 text-slate-500">{objects.filter((o) => o.decor).length}× {skName(objects.find((o) => o.decor)!.word!)}</li>}
      </ul>
    </details>
  );
}
