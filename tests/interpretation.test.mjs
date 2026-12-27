import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getPillars } from '../assets/js/cal.js';
import { createHexStore, buildChart } from '../assets/js/liuyao.js';
import { CATEGORIES, generateReading, normalizeQuestion, quoteQuestion, readingToText } from '../assets/js/interpretation.js';

const hexagrams = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8'));
const jie = JSON.parse(fs.readFileSync(new URL('../data/jie-times.json', import.meta.url), 'utf8'));
const store = createHexStore(hexagrams);
const pillars = getPillars(new Date('2026-12-27T20:41:31+08:00'), jie);

function sampleChart(values) {
  return buildChart({ values, store, pillars });
}

test('自解读覆盖 64 卦 × 7 类，且无模板缺字', () => {
  let count = 0;
  for (const hex of hexagrams) {
    // 用卦的阴阳构造六爻值，再额外让初、四爻发动（若有静爻，也测试）。
    const values = hex.binary.split('').map((b, i) => (b === '1' ? (i === 0 || i === 3 ? 9 : 7) : (i === 0 || i === 3 ? 6 : 8)));
    const chart = buildChart({ values, store, pillars });
    for (const cat of CATEGORIES) {
      const reading = generateReading(chart, pillars, { question: '这件事该怎样推进才更稳？', categoryId: cat.id });
      const all = [
        ...reading.opening, ...reading.wuxing.paragraphs, ...reading.shiYing.paragraphs.filter(Boolean),
        ...reading.change.paragraphs, ...reading.actions, reading.reflection, reading.closing, reading.disclaimer,
        ...reading.talents.flatMap((t) => [t.readText, t.changeNote, t.practice]),
        ...reading.change.movingLines.flatMap((m) => [m.comment]),
      ].join('\n');
      assert.ok(all.length > 200, `${hex.fullName}/${cat.id} 自解读过短`);
      assert.ok(!/undefined|NaN|\{theme\}|\[object Object\]/.test(all), `${hex.fullName}/${cat.id} 含有模板缺字: ${all.match(/undefined|NaN|\{theme\}|\[object Object\]/)?.[0]}`);
      assert.ok(reading.opening.join('').includes(hex.essence));
      assert.ok(reading.talents.length === 3);
      assert.ok(reading.actions.length === 3);
      count++;
    }
  }
  assert.equal(count, 64 * 7);
});

test('静卦自解读不给之卦，动爻自解读含之卦与逐爻提示', () => {
  const still = sampleChart([7, 7, 7, 7, 7, 7]);
  const r1 = generateReading(still, pillars, { categoryId: 'general' });
  assert.equal(r1.change.hasChange, false);
  assert.equal(r1.change.movingLines.length, 0);
  assert.match(r1.change.paragraphs.join(''), /六爻皆静/);
  const moving = sampleChart([9, 7, 8, 7, 9, 8]);
  const r2 = generateReading(moving, pillars, { question: '换工作是否合适？', categoryId: 'career' });
  assert.equal(r2.change.hasChange, true);
  assert.equal(r2.change.movingLines.length, 2);
  assert.ok(r2.change.paragraphs.join('').includes(moving.changedHex.fullName));
  assert.ok(r2.change.movingLines.every((m) => m.comment && m.text && m.xiang));
  assert.ok(r2.question.includes('换工作'));
});

test('问题清洗与长度限制', () => {
  assert.equal(normalizeQuestion('  我想问\n\n这件事  '), '我想问 这件事');
  assert.equal(normalizeQuestion('x'.repeat(500)).length, 160);
  assert.equal(normalizeQuestion(''), '');
  assert.ok(quoteQuestion('这是一个非常长的问题'.repeat(20), 16).endsWith('…'));
});

test('世应、五行、三才结构存在', () => {
  const chart = sampleChart([6, 7, 8, 9, 7, 8]);
  const reading = generateReading(chart, pillars, { question: '', categoryId: 'wealth' });
  assert.ok(reading.wuxing.counts.length === 5);
  assert.ok(reading.wuxing.paragraphs.join('').includes('五行计数'));
  assert.ok(reading.shiYing.paragraphs.join('').includes('世爻在'));
  assert.ok(reading.disclaimer.includes('投资'));
  assert.ok(reading.reflection.length > 5);
  for (const t of reading.talents) {
    assert.ok(t.stateLabel && t.readText.includes(t.stateLabel));
    assert.equal(t.lines.length, 2);
  }
});

test('readingToText 可复制成纯文本', () => {
  const chart = sampleChart([9, 7, 8, 7, 9, 8]);
  const reading = generateReading(chart, pillars, { question: '测试问题', categoryId: 'study' });
  const text = readingToText({ question: '测试问题', categoryId: 'study', note: '我的印证。' }, reading, chart, pillars);
  assert.match(text, /天机盘/);
  assert.match(text, /本卦：/);
  assert.match(text, /之卦：/);
  assert.match(text, /我的札记：我的印证。/);
  assert.ok(!/undefined/.test(text));
});
