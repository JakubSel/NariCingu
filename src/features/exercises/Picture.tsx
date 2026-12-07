import { PERSON_PICTURE, PICTURES } from '../../data/exercises/lexicon';
import { cn } from '../../lib/utils';

// Bundled OpenMoji SVGs (CC BY-SA 4.0) – local files, no remote loading.
const FILES = import.meta.glob('../../assets/openmoji/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (code: string) => FILES[`../../assets/openmoji/${code}.svg`];

export const hasPicture = (word: string) => !!PICTURES[word] && !!url(PICTURES[word]);
/** URL of the bundled picture of a word, or of an OpenMoji code point. */
export const pictureSrc = (word: string): string | undefined => (PICTURES[word] ? url(PICTURES[word]) : undefined);
export const openMojiSrc = (code: string): string | undefined => url(code);

/** Picture of a word (or a person). Black line art, inverted in dark mode. */
export default function Picture({ word, person, alt, className }: { word?: string; person?: boolean; alt: string; className?: string }) {
  const code = person ? PERSON_PICTURE : word ? PICTURES[word] : undefined;
  const src = code ? url(code) : undefined;
  if (!src) return null;
  return <img src={src} alt={alt} draggable={false} className={cn('select-none dark:invert', className)} />;
}
