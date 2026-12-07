import type { SceneDef } from '../../lib/scenes/types.ts';
import { goAsk } from './kit.ts';
import { DRINKS } from './pools.ts';

export const CAFE_SCENE: SceneDef = {
  id: 'cafe',
  title: 'Kaviareň',
  intro: 'Prichádzaš do kaviarne. Najprv si objednáš, potom za tebou príde kamarátka.',
  emoji: '☕',
  roles: ['barista', 'friend'],
  register: 'polite',
  picture: { layout: 'cafe' },
  vars: { d1: DRINKS, d2: DRINKS },
  turns: [
    { kind: 'line', who: 'barista', ko: '어서_오세요! 뭐_드릴까요?', sk: 'Vitajte! Čo si dáte?', mood: 'happy' },
    {
      kind: 'ask',
      id: 'order',
      who: 'barista',
      task: 'Objednaj si {d1:a} a {d2:a}.',
      topics: ['juseyo', 'hago-wa-gwa'],
      answers: [
        {
          ko: '{d1} +하고 {d2} 주세요.',
          sk: '{d1:a} a {d2:a}, prosím.',
          variants: ['{d1} +하고 {d2} 좀 주세요.', '{d1} +(과) {d2} 주세요.', '{d1} +(과) {d2} 좀 주세요.'],
        },
      ],
      wrong: [
        { ko: '{d1} +(!과) {d2} 주세요.', trap: 'ending-and' },
        { ko: '{d1} +하고 {d2} +(이) 주세요.', trap: 'juseyo-particle' },
        { ko: '주세요 {d1} +하고 {d2}.', trap: 'word-order' },
        { ko: '{d1} +하고 {d2} 주세요 좀.', trap: 'jom-order' },
      ],
    },
    // TWICE role-play: the member is a singer, today she plays a barista
    { kind: 'line', who: 'barista', ko: '저 +는 {@.job} +(이에요). 오늘 +은 바리스타 +예요!', sk: 'Som speváčka. Dnes som baristka!', mood: 'playful', reply: true, when: ['twice'] },
    // joke: the wrong order
    { kind: 'line', who: 'barista', ko: '여기_있어요. 차 +예요!', sk: 'Nech sa páči. Čaj!', mood: 'playful', reply: true, joke: 'order', prop: { kind: 'emoji', text: '🍵', label: 'čaj' } },
    {
      kind: 'ask',
      id: 'order-fix',
      who: 'barista',
      task: 'Čaj si si neobjednal(a). Oprav to.',
      topics: ['juseyo', 'negation-anida'],
      joke: 'order',
      answers: [{ ko: '아니요, {d1} 주세요.', sk: 'Nie, {d1:a}, prosím.', variants: ['아니요, {d1} +하고 {d2} 주세요.', '아니요, {d1} 좀 주세요.'] }],
      wrong: [
        { ko: '네, {d1} 주세요.', sk: 'Áno, {d1:a}, prosím.', trap: 'yes-no-polarity' },
        { ko: '아니요, {d1} +(이) 주세요.', trap: 'juseyo-particle' },
        { ko: '아니요, {d1} +(!이) 주세요.', trap: 'juseyo-particle' },
      ],
    },
    { kind: 'line', who: 'barista', ko: '하하, 농담이에요! 여기_있어요.', sk: 'Haha, žartujem! Nech sa páči.', mood: 'playful', reply: true, joke: 'order' },
    { kind: 'line', who: 'barista', ko: '여기_있어요.', sk: 'Nech sa páči.', mood: 'happy', reply: true, when: ['!joke:order'] },
    {
      kind: 'ask',
      id: 'thanks',
      who: 'barista',
      task: 'Poďakuj sa.',
      topics: ['introductions'],
      answers: [{ ko: '감사합니다.', sk: 'Ďakujem.', variants: ['고마워요.'] }],
      wrong: [
        { ko: '안녕하세요.', sk: 'Dobrý deň.', note: '안녕하세요 je pozdrav. Za kávu sa poďakuješ: 감사합니다.' },
        { ko: '안녕히_계세요.', sk: 'Dovidenia (zostaňte v pokoji).', trap: 'goodbye-stay-go', note: 'Ešte neodchádzaš – najprv sa poďakuj: 감사합니다.' },
      ],
    },
    { kind: 'line', who: 'friend', ko: '{name} 씨! 안녕하세요! 지금 뭐 해요?', sk: '{name}! Ahoj! Čo teraz robíš?', mood: 'happy' },
    {
      kind: 'ask',
      id: 'drink',
      who: 'friend',
      task: 'Povedz, že piješ {d1:a}.',
      topics: ['object-eul-reul', 'present-ayo-eoyo'],
      answers: [{ ko: '{d1} +(을) 마셔요.', sk: 'Pijem {d1:a}.', variants: ['저 +는 {d1} +(을) 마셔요.', '지금 {d1} +(을) 마셔요.'] }],
      wrong: [
        { ko: '{d1} +(이) 마셔요.', trap: 'particle-role-object' },
        { ko: '{d1} +(을) 마시요.', trap: 'ayo-eoyo', note: '마시다: 마시 + 어요 → 마셔요.' },
        { ko: '{d1} +(!을) 마셔요.', trap: 'ending-object' },
      ],
    },
    { kind: 'line', who: 'friend', ko: '{d1} +(을) 매일 마셔요?', sk: 'Piješ {d1:a} každý deň?' },
    {
      kind: 'ask',
      id: 'daily',
      who: 'friend',
      task: 'Odpovedz, či piješ {d1:a} každý deň.',
      topics: ['negation-an', 'present-ayo-eoyo'],
      answers: [
        { ko: '네, 매일 마셔요.', sk: 'Áno, pijem každý deň.', intent: 'Áno', set: 'daily', variants: ['네, {d1} +(을) 매일 마셔요.'] },
        { ko: '아니요, 매일 안 마셔요.', sk: 'Nie, nepijem každý deň.', intent: 'Nie', variants: ['아니요, 안 마셔요.'] },
      ],
      wrong: [
        { ko: '네, 매일 안 마셔요.', sk: 'Áno, nepijem každý deň.', trap: 'yes-no-polarity' },
        { ko: '아니요, 안 매일 마셔요.', trap: 'an-position', for: 1 },
        { ko: '아니요, 매일 마셔요 안.', trap: 'an-position', for: 1 },
        { ko: '네, 매일 마시요.', trap: 'ayo-eoyo', for: 0 },
      ],
    },
    { kind: 'line', who: 'friend', ko: '와! 저 +도 매일 마셔요!', sk: 'Wau! Ja tiež pijem každý deň!', mood: 'happy', reply: true, when: ['daily'] },
    { kind: 'line', who: 'friend', ko: '아,_그래요? 저 +는 매일 마셔요!', sk: 'Aha, naozaj? Ja pijem každý deň!', reply: true, when: ['!daily'] },
    { kind: 'pic', id: 'toilet', who: 'friend', type: 'pic-has', target: '화장실', task: 'Pozri sa na obrázok kaviarne a odpovedz.' },
    { kind: 'pic', id: 'toilet-where', who: 'friend', type: 'pic-where', target: '화장실', task: 'Povedz, kde je toaleta.', when: ['pic:화장실'] },
    { kind: 'line', who: 'friend', ko: '아… 화장실 +이 없어요.', sk: 'Ach… Toaleta tu nie je.', mood: 'sad', reply: true, when: ['!pic:화장실'] },
    { kind: 'line', who: 'friend', ko: '오늘 시내 +에 가요?', sk: 'Ideš dnes do mesta?' },
    goAsk('town', 'friend', '시내', 'do mesta', 'town'),
    { kind: 'line', who: 'friend', ko: '좋아요! 같이 가요!', sk: 'Super! Poďme spolu!', mood: 'happy', reply: true, when: ['town'] },
    { kind: 'line', who: 'friend', ko: '그럼 내일 만나요!', sk: 'Tak sa uvidíme zajtra!', mood: 'happy', reply: true, when: ['!town'] },
  ],
};
