// Flat drawings of the picture objects. Colours come from CSS classes (src/index.css, "Pictures"),
// so every shape is readable in the light and the dark theme.

import type { ReactNode } from 'react';
import type { Box } from '../../lib/pictures/types';

type Draw = (b: Box, word: string) => ReactNode;

const tv: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={h - 8} rx={4} className="pic-dark pic-line" />
    <rect x={x + 5} y={y + 5} width={w - 10} height={h - 18} rx={2} className="pic-screen" />
    <rect x={x + w / 2 - 10} y={y + h - 8} width={20} height={8} className="pic-dark" />
  </>
);

const window_: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx={3} className="pic-frame pic-line" />
    <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} className="pic-sky" />
    <line x1={x + w / 2} y1={y + 6} x2={x + w / 2} y2={y + h - 6} className="pic-frame-line" />
    <line x1={x + 6} y1={y + h / 2} x2={x + w - 6} y2={y + h / 2} className="pic-frame-line" />
  </>
);

/** Desk / table with four legs: top board at y. */
const desk: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={12} rx={2} className="pic-wood pic-line" />
    <rect x={x + 6} y={y + 12} width={8} height={h - 12} className="pic-wood-dark" />
    <rect x={x + w - 14} y={y + 12} width={8} height={h - 12} className="pic-wood-dark" />
    <rect x={x + w - 46} y={y + 12} width={32} height={26} className="pic-wood pic-line" />
  </>
);

const chair: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x + w - 8} y={y} width={8} height={h} className="pic-wood-dark" />
    <rect x={x} y={y + h * 0.48} width={w} height={8} rx={2} className="pic-wood pic-line" />
    <rect x={x + 2} y={y + h * 0.48 + 8} width={6} height={h * 0.52 - 8} className="pic-wood-dark" />
  </>
);

const bed: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={12} height={h} rx={3} className="pic-wood-dark" />
    <rect x={x + w - 8} y={y + 24} width={8} height={h - 24} className="pic-wood-dark" />
    <rect x={x + 8} y={y + 28} width={w - 12} height={22} rx={6} className="pic-cloth pic-line" />
    <rect x={x + 14} y={y + 18} width={36} height={14} rx={6} className="pic-pillow pic-line" />
    <rect x={x + 8} y={y + 50} width={w - 12} height={6} className="pic-wood" />
    <rect x={x + 14} y={y + 56} width={6} height={h - 56} className="pic-wood-dark" />
  </>
);

const wardrobe: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={h - 6} rx={3} className="pic-wood pic-line" />
    <line x1={x + w / 2} y1={y + 6} x2={x + w / 2} y2={y + h - 12} className="pic-wood-line" />
    <circle cx={x + w / 2 - 6} cy={y + h / 2} r={2.5} className="pic-dark" />
    <circle cx={x + w / 2 + 6} cy={y + h / 2} r={2.5} className="pic-dark" />
    <rect x={x + 4} y={y + h - 6} width={8} height={6} className="pic-wood-dark" />
    <rect x={x + w - 12} y={y + h - 6} width={8} height={6} className="pic-wood-dark" />
  </>
);

const map: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx={2} className="pic-paper pic-line" />
    <path d={`M${x + 10} ${y + h * 0.6} q${w * 0.2} ${-h * 0.4} ${w * 0.4} ${-h * 0.1} t${w * 0.4} ${h * 0.05} v${h * 0.3} h${-w * 0.8} z`} className="pic-land" />
  </>
);

const wallclock: Draw = ({ x, y, w }) => {
  const r = w / 2;
  return (
    <>
      <circle cx={x + r} cy={y + r} r={r} className="pic-paper pic-line" />
      <line x1={x + r} y1={y + r} x2={x + r} y2={y + 6} className="pic-hand" />
      <line x1={x + r} y1={y + r} x2={x + r + r * 0.55} y2={y + r} className="pic-hand" />
    </>
  );
};

const copier: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y + 10} width={w} height={h - 10} rx={3} className="pic-device pic-line" />
    <rect x={x + 4} y={y} width={w - 8} height={12} rx={2} className="pic-device-dark" />
    <rect x={x + 8} y={y + h * 0.45} width={w - 16} height={6} className="pic-paper" />
  </>
);

const computer: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x - 4} y={y + h - 14} width={w + 8} height={14} className="pic-wood pic-line" />
    <rect x={x + 4} y={y} width={w - 8} height={h - 26} rx={3} className="pic-dark pic-line" />
    <rect x={x + 8} y={y + 4} width={w - 16} height={h - 34} className="pic-screen" />
    <rect x={x + w / 2 - 4} y={y + h - 26} width={8} height={12} className="pic-dark" />
  </>
);

const schooldesk: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={8} rx={2} className="pic-wood pic-line" />
    <rect x={x + 4} y={y + 8} width={5} height={h - 8} className="pic-wood-dark" />
    <rect x={x + w - 9} y={y + 8} width={5} height={h - 8} className="pic-wood-dark" />
  </>
);

const BUILDING_COLORS = ['pic-house-a', 'pic-house-b', 'pic-house-c', 'pic-house-d'];
/** A building with a sign that shows its Korean name. */
const building: Draw = ({ x, y, w, h }, word) => {
  const tone = BUILDING_COLORS[Math.round(x / 136) % BUILDING_COLORS.length];
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={3} className={`${tone} pic-line`} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={26} rx={4} className="pic-sign pic-line" />
      <text x={x + w / 2} y={y + 28} textAnchor="middle" className="pic-sign-text ko">
        {word}
      </text>
      {h > 120 && (
        <>
          <rect x={x + 14} y={y + 48} width={28} height={24} className="pic-sky pic-line" />
          <rect x={x + w - 42} y={y + 48} width={28} height={24} className="pic-sky pic-line" />
        </>
      )}
      <rect x={x + w / 2 - 16} y={y + h - 46} width={32} height={46} rx={2} className="pic-door pic-line" />
    </>
  );
};

/** Café table: round top, one pedestal. */
const table: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={10} rx={5} className="pic-wood pic-line" />
    <rect x={x + w / 2 - 5} y={y + 10} width={10} height={h - 20} className="pic-wood-dark" />
    <rect x={x + w / 2 - 26} y={y + h - 10} width={52} height={8} rx={3} className="pic-wood-dark" />
  </>
);

const counter: Draw = ({ x, y, w, h }) => (
  <>
    <rect x={x} y={y} width={w} height={12} rx={2} className="pic-wood pic-line" />
    <rect x={x + 4} y={y + 12} width={w - 8} height={h - 12} className="pic-counter pic-line" />
    <line x1={x + 4} y1={y + h * 0.55} x2={x + w - 4} y2={y + h * 0.55} className="pic-wood-line" />
  </>
);

export const SHAPES: Record<string, Draw> = {
  tv,
  window: window_,
  desk,
  chair,
  bed,
  wardrobe,
  map,
  wallclock,
  copier,
  computer,
  schooldesk,
  building,
  table,
  counter,
};

// ---------------------------------------------------------------------------
// hand-drawn icons for things without a bundled OpenMoji picture (same black line style)

export const ICONS: Record<string, (cx: number, cy: number) => ReactNode> = {
  지우개: (cx, cy) => (
    <g className="pic-icon" transform={`rotate(-20 ${cx} ${cy})`}>
      <rect x={cx - 14} y={cy - 7} width={28} height={14} rx={3} />
      <path d={`M${cx - 2} ${cy - 7} v14`} />
    </g>
  ),
  컵: (cx, cy) => (
    <g className="pic-icon">
      <path d={`M${cx - 9} ${cy - 9} h16 v15 a5 5 0 0 1 -5 5 h-6 a5 5 0 0 1 -5 -5 z`} />
      <path d={`M${cx + 7} ${cy - 5} a5 5 0 0 1 0 10`} />
    </g>
  ),
  차: (cx, cy) => (
    <g className="pic-icon">
      <path d={`M${cx - 15} ${cy + 4} v-6 l5 -2 l5 -7 h11 l6 7 l4 2 v6 z`} className="pic-car" />
      <circle cx={cx - 8} cy={cy + 5} r={3.5} />
      <circle cx={cx + 8} cy={cy + 5} r={3.5} />
    </g>
  ),
};
