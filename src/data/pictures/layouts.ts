// The four pictures of "Čo je na obrázku" (izba, trieda, ulica, kaviareň) as data.
// Coordinates are in the picture's own units (viewBox). How to add a layout: see README, "Pictures".
//
// Rules that keep answers unambiguous (checked by tests):
// - a (reference, position) pair has at most one slot; reference words are unique among non-decor objects,
// - 옆 slots lie on a side with no other object nearby, 뒤 slots are partly hidden by their object,
// - an item word is placed at most once and never equals an object word of the same picture.

import type { Layout } from '../../lib/pictures/types.ts';

const ROOM_ITEMS = ['휴대폰', '시계', '안경', '지갑', '모자', '우산', '컵', '사진'];

export const ROOM: Layout = {
  id: 'room',
  place: '방',
  width: 540,
  height: 300,
  objects: [
    { id: 'tv', word: '텔레비전', shape: 'tv', box: { x: 22, y: 34, w: 90, h: 60 }, optional: true, labelAt: { x: 67, y: 20 } },
    { id: 'window', word: '창문', shape: 'window', box: { x: 214, y: 26, w: 112, h: 84 }, labelAt: { x: 356, y: 50 } },
    { id: 'desk', word: '책상', shape: 'desk', box: { x: 12, y: 150, w: 108, h: 80 }, labelAt: { x: 36, y: 266 } },
    { id: 'chair', word: '의자', shape: 'chair', box: { x: 128, y: 112, w: 44, h: 118 }, labelAt: { x: 150, y: 266 } },
    { id: 'bed', word: '침대', shape: 'bed', box: { x: 196, y: 140, w: 156, h: 90 }, labelAt: { x: 340, y: 270 } },
    { id: 'wardrobe', word: '옷장', shape: 'wardrobe', box: { x: 428, y: 56, w: 82, h: 174 }, labelAt: { x: 469, y: 150 } },
  ],
  slots: [
    { id: 'desk-on', ref: 'desk', pos: '위', at: { x: 66, y: 128 }, kind: 'item' },
    { id: 'desk-under', ref: 'desk', pos: '밑', at: { x: 66, y: 210 }, kind: 'item' },
    { id: 'chair-on', ref: 'chair', pos: '위', at: { x: 148, y: 146 }, kind: 'item' },
    { id: 'bed-on', ref: 'bed', pos: '위', at: { x: 285, y: 146 }, kind: 'item' },
    { id: 'bed-under', ref: 'bed', pos: '밑', at: { x: 285, y: 212 }, kind: 'item' },
    { id: 'bed-front', ref: 'bed', pos: '앞', at: { x: 275, y: 268 }, kind: 'item' },
    { id: 'bed-side', ref: 'bed', pos: '옆', at: { x: 376, y: 212 }, kind: 'item' },
    { id: 'wardrobe-on', ref: 'wardrobe', pos: '위', at: { x: 448, y: 32 }, kind: 'item' },
    { id: 'wardrobe-front', ref: 'wardrobe', pos: '앞', at: { x: 469, y: 268 }, kind: 'item' },
    // peeks out from behind the top right corner (the wardrobe is drawn over it)
    { id: 'wardrobe-behind', ref: 'wardrobe', pos: '뒤', at: { x: 498, y: 44 }, kind: 'item', only: ['우산'] },
  ],
  items: { item: ROOM_ITEMS },
  count: { item: [3, 4] },
  itemPositions: { 컵: ['위'], 사진: ['위', '옆', '앞'] },
  newWords: ['책상'],
  types: ['pic-where', 'pic-what', 'pic-has', 'pic-two', 'pic-true', 'pic-tap', 'pic-describe'],
};

export const CLASSROOM: Layout = {
  id: 'classroom',
  place: '교실',
  width: 520,
  height: 300,
  objects: [
    { id: 'map', word: '지도', shape: 'map', box: { x: 26, y: 26, w: 104, h: 66 }, zone: 'far', labelAt: { x: 78, y: 108 } },
    { id: 'clock', word: '시계', shape: 'wallclock', box: { x: 172, y: 28, w: 38, h: 38 }, zone: 'far', optional: true, labelAt: { x: 191, y: 82 } },
    { id: 'window', word: '창문', shape: 'window', box: { x: 238, y: 24, w: 96, h: 74 }, zone: 'far', labelAt: { x: 286, y: 112 } },
    { id: 'copier', word: '복사기', shape: 'copier', box: { x: 372, y: 82, w: 56, h: 68 }, zone: 'far', labelAt: { x: 396, y: 166 } },
    { id: 'computer', word: '컴퓨터', shape: 'computer', box: { x: 448, y: 78, w: 58, h: 72 }, zone: 'far', labelAt: { x: 478, y: 166 } },
    { id: 'sdesk1', word: '책상', shape: 'schooldesk', box: { x: 300, y: 172, w: 80, h: 34 }, decor: true },
    { id: 'sdesk2', word: '책상', shape: 'schooldesk', box: { x: 404, y: 172, w: 80, h: 34 }, decor: true },
    { id: 'sdesk3', word: '책상', shape: 'schooldesk', box: { x: 300, y: 230, w: 80, h: 34 }, decor: true },
    { id: 'sdesk4', word: '책상', shape: 'schooldesk', box: { x: 404, y: 230, w: 80, h: 34 }, decor: true },
    { id: 'tdesk', word: '책상', shape: 'desk', box: { x: 18, y: 200, w: 170, h: 90 }, zone: 'near', labelAt: { x: 100, y: 236 } },
  ],
  slots: [
    { id: 'tdesk-on', ref: 'tdesk', pos: '위', at: { x: 100, y: 178 }, kind: 'item', zone: 'near', required: true },
    { id: 'copier-on', ref: 'copier', pos: '위', at: { x: 400, y: 60 }, kind: 'item', zone: 'far' },
  ],
  items: { item: ['공책', '볼펜', '지우개', '사전', '가위', '자', '휴대폰', '안경'] },
  count: { item: [1, 2] },
  newWords: ['책상'],
  speaker: { x: 228, y: 236 },
  types: ['pic-this', 'pic-say', 'pic-has'],
};

export const STREET_BUILDINGS = ['은행', '우체국', '약국', '빵집', '서점', '커피숍', '식당', '가게', '병원', '미용실'];

const lot = (i: number, top: number) => ({ x: 12 + i * 136, y: top, w: 124, h: 214 - top });

export const STREET: Layout = {
  id: 'street',
  place: '시내',
  width: 560,
  height: 300,
  objects: [0, 1, 2, 3].map((i) => ({ id: `lot${i}`, words: STREET_BUILDINGS, shape: 'building', box: lot(i, [58, 82, 46, 70][i]) })),
  slots: [0, 1, 2, 3].map((i) => ({ id: `lot${i}-front`, ref: `lot${i}`, pos: '앞' as const, at: { x: 74 + i * 136, y: 254 }, kind: 'street' as const })),
  items: { street: ['차', '꽃', '의자'] },
  count: { street: [2, 3] },
  types: ['pic-where', 'pic-what', 'pic-has', 'pic-true', 'pic-tap', 'pic-describe'],
};

export const CAFE: Layout = {
  id: 'cafe',
  place: '커피숍',
  width: 520,
  height: 300,
  objects: [
    { id: 'window', word: '창문', shape: 'window', box: { x: 160, y: 20, w: 136, h: 80 }, labelAt: { x: 228, y: 114 } },
    { id: 'table', word: '테이블', shape: 'table', box: { x: 176, y: 176, w: 118, h: 74 }, labelAt: { x: 140, y: 266 } },
    { id: 'counter', word: '카운터', shape: 'counter', box: { x: 402, y: 136, w: 110, h: 100 }, labelAt: { x: 457, y: 196 } },
  ],
  slots: [
    { id: 'door-window', ref: 'window', pos: '옆', at: { x: 100, y: 150 }, kind: 'door' },
    { id: 'door-counter', ref: 'counter', pos: '옆', at: { x: 362, y: 150 }, kind: 'door' },
    { id: 'table-on', ref: 'table', pos: '위', at: { x: 235, y: 156 }, kind: 'item' },
    { id: 'table-under', ref: 'table', pos: '밑', at: { x: 202, y: 226 }, kind: 'item' },
    { id: 'counter-on', ref: 'counter', pos: '위', at: { x: 457, y: 116 }, kind: 'item' },
  ],
  items: { item: ['커피', '우유', '주스', '꽃', '휴대폰', '컵', '모자', '우산'], door: ['화장실'] },
  count: { item: [2, 3], door: [0, 1] },
  itemPositions: { 커피: ['위'], 우유: ['위'], 주스: ['위'], 컵: ['위'], 꽃: ['위'] },
  newWords: ['테이블', '카운터'],
  types: ['pic-where', 'pic-what', 'pic-has', 'pic-true', 'pic-tap', 'pic-describe'],
};

export const LAYOUTS = { room: ROOM, classroom: CLASSROOM, street: STREET, cafe: CAFE } as const;
