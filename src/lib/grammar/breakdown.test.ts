import { describe, expect, it } from 'vitest';
import { parseSegs, render } from '../exercises/segments.ts';
import { breakdown } from './breakdown.ts';

const show = (ko: string) => breakdown(parseSegs(ko)).map((c) => `${render(c.segs)}=${c.role}`);

describe('sentence breakdown', () => {
  it.each([
    ['미나_씨 +는 우산 +이 있어요', ['미나 씨는=topic', '우산이=subject', '있어요=verb']],
    ['저 +는 커피 +를 마셔요', ['저는=topic', '커피를=object', '마셔요=verb']],
    ['가방 +에 책 +이 있어요', ['가방에=place', '책이=subject', '있어요=verb']],
    ['이 사람 +은 한국 사람 +이에요', ['이 사람은=topic', '한국 사람이에요=verb']],
    ['누가 리더 +예요', ['누가=subject', '리더예요=verb']],
    ['이건 우산 +이에요', ['이건=topic', '우산이에요=verb']],
    ['저 +는 의사 +가 아니에요', ['저는=topic', '의사가=complement', '아니에요=verb']],
    ['아니요, 책 +은 없어요', ['아니요,=other', '책은=topic', '없어요=verb']],
    ['책 +은 있어요. 공책 +은 없어요.', ['책은=topic', '있어요.=verb', '공책은=topic', '없어요.=verb']],
  ])('%s', (ko, expected) => expect(show(ko)).toEqual(expected));
});
