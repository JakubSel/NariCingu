import { describe, expect, it } from 'vitest';
import { CHARACTERS, castLabel, castScene, type CharacterId } from '../../data/scenes/characters';
import { NAME_SETS } from '../../data/exercises/names';
import { seeded } from '../utils';
import { EXPRESSIONS, expressionFor, expressionLabel } from './expressions';

describe('expressionFor', () => {
  it('maps scene events to faces', () => {
    expect(expressionFor({ kind: 'line' })).toBe('neutral');
    expect(expressionFor({ kind: 'building' })).toBe('thinking');
    expect(expressionFor({ kind: 'correct' })).toBe('happy');
    expect(expressionFor({ kind: 'wrong', attempt: 1 })).toBe('confused');
    expect(expressionFor({ kind: 'wrong', attempt: 2 })).toBe('sad');
  });

  it('uses the playful face for jokes and the shy one for the K-drama moments', () => {
    expect(expressionFor({ kind: 'line', mood: 'playful' })).toBe('playful');
    expect(expressionFor({ kind: 'line', mood: 'shy' })).toBe('shy');
    expect(expressionFor({ kind: 'line', mood: 'happy' })).toBe('happy');
    expect(expressionFor({ kind: 'line', mood: 'sad' })).toBe('sad');
  });

  it('describes every expression in Slovak with the right gender', () => {
    expect(expressionLabel('Jiyeon', 'happy', true)).toBe('Jiyeon sa usmieva');
    expect(expressionLabel('Minsu', 'confused', false)).toBe('Minsu je zmätený');
    expect(expressionLabel('Mina', 'sad', true)).toBe('Mina je smutná');
    for (const e of EXPRESSIONS) expect(expressionLabel('X', e, true)).toMatch(/^X \S/);
  });
});

describe('castScene', () => {
  const roles: CharacterId[] = ['barista', 'friend'];

  it('uses the textbook names without TWICE mode', () => {
    const cast = castScene(roles, false, seeded('a'));
    expect(cast.barista).toMatchObject({ name: '민수', twice: false, country: '한국' });
    expect(castLabel(cast.barista!)).toBe('Minsu · barista');
    expect(castLabel(cast.friend!)).toBe('Judžin · kamarátka');
  });

  it('casts different TWICE members with their true facts and a role-play label', () => {
    for (let k = 0; k < 100; k++) {
      const all = Object.keys(CHARACTERS).filter((id) => CHARACTERS[id as CharacterId].twice) as CharacterId[];
      const cast = castScene(all, true, seeded(`t${k}`));
      const names = all.map((r) => cast[r]!.name);
      expect(new Set(names).size).toBe(names.length);
      for (const r of all) {
        const m = cast[r]!;
        const p = NAME_SETS.twice.find((x) => x.name === m.name)!;
        expect(m.twice).toBe(true);
        expect(m.country).toBe(p.nationality);
        expect(m.job).toBe('가수');
        expect(castLabel(m)).toBe(`${p.sk} · hrá ${CHARACTERS[r].role.acc}`);
      }
    }
    expect(castLabel(castScene(['barista'], true, seeded('m')).barista!)).toMatch(/ · hrá baristku$/);
  });

  it('keeps the K-drama partners fictional in TWICE mode', () => {
    for (let k = 0; k < 50; k++) {
      const cast = castScene(['partner-m', 'partner-f'], true, seeded(`h${k}`));
      expect(cast['partner-m']).toMatchObject({ name: '서준', twice: false });
      expect(cast['partner-f']).toMatchObject({ name: '하은', twice: false });
    }
  });

  it('knows Momo, Sana and Mina as Japanese and Tzuyu as Taiwanese', () => {
    const facts = Object.fromEntries(NAME_SETS.twice.map((p) => [p.name, p.nationality]));
    expect([facts['모모'], facts['사나'], facts['미나'], facts['쯔위'], facts['나연']]).toEqual(['일본', '일본', '일본', '대만', '한국']);
  });
});
