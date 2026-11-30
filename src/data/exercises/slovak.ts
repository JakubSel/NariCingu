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

/** Course verbs (dictionary form as in the vocabulary) → Slovak 3rd person singular. */
export const VERB_SK: Record<string, string> = {
  자다: 'spí',
  일하다: 'pracuje',
  '옷을 사다': 'kupuje si oblečenie',
  '영화를 보다': 'pozerá film',
  // not "je": "Mina je." reads as "Mina is."
  '밥을 먹다': 'jedáva',
  '책을 읽다': 'číta knihu',
  공부하다: 'študuje',
  운동하다: 'cvičí',
  '친구를 만나다': 'stretáva sa s kamarátom',
  '태권도를 배우다': 'učí sa taekwondo',
  '커피를 마시다': 'pije kávu',
  '숙제를 하다': 'robí domácu úlohu',
  쉬다: 'oddychuje',
  아르바이트하다: 'má brigádu',
  요리하다: 'varí',
  가르치다: 'učí',
};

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
