// All scenes in the order of the list. How to add a scene: see README, "Scenes".

import type { SceneDef } from '../../lib/scenes/types.ts';
import { FANMEETING } from './a-fanmeeting.ts';
import { CAFE_SCENE } from './b-cafe.ts';
import { TOWN } from './c-town.ts';
import { DORM } from './d-dorm.ts';
import { CLASSROOM_SCENE } from './e-classroom.ts';
import { MARKET } from './f-market.ts';
import { CLASSMATE } from './g-classmate.ts';
import { DRAMA } from './h-drama.ts';

export const SCENES: SceneDef[] = [FANMEETING, CAFE_SCENE, TOWN, DORM, CLASSROOM_SCENE, MARKET, CLASSMATE, DRAMA];

export const sceneById = (id: string) => SCENES.find((s) => s.id === id);
