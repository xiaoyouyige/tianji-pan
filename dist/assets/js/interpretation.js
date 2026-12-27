// 「三才自解」：以卦象、动爻、三才、四柱五行与世应为素材，按规则即时成文。
// 这不是固定签文，也不声称能预测事实；它是把《周易》的象意翻译成可自省、可行动的语言。

export const CATEGORIES = [
  {
    id: 'general', label: '综合', hint: '如：面对眼前的转折，我最该先看清什么？',
    frame: '放回日常，这一卦先邀请你分清：哪些是能掌控的，哪些只能等待，哪些其实不必再耗神。',
    actions: [
      '把所问之事写成一句事实，再写下一步可执行的小动作。',
      '把注意力从“结果会不会好”移回“今天能做对什么”。',
      '给自己设一个复盘时点，在此之前不反复推翻已想清的决定。',
    ],
    reflection: '若把「{theme}」看作一面镜子，它照见了我哪一处惯性？',
    note: '传统文化体验，仅供参考与自我觉察，不构成任何专业建议。',
  },
  {
    id: 'career', label: '事业', hint: '如：这个项目接下来该如何推进？',
    frame: '事业上，这一卦不作“成败判决”，而是提示你此刻更该把力气花在哪个环节：位置、协作、节奏，还是交付。',
    actions: [
      '列出这件事的目标、关键相关人与最近一个可交付节点。',
      '把“我能决定 / 需协商 / 暂不能控”各写一条，先处理第一类。',
      '在重要沟通后补一封简短确认，留下共同理解。',
    ],
    reflection: '如果不再用忙碌证明自己，这份工作此刻真正需要我承担的是什么？',
    note: '传统文化体验，仅供参考与自我觉察，不替代职业、法律或商业专业判断。',
  },
  {
    id: 'study', label: '学业', hint: '如：下一阶段的学习，该把力气放在哪里？',
    frame: '学业上，重点不在求一个“押题吉兆”，而在找到真正卡住理解的那一步，把知识变成能复述、能运用的东西。',
    actions: [
      '用自己的话复述今天最关键的一点，找出讲不清的地方。',
      '把复习任务切成二十五分钟可完成的小块，先做最薄弱的一块。',
      '找一位可信的老师或同伴核对理解，别独自死磕。',
    ],
    reflection: '我此刻是在求知，还是在用焦虑代替行动？',
    note: '传统文化体验，仅供参考与自我觉察，不替代教师、升学或专业学习建议。',
  },
  {
    id: 'wealth', label: '财运', hint: '如：面对这笔投入，我该先核对什么？', warn: true,
    frame: '财务上，此卦只作传统象意的文化参照，不提供投资或借贷结论；把它当作一次提醒：先看现金流与风险边界，再看机会。',
    actions: [
      '列出这笔钱的用途、期限与最坏情况下的承受力。',
      '把冲动决策延后一天，再做一次冷静复核。',
      '核对合同、费用与退出条件；不懂的部分先问清楚。',
    ],
    reflection: '我追的是长期价值，还是“立刻翻盘”的安心感？',
    note: '本页不构成投资、借贷或税务建议。重大财务决定请独立核实，并咨询有资质的专业人士。',
  },
  {
    id: 'love', label: '感情', hint: '如：这段关系里，我真正需要说清什么？',
    frame: '感情里，这一卦不是替对方下结论，而是邀请你看清彼此的节奏、边界与真实期待。',
    actions: [
      '用“我感到……我需要……”表达一次真实需求，不指责、不试探。',
      '把猜测换成一次直接但温和的确认。',
      '先照顾好自己的节奏，再决定靠近、等待或退让。',
    ],
    reflection: '我想要的，是一段怎样的关系？我愿意为它承担什么，又不愿放弃什么？',
    note: '传统文化体验，仅供参考与自我觉察。关系与人身安全议题，请优先依靠现实支持与专业帮助。',
  },
  {
    id: 'travel', label: '出行', hint: '如：这趟行程，行前最该留意什么？', warn: true,
    frame: '出行上，卦象可作心境与节奏的参照，但不能替代天气、交通与安全信息；行前核对，途中留余地。',
    actions: [
      '核对证件、天气、交通与住宿信息，准备一个备选方案。',
      '重要行程留出缓冲，不把计划排到毫无余地。',
      '把位置与行程告知一位可信任的人，保持联络。',
    ],
    reflection: '我是在出发，还是在逃离？这趟行程真正想带回什么？',
    note: '出行请以官方天气、交通与安全信息为准；本页不替代现实判断与安全准备。',
  },
  {
    id: 'health', label: '健康', hint: '如：最近身心提醒我放慢哪一步？', warn: true,
    frame: '健康议题上，这一卦仅作文化陪伴与自我觉察，不构成医疗意见，也不能用于诊断、用药或替代就医。',
    actions: [
      '如有持续或明显不适，请及时咨询正规医疗专业人员。',
      '今天先记录睡眠、饮食与情绪三项真实情况，不作过度解读。',
      '把可执行的小事先做好：规律作息、适量饮水、按医嘱处理。',
    ],
    reflection: '在身体发出更强烈的信号之前，我是否已经很久没有好好听它说话？',
    note: '本页不构成医疗意见，不能用于诊断、用药或替代就医。如有不适，请及时联系正规医疗专业人员。',
  },
];

export function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
}

const POSITION_ADVICE = {
  1: '初爻主事之始。此爻提醒你：先辨明起点与身份，慎始而不冒进，后面的路才稳。',
  2: '二爻居内卦之中，主内在的落实与协作。此爻提醒你：守中、务实，把关系与基本功做扎实。',
  3: '三爻是内外卦交界，最易进退失据。此爻提醒你：先自省、再行动，避免因急切而失位。',
  4: '四爻由内向外，环境与角色正在切换。此爻提醒你：审时借势、谨慎表态，别越位也别退缩。',
  5: '五爻为尊位，常是局面的关键。此爻提醒你：以中正和担当成事，影响力越大越要谦和。',
  6: '上爻主事之终与物极之处。此爻提醒你：及时收束、反身而行，防止用力过猛。',
};

const POSITION_ACTIONS = {
  1: '把第一步缩小到明天就能完成的一个动作，先做，再谈后面的十步。',
  2: '找一位可信任的同伴或同事对齐目标与分工，别独自揣测。',
  3: '在表态或做决定前留出一晚复核：不自责，也不逃避。',
  4: '先确认自己的角色与权限，再决定向前一步还是暂退半步。',
  5: '抓住关键节点，同时主动听取一位不同意见者的话。',
  6: '给这件事设一个收束点，及时复盘，不恋战也不拖延。',
};

const SHI_RELATIVE_READING = {
  父母: '世持父母，重信息、凭据、长辈或制度支持；先把资料与规则备齐，再谈推进。',
  兄弟: '世持兄弟，同辈、竞争与协作的力量明显；可借伙伴之力，也要先谈清分工与利益。',
  子孙: '世持子孙，重表达、创造与舒展；先让事情变得更通透，别把结果绷得太紧。',
  妻财: '世持妻财，重实际资源与回报；把投入、成本与分配说清，避免只用感觉评估。',
  官鬼: '世持官鬼，责任、压力或规则感较强；先厘清权责与边界，不把压力都揽在自己身上。',
};

const DOMINANT_ADVICE = {
  木: '木的生机与规划力较足，但容易同时铺开太多方向；宜用“金”的边界删繁，用“火”的表达把计划说清。',
  火: '火的热情与表达力较足，但节奏容易过急；宜用“水”的沉静调节，用“土”的落实把热度变成成果。',
  土: '土的稳定与承载力较足，但容易固守或包揽；宜用“木”的规划疏通，用“金”的边界学会取舍。',
  金: '金的判断与规则感较足，但容易过刚或苛责；宜用“水”的柔性沟通，用“火”的温度留出余地。',
  水: '水的观察与变通力较足，但想法多、易犹疑；宜用“土”的边界聚焦，用“木”的行动把思路长成路径。',
};

const LACKING_ADVICE = {
  木: '木气不显：可主动补上“规划与生长”的一笔——给目标定一个可执行的下一步。',
  火: '火气不显：可主动补上“表达与行动”的一笔——把想法说出来，并设下明确期限。',
  土: '土气不显：可主动补上“稳定与兑现”的一笔——把承诺写进日程与预算。',
  金: '金气不显：可主动补上“边界与决断”的一笔——列出不可妥协的底线，做一次减法。',
  水: '水气不显：可主动补上“观察与变通”的一笔——表态前多问一句，给计划留一个备选。',
};

const TALENT_PRACTICE = {
  天: '落到行动：先确认时机与规则，再决定投入多少。',
  人: '落到行动：把期待、边界与分工说清楚。',
  地: '落到行动：盘点时间、金钱、身体与可借用的资源。',
};

function stripXiang(text) {
  return String(text || '').replace(/^象曰：/, '').replace(/^彖曰：/, '');
}

export function normalizeQuestion(q) {
  return String(q ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

export function quoteQuestion(q, max = 48) {
  const clean = normalizeQuestion(q);
  if (!clean) return '';
  return clean.length > max ? clean.slice(0, max).replace(/[，,、；;：:。\s]+$/, '') + '…' : clean;
}

function excerptLineSignals(text) {
  const patterns = ['元吉', '大吉', '无不利', '无攸利', '利见大人', '不利', '无咎', '悔亡', '无悔', '吉', '凶', '吝', '厉', '利', '亨', '贞', '孚'];
  const result = [];
  let rest = String(text || '');
  for (const word of patterns) {
    if (rest.includes(word)) {
      result.push(word);
      rest = rest.split(word).join('□');
    }
  }
  return result;
}

function shiYingRelationText(chart) {
  const br = chart.shiYingBranchRelation;
  if (br === '六合') return '世应地支相合，彼此较容易找到共同语言，合作与沟通有转圜空间。';
  if (br === '六冲') return '世应地支相冲，立场、节奏或利益点存在拉扯；先把目标与边界对齐，再谈靠近。';
  const rel = chart.shiYingElementRelation;
  if (rel === '比和') return '世应五行比和，双方同频之处较多，容易达成一致；也要防一起忽略盲点。';
  if (rel.includes('生')) {
    const [a, b] = rel.split('生');
    return a === chart.shiLine.branchElement
      ? '世生应，我方较愿意投入与迁就；要确认这份付出是否有回应、有边界。'
      : '应生世，对方或外部条件较能给你支持；别因为不好意思而拒绝可用之力。';
  }
  if (rel.includes('克')) {
    const [a] = rel.split('克');
    return a === chart.shiLine.branchElement
      ? '世克应，我方较容易掌握主动；主动权是责任，不是压制对方的理由。'
      : '应克世，对方或环境带来的压力较明显；先稳住节奏，把条件与底线谈清。';
  }
  return '';
}

/**
 * 生成一份完整的「三才自解」。
 * @param {object} chart buildChart() 的结果
 * @param {object} pillars getPillars() 的结果
 * @param {{question?: string, categoryId?: string}} options
 */
export function generateReading(chart, pillars, options = {}) {
  const question = normalizeQuestion(options.question);
  const category = getCategory(options.categoryId);
  const hex = chart.baseHex;
  const changed = chart.changedHex;
  const qShort = quoteQuestion(question);
  const theme = hex.theme;
  const themeText = theme.join('、');

  const opening = [];
  opening.push(qShort
    ? `你问「${qShort}」，此刻得《${hex.fullName}》第 ${hex.id} 卦。「${hex.tone}」是这一卦的气象，象眼在：${hex.essence}`
    : `此刻得《${hex.fullName}》第 ${hex.id} 卦。「${hex.tone}」是这一卦的气象，象眼在：${hex.essence}`);
  opening.push(`卦辞说：「${hex.guaCi}」大象说：「${stripXiang(hex.daXiang)}」${category.frame}`);
  opening.push(`这一卦的气机可落在「${themeText}」。${hex.guidance} 同时要留意：${hex.caution}`);

  const talents = chart.talents.map((t) => {
    const pairMoving = t.movingPositionsInPair || [];
    let changeNote = '';
    if (pairMoving.length === 1) changeNote = `此位有动爻（${pairMoving[0]}），这一层不是定局；变化的意义，要结合该爻爻辞来看。`;
    if (pairMoving.length === 2) changeNote = '此位两爻皆动，变化较急；既看本位的状态，也要回到动爻爻辞里找分寸。';
    return {
      ...t,
      readText: `${t.key}位（${t.range}）得「${t.stateLabel}」之象：${t.short}。${t.read}`,
      changeNote,
      practice: TALENT_PRACTICE[t.key],
    };
  });

  // 五行
  const wx = chart.wuxing;
  const countsText = wx.entries.map((e) => `${e.element} ${e.count}`).join(' · ');
  const dominant = wx.dominant;
  const lacking = wx.lacking;
  const wuxingParagraphs = [];
  wuxingParagraphs.push(`四柱明现八字中，五行计数为 ${countsText}（合计 8 字）。其中${dominant.join('、')}相对偏显。${dominant.map((element) => DOMINANT_ADVICE[element]).join(' ')}`);
  if (lacking.length) {
    wuxingParagraphs.push(`明现五行里缺${lacking.join('、')}。这不等于“缺福”，只提示可把相应的品质有意识地补进日常：${lacking.map((e) => LACKING_ADVICE[e]).join(' ')}`);
  } else {
    wuxingParagraphs.push('明现五行俱全，没有缺项；“俱全”不等于平均，关键仍落在具体的选择与行动上。');
  }
  // 世应
  const shi = chart.shiLine;
  const ying = chart.yingLine;
  const shiYingParagraphs = [];
  shiYingParagraphs.push(`世爻在${shi.position}（${shi.talent}位），纳 ${shi.najia}，为${shi.relative}；应爻在${ying.position}，纳 ${ying.najia}，为${ying.relative}。世为“我”的立场，应为对方或环境，两者合看，才知主动与条件如何相配。`);
  shiYingParagraphs.push(SHI_RELATIVE_READING[shi.relative]);
  shiYingParagraphs.push(shiYingRelationText(chart));
  if (shi.moving || ying.moving) {
    const bits = [];
    if (shi.moving) bits.push('世爻发动，你这一方的态度或行动正在改变，主动权较多在己；越主动，越要稳住节奏');
    if (ying.moving) bits.push('应爻发动，对方或外部环境正在变化，别只按旧印象判断');
    shiYingParagraphs.push(bits.join('；') + '。');
  }
  if (shi.tags.includes('旬空')) shiYingParagraphs.push('世爻逢旬空，内在可能还没完全定下来，或承诺尚未落地；先核实自己的真实意愿与条件。');
  if (ying.tags.includes('旬空')) shiYingParagraphs.push('应爻逢旬空，对方或外部条件可能尚不明朗，不宜把假设当成事实。');
  const shiYingSummary = { shi: { position: shi.position, najia: shi.najia, relative: shi.relative, moving: shi.moving }, ying: { position: ying.position, najia: ying.najia, relative: ying.relative, moving: ying.moving }, branchRelation: chart.shiYingBranchRelation, elementRelation: chart.shiYingElementRelation };

  // 变化
  const changeParagraphs = [];
  const movingLines = [];
  if (!changed) {
    changeParagraphs.push(`六爻皆静，本卦就是当下完整的一面镜子，没有额外的动爻催促你立刻转向。${hex.guidance} 把「${theme[0]}」用在一件具体的小事上，比追问一个绝对答案更有力量。`);
  } else {
    changeParagraphs.push(`本卦《${hex.fullName}》变为之卦《${changed.fullName}》。本卦像此刻的处境，之卦像气机流转的方向：${changed.essence} ${changed.guidance}`);
    if (chart.movingCount >= 3) changeParagraphs.push('动爻较多，说明局面并非单点微调，而是多处同时松动。先分清哪些变化由你发起、哪些只能顺势，不要用一股蛮力去按住所有变量。');
    if (chart.yongCi) changeParagraphs.push(`六爻皆动，依古法参看用辞——「${chart.yongCi.position}：${chart.yongCi.text}」`);
    for (const l of chart.movingLines) {
      const who = l.isShi ? '此爻为世爻，变化由己方而起，更需主动校准。' : l.isYing ? '此爻为应爻，对方或环境的变化值得留意。' : '';
      movingLines.push({
        index: l.index,
        position: l.position,
        text: l.text,
        xiang: stripXiang(l.xiang),
        comment: `${POSITION_ADVICE[l.index]} ${who}`.trim(),
        signals: excerptLineSignals(l.text),
        isShi: l.isShi,
        isYing: l.isYing,
        talent: l.talent,
      });
    }
  }

  // 行止建议
  const actions = [];
  actions.push(hex.guidance);
  actions.push(category.actions[(hex.id + chart.movingCount) % category.actions.length]);
  if (chart.movingCount) {
    const highestMoving = chart.movingLines[chart.movingLines.length - 1];
    actions.push(POSITION_ACTIONS[highestMoving.index]);
  } else {
    actions.push('设一个复盘时点；在此之前，不因一时情绪推翻已经想清的决定。');
  }

  const reflection = category.reflection.replaceAll('{theme}', theme[0]);
  let closing;
  if (changed) {
    closing = `之卦《${changed.fullName}》只是趋势的一帧，不是命令。把「${theme[0]}」落在今天能掌控的一小步上：${hex.guidance}`;
  } else {
    closing = `六爻皆静，象在当下。把「${themeText}」用进一件具体的小事，让卦象成为一面镜子，而不是替你作决定的签。`;
  }

  return {
    category,
    question: qShort,
    theme,
    opening,
    talents,
    wuxing: {
      paragraphs: wuxingParagraphs,
      counts: wx.entries,
      dominant,
      lacking,
      max: wx.max,
      total: wx.total,
    },
    shiYing: { paragraphs: shiYingParagraphs, summary: shiYingSummary },
    change: {
      title: chart.changeRule.title,
      rule: chart.changeRule.description,
      paragraphs: changeParagraphs,
      movingLines,
      yongCi: chart.yongCi,
      hasChange: Boolean(changed),
    },
    actions,
    reflection,
    closing,
    disclaimer: category.note,
  };
}

export function readingToText(record, reading, chart, pillars) {
  const lines = [];
  lines.push(`【天机盘 · 三才六爻】`);
  lines.push(`${pillars.dateText}（北京时间）`);
  lines.push(`四柱：${pillars.pillars.year.gz}年 ${pillars.pillars.month.gz}月 ${pillars.pillars.day.gz}日 ${pillars.pillars.hour.gz}时`);
  lines.push(`所问：${record.question || '（未写下具体问题）'}`);
  lines.push(`类别：${getCategory(record.categoryId).label}`);
  lines.push('');
  lines.push(`本卦：${chart.baseHex.fullName}（第${chart.baseHex.id}卦） ${chart.baseHex.symbol}`);
  if (chart.changedHex) lines.push(`之卦：${chart.changedHex.fullName}（第${chart.changedHex.id}卦） ${chart.changedHex.symbol}`);
  lines.push(`动爻：${chart.movingPositions.length ? chart.movingPositions.map((i) => chart.lines[i - 1].position).join('、') : '六爻皆静'}`);
  lines.push(`卦辞：${chart.baseHex.guaCi}`);
  lines.push(`大象：${chart.baseHex.daXiang}`);
  lines.push('');
  lines.push('—— 三才自解 ——');
  lines.push(reading.opening.join('\n'));
  lines.push('');
  for (const t of reading.talents) {
    lines.push(`${t.label}（${t.range}）· ${t.stateLabel} · ${t.short}\n${t.readText}`);
    if (t.changeNote) lines.push(t.changeNote);
  }
  lines.push('');
  lines.push('【变化】' + reading.change.title + '：' + reading.change.rule);
  lines.push(reading.change.paragraphs.join('\n'));
  for (const m of reading.change.movingLines) {
    lines.push(`${m.position}动：${m.text}（${m.comment}）`);
  }
  lines.push('');
  lines.push('【五行】' + reading.wuxing.paragraphs.join('\n'));
  lines.push('');
  lines.push('【世应】' + reading.shiYing.paragraphs.filter(Boolean).join('\n'));
  lines.push('');
  lines.push('【行止】');
  reading.actions.forEach((a, i) => lines.push(`${i + 1}. ${a}`));
  lines.push(`反躬自问：${reading.reflection}`);
  lines.push('');
  lines.push(reading.closing);
  if (record.note) lines.push('\n我的札记：' + record.note);
  lines.push('\n' + reading.disclaimer);
  return lines.join('\n');
}
