// 三才六爻的排盘核心：定位、纳甲、六亲、六神、世应、之卦与互错综。
// 三才定位沿用《说卦》「兼三才而两之」：初、二为地，三、四为人，五、上为天。
import { BRANCHES, BRANCH_ELEMENTS, STEMS, STEM_ELEMENTS } from './cal.js';

export const TRIGRAMS = {
  乾: { bits: '111', symbol: '☰', element: '金', nature: '天' },
  兑: { bits: '110', symbol: '☱', element: '金', nature: '泽' },
  离: { bits: '101', symbol: '☲', element: '火', nature: '火' },
  震: { bits: '100', symbol: '☳', element: '木', nature: '雷' },
  巽: { bits: '011', symbol: '☴', element: '木', nature: '风' },
  坎: { bits: '010', symbol: '☵', element: '水', nature: '水' },
  艮: { bits: '001', symbol: '☶', element: '土', nature: '山' },
  坤: { bits: '000', symbol: '☷', element: '土', nature: '地' },
};
export const TRIGRAM_ORDER = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];

/** 三才位，按自上而下呈现；pair 为自下而上的两爻（1 基）。 */
export const TALENTS = [
  { key: '天', label: '天位', range: '五爻 · 上爻', indices: [5, 6], domain: '时势与大环境' },
  { key: '人', label: '人位', range: '三爻 · 四爻', indices: [3, 4], domain: '人心与选择' },
  { key: '地', label: '地位', range: '初爻 · 二爻', indices: [1, 2], domain: '根基与资源' },
];

export const TALENT_STATES = {
  天: {
    taiyang: { label: '太阳', short: '时势开朗', read: '时机明朗，外部条件较能配合，适合趁势推进；越顺越要防盛极而躁。' },
    shaoyin: { label: '少阴', short: '明中藏变', read: '时势表面平缓，内里却有暗流；别只看热闹，要留意节奏与未说出口的条件。' },
    shaoyang: { label: '少阳', short: '气机初动', read: '时机刚起，尚在酝酿；可先小步试探，不必一开始就全押。' },
    taiyin: { label: '太阴', short: '时未至', read: '外部气机偏静，时机未熟；先收敛蓄力，少做逆势硬推。' },
  },
  人: {
    taiyang: { label: '太阳', short: '众志成城', read: '人心齐、主观能动性强，有人可以一起扛事；也要听得进不同声音，防刚愎。' },
    shaoyin: { label: '少阴', short: '内刚外柔', read: '内心有主见，对外能柔和；宜以柔济刚，把真实想法说清楚，而不是一味迁就。' },
    shaoyang: { label: '少阳', short: '外进内未定', read: '表面积极，内里还没完全定下来；先安己心、对齐期待，再带人向前。' },
    taiyin: { label: '太阴', short: '静默少动', read: '人心偏静，彼此可能在观望；别让沉默代替表态，多沟通、多借力。' },
  },
  地: {
    taiyang: { label: '太阳', short: '根基厚实', read: '资源与基础较扎实，执行力也在；稳中求进，不必事事控制。' },
    shaoyin: { label: '少阴', short: '内实外柔', read: '根基有底而外显不张扬，适合把功夫下在日常，把基础守好再图进。' },
    shaoyang: { label: '少阳', short: '新芽初萌', read: '根基里已有新意，但还没长成；先培育与验证，少催熟、少透支。' },
    taiyin: { label: '太阴', short: '静蓄待发', read: '基本盘偏静、资源偏紧；先收敛整合，把自己的地盘照顾好。' },
  },
};

// 纳甲：内卦三爻 / 外卦三爻各自的天干与地支（自下而上）。
export const NAJIA = {
  乾: { innerStem: '甲', outerStem: '壬', innerBranches: ['子', '寅', '辰'], outerBranches: ['午', '申', '戌'] },
  坤: { innerStem: '乙', outerStem: '癸', innerBranches: ['未', '巳', '卯'], outerBranches: ['丑', '亥', '酉'] },
  震: { innerStem: '庚', outerStem: '庚', innerBranches: ['子', '寅', '辰'], outerBranches: ['午', '申', '戌'] },
  巽: { innerStem: '辛', outerStem: '辛', innerBranches: ['丑', '亥', '酉'], outerBranches: ['未', '巳', '卯'] },
  坎: { innerStem: '戊', outerStem: '戊', innerBranches: ['寅', '辰', '午'], outerBranches: ['申', '戌', '子'] },
  离: { innerStem: '己', outerStem: '己', innerBranches: ['卯', '丑', '亥'], outerBranches: ['酉', '未', '巳'] },
  艮: { innerStem: '丙', outerStem: '丙', innerBranches: ['辰', '午', '申'], outerBranches: ['戌', '子', '寅'] },
  兑: { innerStem: '丁', outerStem: '丁', innerBranches: ['巳', '卯', '丑'], outerBranches: ['亥', '酉', '未'] },
};

export const SIX_SPIRITS = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
const SPIRIT_START = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5]; // 甲乙青龙、丙丁朱雀、戊勾陈、己螣蛇、庚辛白虎、壬癸玄武

const GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const CONTROLS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

export const BRANCH_CLASH = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
export const BRANCH_HARMONY = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };

export function isClash(a, b) { return BRANCH_CLASH[a] === b; }
export function isHarmony(a, b) { return BRANCH_HARMONY[a] === b; }

export function elementRelation(a, b) {
  if (a === b) return '比和';
  if (GENERATES[a] === b) return `${a}生${b}`;
  if (GENERATES[b] === a) return `${b}生${a}`;
  if (CONTROLS[a] === b) return `${a}克${b}`;
  if (CONTROLS[b] === a) return `${b}克${a}`;
  return '比和';
}

export function relativeOf(palaceElement, branchElement) {
  if (branchElement === palaceElement) return '兄弟';
  if (GENERATES[branchElement] === palaceElement) return '父母';
  if (GENERATES[palaceElement] === branchElement) return '子孙';
  if (CONTROLS[branchElement] === palaceElement) return '官鬼';
  if (CONTROLS[palaceElement] === branchElement) return '妻财';
  return '兄弟';
}

export function lineNature(value) {
  switch (value) {
    case 6: return { value: 6, yinYang: 'yin', isYang: false, moving: true, name: '老阴', full: '老阴 · 动', short: '老阴' };
    case 7: return { value: 7, yinYang: 'yang', isYang: true, moving: false, name: '少阳', full: '少阳 · 静', short: '少阳' };
    case 8: return { value: 8, yinYang: 'yin', isYang: false, moving: false, name: '少阴', full: '少阴 · 静', short: '少阴' };
    case 9: return { value: 9, yinYang: 'yang', isYang: true, moving: true, name: '老阳', full: '老阳 · 动', short: '老阳' };
    default: return { value: value ?? 7, yinYang: 'yang', isYang: true, moving: false, name: '少阳', full: '少阳 · 静', short: '少阳' };
  }
}

function bitAt(binary, indexOneBased) {
  return binary[indexOneBased - 1];
}

function flipBit(binary, indexZeroBased) {
  const arr = binary.split('');
  arr[indexZeroBased] = arr[indexZeroBased] === '1' ? '0' : '1';
  return arr.join('');
}

export function valuesToBinary(values) {
  return values.map((v) => (v === 7 || v === 9 ? '1' : '0')).join('');
}

export function movingPositionsFromValues(values) {
  return values.map((v, i) => (v === 6 || v === 9 ? i + 1 : 0)).filter(Boolean);
}

export function applyMoves(binary, movingPositions) {
  const set = new Set(movingPositions);
  return binary.split('').map((b, i) => (set.has(i + 1) ? (b === '1' ? '0' : '1') : b)).join('');
}

/**
 * 动爻保底：时占六爻皆静时，用日支、时支的支序之和（子=0…亥=11）定一发动之爻。
 * 只把静爻变为老阳 / 老阴，不改本卦，只补出之卦；传 enabled=false 则严格保留古法结果。
 */
export function applyMovingGuard(values, pillars, { enabled = true } = {}) {
  const next = values.slice();
  if (!enabled) return { values: next, applied: false, index: -1 };
  if (next.some((value) => value === 6 || value === 9)) return { values: next, applied: false, index: -1 };
  const p = pillars && pillars.pillars ? pillars.pillars : pillars;
  if (!p || !p.day || !p.hour) throw new Error('缺少日支、时支，无法施行动爻保底');
  const index = ((p.day.branchIndex + p.hour.branchIndex) % 6 + 6) % 6;
  if (next[index] === 7) next[index] = 9;
  else if (next[index] === 8) next[index] = 6;
  return { values: next, applied: true, index };
}

/** 由三才两爻的阴阳组合得四象：taiyang=11, shaoyin=10, shaoyang=01, taiyin=00（自下而上）。 */
export function pairState(bottomBit, topBit) {
  if (bottomBit === '1' && topBit === '1') return 'taiyang';
  if (bottomBit === '1' && topBit === '0') return 'shaoyin';
  if (bottomBit === '0' && topBit === '1') return 'shaoyang';
  return 'taiyin';
}

export function talentForLine(index) {
  if (index <= 2) return '地';
  if (index <= 4) return '人';
  return '天';
}

/** 生成八宫世应表，并校验《京房八宫卦次》。 */
export function computeShiYing(hexagrams) {
  const byBinary = new Map(hexagrams.map((h) => [h.binary, h]));
  const result = new Map();
  const shiOrder = [6, 1, 2, 3, 4, 5, 4, 3];
  for (const palace of TRIGRAM_ORDER) {
    let b = TRIGRAMS[palace].bits + TRIGRAMS[palace].bits;
    const sequence = [b];
    for (const line of [0, 1, 2, 3, 4]) {
      b = flipBit(b, line);
      sequence.push(b);
    }
    b = flipBit(b, 3); // 游魂：五世卦再变第四爻
    sequence.push(b);
    b = flipBit(flipBit(flipBit(b, 0), 1), 2); // 归魂：游魂卦内卦三爻全变
    sequence.push(b);
    sequence.forEach((binary, idx) => {
      const hex = byBinary.get(binary);
      if (!hex) throw new Error(`八宫世应排列未找到卦象 ${binary}`);
      if (hex.palace !== `${palace}宫`) throw new Error(`八宫所属校验失败：${hex.fullName} 应为 ${palace}宫，实为 ${hex.palace}`);
      if (result.has(hex.id)) throw new Error(`八宫世应重复：${hex.fullName}`);
      const shi = shiOrder[idx];
      result.set(hex.id, { shi, ying: ((shi + 2) % 6) + 1, palaceIndex: idx });
    });
  }
  if (result.size !== hexagrams.length) throw new Error('世应表未覆盖全部六十四卦');
  return result;
}

export function createHexStore(hexagrams) {
  const byBinary = {};
  const byId = {};
  const byName = {};
  for (const h of hexagrams) {
    byBinary[h.binary] = h;
    byId[h.id] = h;
    byName[h.fullName] = h;
    byName[h.name] = h;
  }
  const shiYing = computeShiYing(hexagrams);
  return { list: hexagrams, byBinary, byId, byName, shiYing };
}

/** 变卦、互卦、错卦、综卦。 */
export function relatedHexes(hex, store) {
  const b = hex.binary;
  const hu = [b[1], b[2], b[3], b[2], b[3], b[4]].join('');
  return {
    hu: store.byBinary[hu],
    cuo: store.byBinary[b.split('').map((x) => (x === '1' ? '0' : '1')).join('')],
    zong: store.byBinary[b.split('').reverse().join('')],
  };
}

export function analyzeWuxing(counts) {
  const entries = Object.entries(counts).map(([element, count]) => ({ element, count }));
  const total = entries.reduce((sum, e) => sum + e.count, 0);
  const max = Math.max(...entries.map((e) => e.count));
  const min = Math.min(...entries.map((e) => e.count));
  return {
    entries,
    total,
    max,
    min,
    dominant: entries.filter((e) => e.count === max).map((e) => e.element),
    lacking: entries.filter((e) => e.count === 0).map((e) => e.element),
    strongest: [...entries].sort((a, b) => b.count - a.count || '木火土金水'.indexOf(a.element) - '木火土金水'.indexOf(b.element)),
  };
}

function getNajiaLine(hex, indexZeroBased) {
  const lower = indexZeroBased < 3;
  const trigramName = lower ? hex.lower : hex.upper;
  const nj = NAJIA[trigramName];
  const branch = lower ? nj.innerBranches[indexZeroBased] : nj.outerBranches[indexZeroBased - 3];
  const stem = lower ? nj.innerStem : nj.outerStem;
  return { stem, branch, stemElement: STEM_ELEMENTS[STEMS.indexOf(stem)], branchElement: BRANCH_ELEMENTS[BRANCHES.indexOf(branch)] };
}

function buildBaseLines(hex, pillars, shiYingInfo, values) {
  const p = pillars.pillars || pillars;
  const dayStemIdx = p.day.stemIndex;
  const dayBranch = p.day.branch;
  const monthBranch = p.month.branch;
  const empties = pillars.emptyBranches || [];
  const spiritStart = SPIRIT_START[dayStemIdx];
  return hex.yaos.map((y, i) => {
    const idx = i + 1;
    const najia = getNajiaLine(hex, i);
    const isYang = hex.binary[i] === '1';
    const val = Array.isArray(values) ? values[i] : (isYang ? 7 : 8);
    const nature = lineNature(val);
    const tags = [];
    if (najia.branch === monthBranch) tags.push('临月建');
    if (isClash(najia.branch, monthBranch)) tags.push('月破');
    if (najia.branch === dayBranch) tags.push('临日辰');
    if (isClash(najia.branch, dayBranch)) tags.push('日冲');
    if (isHarmony(najia.branch, dayBranch)) tags.push('日合');
    if (empties.includes(najia.branch)) tags.push('旬空');
    return {
      ...y,
      index: idx,
      value: val,
      isYang,
      moving: nature.moving,
      nature: nature.name,
      natureFull: nature.full,
      talent: talentForLine(idx),
      talentLabel: talentForLine(idx) + '位',
      stem: najia.stem,
      branch: najia.branch,
      stemElement: najia.stemElement,
      branchElement: najia.branchElement,
      branchIndex: BRANCHES.indexOf(najia.branch),
      najia: najia.stem + najia.branch,
      relative: relativeOf(hex.palaceElement, najia.branchElement),
      spirit: SIX_SPIRITS[(spiritStart + i) % 6],
      isShi: shiYingInfo.shi === idx,
      isYing: shiYingInfo.ying === idx,
      shiYing: shiYingInfo.shi === idx ? '世' : shiYingInfo.ying === idx ? '应' : '',
      tags,
    };
  });
}

function buildTalentStates(baseHex, lines, movingPositions) {
  return TALENTS.map((t) => {
    const [lo, hi] = t.indices;
    const bottomBit = baseHex.binary[lo - 1];
    const topBit = baseHex.binary[hi - 1];
    const stateKey = pairState(bottomBit, topBit);
    const state = TALENT_STATES[t.key][stateKey];
    const groupLines = lines.filter((l) => t.indices.includes(l.index));
    const pairMoving = groupLines.filter((l) => l.moving).map((l) => l.position);
    return {
      ...t,
      stateKey,
      stateLabel: state.label,
      short: state.short,
      read: state.read,
      bits: [bottomBit, topBit],
      lines: groupLines,
      movingPositionsInPair: pairMoving,
    };
  });
}

/**
 * 依据六爻值（6/7/8/9，自下而上）排成完整卦盘。
 */
export function buildChart({ values, store, pillars }) {
  if (!Array.isArray(values) || values.length !== 6) throw new Error('六爻值须为六个 6–9 的整数');
  const clean = values.map(Number);
  if (clean.some((v) => ![6, 7, 8, 9].includes(v))) throw new Error('六爻值须为 6、7、8、9');
  const baseBinary = valuesToBinary(clean);
  const baseHex = store.byBinary[baseBinary];
  if (!baseHex) throw new Error('未找到对应卦象');
  const movingPositions = movingPositionsFromValues(clean);
  const changedBinary = applyMoves(baseBinary, movingPositions);
  const changedHex = movingPositions.length ? store.byBinary[changedBinary] : null;
  const sy = store.shiYing.get(baseHex.id);
  const lines = buildBaseLines(baseHex, pillars, sy, clean);
  const talents = buildTalentStates(baseHex, lines, movingPositions);
  const related = relatedHexes(baseHex, store);
  const yongCi = movingPositions.length === 6 ? (baseHex.yongCi || null) : null;
  const shiLine = lines[sy.shi - 1];
  const yingLine = lines[sy.ying - 1];
  const relation = elementRelation(shiLine.branchElement, yingLine.branchElement);
  const branchRelation = shiLine.branch === yingLine.branch ? '同支' : isHarmony(shiLine.branch, yingLine.branch) ? '六合' : isClash(shiLine.branch, yingLine.branch) ? '六冲' : '无合冲';
  const wuxing = analyzeWuxing(pillars.wuxing);

  let changeRule;
  switch (movingPositions.length) {
    case 0: changeRule = { key: 'static', title: '六爻皆静', description: '以本卦卦辞、大象为主。局面相对稳定，先照见当下，不必为变而变。' }; break;
    case 1: changeRule = { key: 'one', title: '一爻独动', description: '重看这一爻的爻辞。它是此局最清晰的变点，本卦为始、之卦为归。' }; break;
    case 2: changeRule = { key: 'two', title: '二爻同动', description: '兼看两爻，以上爻为主。两处变化彼此牵动，本卦与之卦并参。' }; break;
    case 3: changeRule = { key: 'three', title: '三爻同动', description: '本卦与之卦的卦辞并参：本卦看当下，之卦看趋势。' }; break;
    case 4: case 5: changeRule = { key: 'many', title: '动爻较多', description: '局面正在换轨。先守可守之处，再谈进取，以本卦与之卦的大势合参。' }; break;
    default: changeRule = { key: 'all', title: '六爻皆动', description: '六位皆变。看本卦与之卦的首尾转折；乾坤全动，并参用九、用六。' };
  }

  return {
    values: clean,
    binary: baseBinary,
    baseHex,
    changedBinary,
    changedHex,
    movingPositions,
    movingCount: movingPositions.length,
    movingLines: lines.filter((l) => l.moving),
    lines,
    talents,
    related,
    shi: sy.shi,
    ying: sy.ying,
    shiLine,
    yingLine,
    shiYingBranchRelation: branchRelation,
    shiYingElementRelation: relation,
    yongCi,
    changeRule,
    wuxing,
  };
}

export function formatNumericList(arr) {
  return arr.join('、');
}

export function lineIndexText(index) {
  return ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][index - 1] || '';
}
