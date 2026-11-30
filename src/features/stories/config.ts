/**
 * Where the story files live (index.json, storyNNN.json, storyNNN.mp3).
 * Default public/stories/, i.e. ./stories/ next to the build. The server must support
 * HTTP Range requests for MP3 (Vite dev/preview and GitHub Pages do), otherwise seeking does not work.
 */
export const STORIES_BASE_URL = `${import.meta.env.BASE_URL}stories/`;

/**
 * Korean Story Lab rule → id of the old assimilation rule (public/data/assimilation.json),
 * mapped to the Pronunciation rules tab via OLD_RULE_IDS in src/lib/routes.ts.
 * A link is shown only when such a rule really exists in the content.
 */
export const RULE_TO_ASSIMILATION: Record<string, string> = {
  liaison: 'liaison',
  double_final: 'batchim',
  final: 'batchim',
  nasalization: 'nasalization',
  liquidization: 'lateralization',
  aspiration: 'aspiration',
  h_deletion: 'aspiration',
  tensification: 'tensification',
  palatalization: 'palatalization',
};

/** localStorage key: favorites, progress and reader preferences. */
export const STORIES_STORAGE_KEY = 'naricingu:stories:v1';
