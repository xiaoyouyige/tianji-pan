// 干支历核心：固定以北京时间（UTC+8）排四柱。
// 规则：年柱以立春为界，月柱以十二「节」为界，日柱子初（23:00）换日。
// 十二节时刻表由 scripts/build-data.mjs 用 lunar-javascript 预生成并校对。

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const STEM_ELEMENTS = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
export const BRANCH_ELEMENTS = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
export const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
export const ELEMENTS = ['木', '火', '土', '金', '水'];
export const ELEMENT_INFO = {
  木: { color: '#39624b', soft: '#e2ece3', nature: '生发', quality: '规划与成长' },
  火: { color: '#a13f2c', soft: '#f4e1d7', nature: '炎上', quality: '表达与行动' },
  土: { color: '#7c5c2f', soft: '#f0e6d1', nature: '承载', quality: '稳定与信用' },
  金: { color: '#665f3d', soft: '#ece8d8', nature: '收敛', quality: '边界与决断' },
  水: { color: '#2c5669', soft: '#dfeaee', nature: '润下', quality: '观察与变通' },
};
export const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

const JIE_NAMES = ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];
const BJ_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 86400000;

const mod = (n, m) => ((n % m) + m) % m;
const pad2 = (n) => String(n).padStart(2, '0');

export function ganZhi(index) {
  const i = mod(index, 60);
  return STEMS[i % 10] + BRANCHES[i % 12];
}

export function toBeijingParts(ms) {
  const d = new Date(ms + BJ_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    weekday: d.getUTCDay(),
  };
}

function dayOfMonth(year, month, day) {
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

function civilFromDayNumber(n) {
  const d = new Date(n * DAY_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** 儒略日数（正午），用于日柱。 */
export function julianDayNumber(year, month, day) {
  return dayOfMonth(year, month, day) + 2440588;
}

/** 日柱干支序号（0=甲子）。 */
export function dayPillarIndex(year, month, day) {
  return mod(julianDayNumber(year, month, day) + 49, 60);
}

function approxJieEpoch(year, index) {
  const dates = [[1, 6], [2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7], [8, 8], [9, 8], [10, 8], [11, 7], [12, 7]];
  const [m, d] = dates[index];
  return Date.UTC(year, m - 1, d, 12, 0, 0) / 1000 - 8 * 3600;
}

function jieAt(jie, year, index) {
  if (jie && year >= jie.startYear && year <= jie.endYear) {
    return jie.table[year - jie.startYear][index];
  }
  return approxJieEpoch(year, index);
}

/** 找出生时刻之前最近的一个「节」。 */
export function latestJie(epochSec, jie) {
  const year = toBeijingParts(epochSec * 1000).year;
  let best = null;
  for (let y = year - 1; y <= year; y++) {
    for (let i = 0; i < 12; i++) {
      const t = jieAt(jie, y, i);
      if (t <= epochSec && (!best || t > best.epochSec)) {
        best = { year: y, index: i, name: JIE_NAMES[i], epochSec: t };
      }
    }
  }
  // 极端早于 1900 或多于 2100 的日期，兜底找当年前后。
  if (!best) {
    const y0 = year - 1;
    for (let i = 0; i < 12; i++) {
      for (const y of [y0, year]) {
        const t = jieAt(jie, y, i);
        if (t <= epochSec && (!best || t > best.epochSec)) best = { year: y, index: i, name: JIE_NAMES[i], epochSec: t };
      }
    }
  }
  return best;
}

function pillar(label, stemIdx, branchIdx) {
  return {
    label,
    stem: STEMS[stemIdx],
    branch: BRANCHES[branchIdx],
    stemIndex: stemIdx,
    branchIndex: branchIdx,
    gz: STEMS[stemIdx] + BRANCHES[branchIdx],
    stemElement: STEM_ELEMENTS[stemIdx],
    branchElement: BRANCH_ELEMENTS[branchIdx],
    zodiac: ZODIAC[branchIdx],
  };
}

/**
 * 由任一时刻排出四柱与相关气势信息。
 * @param {Date|number|string} input
 * @param {{startYear:number,endYear:number,table:number[][]}} jie
 */
export function getPillars(input, jie) {
  const date = input instanceof Date ? input : new Date(input);
  const ms = date.getTime();
  if (!Number.isFinite(ms)) throw new Error('无效的时间');
  if (!jie || !Array.isArray(jie.table)) throw new Error('缺少节气表');

  const bj = toBeijingParts(ms);
  const epochSec = ms / 1000;
  const current = latestJie(epochSec, jie);

  // 年柱：立春换年。小寒之后、立春之前仍属上一年。
  const solarYear = current.index === 0 ? current.year - 1 : current.year;
  const yearIndex = mod(solarYear - 4, 60);
  const yearStemIdx = yearIndex % 10;
  const yearBranchIdx = yearIndex % 12;

  // 月柱：小寒→丑，立春→寅，…，大雪→子。
  const monthBranchIdx = (current.index + 1) % 12;
  const monthOrderFromYin = mod(monthBranchIdx - 2, 12);
  const monthStemIdx = mod((yearStemIdx % 5) * 2 + 2 + monthOrderFromYin, 10);

  // 日柱：子初换日，故 23:00 之后按次日日柱。
  let effectiveDayNumber = dayOfMonth(bj.year, bj.month, bj.day);
  if (bj.hour >= 23) effectiveDayNumber += 1;
  const effective = civilFromDayNumber(effectiveDayNumber);
  const dayIndex = mod(effectiveDayNumber + 2440588 + 49, 60);
  const dayStemIdx = dayIndex % 10;
  const dayBranchIdx = dayIndex % 12;

  // 时柱：时支以两小时为一辰，时干依五鼠遁（用换日后的日干）。
  const hourBranchIdx = Math.floor(((bj.hour + 1) % 24) / 2);
  const hourStemIdx = mod((dayStemIdx % 5) * 2 + hourBranchIdx, 10);

  const year = pillar('年柱', yearStemIdx, yearBranchIdx);
  const month = pillar('月柱', monthStemIdx, monthBranchIdx);
  const day = pillar('日柱', dayStemIdx, dayBranchIdx);
  const hour = pillar('时柱', hourStemIdx, hourBranchIdx);
  const pillars = { year, month, day, hour };

  // 旬空：由日柱所在旬推得两个空亡地支。
  const xun = Math.floor(dayIndex / 10);
  const emptyBranchIndices = [mod(10 - 2 * xun, 12), mod(11 - 2 * xun, 12)];
  const emptyBranches = emptyBranchIndices.map((i) => BRANCHES[i]);

  const wuxing = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of Object.values(pillars)) {
    wuxing[p.stemElement] += 1;
    wuxing[p.branchElement] += 1;
  }

  const dateText = `${bj.year}年${pad2(bj.month)}月${pad2(bj.day)}日 ${pad2(bj.hour)}:${pad2(bj.minute)}`;
  return {
    timezone: 'Asia/Shanghai',
    utcOffsetMinutes: 480,
    createdAt: ms,
    civil: bj,
    dateText,
    weekday: WEEKDAYS[bj.weekday],
    pillars,
    yearIndex,
    solarYear,
    monthBranchIdx,
    monthOrderFromYin,
    dayIndex,
    xun,
    emptyBranchIndices,
    emptyBranches,
    wuxing,
    latestJie: {
      name: current.name,
      year: current.year,
      epochSec: current.epochSec,
      atText: formatBeijingDateTime(current.epochSec * 1000),
      approx: !(jie && current.year >= jie.startYear && current.year <= jie.endYear),
    },
    hourBranchIdx,
    dayRolled: bj.hour >= 23,
    effectiveDate: effective,
    rules: ['以北京时间（UTC+8）排盘', '年柱以立春为界', '月柱以十二节为界', '日柱子初（23:00）换日'],
  };
}

export function formatBeijingDateTime(ms, withSeconds = false) {
  const p = toBeijingParts(ms);
  const base = `${p.year}年${pad2(p.month)}月${pad2(p.day)}日 ${pad2(p.hour)}:${pad2(p.minute)}`;
  return withSeconds ? `${base}:${pad2(p.second)}` : base;
}

export function formatCompactDate(ms) {
  const p = toBeijingParts(ms);
  return `${p.year}.${pad2(p.month)}.${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function pillarText(pillars) {
  const p = pillars && pillars.pillars ? pillars.pillars : pillars;
  return `${p.year.gz}年 ${p.month.gz}月 ${p.day.gz}日 ${p.hour.gz}时`;
}

export function jieDisplayName(name) {
  return JIE_NAMES.includes(name) ? name : name || '';
}
