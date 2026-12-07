import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { Accessory } from '../../data/scenes/characters';
import { expressionLabel, type Expression } from '../../lib/scenes/expressions';
import { cn } from '../../lib/utils';

// An animated smiley face (inline SVG, 120 × 120 units). Idle: breathing (CSS), random blinking every
// 3–6 s and an occasional glance. With prefers-reduced-motion there is no idle animation and the
// expression changes at once.

const reducedQuery = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null);

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => reducedQuery()?.matches ?? false);
  useEffect(() => {
    const q = reducedQuery();
    if (!q) return;
    const on = () => setReduced(q.matches);
    q.addEventListener?.('change', on);
    return () => q.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/** Random blinking (3–6 s) and glancing left / right now and then; nothing with reduced motion. */
function useIdle(reduced: boolean) {
  const [blink, setBlink] = useState(false);
  const [glance, setGlance] = useState(0);
  useEffect(() => {
    if (reduced) return;
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    const next = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        if (Math.random() < 0.2) {
          setGlance(Math.random() < 0.5 ? -1 : 1);
          timer = setTimeout(() => {
            setGlance(0);
            next();
          }, 900);
        } else {
          setBlink(true);
          timer = setTimeout(() => {
            setBlink(false);
            next();
          }, 140);
        }
      }, 3000 + Math.random() * 3000);
    };
    next();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [reduced]);
  return { blink: blink && !reduced, glance: reduced ? 0 : glance };
}

const EYE_L = 46;
const EYE_R = 74;
const EYE_Y = 58;
const INK = 'smiley-ink';

const arc = (x: number, y: number, up: boolean) => <path d={`M${x - 6} ${y + (up ? 2 : -2)} Q${x} ${y + (up ? -6 : 5)} ${x + 6} ${y + (up ? 2 : -2)}`} className={INK} fill="none" strokeWidth={3} strokeLinecap="round" />;

function OpenEye({ x, dx = 0, dy = 0, blink }: { x: number; dx?: number; dy?: number; blink: boolean }) {
  return (
    <g style={{ transform: blink ? 'scaleY(0.1)' : undefined, transformOrigin: `${x}px ${EYE_Y}px`, transition: 'transform 70ms' }}>
      <ellipse cx={x} cy={EYE_Y} rx={5.5} ry={7} className="smiley-eye-white" />
      <circle cx={x + dx} cy={EYE_Y + 1 + dy} r={3.6} className="smiley-ink-fill" />
      <circle cx={x + dx + 1.2} cy={EYE_Y - 0.6 + dy} r={1.1} fill="#fff" />
    </g>
  );
}

function Eyes({ e, blink, glance }: { e: Expression; blink: boolean; glance: number }) {
  const dx = glance * 2;
  switch (e) {
    case 'happy':
      return <>{arc(EYE_L, EYE_Y, true)}{arc(EYE_R, EYE_Y, true)}</>;
    case 'playful':
      // wink: the left eye closed (>), the right one open
      return (
        <>
          <path d={`M${EYE_L - 6} ${EYE_Y - 5} L${EYE_L + 4} ${EYE_Y} L${EYE_L - 6} ${EYE_Y + 5}`} className={INK} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <OpenEye x={EYE_R} blink={false} />
        </>
      );
    case 'shy':
      // eyes down
      return <>{arc(EYE_L, EYE_Y + 3, false)}{arc(EYE_R, EYE_Y + 3, false)}</>;
    case 'thinking':
      return <><OpenEye x={EYE_L} dx={2} dy={-3} blink={blink} /><OpenEye x={EYE_R} dx={2} dy={-3} blink={blink} /></>;
    case 'sad':
      return <><OpenEye x={EYE_L} dy={2} blink={blink} /><OpenEye x={EYE_R} dy={2} blink={blink} /></>;
    default:
      return <><OpenEye x={EYE_L} dx={dx} blink={blink} /><OpenEye x={EYE_R} dx={dx} blink={blink} /></>;
  }
}

function Brows({ e }: { e: Expression }) {
  const line = (d: string) => <path d={d} className={INK} fill="none" strokeWidth={2.6} strokeLinecap="round" />;
  switch (e) {
    case 'confused':
      return <>{line('M39 46 L52 47')}{line('M68 41 Q75 36 82 40')}</>;
    case 'sad':
      return <>{line('M39 47 L51 43')}{line('M69 43 L81 47')}</>;
    case 'thinking':
      return <>{line('M39 46 L52 46')}{line('M68 42 Q75 38 82 42')}</>;
    default:
      return null;
  }
}

function Mouth({ e }: { e: Expression }) {
  const stroke = (d: string) => <path d={d} className={INK} fill="none" strokeWidth={3} strokeLinecap="round" />;
  switch (e) {
    case 'happy':
      return <path d="M45 75 Q60 94 75 75 Z" className="smiley-mouth" strokeLinejoin="round" />;
    case 'playful':
      return (
        <g>
          <path d="M44 74 Q60 98 76 74 Z" className="smiley-mouth" strokeLinejoin="round" />
          <ellipse cx={60} cy={86} rx={7} ry={4} className="smiley-tongue" />
        </g>
      );
    case 'confused':
      return stroke('M50 82 Q54 78 58 82 T66 82 T72 81');
    case 'sad':
      return stroke('M48 86 Q60 76 72 86');
    case 'thinking':
      return stroke('M53 82 L68 79');
    case 'shy':
      return stroke('M54 80 Q60 84 66 80');
    default:
      return stroke('M50 80 Q60 85 70 80');
  }
}

function Bubble({ text }: { text: string }) {
  return (
    <g className="smiley-bubble">
      <circle cx={102} cy={20} r={14} className="smiley-bubble-bg" />
      <circle cx={90} cy={36} r={3.5} className="smiley-bubble-bg" />
      <text x={102} y={26} textAnchor="middle" className="smiley-bubble-text">
        {text}
      </text>
    </g>
  );
}

/** Accessories drawn behind the face (back) and over it (front). */
function accessory(a: Accessory): { back?: ReactNode; front?: ReactNode } {
  switch (a) {
    case 'star-mic':
      return {
        front: (
          <>
            <path d="M88 26 l3.2 6.6 7.2 1 -5.2 5 1.3 7.2 -6.5 -3.4 -6.5 3.4 1.3 -7.2 -5.2 -5 7.2 -1 z" className="acc-star" />
            <rect x={19} y={84} width={7} height={26} rx={3} transform="rotate(-20 22 97)" className="acc-dark" />
            <circle cx={27} cy={82} r={8} className="acc-mic" />
          </>
        ),
      };
    case 'cap':
      return {
        front: (
          <>
            <path d="M25 37 Q27 10 60 10 Q93 10 95 37 Z" className="acc-cap" />
            <path d="M18 37 Q60 30 102 37 L102 41 Q60 35 18 41 Z" className="acc-cap-dark" />
            <path d="M82 92 L90 116" className="acc-strap" strokeWidth={5} strokeLinecap="round" />
          </>
        ),
      };
    case 'headphones':
      return {
        back: <path d="M20 60 Q20 12 60 12 Q100 12 100 60" fill="none" className="acc-band" strokeWidth={6} />,
        front: (
          <>
            <rect x={13} y={50} width={14} height={24} rx={6} className="acc-phones" />
            <rect x={93} y={50} width={14} height={24} rx={6} className="acc-phones" />
          </>
        ),
      };
    case 'glasses':
      return {
        front: (
          <g fill="none" className="acc-glasses" strokeWidth={2.4}>
            <rect x={36} y={50} width={20} height={16} rx={6} />
            <rect x={64} y={50} width={20} height={16} rx={6} />
            <path d="M56 57 L64 57 M36 56 L24 53 M84 56 L96 53" />
          </g>
        ),
      };
    case 'headscarf':
      return {
        front: (
          <>
            <path d="M20 58 Q18 16 60 15 Q102 16 100 58 Q92 34 60 33 Q28 34 20 58 Z" className="acc-scarf-head" />
            <path d="M96 56 l10 8 -4 10 -8 -6 z" className="acc-scarf-head" />
          </>
        ),
      };
    case 'beanie':
      return {
        front: (
          <>
            <circle cx={60} cy={8} r={6} className="acc-beanie-dark" />
            <path d="M25 34 Q25 10 60 10 Q95 10 95 34 Z" className="acc-beanie" />
            <rect x={22} y={30} width={76} height={9} rx={4.5} className="acc-beanie-dark" />
          </>
        ),
      };
    case 'scarf':
      return {
        front: (
          <>
            <path d="M30 96 Q60 110 90 96 L92 106 Q60 120 28 106 Z" className="acc-scarf" />
            <path d="M74 104 L80 120 L90 118 L84 102 Z" className="acc-scarf" />
          </>
        ),
      };
  }
}

export interface SmileyProps {
  expression: Expression;
  /** Name for the aria-label ("Jiyeon sa usmieva"). */
  name: string;
  female: boolean;
  accessory?: Accessory;
  /** Face colour in the light and the dark theme. */
  face: [string, string];
  /** Changes to replay the expression animation (another correct answer). */
  beat?: number;
  /** Extra props drawn next to the face (e.g. the roommate's phone). */
  prop?: ReactNode;
  /** No idle animation (small avatars of older chat bubbles). */
  still?: boolean;
  className?: string;
}

export default function Smiley({ expression: e, name, female, accessory: acc, face, beat = 0, prop, still, className }: SmileyProps) {
  const reduced = useReducedMotion();
  const { blink, glance } = useIdle(reduced || !!still);
  const parts = acc ? accessory(acc) : {};
  const style = { '--face-light': face[0], '--face-dark': face[1] } as CSSProperties;
  const tilt = e === 'confused' ? 'rotate(-8 60 100)' : e === 'shy' ? 'rotate(4 60 100)' : undefined;

  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={expressionLabel(name, e, female)} className={cn('smiley block h-auto w-full overflow-visible', className)} style={style}>
      <g className={cn(!still && 'smiley-breathe')}>
        <g key={`${e}-${beat}`} className={cn(!still && 'smiley-in', !still && e === 'happy' && 'smiley-bounce', !still && e === 'playful' && 'smiley-laugh')}>
          <g transform={tilt}>
            {parts.back}
            <circle cx={60} cy={62} r={40} className="smiley-face" />
            {e === 'shy' && (
              <>
                <ellipse cx={37} cy={72} rx={7} ry={4} className="smiley-blush" />
                <ellipse cx={83} cy={72} rx={7} ry={4} className="smiley-blush" />
              </>
            )}
            {e === 'playful' && (
              <>
                <ellipse cx={36} cy={72} rx={6} ry={3.5} className="smiley-blush" opacity={0.6} />
                <ellipse cx={84} cy={72} rx={6} ry={3.5} className="smiley-blush" opacity={0.6} />
              </>
            )}
            <Eyes e={e} blink={blink} glance={glance} />
            <Brows e={e} />
            <Mouth e={e} />
            {parts.front}
          </g>
          {e === 'confused' && <Bubble text="?" />}
          {e === 'thinking' && <Bubble text="…" />}
        </g>
      </g>
      {prop}
    </svg>
  );
}
