import type { SceneDef } from '../../lib/scenes/types.ts';
import { goAsk } from './kit.ts';

export const DORM: SceneDef = {
  id: 'dorm',
  title: 'Internát',
  intro: 'Prvý deň na internáte. Spoznávaš svoju izbu aj človeka, s ktorým budeš bývať.',
  emoji: '🛏️',
  roles: ['roommate'],
  register: 'polite',
  // the roommate's phone is with him (joke), not in the room
  picture: { layout: 'room', exclude: ['휴대폰'] },
  turns: [
    { kind: 'line', who: 'roommate', ko: '안녕하세요! 저 +는 {@} +(이에요). 룸메이트 +예요!', sk: 'Ahoj! Ja som {@}. Budeme spolu bývať!', mood: 'happy' },
    { kind: 'pic', id: 'room', who: 'roommate', type: 'pic-two', task: 'Pozri sa na obrázok a povedz dve veci, ktoré sú v izbe.' },
    { kind: 'pic', id: 'where', who: 'roommate', type: 'pic-where', task: 'Pozri sa na obrázok a odpovedz.' },
    { kind: 'pic', id: 'tv', who: 'roommate', type: 'pic-has', target: '텔레비전', task: 'Pozri sa na obrázok a odpovedz.', when: ['!pic:텔레비전'] },
    { kind: 'line', who: 'roommate', ko: '지금 뭐 해요?', sk: 'Čo teraz robíš?' },
    {
      kind: 'ask',
      id: 'now',
      who: 'roommate',
      task: 'Povedz, čo teraz robíš.',
      topics: ['present-ayo-eoyo', 'object-eul-reul'],
      answers: [
        { ko: '숙제 +를 해요.', sk: 'Robím si domácu úlohu.', intent: 'Robím si úlohu', set: 'homework', variants: ['지금 숙제 +를 해요.'] },
        { ko: '공부해요.', sk: 'Učím sa.', intent: 'Učím sa', variants: ['지금 공부해요.'] },
      ],
      wrong: [
        { ko: '숙제 +가 해요.', trap: 'particle-role-object', for: 0 },
        { ko: '숙제 +를 하요.', trap: 'verb-haeyo', for: 0 },
        { ko: '공부하요.', trap: 'verb-haeyo', for: 1 },
        { ko: '공부해요 지금.', trap: 'word-order', for: 1 },
      ],
    },
    { kind: 'line', who: 'roommate', ko: '아,_그래요? 저 +도 숙제 +를 해요.', sk: 'Aha? Aj ja si robím úlohu.', reply: true, when: ['homework'] },
    { kind: 'line', who: 'roommate', ko: '아,_그래요? 저 +도 공부해요.', sk: 'Aha? Aj ja sa učím.', reply: true, when: ['!homework'] },
    // joke: the phone right next to him
    { kind: 'line', who: 'roommate', ko: '어? 제 휴대폰 +이 어디 +에 있어요?', sk: 'Hm? Kde je môj mobil?', mood: 'confused', joke: 'phone', prop: { kind: 'thing', word: '휴대폰' } },
    {
      kind: 'ask',
      id: 'phone',
      who: 'roommate',
      task: 'Pozri sa na {@} – kde je ten mobil?',
      topics: ['position-nouns', 'location-eodi-e'],
      joke: 'phone',
      answers: [{ ko: '{@} 씨 옆 +에 있어요.', sk: 'Je vedľa teba, {@}.', variants: ['휴대폰 +이 {@} 씨 옆 +에 있어요.', '{@} 씨 옆 +에 있어요!'] }],
      wrong: [
        { ko: '{@} 씨 옆 +에서 있어요.', trap: 'location-e' },
        { ko: '{@} 씨 위 +에 있어요.', sk: 'Je na tebe, {@}.', trap: 'position-word' },
        { ko: '옆 {@} 씨 +에 있어요.', trap: 'position-order' },
      ],
    },
    { kind: 'line', who: 'roommate', ko: '아! 하하! 고마워요!', sk: 'Aha! Haha! Ďakujem!', mood: 'playful', reply: true, joke: 'phone', prop: { kind: 'thing', word: '휴대폰' } },
    { kind: 'line', who: 'roommate', ko: '매일 운동해요?', sk: 'Cvičíš každý deň?' },
    {
      kind: 'ask',
      id: 'sport',
      who: 'roommate',
      task: 'Odpovedz, či cvičíš každý deň.',
      topics: ['negation-an'],
      answers: [
        { ko: '네, 매일 운동해요.', sk: 'Áno, cvičím každý deň.', intent: 'Áno', set: 'sport' },
        { ko: '아니요, 매일 운동 안 해요.', sk: 'Nie, necvičím každý deň.', intent: 'Nie', variants: ['아니요, 운동 안 해요.'] },
      ],
      wrong: [
        { ko: '아니요, 매일 안 운동해요.', trap: 'an-hada-split', for: 1 },
        { ko: '네, 매일 운동 안 해요.', sk: 'Áno, necvičím každý deň.', trap: 'yes-no-polarity' },
        { ko: '네, 매일 운동하요.', trap: 'verb-haeyo', for: 0 },
      ],
    },
    { kind: 'line', who: 'roommate', ko: '와! 하하, 저 +는 매일 자요!', sk: 'Wau! Haha, ja každý deň spím!', mood: 'playful', reply: true, when: ['sport'] },
    { kind: 'line', who: 'roommate', ko: '저 +도 운동 안 해요. 하하!', sk: 'Ja tiež necvičím. Haha!', mood: 'playful', reply: true, when: ['!sport'] },
    { kind: 'line', who: 'roommate', ko: '오늘 도서관 +에 가요?', sk: 'Ideš dnes do knižnice?' },
    goAsk('library', 'roommate', '도서관', 'do knižnice', 'library'),
    { kind: 'line', who: 'roommate', ko: '좋아요! 저 +도 도서관 +에 가요.', sk: 'Super! Aj ja idem do knižnice.', mood: 'happy', reply: true, when: ['library'] },
    { kind: 'line', who: 'roommate', ko: '아,_그래요? 저 +는 방 +에 있어요.', sk: 'Aha? Ja zostanem v izbe.', reply: true, when: ['!library'] },
    { kind: 'line', who: 'roommate', ko: '{name} 씨, 잘 지내요?', sk: '{name}, máš sa dobre?' },
    {
      kind: 'ask',
      id: 'fine',
      who: 'roommate',
      task: 'Povedz, že sa máš dobre.',
      topics: ['present-ayo-eoyo'],
      answers: [{ ko: '네, 잘 지내요.', sk: 'Áno, mám sa dobre.' }],
      wrong: [
        { ko: '아니요, 잘 지내요.', sk: 'Nie, mám sa dobre.', trap: 'yes-no-polarity' },
        { ko: '네, 잘 안 지내요.', sk: 'Áno, nemám sa dobre.', trap: 'yes-no-polarity' },
      ],
    },
    { kind: 'line', who: 'roommate', ko: '좋아요! 만나서_반가워요!', sk: 'Super! Teší ma!', mood: 'happy', reply: true },
  ],
};
