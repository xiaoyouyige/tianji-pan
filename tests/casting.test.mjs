import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getPillars } from '../assets/js/cal.js';
import {
  createHexStore, applyMovingGuard, valuesToBinary, movingPositionsFromValues, buildChart,
} from '../assets/js/liuyao.js';
import { drawTimeCast } from '../assets/js/casting.js';

const hexagrams = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8'));
const jie = JSON.parse(fs.readFileSync(new URL('../data/jie-times.json', import.meta.url), 'utf8'));
const store = createHexStore(hexagrams);
const pillars = getPillars(new Date('2026-12-27T20:41:31+08:00'), jie);

test('动爻保底：六爻皆静时以日支、时支定发动之爻，只改动静不改本卦', () => {
  // 日支亥=11，时支戌=10；(11+10)%6=3 → 四爻
  const before = [7, 8, 7, 8, 7, 8];
  const guard = applyMovingGuard(before, pillars, { enabled: true });
  assert.equal(guard.applied, true);
  assert.equal(guard.index, 3);
  assert.deepEqual(guard.values, [7, 8, 7, 6, 7, 8]);
  assert.deepEqual(before, [7, 8, 7, 8, 7, 8], '不应修改传入数组');
  assert.equal(valuesToBinary(guard.values), valuesToBinary(before), '本卦的阴阳爻不应改变');
  assert.deepEqual(movingPositionsFromValues(guard.values), [4]);
  assert.ok(buildChart({ values: guard.values, store, pillars }).changedHex, '补出之卦应存在');
});

test('关闭动爻保底、已有动爻或传入老阳/老阴时保持原样', () => {
  const still = [7, 8, 7, 8, 7, 8];
  assert.deepEqual(applyMovingGuard(still, pillars, { enabled: false }).values, still);
  assert.equal(applyMovingGuard(still, pillars, { enabled: false }).applied, false);
  const already = [9, 8, 7, 8, 7, 8];
  assert.deepEqual(applyMovingGuard(already, pillars, { enabled: true }).values, already);
  assert.equal(applyMovingGuard(already, pillars, { enabled: true }).applied, false);
  const oldYin = [7, 8, 7, 6, 7, 8];
  assert.deepEqual(applyMovingGuard(oldYin, pillars, { enabled: true }).values, oldYin);
});

test('drawTimeCast 遇到近期本卦时更换随机盐重取', () => {
  const baseArgs = {
    createdAt: 1798380000000,
    question: '重复检查',
    categoryId: 'general',
    pillars,
    store,
    movingGuard: false,
    attemptLimit: 48,
  };
  const first = drawTimeCast({ ...baseArgs, recentBaseIds: [], nonceFn: () => 'nonce-fixed-a' });
  let i = 0;
  const nonces = ['nonce-fixed-a', 'nonce-fixed-b', 'nonce-fixed-c', 'nonce-fixed-d', 'nonce-fixed-e'];
  const second = drawTimeCast({ ...baseArgs, recentBaseIds: [first.baseId], nonceFn: () => nonces[i++] });
  assert.ok(second.attempts >= 2, '应至少重取一次');
  assert.notEqual(second.baseId, first.baseId, '重取后的本卦不应仍在近期列表');
  assert.equal(second.nonce, nonces[second.attempts - 1], '应记录真正采用那次尝试的随机盐');
  const replay = drawTimeCast({
    ...baseArgs, recentBaseIds: [first.baseId],
    nonceFn: (() => { let j = 0; return () => nonces[j++]; })(),
  });
  assert.deepEqual(replay.values, second.values, '同一起念参数与随机盐应可复现');
});

test('连续时占：每次都至少有一爻发动，且最近 6 次的本卦不重复', () => {
  let recent = [];
  let nonceCounter = 0;
  for (let i = 0; i < 24; i++) {
    const createdAt = 1798380000000 + i * 1307;
    const p = getPillars(createdAt, jie);
    const draw = drawTimeCast({
      createdAt,
      question: `连续测试 ${i}`,
      categoryId: 'general',
      pillars: p,
      store,
      recentBaseIds: recent,
      movingGuard: true,
      nonceFn: () => `auto-nonce-${nonceCounter++}`,
    });
    assert.ok(!recent.includes(draw.baseId), `第 ${i + 1} 次不应与最近 6 次本卦重复`);
    assert.ok(draw.values.some((v) => v === 6 || v === 9), `第 ${i + 1} 次应至少有一爻发动`);
    if (draw.guardApplied) assert.ok(draw.guardPosition >= 1 && draw.guardPosition <= 6);
    recent = [draw.baseId, ...recent].slice(0, 6);
  }
});
