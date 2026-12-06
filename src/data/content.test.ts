import { describe, expect, it } from 'vitest';
import { pronounce, RULE_ORDER } from '../lib/pronunciation';
import { CLASS_NOTES } from './grammar/notes';
import { GRAMMAR_TOPICS } from './grammar/topics';
import { CHAPTERS } from './grammar/chapters';
import type { GrammarTopic } from './grammar/types';
import { withRefs } from '../lib/exercises/context';
import { parseSegs, render } from '../lib/exercises/segments';
import { breakdown } from '../lib/grammar/breakdown';
import { RULE_SECTIONS } from './pronunciation-rules';
import vocabulary from './vocabulary.json';
import { NAME_SETS } from './exercises/names';

const NAMES = NAME_SETS.textbook.map((p) => p.name);

const vocabIds = new Set(vocabulary.entries.map((e) => e.id));

const allExamples = (t: GrammarTopic) => [...t.examples, ...(t.sections ?? []).flatMap((x) => x.examples)];

describe('vocabulary data', () => {
  it('has unique ids and a Slovak meaning for every word', () => {
    expect(vocabIds.size).toBe(vocabulary.entries.length);
    for (const e of vocabulary.entries) expect(e.meaning, e.id).not.toBe('');
  });
});

describe('grammar topics', () => {
  it('have unique topic ids and unique example ids per topic', () => {
    expect(new Set(GRAMMAR_TOPICS.map((t) => t.id)).size).toBe(GRAMMAR_TOPICS.length);
    for (const t of GRAMMAR_TOPICS) expect(new Set(allExamples(t).map((e) => e.id)).size, t.id).toBe(allExamples(t).length);
  });

  it.each(GRAMMAR_TOPICS.map((t) => [t.id, t] as const))('%s references existing words and rules', (_, t) => {
    for (const id of t.relatedVocabularyIds) expect(vocabIds.has(id), id).toBe(true);
    for (const r of t.relatedRuleIds) expect(RULE_ORDER).toContain(r);
    expect(allExamples(t).length).toBeGreaterThanOrEqual(5);
    for (const tbl of t.formRules) for (const row of tbl.rows) expect(row.length, t.id).toBe(tbl.headers.length);
  });
});

describe('chapters', () => {
  const inChapter = GRAMMAR_TOPICS.filter((t) => t.chapter);

  it('pages, links and cross references exist', () => {
    const ids = new Set(GRAMMAR_TOPICS.map((t) => t.id));
    for (const c of CHAPTERS) {
      for (const id of [...c.pages, ...c.links.map((l) => l.topicId)]) expect(ids.has(id), id).toBe(true);
      expect(ids.has(c.id), 'chapter id must not clash with a topic URL').toBe(false);
    }
    for (const t of GRAMMAR_TOPICS) for (const id of t.seeAlso ?? []) expect(ids.has(id), id).toBe(true);
    for (const t of inChapter) expect(CHAPTERS.find((c) => c.id === t.chapter)!.pages).toContain(t.id);
  });

  it('segmented examples render to their Korean text and end with a verb', () => {
    for (const t of inChapter)
      for (const e of allExamples(t)) {
        expect(e.parts, `${t.id} ${e.id}`).toBeDefined();
        const segs = parseSegs(e.parts!);
        expect(render(segs), `${t.id} ${e.id}`).toBe(e.korean);
        expect(breakdown(segs).slice(-1)[0].role).toBe('verb');
      }
  });

  it('every noun of a chapter example is a known word, a name or a pronoun', () => {
    const known = new RegExp(`^(저|제|이것|무엇|뭐|.+ 씨|${NAMES.join('|')})$`);
    const unknown: string[] = [];
    for (const t of inChapter)
      for (const e of allExamples(t)) {
        const segs = withRefs(parseSegs(e.parts!));
        segs.forEach((s, i) => {
          if (!s.join && segs[i + 1]?.join && !s.ref && !known.test(s.t)) unknown.push(`${t.id} ${e.id}: ${s.t}`);
        });
      }
    expect(unknown).toEqual([]);
  });
});

describe('class notes', () => {
  it('have unique ids and belong to an existing topic', () => {
    expect(new Set(CLASS_NOTES.map((n) => n.id)).size).toBe(CLASS_NOTES.length);
    for (const n of CLASS_NOTES) {
      expect(GRAMMAR_TOPICS.some((t) => t.id === n.topicId), n.id).toBe(true);
      expect(n.body.length, n.id).toBeGreaterThan(0);
      if (n.table) for (const row of n.table.rows) expect(row.length, n.id).toBe(n.table.headers.length);
    }
  });
});

describe('pronunciation rule sections', () => {
  it('have unique anchors and cover every engine rule', () => {
    expect(new Set(RULE_SECTIONS.map((s) => s.id)).size).toBe(RULE_SECTIONS.length);
    for (const r of RULE_ORDER) expect(RULE_SECTIONS.some((s) => s.ruleId === r), r).toBe(true);
  });

  const cases = RULE_SECTIONS.flatMap((s) =>
    s.ruleId ? s.examples.filter((e) => !e.contrast).map((e) => [s.ruleId!, e.korean] as const) : [],
  );
  it.each(cases)('%s: example %s triggers the rule', (rule, korean) => {
    expect(pronounce(korean).rules).toContain(rule);
  });
});

describe('pronunciation overrides', () => {
  it.each([
    ['제 거예요.', 'če kkŏ-je-jo.'],
    ['누구 거예요?', 'nu-gu kkŏ-je-jo?'],
    ['누구 거입니까?', 'nu-gu kkŏ-im-ni-kka?'],
    ['거기', 'kŏ-gi'], // only 거 + copula is tensed
  ])('%s → %s', (text, pron) => {
    expect(pronounce(text).pronunciation).toBe(pron);
  });
});
