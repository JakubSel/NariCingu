import { lexByKorean } from '../../lib/exercises/context';
import type { Cue, Scene as SceneData } from '../../lib/exercises/types';
import { cn } from '../../lib/utils';
import { sk } from '../../strings/sk';
import { CheckIcon, XIcon } from '../../components/Icons';
import Picture from './Picture';

const meaning = (word: string) => lexByKorean(word)?.meaning ?? word;

const SCENE_LABEL = {
  near: 'Vec je pri tebe (pri tom, kto hovorí).',
  listener: 'Vec je pri kamarátovi (pri tom, kto počúva).',
  far: 'Vec je ďaleko od vás oboch.',
};

/** "Blízko alebo ďaleko": speaker (you), listener (friend) and where the object is. */
export function Scene({ scene }: { scene: SceneData }) {
  const obj = (
    <Picture word={scene.object} alt={meaning(scene.object)} className={scene.distance === 'far' ? 'h-9 w-9' : 'h-12 w-12'} />
  );
  return (
    <figure
      className="relative mx-auto h-48 w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40"
      aria-label={`${sk.exercises.scene.says} ${SCENE_LABEL[scene.distance]}`}
    >
      {/* far away – at the back, smaller */}
      {scene.distance === 'far' && (
        <div className="absolute left-1/2 top-3 flex -translate-x-1/2 flex-col items-center opacity-80">
          {obj}
          <span className="text-[11px] text-slate-500">{sk.exercises.scene.far}</span>
        </div>
      )}
      <div className="absolute bottom-3 left-3 flex flex-col items-center">
        <span className="mb-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white">💬</span>
        <Picture person alt={sk.exercises.scene.speaker} className="h-16 w-16" />
        <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">{sk.exercises.scene.speaker}</span>
      </div>
      {scene.distance === 'near' && <div className="absolute bottom-10 left-[4.25rem]">{obj}</div>}
      <div className="absolute bottom-3 right-3 flex flex-col items-center">
        <span className="mb-1 h-[22px]" />
        <Picture person alt={sk.exercises.scene.listener} className="h-16 w-16 -scale-x-100" />
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{sk.exercises.scene.listener}</span>
      </div>
      {scene.distance === 'listener' && <div className="absolute bottom-10 right-[4.25rem]">{obj}</div>}
    </figure>
  );
}

/** "Prečítaj a odpovedz": picture of the thing with ✓ (has) / ✗ (has not), or a place. */
export function PictureCue({ cue, who }: { cue: Cue; who?: string }) {
  const has = cue.has;
  return (
    <figure className="mx-auto flex w-fit items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
      {who !== undefined && <Picture person alt={who} className="h-12 w-12" />}
      <div className="relative">
        <Picture word={cue.picture} alt={meaning(cue.picture)} className={cn('h-14 w-14', has === false && 'opacity-50')} />
        {has !== undefined && (
          <span
            className={cn(
              'absolute -bottom-1 -right-2 grid h-7 w-7 place-items-center rounded-full text-white ring-2 ring-white dark:ring-slate-900',
              has ? 'bg-emerald-600' : 'bg-rose-600',
            )}
            aria-hidden
          >
            {has ? <CheckIcon width={16} height={16} /> : <XIcon width={16} height={16} />}
          </span>
        )}
      </div>
      <figcaption className="sr-only">{has === undefined ? sk.exercises.cue.place : has ? sk.exercises.cue.has : sk.exercises.cue.hasNot}</figcaption>
    </figure>
  );
}
