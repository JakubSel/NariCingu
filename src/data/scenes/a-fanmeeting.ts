import type { SceneDef } from '../../lib/scenes/types.ts';
import { nameAsk, niceAsk } from './kit.ts';
import { JOBS } from './pools.ts';

export const FANMEETING: SceneDef = {
  id: 'fanmeeting',
  title: 'Fanmeeting',
  intro: 'Si na fanmeetingu a konečne stojíš pred svojou obľúbenou idolkou.',
  emoji: '🎤',
  roles: ['idol'],
  register: 'polite',
  vars: { other: JOBS },
  turns: [
    { kind: 'line', who: 'idol', ko: '안녕하세요! 이름 +이 뭐 +예요?', sk: 'Ahoj! Ako sa voláš?', mood: 'happy' },
    nameAsk('idol'),
    { kind: 'line', who: 'idol', ko: '어느 나라 사람 +이에요?', sk: 'Z ktorej krajiny si?' },
    {
      kind: 'ask',
      id: 'country',
      who: 'idol',
      task: 'Povedz, z ktorej krajiny si.',
      topics: ['introductions', 'copula-ieyo'],
      answers: [{ ko: '{country} 사람 +이에요.', sk: 'Som z krajiny {country}.', variants: ['저 +는 {country} 사람 +이에요.'] }],
      wrong: [
        { ko: '{country} +(이에요).', trap: 'nationality' },
        { ko: '{country} +에서 사람 +이에요.', trap: 'nationality', note: '에서 patrí k 왔어요: {country:ko}에서 왔어요. Národnosť je {country:ko} 사람.' },
        { ko: '{country} 사람 +예요.', trap: 'ending-copula' },
      ],
    },
    { kind: 'line', who: 'idol', ko: '{other} +(이에요)?', sk: 'Si {other}?' },
    {
      kind: 'ask',
      id: 'job',
      who: 'idol',
      task: 'Povedz, že nie, a povedz svoje povolanie.',
      topics: ['negation-anida', 'copula-ieyo'],
      answers: [
        {
          ko: '아니요, {job} +(이에요).',
          sk: 'Nie, som {job}.',
          variants: ['아니요, 저 +는 {job} +(이에요).', '아니요, {other} +(이) 아니에요. {job} +(이에요).'],
        },
      ],
      wrong: [
        { ko: '네, {job} +(이에요).', sk: 'Áno, som {job}.', trap: 'yes-no-polarity' },
        { ko: '아니요, {job} +(!이에요).', trap: 'ending-copula' },
        { ko: '아니요, {other} +(이에요).', sk: 'Nie, som {other}.', trap: 'yes-no-polarity' },
      ],
    },
    // joke: the compliment (answered modestly in Korea)
    { kind: 'line', who: 'idol', ko: '와! 한국어 정말 잘해요!', sk: 'Wau! Po kórejsky hovoríš naozaj dobre!', mood: 'happy', joke: 'compliment' },
    {
      kind: 'ask',
      id: 'compliment',
      who: 'idol',
      task: 'Odpovedz na pochvalu.',
      topics: ['negation-anida'],
      joke: 'compliment',
      answers: [
        { ko: '아니에요~', sk: 'Ale kdeže.', intent: 'Skromne, po kórejsky', note: 'Kórejci na pochvalu zvyčajne odpovedajú skromne: 아니에요~ („ale kdeže“).' },
        {
          ko: '네, 잘해요!',
          sk: 'Áno, hovorím dobre!',
          intent: 'Sebavedomo',
          set: 'proud',
          note: 'Aj to je správne – ale Kórejci na pochvalu zvyčajne odpovedajú skromne: 아니에요~ („ale kdeže“).',
        },
      ],
      wrong: [
        { ko: '아니예요~', trap: 'negation-form', for: 0 },
        { ko: '네, 아니에요~', sk: 'Áno, ale kdeže.', trap: 'yes-no-polarity', for: 0 },
        { ko: '아니요, 잘해요!', sk: 'Nie, hovorím dobre!', trap: 'yes-no-polarity', for: 1 },
      ],
    },
    { kind: 'line', who: 'idol', ko: '하하! 정말 잘해요!', sk: 'Haha! Naozaj hovoríš dobre!', mood: 'playful', reply: true, joke: 'compliment', when: ['!proud'] },
    { kind: 'line', who: 'idol', ko: '하하! 네, 정말 잘해요!', sk: 'Haha! Áno, naozaj dobre!', mood: 'playful', reply: true, joke: 'compliment', when: ['proud'] },
    { kind: 'line', who: 'idol', ko: '어디 +에 살아요?', sk: 'Kde bývaš?' },
    {
      kind: 'ask',
      id: 'city',
      who: 'idol',
      task: 'Povedz, kde bývaš.',
      topics: ['introductions'],
      answers: [
        {
          ko: '{city} +에 살아요.',
          sk: 'Bývam v meste {city}.',
          variants: ['저 +는 {city} +에 살아요.'],
          noted: [{ ko: '{city} +에서 살아요.', note: 'Aj 에서 살아요 sa hovorí, ale v kurze sa učíme vzor …에 살아요.' }],
        },
      ],
      wrong: [
        { ko: '{city} +에서 왔어요.', sk: 'Som z mesta {city}.', trap: 'from-vs-live' },
        { ko: '{city} +에 있어요.', sk: 'Som (práve) v meste {city}.', trap: 'from-vs-live', note: '있어요 = niekde teraz je. Bývať = 살아요: {city:ko}에 살아요.' },
      ],
    },
    { kind: 'line', who: 'idol', ko: '와! 이게 뭐 +예요?', sk: 'Wau! Čo je to?', mood: 'happy', prop: { kind: 'emoji', text: '💐', label: 'kytica kvetov' } },
    {
      kind: 'ask',
      id: 'gift',
      who: 'idol',
      task: 'Povedz, že sú to kvety.',
      topics: ['copula-ieyo'],
      answers: [{ ko: '꽃 +이에요.', sk: 'To sú kvety.' }],
      wrong: [
        { ko: '꽃 +예요.', trap: 'ending-copula' },
        { ko: '꽃 +이 있어요.', sk: 'Mám kvety.', trap: 'copula-vs-itda' },
        { ko: '꽃 +을 있어요.', sk: 'Mám kvety.', trap: 'slovak-accusative-with-iss' },
      ],
    },
    { kind: 'line', who: 'idol', ko: '정말 고마워요! 오늘 어디 +에 가요?', sk: 'Naozaj ďakujem! Kam dnes ideš?', mood: 'happy', reply: true },
    {
      kind: 'ask',
      id: 'go',
      who: 'idol',
      task: 'Povedz, kam dnes ideš.',
      topics: ['destination-e-gayo'],
      answers: [
        { ko: '시내 +에 가요.', sk: 'Idem do mesta.', intent: 'Do mesta', set: 'town', variants: ['오늘 시내 +에 가요.'] },
        { ko: '집 +에 가요.', sk: 'Idem domov.', intent: 'Domov', variants: ['오늘 집 +에 가요.'] },
      ],
      wrong: [
        { ko: '시내 +에서 가요.', trap: 'e-vs-eseo', for: 0 },
        { ko: '집 +에서 가요.', trap: 'e-vs-eseo', for: 1 },
        { ko: '시내 +에 가아요.', trap: 'verb-missing-contraction', for: 0 },
        { ko: '집 +에 가아요.', trap: 'verb-missing-contraction', for: 1 },
      ],
    },
    { kind: 'line', who: 'idol', ko: '아,_그래요? 시내 +에 가요? 좋아요! 만나서_반가워요!', sk: 'Aha, do mesta? Super! Teší ma!', reply: true, when: ['town'] },
    { kind: 'line', who: 'idol', ko: '아,_그래요? 집 +에 가요? 좋아요! 만나서_반가워요!', sk: 'Aha, domov? Super! Teší ma!', reply: true, when: ['!town'] },
    niceAsk('idol'),
    { kind: 'line', who: 'idol', ko: '오늘 고마워요!', sk: 'Ďakujem za dnešok!', mood: 'happy' },
    {
      kind: 'ask',
      id: 'bye',
      who: 'idol',
      task: 'Odchádzaš ty, {@} zostáva. Rozlúč sa.',
      topics: ['introductions'],
      answers: [{ ko: '안녕히_계세요.', sk: 'Dovidenia (zostaň v pokoji).' }],
      wrong: [
        { ko: '안녕히_가세요.', sk: 'Dovidenia (choď v pokoji).', trap: 'goodbye-stay-go' },
        { ko: '안녕하세요.', sk: 'Ahoj.', trap: 'goodbye-stay-go', note: '안녕하세요 je pozdrav na začiatku stretnutia.' },
      ],
    },
    { kind: 'line', who: 'idol', ko: '안녕히_가세요!', sk: 'Dovidenia!', mood: 'happy', reply: true },
    // the last line: a fan cheer or a polite thank-you – both are right
    {
      kind: 'ask',
      id: 'cheer',
      who: 'idol',
      task: 'Zavolaj na {@} ešte niečo na rozlúčku.',
      topics: ['introductions'],
      answers: [
        { ko: '사랑해요!', sk: 'Ľúbime ťa!', intent: 'Ako nadšený fanúšik', set: 'fan' },
        { ko: '감사합니다!', sk: 'Ďakujem!', intent: 'Poďakuj sa', variants: ['고마워요!'] },
      ],
      wrong: [
        { ko: '사랑하요!', trap: 'verb-haeyo', for: 0, note: '사랑하다: 하 + 여요 → 해요, teda 사랑해요.' },
        { ko: '안녕하세요!', sk: 'Ahoj!', trap: 'goodbye-stay-go', note: '안녕하세요 je pozdrav na začiatku stretnutia.' },
      ],
    },
    { kind: 'line', who: 'idol', ko: '하하! 고마워요!', sk: 'Haha! Ďakujem!', mood: 'happy', reply: true, when: ['fan'] },
    { kind: 'line', who: 'idol', ko: '저 +도 감사합니다!', sk: 'Aj ja ďakujem!', mood: 'happy', reply: true, when: ['!fan'] },
  ],
};
