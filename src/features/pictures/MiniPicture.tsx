import type { KeyboardEvent, ReactNode } from 'react';
import { CHARACTERS } from '../../data/scenes/characters';
import { centerOf, HIT_PAD, type Drawn, type MiniScene, type StagePerson } from '../../lib/pictures/mini';
import { layoutOf, locations } from '../../lib/pictures/place';
import { placeSk, skName } from '../../lib/pictures/questions';
import type { Box, Placement } from '../../lib/pictures/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import { openMojiSrc, pictureSrc } from '../exercises/Picture';
import Smiley from '../scenes/Smiley';
import { ICONS, SHAPES } from './shapes';

const t = sk.exercises.pictures;

/** Objects drawn as a large OpenMoji picture instead of a flat shape (clearer at a glance). */
const OBJECT_ICON: Record<string, string> = { window: '1FA9F', copier: '1F5A8', wallclock: '1F570', computer: '1F4BB', map: '1F5FA', tv: '1F4FA' };

interface Props {
  scene: MiniScene;
  placement: Placement;
  /** „Ukázať popisky“: the Korean word under every thing. */
  labels?: boolean;
  /** Before the answer: the outlined thing pulses. */
  answered?: boolean;
  /** After the answer: green on the correct thing … */
  highlight?: string[];
  /** … red on the wrong choice. */
  wrong?: string[];
  /** Makes the drawn things tappable (Ťukni na obrázok). */
  onTap?: (word: string) => void;
  className?: string;
}

/** Text alternative of a thing: "mobil (휴대폰) – na posteli (침대 위)". */
export function describeThing(p: Placement, word: string): string {
  const [loc] = locations(p, word);
  const name = `${skName(word)} (${word})`;
  return loc ? `${name} – ${placeSk(loc.ref, loc.pos)} (${loc.ref} ${loc.pos})` : name;
}

function Ring({ box, kind }: { box: Box; kind: 'focus' | 'right' | 'wrong' }) {
  const pad = 7;
  return (
    <rect
      x={box.x - pad}
      y={box.y - pad}
      width={box.w + pad * 2}
      height={box.h + pad * 2}
      rx={12}
      className={kind === 'focus' ? 'pic-mark motion-safe:animate-pulse' : kind === 'right' ? 'pic-highlight' : 'pic-wrong'}
    />
  );
}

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
      {onTap && <rect x={hit.x - HIT_PAD} y={hit.y - HIT_PAD} width={hit.w + HIT_PAD * 2} height={hit.h + HIT_PAD * 2} rx={10} className="pic-hit" />}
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

/** A thing in a round badge: OpenMoji picture or a hand-drawn icon. */
function Badge({ word, box }: { word: string; box: Box }) {
  const { x, y } = centerOf(box);
  const r = box.w / 2;
  const src = pictureSrc(word);
  const size = r * 1.6;
  return (
    <>
      <circle cx={x} cy={y} r={r} className="pic-badge" />
      {src ? <image href={src} x={x - size / 2} y={y - size / 2} width={size} height={size} /> : <g transform={`translate(${x} ${y}) scale(${r / 19}) translate(${-x} ${-y})`}>{ICONS[word]?.(x, y)}</g>}
    </>
  );
}

function ObjectDrawing({ d }: { d: Drawn }) {
  const icon = d.shape ? OBJECT_ICON[d.shape] : undefined;
  const src = icon ? openMojiSrc(icon) : undefined;
  if (src) {
    const s = Math.min(d.box.w, d.box.h) + 8;
    const { x, y } = centerOf(d.box);
    return (
      <>
        <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={10} className="pic-badge" />
        <image href={src} x={x - s / 2 + 3} y={y - s / 2 + 3} width={s - 6} height={s - 6} />
      </>
    );
  }
  const sign = d.shape === 'building' ? pictureSrc(d.word) : undefined;
  return (
    <>
      {SHAPES[d.shape ?? '']?.(d.box, d.word)}
      {sign && (
        <>
          <circle cx={d.box.x + d.box.w / 2} cy={d.box.y + 66} r={26} className="pic-badge" />
          <image href={sign} x={d.box.x + d.box.w / 2 - 21} y={d.box.y + 45} width={42} height={42} />
        </>
      )}
    </>
  );
}

function Door({ box }: { box: Box }) {
  const sign = openMojiSrc('1F6BB');
  const { x, y } = centerOf(box);
  return (
    <>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={3} className="pic-door pic-line" />
      <circle cx={x + 16} cy={y + 4} r={3} className="pic-dark" />
      <rect x={x - 15} y={y - 48} width={30} height={30} rx={6} className="pic-badge" />
      {sign && <image href={sign} x={x - 13} y={y - 46} width={26} height={26} />}
    </>
  );
}

/** The teacher or the student as a scene smiley (inside the SVG). */
function Person({ person }: { person: StagePerson }) {
  const c = person.role === 'teacher' ? CHARACTERS.teacher : CHARACTERS.classmate;
  const name = person.role === 'teacher' ? t.teacher : t.student;
  return (
    <foreignObject x={person.box.x} y={person.box.y} width={person.box.w} height={person.box.h}>
      <Smiley expression="neutral" name={name} female={c.female} accessory={c.accessory} face={c.face} still />
    </foreignObject>
  );
}

/** Arrow from the teacher to the thing she points at, arching over everything in between. */
function Pointer({ from, to }: { from: Box; to: Box }) {
  const a = centerOf(from);
  const b = centerOf(to);
  const start = { x: a.x + from.w * 0.28, y: from.y + from.h * 0.12 };
  // the arrow ends just above the thing (pointing down at it), or beside it when it hangs high on the wall
  const high = b.y < a.y - 60;
  const end = high ? { x: b.x - to.w / 2 - 14, y: b.y + 6 } : { x: b.x, y: to.y - 14 };
  const ctrl = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - (high ? 30 : 70) };
  // direction of the curve at its end: from the control point to the end
  const dx = end.x - ctrl.x;
  const dy = end.y - ctrl.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const head = 16;
  const tip = { x: end.x + ux * 4, y: end.y + uy * 4 };
  const left = { x: tip.x - ux * head - uy * head * 0.6, y: tip.y - uy * head + ux * head * 0.6 };
  const right = { x: tip.x - ux * head + uy * head * 0.6, y: tip.y - uy * head - ux * head * 0.6 };
  return (
    <g aria-hidden className="pic-pointer">
      <path d={`M${start.x} ${start.y} Q${ctrl.x} ${ctrl.y} ${end.x} ${end.y}`} fill="none" strokeWidth={5} strokeLinecap="round" />
      <polygon points={`${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`} />
    </g>
  );
}

/** One question's picture: a cropped part of the place, or the teacher's stage. Scales to the screen width. */
export default function MiniPicture({ scene, placement, labels, answered, highlight = [], wrong = [], onTap, className }: Props) {
  const layout = layoutOf(placement);
  const { view } = scene;
  const ring = (word: string): 'focus' | 'right' | 'wrong' | null =>
    answered ? (highlight.includes(word) ? 'right' : wrong.includes(word) ? 'wrong' : null) : scene.focus === word ? 'focus' : null;
  const tap = (word: string) => (onTap ? () => onTap(word) : undefined);
  const teacher = scene.people?.find((p) => p.role === 'teacher');
  const pointed = scene.pointer ? scene.drawn.find((d) => d.word === scene.pointer) : undefined;
  const staged = !!scene.stage;
  const groundY = staged ? 248 : layout.id === 'street' ? 214 : layout.id === 'classroom' ? 150 : 222;

  const thing = (d: Drawn) => {
    const r = ring(d.word);
    const label = staged ? stageLabel(scene, d.word) : describeThing(placement, d.word);
    return (
      <Thing key={d.word} label={label} onTap={tap(d.word)} hit={d.box}>
        {d.kind === 'object' ? <ObjectDrawing d={d} /> : d.kind === 'door' ? <Door box={d.box} /> : <Badge word={d.word} box={d.box} />}
        {r && <Ring box={d.box} kind={r} />}
      </Thing>
    );
  };
  const behind = scene.drawn.filter((d) => d.behind);
  const objects = scene.drawn.filter((d) => d.kind === 'object' || d.kind === 'door');
  const front = scene.drawn.filter((d) => d.kind === 'item' && !d.behind);

  return (
    <figure className={cn('mx-auto w-full max-w-md', className)}>
      <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} className="block h-auto w-full select-none rounded-2xl" role="group" aria-label={t.picture(t.placeSk[layout.id])}>
        <rect x={view.x} y={view.y} width={view.w} height={groundY - view.y} className={layout.id === 'street' && !staged ? 'pic-sky' : 'pic-wall'} />
        <rect x={view.x} y={groundY} width={view.w} height={view.y + view.h - groundY} className={layout.id === 'street' && !staged ? 'pic-sidewalk' : 'pic-floor'} />
        {layout.id === 'street' && !staged && <rect x={view.x} y={246} width={view.w} height={Math.max(0, view.y + view.h - 246)} className="pic-road" />}
        {staged && SHAPES.desk({ x: 144, y: 248, w: 100, h: 48 }, '책상')}
        {staged && scene.stage?.listener && SHAPES.schooldesk?.({ x: 284, y: 248, w: 92, h: 40 }, '책상')}
        {behind.map(thing)}
        {objects.map(thing)}
        {front.map(thing)}
        {scene.people?.map((p) => <Person key={p.role} person={p} />)}
        {teacher && pointed && <Pointer from={teacher.box} to={pointed.box} />}
        {labels && (
          <>
            {scene.drawn.map((d) => (
              <Label key={d.word} x={centerOf(d.box).x} y={Math.min(d.box.y + d.box.h + 16, view.y + view.h - 10)} text={d.word} />
            ))}
            {scene.people?.map((p) => <Label key={p.role} x={centerOf(p.box).x} y={Math.min(p.box.y + p.box.h + 12, view.y + view.h - 10)} text={p.role === 'teacher' ? '선생님' : '학생'} />)}
          </>
        )}
      </svg>
    </figure>
  );
}

/** "pri učiteľke: mobil (휴대폰)" – where a thing stands on the stage. */
function stageLabel(scene: MiniScene, word: string): string {
  const s = scene.stage!;
  const where = word === s.near ? t.atTeacher : word === s.listener ? t.atStudent : s.listener ? t.farBoth : t.farTeacher;
  return `${skName(word)} (${word}) – ${where}`;
}

/** "Zoznam vecí na obrázku": every drawn thing as text (answers every question without the picture). */
export function MiniThingList({ scene, placement, onTap, disabled }: { scene: MiniScene; placement: Placement; onTap?: (word: string) => void; disabled?: boolean }) {
  const rows = scene.drawn.map((d) => {
    const text = scene.stage ? stageLabel(scene, d.word) : describeThing(placement, d.word);
    return { word: d.word, text: scene.focus === d.word ? `${text} – ${scene.pointer ? t.pointed : t.marked}` : text };
  });
  return (
    <details className="mt-2 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
      <summary className="min-h-[44px] cursor-pointer py-2.5 font-semibold">{t.list}</summary>
      <ul className="mt-1 space-y-1">
        {scene.people?.map((p) => (
          <li key={p.role} className="py-1">
            {p.role === 'teacher' ? t.teacherHere : t.studentHere}
          </li>
        ))}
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
      </ul>
    </details>
  );
}
