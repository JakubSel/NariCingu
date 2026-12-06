// Slovak word forms the exercise generators need for natural translations
// (gender of professions and nationalities, "z …" / "v …" forms, 3rd-person verb forms).

/** Profession → [masculine, feminine]. Empty string = not used for that gender. */
export const JOB_SK: Record<string, [string, string]> = {
  선생님: ['učiteľ', 'učiteľka'],
  학생: ['študent', 'študentka'],
  의사: ['lekár', 'lekárka'],
  요리사: ['kuchár', 'kuchárka'],
  가수: ['spevák', 'speváčka'],
  회사원: ['zamestnanec firmy', 'zamestnankyňa firmy'],
  기자: ['novinár', 'novinárka'],
  군인: ['vojak', 'vojačka'],
  주부: ['', 'žena v domácnosti'],
  배우: ['herec', 'herečka'],
  은행원: ['bankár', 'bankárka'],
};

/** Country → [man, woman, "from …"]. */
export const COUNTRY_SK: Record<string, [string, string, string]> = {
  중국: ['Číňan', 'Číňanka', 'z Číny'],
  일본: ['Japonec', 'Japonka', 'z Japonska'],
  프랑스: ['Francúz', 'Francúzka', 'z Francúzska'],
  호주: ['Austrálčan', 'Austrálčanka', 'z Austrálie'],
  미국: ['Američan', 'Američanka', 'z USA'],
  한국: ['Kórejec', 'Kórejka', 'z Kórey'],
  독일: ['Nemec', 'Nemka', 'z Nemecka'],
  영국: ['Angličan', 'Angličanka', 'z Anglicka'],
  캐나다: ['Kanaďan', 'Kanaďanka', 'z Kanady'],
  인도: ['Ind', 'Indka', 'z Indie'],
  태국: ['Thajčan', 'Thajčanka', 'z Thajska'],
  러시아: ['Rus', 'Ruska', 'z Ruska'],
  베트남: ['Vietnamec', 'Vietnamka', 'z Vietnamu'],
  몽골: ['Mongol', 'Mongolka', 'z Mongolska'],
  대만: ['Taiwanec', 'Taiwanka', 'z Taiwanu'],
  슬로바키아: ['Slovák', 'Slovenka', 'zo Slovenska'],
};

/** Places and containers → "where" form (v knižnici, na letisku …). */
export const LOCATIVE_SK: Record<string, string> = {
  도서관: 'v knižnici',
  백화점: 'v obchodnom dome',
  시장: 'na trhu',
  커피숍: 'v kaviarni',
  극장: 'v divadle',
  식당: 'v reštaurácii',
  회사: 'vo firme',
  노래방: 'v karaoke',
  '스포츠 센터': 'v športovom centre',
  공항: 'na letisku',
  우체국: 'na pošte',
  은행: 'v banke',
  가게: 'v obchode',
  대사관: 'na veľvyslanectve',
  집: 'doma',
  약국: 'v lekárni',
  미용실: 'v kaderníctve',
  찻집: 'v čajovni',
  시내: 'v centre',
  기숙사: 'na internáte',
  서점: 'v kníhkupectve',
  빵집: 'v pekárni',
  공원: 'v parku',
  병원: 'v nemocnici',
  학교: 'v škole',
  교실: 'v triede',
  화장실: 'na toalete',
  방: 'v izbe',
  가방: 'v taške',
  지갑: 'v peňaženke',
  냉장고: 'v chladničke',
  서울: 'v Soule',
  브라티슬라바: 'v Bratislave',
};

/** Course verbs (dictionary form as in the vocabulary) → Slovak 3rd person singular, put right after the subject (clitics si / sa first). */
export const VERB_SK: Record<string, string> = {
  자다: 'spí',
  일하다: 'pracuje',
  '옷을 사다': 'si kupuje oblečenie',
  '영화를 보다': 'pozerá film',
  // not "je": "Mina je." reads as "Mina is."
  '밥을 먹다': 'jedáva',
  '책을 읽다': 'číta knihu',
  공부하다: 'študuje',
  운동하다: 'cvičí',
  '친구를 만나다': 'sa stretáva s kamarátom',
  '태권도를 배우다': 'sa učí taekwondo',
  '커피를 마시다': 'pije kávu',
  '숙제를 하다': 'robí domácu úlohu',
  쉬다: 'oddychuje',
  아르바이트하다: 'má brigádu',
  요리하다: 'varí',
  가르치다: 'učí',
  쇼핑하다: 'nakupuje',
  구경하다: 'si prezerá okolie',
};

/** Places as a destination (kam?), for N에 가요. */
export const DIRECTIVE_SK: Record<string, string> = {
  도서관: 'do knižnice',
  백화점: 'do obchodného domu',
  시장: 'na trh',
  커피숍: 'do kaviarne',
  극장: 'do divadla',
  식당: 'do reštaurácie',
  회사: 'do práce',
  노래방: 'na karaoke',
  '스포츠 센터': 'do športového centra',
  공항: 'na letisko',
  우체국: 'na poštu',
  은행: 'do banky',
  가게: 'do obchodu',
  대사관: 'na veľvyslanectvo',
  집: 'domov',
  약국: 'do lekárne',
  병원: 'do nemocnice',
  미용실: 'do kaderníctva',
  교실: 'do triedy',
  찻집: 'do čajovne',
  시내: 'do centra',
  기숙사: 'na internát',
  서점: 'do kníhkupectva',
  빵집: 'do pekárne',
  화장실: 'na toaletu',
};

/** What one typically does at a place (course verb phrases of VERB_SK), for N에서 + action. */
export const ACTIVITIES_AT: Record<string, string[]> = {
  도서관: ['책을 읽다', '공부하다'],
  식당: ['밥을 먹다'],
  커피숍: ['커피를 마시다', '친구를 만나다'],
  찻집: ['친구를 만나다'],
  극장: ['영화를 보다'],
  '스포츠 센터': ['운동하다', '태권도를 배우다'],
  회사: ['일하다'],
  백화점: ['옷을 사다', '쇼핑하다'],
  시장: ['쇼핑하다'],
  시내: ['구경하다', '쇼핑하다'],
  집: ['자다', '쉬다', '요리하다', '숙제를 하다'],
  기숙사: ['쉬다', '숙제를 하다'],
  교실: ['공부하다'],
};

/** Position words (lesson 8) and how Slovak says "<position> <noun>". */
export const POSITIONS = ['위', '아래', '밑', '앞', '뒤', '옆'] as const;
export type Position = (typeof POSITIONS)[number];
export const POSITION_MEANING: Record<Position, string> = { 위: 'na, nad', 아래: 'pod', 밑: 'pod', 앞: 'pred', 뒤: 'za', 옆: 'vedľa' };

/** Nouns usable with position words: locative, instrumental and genitive in Slovak; buildings have no 위 / 아래 / 밑. */
export const POSITION_NOUNS: Record<string, { loc: string; ins: string; gen: string; building?: true }> = {
  책상: { loc: 'stole', ins: 'stolom', gen: 'stola' },
  의자: { loc: 'stoličke', ins: 'stoličkou', gen: 'stoličky' },
  침대: { loc: 'posteli', ins: 'posteľou', gen: 'postele' },
  냉장고: { loc: 'chladničke', ins: 'chladničkou', gen: 'chladničky' },
  텔레비전: { loc: 'televízore', ins: 'televízorom', gen: 'televízora' },
  은행: { loc: 'banke', ins: 'bankou', gen: 'banky', building: true },
  우체국: { loc: 'pošte', ins: 'poštou', gen: 'pošty', building: true },
  도서관: { loc: 'knižnici', ins: 'knižnicou', gen: 'knižnice', building: true },
  약국: { loc: 'lekárni', ins: 'lekárňou', gen: 'lekárne', building: true },
  빵집: { loc: 'pekárni', ins: 'pekárňou', gen: 'pekárne', building: true },
};

export function positionSk(pos: Position, noun: string): string {
  const n = POSITION_NOUNS[noun];
  if (pos === '위') return `na ${n.loc}`;
  if (pos === '옆') return `vedľa ${n.gen}`;
  return `${{ 아래: 'pod', 밑: 'pod', 앞: 'pred', 뒤: 'za' }[pos]} ${n.ins}`;
}

/** Slovak plural-only nouns (verb agreement: "sú"). */
export const PLURAL_SK = new Set(['okuliare', 'hodiny', 'noviny', 'peniaze', 'nožnice', 'elegantné topánky']);

/** Drinks are 마시다, other food 먹다. */
export const DRINKS = new Set(['커피', '콜라', '주스', '물', '우유']);

/** Nominative of a noun meaning: the first alternative without notes ("pero (guľôčkové)" → "pero"). */
export function skNoun(meaning: string): string {
  return meaning.split(/[,;]/)[0].replace(/\(.*?\)/g, '').trim();
}

/** Accusative (feminine -a → -u, adjectives -á → -ú; others unchanged) – enough for the course nouns. */
export function skAccusative(nominative: string): string {
  return nominative
    .split(' ')
    .map((word) => (word.length < 3 ? word : word.replace(/á$/, 'ú').replace(/a$/, 'u')))
    .join(' ');
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
