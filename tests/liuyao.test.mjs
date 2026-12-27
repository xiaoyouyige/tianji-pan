import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getPillars } from '../assets/js/cal.js';
import {
  createHexStore, buildChart, NAJIA, TALENT_STATES, TRIGRAM_ORDER,
  relatedHexes, pairState, lineNature, valuesToBinary, applyMoves, analyzeWuxing,
} from '../assets/js/liuyao.js';

const hexagrams = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8'));
const jie = JSON.parse(fs.readFileSync(new URL('../data/jie-times.json', import.meta.url), 'utf8'));
const reference = JSON.parse(fs.readFileSync(new URL('../data-src/gua_data.json', import.meta.url), 'utf8'));
const store = createHexStore(hexagrams);
const pillars = getPillars(new Date('2026-12-27T20:41:31+08:00'), jie);

test('六十四卦数据完整，八宫世应覆盖全部六十四卦', () => {
  assert.equal(hexagrams.length, 64);
  assert.equal(hexagrams.reduce((s, h) => s + h.yaos.length, 0), 384);
  assert.equal(store.shiYing.size, 64);
  assert.equal(new Set(hexagrams.map((h) => h.binary)).size, 64);
  for (const h of hexagrams) {
    assert.match(h.binary, /^[01]{6}$/);
    assert.equal(h.yaos.length, 6);
    assert.ok(h.fullName && h.guaCi && h.tuanCi && h.daXiang && h.theme.length === 3);
    assert.ok(h.essence && h.guidance && h.caution && h.tone);
    assert.equal(h.palaceElement, store.byId[h.id].palaceElement);
  }
  for (const h of hexagrams) {
    assert.ok(h.yaos.every((y) => /^[初上]?[九六][二三四五]?$|^[九六][二三四五]$|^初[九六]$|^上[九六]$/.test(y.position)), `${h.fullName} 爻名异常 ${h.yaos.map((y) => y.position)}`);
  }
});

test('八宫世应关键索引', () => {
  const expect = {
    1: [6, 3], 44: [1, 4], 33: [2, 5], 12: [3, 6], 20: [4, 1], 23: [5, 2], 35: [4, 1], 14: [3, 6],
    2: [6, 3], 24: [1, 4], 19: [2, 5], 11: [3, 6], 34: [4, 1], 43: [5, 2], 5: [4, 1], 8: [3, 6],
  };
  for (const [id, [shi, ying]] of Object.entries(expect)) {
    assert.deepEqual([store.shiYing.get(Number(id)).shi, store.shiYing.get(Number(id)).ying], [shi, ying], `卦 ${id}`);
  }
});

test('纳甲、六亲与六神（乾卦）', () => {
  const chart = buildChart({ values: [7, 7, 7, 7, 7, 7], store, pillars });
  assert.deepEqual(chart.lines.map((l) => l.najia), ['甲子', '甲寅', '甲辰', '壬午', '壬申', '壬戌']);
  assert.deepEqual(chart.lines.map((l) => l.relative), ['子孙', '妻财', '父母', '官鬼', '兄弟', '父母']);
  // 日干乙（index 1）→ 初爻起青龙、六爻玄武
  assert.deepEqual(chart.lines.map((l) => l.spirit), ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武']);
  assert.equal(chart.lines[5].isShi, true);
  assert.equal(chart.lines[2].isYing, true);
});

test('坤卦纳甲', () => {
  const chart = buildChart({ values: [8, 8, 8, 8, 8, 8], store, pillars });
  assert.deepEqual(chart.lines.map((l) => l.najia), ['乙未', '乙巳', '乙卯', '癸丑', '癸亥', '癸酉']);
});

test('三才四象、动爻、之卦', () => {
  assert.equal(pairState('1', '1'), 'taiyang');
  assert.equal(pairState('1', '0'), 'shaoyin');
  assert.equal(pairState('0', '1'), 'shaoyang');
  assert.equal(pairState('0', '0'), 'taiyin');
  // 自下而上：地=少阳(0,1)、人=太阳(1,1)、天=少阴(1,0) => 0 1 1 1 1 0 => 风山渐？查 store
  const values = [7, 9, 7, 7, 9, 8];
  const chart = buildChart({ values, store, pillars });
  assert.equal(chart.binary, valuesToBinary(values));
  assert.deepEqual(chart.movingPositions, [2, 5]);
  assert.equal(chart.changedBinary, applyMoves(chart.binary, [2, 5]));
  assert.ok(chart.changedHex);
  assert.deepEqual(chart.talents.map((t) => t.key), ['天', '人', '地']);
  assert.deepEqual(chart.movingLines.map((l) => l.index), [2, 5]);
  assert.equal(chart.talents.find((t) => t.key === '地').stateLabel, '太阳');
  assert.equal(chart.talents.find((t) => t.key === '人').stateLabel, '太阳');
  assert.equal(chart.talents.find((t) => t.key === '天').stateLabel, '少阴');
  assert.equal(lineNature(6).moving, true);
  assert.equal(lineNature(7).moving, false);
  assert.equal(lineNature(8).isYang, false);
  assert.equal(lineNature(9).moving, true);
});

test('六爻皆静与全动（乾用九、坤用六）', () => {
  const still = buildChart({ values: [7, 7, 7, 7, 7, 7], store, pillars });
  assert.equal(still.changedHex, null);
  assert.equal(still.changedBinary, still.binary);
  assert.equal(still.movingCount, 0);
  const all = buildChart({ values: [9, 9, 9, 9, 9, 9], store, pillars });
  assert.equal(all.baseHex.id, 1);
  assert.equal(all.changedHex.id, 2);
  assert.equal(all.yongCi.position, '用九');
  const kun = buildChart({ values: [6, 6, 6, 6, 6, 6], store, pillars });
  assert.equal(kun.baseHex.id, 2);
  assert.equal(kun.yongCi.position, '用六');
});

test('互卦、错卦、综卦与参考数据 64 卦全量一致', () => {
  for (const h of hexagrams) {
    const r = relatedHexes(h, store);
    const ref = reference.find((x) => x.id === h.id);
    assert.equal(r.hu.id, ref.huGua, `${h.fullName} 互卦`);
    assert.equal(r.cuo.id, ref.cuoGua, `${h.fullName} 错卦`);
    assert.equal(r.zong.id, ref.zongGua, `${h.fullName} 综卦`);
  }
});

test('五行统计', () => {
  const wx = analyzeWuxing({ 木: 2, 火: 0, 土: 1, 金: 3, 水: 2 });
  assert.deepEqual(wx.dominant, ['金']);
  assert.deepEqual(wx.lacking, ['火']);
  assert.equal(wx.total, 8);
});

test('纳甲表覆盖八卦，四象表覆盖三才', () => {
  for (const t of TRIGRAM_ORDER) assert.ok(NAJIA[t]);
  for (const t of ['天', '人', '地']) assert.deepEqual(Object.keys(TALENT_STATES[t]).sort(), ['shaoyin', 'shaoyang', 'taiyin', 'taiyang'].sort());
});
