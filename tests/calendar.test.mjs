import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import {
  getPillars, dayPillarIndex, ganZhi, STEMS, BRANCHES, toBeijingParts,
} from '../assets/js/cal.js';

const require = createRequire(import.meta.url);
const { Solar } = require('lunar-javascript');
const jie = JSON.parse(fs.readFileSync(new URL('../data/jie-times.json', import.meta.url), 'utf8'));

test('已知时刻四柱：2026-12-27 20:41 北京时间', () => {
  const p = getPillars(new Date('2026-12-27T20:41:31+08:00'), jie);
  assert.equal(p.pillars.year.gz, '丙午');
  assert.equal(p.pillars.month.gz, '庚子');
  assert.equal(p.pillars.day.gz, '乙亥');
  assert.equal(p.pillars.hour.gz, '丙戌');
  assert.deepEqual(p.wuxing, { 木: 1, 火: 3, 土: 1, 金: 1, 水: 2 });
  assert.deepEqual(p.emptyBranches, ['申', '酉']);
  assert.equal(p.latestJie.name, '大雪');
});

test('日柱子初换日：23:00 后用次日日柱与时干', () => {
  const late = getPillars(new Date('2026-12-27T23:30:00+08:00'), jie);
  assert.equal(late.pillars.day.gz, '丙子');
  assert.equal(late.pillars.hour.gz, '戊子');
  assert.equal(late.dayRolled, true);
  const before = getPillars(new Date('2026-12-27T22:59:59+08:00'), jie);
  assert.equal(before.pillars.day.gz, '乙亥');
  assert.equal(before.pillars.hour.gz, '丁亥');
  assert.equal(before.dayRolled, false);
});

test('日柱参考点：2000-01-07 为甲子日', () => {
  assert.equal(ganZhi(dayPillarIndex(2000, 1, 7)), '甲子');
  assert.equal(ganZhi(dayPillarIndex(2000, 1, 1)), '戊午');
});

test('立春交节：年柱与月柱同时换界', () => {
  const lichun = jie.table[2024 - jie.startYear][1]; // 2024 立春
  const before = getPillars(new Date((lichun - 2) * 1000), jie);
  const after = getPillars(new Date((lichun + 2) * 1000), jie);
  assert.equal(ganZhi((before.solarYear - 4) % 60), '癸卯');
  assert.equal(before.pillars.year.gz, '癸卯');
  assert.equal(before.pillars.month.gz, '乙丑');
  assert.equal(after.pillars.year.gz, '甲辰');
  assert.equal(after.pillars.month.gz, '丙寅');
});

test('小寒之后仍属上一年，月柱换丑月', () => {
  const xiaohan = jie.table[2026 - jie.startYear][0];
  const p = getPillars(new Date((xiaohan + 10) * 1000), jie);
  assert.equal(p.latestJie.name, '小寒');
  assert.equal(p.solarYear, 2025);
  assert.equal(p.pillars.year.gz, '乙巳');
  assert.equal(p.pillars.month.gz, '己丑');
});

test('与 lunar-javascript（子初换日）抽样对拍', () => {
  let checked = 0;
  let mismatches = [];
  const stems = '甲乙丙丁戊己庚辛壬癸';
  const branches = '子丑寅卯辰巳午未申酉戌亥';
  const e = STEMS.length;
  for (let i = 0; i < 800; i++) {
    // 1901–2099，按北京时间随机取一个时刻
    const start = Date.UTC(1901, 0, 1);
    const end = Date.UTC(2099, 11, 31, 23, 59);
    const ms = start + Math.floor(Math.random() * (end - start));
    const bj = toBeijingParts(ms);
    const our = getPillars(ms, jie);
    const ec = Solar.fromYmdHms(bj.year, bj.month, bj.day, bj.hour, bj.minute, bj.second).getLunar().getEightChar();
    ec.setSect(1);
    const lib = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()];
    const ours = [our.pillars.year.gz, our.pillars.month.gz, our.pillars.day.gz, our.pillars.hour.gz];
    if (lib.join(' ') !== ours.join(' ')) {
      mismatches.push({ bj, lib, ours });
    }
    checked++;
  }
  assert.equal(checked, 800);
  assert.deepEqual(mismatches.slice(0, 5), [], '四柱与 lunar-javascript 抽样不一致');
});

test('节气表覆盖 1900–2100 且共 201 年 × 12 节', () => {
  assert.equal(jie.startYear, 1900);
  assert.equal(jie.endYear, 2100);
  assert.equal(jie.table.length, 201);
  assert.ok(jie.table.every((r) => r.length === 12 && r.every((n) => Number.isFinite(n))));
  assert.deepEqual(jie.names, ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪']);
});
