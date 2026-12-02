// Chapters of the Gramatika tab: topic pages grouped by subject instead of by lesson.
// To add a particle: write its topic (chapter: 'castice'), add its id to `pages` and drop it from `reserved`.

export interface Chapter {
  /** Stable id, also the URL (/gramatika/<id>). */
  id: string;
  title: string;
  subtitle: string;
  /** Topic ids in reading order. */
  pages: string[];
  /** Topics that live elsewhere in Gramatika and are only linked. */
  links: { particle: string; topicId: string }[];
  /** Particles whose pages are not written yet. */
  reserved: string[];
}

export const PARTICLES_CHAPTER: Chapter = {
  id: 'castice',
  title: 'Častice',
  subtitle: 'Malé koncovky, ktoré povedia, kto čo robí: 은/는, 이/가 a 을/를.',
  pages: ['particles-intro', 'object-eul-reul', 'topic-eun-neun', 'subject-i-ga', 'topic-or-subject', 'particle-contractions'],
  links: [
    { particle: '에', topicId: 'location-eodi-e' },
    { particle: '에서 왔어요, 에 살아요', topicId: 'introductions' },
    { particle: '하고, 와 / 과', topicId: 'hago-wa-gwa' },
  ],
  reserved: ['에서', '도', '의', '부터', '까지', '만', '들', '에게 / 한테', '(으)로'],
};

export const CHAPTERS: Chapter[] = [PARTICLES_CHAPTER];
export const chapterById = (id: string | undefined) => CHAPTERS.find((c) => c.id === id);
