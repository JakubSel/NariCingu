// Semantic tags and pictures for words used by the exercise generators.
// Keys are Korean words from the course vocabulary (src/data/vocabulary.json) or the extra words
// (src/data/extra-words.json). A test checks that every key exists in one of them.

export type WordTag =
  | 'job' // profession – "X is a …"
  | 'country' // nationality = country + 사람
  | 'thing' // portable object a person can have
  | 'furniture' // object that stands in a room
  | 'food' // food and drinks (주세요, fridge)
  | 'wallet' // fits in a wallet
  | 'place' // place where a person can be
  | 'room' // room / building that contains furniture and things
  | 'city'
  | 'person' // family member, roommate, friend (word groups in the exercise setup only)
  | 'verb'; // added automatically for course words of type "verb"

const tag = (t: WordTag, words: string[]) => words.map((w) => [w, t] as const);

const TAGGED = [
  ...tag('job', ['선생님', '학생', '의사', '요리사', '가수', '회사원', '기자', '군인', '주부', '배우', '은행원']),
  ...tag('country', ['중국', '일본', '프랑스', '호주', '미국', '한국', '독일', '영국', '캐나다', '인도', '태국', '러시아', '베트남', '몽골', '대만', '슬로바키아']),
  ...tag('thing', [
    '우산', '안경', '시계', '휴대폰', '핸드폰', '카메라', '모자', '지도', '볼펜', '공책', '지우개', '사전', '신문', '동전', '명함',
    '전자 사전', '가위', '구두', '지갑', '잡지', '교통카드', '휴지', '자', '돈', '사진', '꽃', '컵', '가방', '책', '연필',
  ]),
  ...tag('furniture', ['의자', '창문', '텔레비전', '침대', '냉장고', '에어컨', '옷장', '컴퓨터', '복사기', '책상']),
  ...tag('food', ['커피', '콜라', '주스', '물', '우유', '사과', '딸기', '오렌지', '바나나', '피자', '고기']),
  ...tag('wallet', ['돈', '동전', '교통카드', '명함', '사진']),
  ...tag('place', [
    '도서관', '백화점', '시장', '커피숍', '극장', '식당', '회사', '노래방', '스포츠 센터', '공항', '우체국', '은행', '가게', '대사관',
    '집', '공원', '병원', '학교', '교실', '약국', '미용실', '찻집', '시내', '기숙사', '서점', '빵집', '화장실',
  ]),
  ...tag('room', ['방', '집', '교실']),
  ...tag('city', ['서울', '브라티슬라바']),
  ...tag('person', ['어머니', '아버지', '룸메이트', '친구']),
];

export const WORD_TAGS: Record<string, WordTag[]> = {};
for (const [w, t] of TAGGED) (WORD_TAGS[w] ??= []).push(t);

/** Words with the same meaning: both are correct answers when building a word (Skladaj zo slabík). */
export const SYNONYMS: string[][] = [['휴대폰', '핸드폰']];

/** Containers for "N에 N이/가 있어요" and the tags of what can be inside. */
export const CONTAINERS: Record<string, WordTag[]> = {
  방: ['furniture', 'thing'],
  집: ['furniture', 'thing'],
  교실: ['furniture', 'thing'],
  가방: ['thing'],
  지갑: ['wallet'],
  냉장고: ['food'],
};

/** OpenMoji code points (src/assets/openmoji/<code>.svg) for words that can be drawn. */
export const PICTURES: Record<string, string> = {
  우산: '2602',
  안경: '1F453',
  시계: '231A',
  휴대폰: '1F4F1',
  핸드폰: '1F4F1',
  카메라: '1F4F7',
  모자: '1F9E2',
  지도: '1F5FA',
  볼펜: '1F58A',
  공책: '1F4D3',
  가위: '2702',
  지갑: '1F45B',
  꽃: '1F337',
  사진: '1F5BC',
  신문: '1F4F0',
  구두: '1F45E',
  가방: '1F392',
  책: '1F4D5',
  동전: '1FA99',
  자: '1F4CF',
  휴지: '1F9FB',
  돈: '1F4B5',
  컴퓨터: '1F4BB',
  연필: '270F',
  창문: '1FA9F',
  복사기: '1F5A8',
  약국: '1F48A',
  빵집: '1F35E',
  미용실: '1F488',
  서점: '1F4DA',
  사전: '1F4D5',
  의자: '1FA91',
  침대: '1F6CF',
  텔레비전: '1F4FA',
  커피: '2615',
  우유: '1F95B',
  사과: '1F34E',
  딸기: '1F353',
  바나나: '1F34C',
  오렌지: '1F34A',
  피자: '1F355',
  콜라: '1F964',
  물: '1F4A7',
  고기: '1F969',
  주스: '1F9C3',
  도서관: '1F4DA',
  은행: '1F3E6',
  우체국: '1F3E4',
  공항: '2708',
  병원: '1F3E5',
  학교: '1F3EB',
  가게: '1F3EA',
  백화점: '1F3EC',
  커피숍: '2615',
  식당: '1F37D',
  극장: '1F3AD',
  노래방: '1F3A4',
  공원: '1F3DE',
  화장실: '1F6BB',
  집: '1F3E0',
  회사: '1F3E2',
  시장: '1F6D2',
  '스포츠 센터': '1F3CB',
  대사관: '1F3DB',
};

/** Standing person – speaker / listener in the distance scenes. */
export const PERSON_PICTURE = '1F9CD';
