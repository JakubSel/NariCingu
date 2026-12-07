// Facial expressions of the scene characters and the events that switch them (pure, tested).

export const EXPRESSIONS = ['neutral', 'happy', 'confused', 'sad', 'thinking', 'playful', 'shy'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

/** Mood a character line can ask for (jokes, the shy moments of the K-drama scene). */
export type LineMood = 'playful' | 'shy' | 'happy' | 'sad' | 'confused' | 'thinking';

export type SceneEvent =
  /** The character says a line (asks); `mood` overrides the neutral face. */
  | { kind: 'line'; mood?: LineMood }
  /** The learner is building an answer from tiles. */
  | { kind: 'building' }
  | { kind: 'correct' }
  /** A wrong answer: first try → confused, second → sad. */
  | { kind: 'wrong'; attempt: number };

export function expressionFor(event: SceneEvent): Expression {
  switch (event.kind) {
    case 'line':
      return event.mood ?? 'neutral';
    case 'building':
      return 'thinking';
    case 'correct':
      return 'happy';
    case 'wrong':
      return event.attempt >= 2 ? 'sad' : 'confused';
  }
}

/** Slovak description for screen readers: "Jiyeon sa usmieva". */
export function expressionLabel(name: string, e: Expression, female: boolean): string {
  const a = (f: string, m: string) => (female ? f : m);
  const what: Record<Expression, string> = {
    neutral: 'sa pozerá a čaká na odpoveď',
    happy: 'sa usmieva',
    confused: a('je zmätená', 'je zmätený'),
    sad: a('je smutná', 'je smutný'),
    thinking: 'premýšľa',
    playful: 'žmurká a smeje sa',
    shy: 'sa červená a pozerá dole',
  };
  return `${name} ${what[e]}`;
}
