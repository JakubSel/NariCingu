// Route paths of the app and the mapping of pre-restructure paths to the new ones.
// Used by the router (redirects) and by the storage migration (saved "recent" links).

export const ROUTES = {
  overview: '/',
  daily: '/denny-trening',
  hangul: '/hangul',
  vocabulary: '/slovna-zasoba',
  grammar: '/gramatika',
  exercises: '/cvicenia',
  scenes: '/cvicenia/scenky',
  pictures: '/cvicenia/obrazky',
  rules: '/pravidla',
  practice: '/precvicovanie',
  pronunciation: '/precvicovanie/vyslovnost',
  listening: '/precvicovanie/pocuvanie',
  writing: '/precvicovanie/pisanie',
  stories: '/pribehy',
  settings: '/nastavenia',
} as const;

export const scenePath = (sceneId: string) => `/cvicenia/scenky/${sceneId}`;
export const grammarPath = (topicId: string) => `${ROUTES.grammar}/${topicId}`;
export const rulePath = (ruleId: string) => `${ROUTES.rules}/${ruleId}`;
export const ruleAnchor = (ruleId: string) => `rule-${ruleId}`;
export const lessonPath = (lessonId: string) => `${ROUTES.pronunciation}/${lessonId}`;
export const listeningPath = (exerciseId: string, level?: string) =>
  `${ROUTES.listening}/${exerciseId}${level ? `?level=${level}` : ''}`;

/** Rule ids of the old "Asimilácia" tab -> ids of the new pronunciation rules. */
export const OLD_RULE_IDS: Record<string, string> = {
  batchim: 'final-seven',
  nasalization: 'nasalization',
  liaison: 'liaison',
  tensification: 'tensing',
  aspiration: 'aspiration',
  palatalization: 'palatalization',
  lateralization: 'lateralization',
  spoken: 'h-drop',
};

/** Id of the listening exercise that practises the old assimilation examples. */
export const ASSIMILATION_EXERCISE = 'assimilation';

/**
 * Map an old path (with optional query string) to its new location.
 * Returns null when the path is not an old one.
 */
export function redirectPath(path: string): string | null {
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const qs = query ? `?${query}` : '';
  const parts = pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  const [head, id] = parts;

  switch (head) {
    case 'trener':
      return (id ? lessonPath(id) : ROUTES.pronunciation) + qs;
    case 'pocuvanie':
      return (id ? `${ROUTES.listening}/${id}` : ROUTES.listening) + qs;
    case 'pisanie': {
      // the old category filter (?cat=) no longer exists
      params.delete('cat');
      const rest = params.toString();
      return ROUTES.writing + (rest ? `?${rest}` : '');
    }
    case 'slovicka':
      return ROUTES.vocabulary;
    case 'asimilacia':
      if (!id) return ROUTES.rules;
      if (params.get('tab') === 'quiz') return `${ROUTES.listening}/${ASSIMILATION_EXERCISE}`;
      return rulePath(OLD_RULE_IDS[id] ?? id);
    default:
      return null;
  }
}
