import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { HEXAGRAM_META } from './hexagram-meta.mjs';

const require = createRequire(import.meta.url);
const { Solar } = require('lunar-javascript');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'data-src');
const outDir = path.join(root, 'data');

const TRIGRAMS = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
const TRIGRAM_BITS = { 乾: '111', 兑: '110', 离: '101', 震: '100', 巽: '011', 坎: '010', 艮: '001', 坤: '000' };
const TRIGRAM_SYMBOL = { 乾: '☰', 兑: '☱', 离: '☲', 震: '☳', 巽: '☴', 坎: '☵', 艮: '☶', 坤: '☷' };
const TRIGRAM_ELEMENT = { 乾: '金', 兑: '金', 离: '火', 震: '木', 巽: '木', 坎: '水', 艮: '土', 坤: '土' };
const JIE_NAMES = ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];

function ensureStop(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  return /[。！？；：」』”’]$/.test(t) ? t : t + '。';
}

function linePosition(index, isYang) {
  const num = isYang ? '九' : '六';
  if (index === 1) return '初' + num;
  if (index === 6) return '上' + num;
  return num + ['', '', '二', '三', '四', '五', ''][index];
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const mingyu = JSON.parse(await fs.readFile(path.join(srcDir, 'mingyu-texts.json'), 'utf8'));
const qingshano = JSON.parse(await fs.readFile(path.join(srcDir, 'gua_data.json'), 'utf8'));
assert(mingyu.length === 64, 'mingyu-texts 应为 64 卦');
assert(HEXAGRAM_META.length === 64, 'HEXAGRAM_META 应为 64 卦');

const hexagrams = mingyu.map((h, i) => {
  const meta = HEXAGRAM_META[i];
  assert(meta.id === h.id, `metadata id 顺序错误: ${h.id}`);
  const binary = TRIGRAM_BITS[h.lower] + TRIGRAM_BITS[h.upper];
  const reference = qingshano.find((x) => x.id === h.id);
  assert(reference && reference.guaXiang === binary, `卦象二进制与参考数据不一致: ${h.name}`);
  assert(h.yaos.length === 6, `${h.name} 应有六爻`);
  const yaos = h.yaos.map((y) => {
    const isYang = binary[y.position - 1] === '1';
    return {
      index: y.position,
      position: linePosition(y.position, isYang),
      text: ensureStop(y.yaoCi),
      xiang: ensureStop(y.xiaoXiang),
    };
  });
  const yongCi = h.yongCi
    ? { position: h.id === 1 ? '用九' : '用六', text: ensureStop(h.yongCi) }
    : null;
  return {
    id: h.id,
    name: h.shortName,
    fullName: h.name,
    symbol: String.fromCodePoint(0x4dc0 + h.id - 1),
    binary,
    upper: h.upper,
    lower: h.lower,
    upperSymbol: TRIGRAM_SYMBOL[h.upper],
    lowerSymbol: TRIGRAM_SYMBOL[h.lower],
    palace: h.palace + '宫',
    palaceElement: TRIGRAM_ELEMENT[h.palace],
    guaCi: ensureStop(h.guaCi),
    tuanCi: ensureStop(h.tuanCi),
    daXiang: ensureStop(h.daXiang),
    yaos,
    yongCi,
    ...meta,
  };
});

// Fields that come from meta should not carry a duplicate id twice.
for (const h of hexagrams) {
  delete h.id_dup;
}

await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(path.join(outDir, 'hexagrams.json'), JSON.stringify(hexagrams), 'utf8');

// ----- 干支历：只预生成十二「节」的交接时刻（北京时间 UTC+8，单位为秒）-----
const START_YEAR = 1900;
const END_YEAR = 2100;
const table = [];
for (let year = START_YEAR; year <= END_YEAR; year++) {
  const lunar = Solar.fromYmdHms(year, 6, 1, 12, 0, 0).getLunar();
  const jq = lunar.getJieQiTable();
  const found = new Map();
  for (const [name, solar] of Object.entries(jq)) {
    if (!JIE_NAMES.includes(name)) continue;
    if (solar.getYear() !== year) continue;
    const epoch = Math.round(Date.UTC(
      solar.getYear(), solar.getMonth() - 1, solar.getDay(),
      solar.getHour() - 8, solar.getMinute(), solar.getSecond(),
    ) / 1000);
    found.set(name, epoch);
  }
  const row = JIE_NAMES.map((name) => {
    assert(found.has(name), `缺少 ${year} ${name}`);
    return found.get(name);
  });
  for (let i = 1; i < row.length; i++) assert(row[i] > row[i - 1], `${year} 节气顺序异常`);
  table.push(row);
}
await fs.writeFile(path.join(outDir, 'jie-times.json'), JSON.stringify({
  timezone: 'Asia/Shanghai',
  utcOffsetMinutes: 480,
  startYear: START_YEAR,
  endYear: END_YEAR,
  names: JIE_NAMES,
  table,
}), 'utf8');

const size = (await fs.stat(path.join(outDir, 'hexagrams.json'))).size;
console.log(`hexagrams.json: ${size} bytes, ${hexagrams.length} 卦, ${hexagrams.reduce((s, h) => s + h.yaos.length, 0)} 爻`);
console.log(`jie-times.json: ${START_YEAR}–${END_YEAR}, ${table.length} 年 × ${JIE_NAMES.length} 节`);
console.log('first / last:', hexagrams[0].fullName, hexagrams[63].fullName);
