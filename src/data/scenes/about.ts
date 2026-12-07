// Choices of the „O mne“ form and the Slovak forms needed to translate lines with personal data.

/** Countries of the course (plus Slovensko): Slovak nominative and genitive ("zo Slovenska"). */
export const COUNTRY_SK: Record<string, { n: string; g: string }> = {
  슬로바키아: { n: 'Slovensko', g: 'Slovenska' },
  한국: { n: 'Južná Kórea', g: 'Južnej Kórey' },
  일본: { n: 'Japonsko', g: 'Japonska' },
  중국: { n: 'Čína', g: 'Číny' },
  미국: { n: 'USA', g: 'USA' },
  영국: { n: 'Veľká Británia', g: 'Veľkej Británie' },
  독일: { n: 'Nemecko', g: 'Nemecka' },
  프랑스: { n: 'Francúzsko', g: 'Francúzska' },
  호주: { n: 'Austrália', g: 'Austrálie' },
  캐나다: { n: 'Kanada', g: 'Kanady' },
  인도: { n: 'India', g: 'Indie' },
  태국: { n: 'Thajsko', g: 'Thajska' },
  러시아: { n: 'Rusko', g: 'Ruska' },
  베트남: { n: 'Vietnam', g: 'Vietnamu' },
  몽골: { n: 'Mongolsko', g: 'Mongolska' },
  // true nationality of a TWICE member (not offered in the form)
  대만: { n: 'Taiwan', g: 'Taiwanu' },
};

/** Countries offered in „O mne“ (course words plus Slovensko). */
export const ABOUT_COUNTRIES = Object.keys(COUNTRY_SK).filter((c) => c !== '대만');

/** Jobs offered in „O mne“ (course words). */
export const ABOUT_JOBS = ['학생', '선생님', '의사', '요리사', '가수', '회사원', '기자', '군인', '주부', '배우', '은행원'];

/** Cities of the short glossed list (extra words); any other city can be typed in Hangul. */
export const ABOUT_CITIES = ['브라티슬라바', '코시체', '프라하', '비엔나', '서울', '부산'];

/** A typed name or city: Hangul syllables, optionally several words. */
export const isHangulText = (s: string) => /^[가-힣]+( [가-힣]+)*$/.test(s.trim());
