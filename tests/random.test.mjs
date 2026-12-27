import test from 'node:test';
import assert from 'node:assert/strict';
import { castLineValues, makeSeed, secureNonce, seededRandom, xmur3, sfc32 } from '../assets/js/random.js';
import { toBeijingParts } from '../assets/js/cal.js';

test('同一个种子可完全复现六爻', () => {
  const a = castLineValues('丙午庚子乙亥丙戌|1798375291000|career|测试问题|abc123');
  const b = castLineValues('丙午庚子乙亥丙戌|1798375291000|career|测试问题|abc123');
  assert.deepEqual(a, b);
  assert.equal(a.length, 6);
  assert.ok(a.every((v) => [6, 7, 8, 9].includes(v)));
  const c = castLineValues('丙午庚子乙亥丙戌|1798375291000|career|测试问题|abc124');
  assert.notDeepEqual(a, c);
});

test('六爻老少分布符合三枚一爻的概率模型（抽样 6000 爻）', () => {
  const counts = { 6: 0, 7: 0, 8: 0, 9: 0 };
  const N = 6000;
  for (let i = 0; i < 1000; i++) {
    for (const v of castLineValues(`seed-${i}`)) counts[v]++;
  }
  const expected = { 6: 1 / 8, 7: 3 / 8, 8: 3 / 8, 9: 1 / 8 };
  for (const value of [6, 7, 8, 9]) {
    const ratio = counts[value] / N;
    assert.ok(Math.abs(ratio - expected[value]) < 0.025, `值 ${value} 的比例 ${ratio} 偏离 ${expected[value]}`);
  }
});

test('makeSeed 把四柱、时刻、类别、问念与随机盐并入种子', () => {
  const pillars = { year: { gz: '丙午' }, month: { gz: '庚子' }, day: { gz: '乙亥' }, hour: { gz: '丙戌' } };
  const s = makeSeed({ question: '  一件  事 ', category: 'career', createdAt: 123456789, pillars: { pillars }, nonce: 'deadbeef' });
  assert.ok(s.includes('丙午庚子乙亥丙戌'));
  assert.ok(s.includes('career'));
  assert.ok(s.includes('一件 事'));
  assert.ok(s.includes('deadbeef'));
  const s2 = makeSeed({ question: '另一件事', category: 'career', createdAt: 123456789, pillars: { pillars }, nonce: 'deadbeef' });
  assert.notEqual(s, s2);
});

test('随机盐为定长十六进制，底层 PRNG 可复现', () => {
  const nonce = secureNonce(12);
  assert.match(nonce, /^[0-9a-f]{24}$/);
  const r1 = seededRandom('abc');
  const r2 = seededRandom('abc');
  assert.equal(r1(), r2());
  assert.equal(typeof xmur3('abc')(), 'number');
  const gen = sfc32(1, 2, 3, 4);
  assert.equal(typeof gen(), 'number');
});
