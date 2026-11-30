// Names used in exercise sentences (setting "Mená v cvičeniach").
// TWICE members carry true facts: sentences about nationality or profession may only state facts
// (positive sentences true, negative sentences also true). Textbook names are fictional – any fact goes.

export type NameSet = 'textbook' | 'twice';

export interface Person {
  name: string;
  /** Name in Slovak sentences. */
  sk: string;
  /** Grammatical gender in Slovak translations. */
  female: boolean;
  /** Country (course word) whose 사람 the person is, when it is a real fact. */
  nationality?: string;
  /** Profession (course word), when it is a real fact. */
  job?: string;
}

export const NAME_SETS: Record<NameSet, Person[]> = {
  textbook: [
    // Korean
    { name: '미나', sk: 'Mina', female: true },
    { name: '민수', sk: 'Minsu', female: false },
    { name: '지연', sk: 'Džijon', female: true },
    { name: '정우', sk: 'Džongu', female: false },
    { name: '유진', sk: 'Judžin', female: true },
    { name: '수진', sk: 'Sudžin', female: true },
    { name: '준호', sk: 'Džunho', female: false },
    // English-origin
    { name: '스티븐', sk: 'Steven', female: false },
    { name: '마이클', sk: 'Michael', female: false },
    { name: '켈리', sk: 'Kelly', female: true },
    { name: '앤디', sk: 'Andy', female: false },
    { name: '수잔', sk: 'Susan', female: true },
  ],
  twice: [
    { name: '나연', sk: 'Nayeon', female: true, nationality: '한국', job: '가수' },
    { name: '정연', sk: 'Jeongyeon', female: true, nationality: '한국', job: '가수' },
    { name: '모모', sk: 'Momo', female: true, nationality: '일본', job: '가수' },
    { name: '사나', sk: 'Sana', female: true, nationality: '일본', job: '가수' },
    { name: '지효', sk: 'Jihyo', female: true, nationality: '한국', job: '가수' },
    { name: '미나', sk: 'Mina', female: true, nationality: '일본', job: '가수' },
    { name: '다현', sk: 'Dahyun', female: true, nationality: '한국', job: '가수' },
    { name: '채영', sk: 'Chaeyoung', female: true, nationality: '한국', job: '가수' },
    { name: '쯔위', sk: 'Tzuyu', female: true, nationality: '대만', job: '가수' },
  ],
};

/** May the sentence "person is (not) <country> 사람" be used? */
export function nationalityClaimOk(p: Person, country: string, positive: boolean): boolean {
  if (!p.nationality) return true;
  return positive ? p.nationality === country : p.nationality !== country;
}

/** May the sentence "person is (not) a <job>" be used? */
export function jobClaimOk(p: Person, job: string, positive: boolean): boolean {
  if (!p.job) return true;
  return positive ? p.job === job : p.job !== job;
}
