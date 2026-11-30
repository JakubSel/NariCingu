import { describe, expect, it } from 'vitest';
import { pronounce, RULE_ORDER } from '../lib/pronunciation';
import { CLASS_NOTES } from './grammar/notes';
import { GRAMMAR_TOPICS } from './grammar/topics';
import { RULE_SECTIONS } from './pronunciation-rules';
import vocabulary from './vocabulary.json';

const vocabIds = new Set(vocabulary.entries.map((e) => e.id));

describe('vocabulary data', () => {
  it('has unique ids and a Slovak meaning for every word', () => {
    expect(vocabIds.size).toBe(vocabulary.entries.length);
    for (const e of vocabulary.entries) expect(e.meaning, e.id).not.toBe('');
  });
});

describe('grammar topics', () => {
  it('have unique topic ids and unique example ids per topic', () => {
    expect(new Set(GRAMMAR_TOPICS.map((t) => t.id)).size).toBe(GRAMMAR_TOPICS.length);
    for (const t of GRAMMAR_TOPICS) expect(new Set(t.examples.map((e) => e.id)).size, t.id).toBe(t.examples.length);
  });

  it.each(GRAMMAR_TOPICS.map((t) => [t.id, t] as const))('%s references existing words and rules', (_, t) => {
    for (const id of t.relatedVocabularyIds) expect(vocabIds.has(id), id).toBe(true);
    for (const r of t.relatedRuleIds) expect(RULE_ORDER).toContain(r);
    expect(t.examples.length).toBeGreaterThanOrEqual(5);
    for (const tbl of t.formRules) for (const row of tbl.rows) expect(row.length, t.id).toBe(tbl.headers.length);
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
