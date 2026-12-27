// 把一卦绘成 1080 × 1720 的「卦象卡」。纯 Canvas，不依赖外部图片或网络字体。
import { formatCompactDate } from './cal.js';

export const SHARE_CARD = { width: 1080, height: 1760 };

const SERIF = '"Noto Serif SC","Noto Serif CJK SC","Songti SC","STSong","SimSun",serif';
const KAI = '"Kaiti SC","STKaiti","KaiTi","楷体","Noto Serif SC",serif';
const SANS = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';

const P = {
  paper: '#f2ebdb',
  paperLight: '#fbf7ed',
  ink: '#28261f',
  inkSoft: '#504c40',
  muted: '#766d5b',
  cinnabar: '#a13f2c',
  jade: '#243f35',
  jadeDeep: '#1d352c',
  gold: '#d1b174',
  goldSoft: '#ecdfc5',
  line: 'rgba(54,45,26,.18)',
  card: '#f8f2e5',
};

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function setFont(ctx, size, family = SERIF, weight = 400) {
  ctx.font = `${weight} ${size}px ${family}`;
}

const OPENING = '（「“『【《〈';
const CLOSING = '，。！？、；：」”』】》）〉…,.!?;:';

/** 按像素宽度折行；标点不落单在行首。 */
export function wrapText(ctx, text, maxWidth) {
  const out = [];
  for (const rawPara of String(text ?? '').split('\n')) {
    const para = rawPara.replace(/\s+/g, ' ').trim();
    if (!para) { out.push(''); continue; }
    let line = '';
    for (const ch of Array.from(para)) {
      const candidate = line + ch;
      if (ctx.measureText(candidate).width <= maxWidth || !line) {
        line = candidate;
      } else if (CLOSING.includes(ch)) {
        line += ch;
        out.push(line.trimEnd());
        line = '';
      } else {
        out.push(line.trimEnd());
        line = OPENING.includes(ch) ? ch : ch.trimStart();
      }
    }
    if (line) out.push(line.trimEnd());
  }
  return out.filter((x, i, arr) => !(x === '' && i === arr.length - 1));
}

function fitLastLine(ctx, line, maxWidth) {
  if (ctx.measureText(line).width <= maxWidth) return line;
  const chars = Array.from(line);
  while (chars.length && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
  return chars.join('').trimEnd() + '…';
}

/** 在 (x, y) 起画多行文字；y 为首行基线。返回下一行的基线 y。 */
function drawParagraph(ctx, text, x, y, maxWidth, lineHeight, { maxLines = 3, align = 'left' } = {}) {
  const lines = wrapText(ctx, text, maxWidth);
  const clipped = lines.slice(0, maxLines);
  if (lines.length > maxLines && clipped.length) clipped[clipped.length - 1] = fitLastLine(ctx, clipped[clipped.length - 1], maxWidth);
  clipped.forEach((line, i) => {
    let drawX = x;
    if (align === 'right') drawX = x - ctx.measureText(line).width;
    if (align === 'center') drawX = x - ctx.measureText(line).width / 2;
    ctx.fillText(line, drawX, y + i * lineHeight);
  });
  return y + clipped.length * lineHeight;
}

function drawYao(ctx, cx, y, width, height, isYang, color, gap = 0.16) {
  ctx.fillStyle = color;
  const half = width / 2;
  const gapW = width * gap;
  if (isYang) {
    roundRect(ctx, cx - half, y, width, height, height / 2);
    ctx.fill();
  } else {
    const part = (width - gapW) / 2;
    roundRect(ctx, cx - half, y, part, height, height / 2);
    ctx.fill();
    roundRect(ctx, cx + half - part, y, part, height, height / 2);
    ctx.fill();
  }
}

function drawSeal(ctx, x, y, size, text) {
  roundRect(ctx, x, y, size, size, size * 0.17);
  ctx.fillStyle = P.cinnabar;
  ctx.fill();
  ctx.strokeStyle = 'rgba(252,241,221,.44)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x + size * 0.065, y + size * 0.065, size * 0.87, size * 0.87, size * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#f8edd7';
  setFont(ctx, Math.round(size * 0.65), KAI, 600);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + size / 2, y + size * 0.53);
}

function drawTalentCard(ctx, talent, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = P.card;
  ctx.fill();
  ctx.strokeStyle = 'rgba(149,121,76,.30)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();

  // 水印大字
  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.fillStyle = P.jade;
  setFont(ctx, 140, KAI, 600);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(talent.key, x + w - 14, y + h - 8);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = P.cinnabar;
  const header = `${talent.stateLabel} · ${talent.short}`;
  let headerSize = 29;
  setFont(ctx, headerSize, KAI, 600);
  while (headerSize > 22 && ctx.measureText(header).width > w - 44 - 48) {
    headerSize -= 1;
    setFont(ctx, headerSize, KAI, 600);
  }
  ctx.fillText(header, x + 22, y + 43);

  // 该才两爻小图（上爻在上）
  const pairX = x + w - 32;
  const isTopYang = talent.bits[1] === '1';
  const isBottomYang = talent.bits[0] === '1';
  drawYao(ctx, pairX, y + 24, 36, 5, isTopYang, 'rgba(161,63,44,.72)', 0.22);
  drawYao(ctx, pairX, y + 38, 36, 5, isBottomYang, 'rgba(161,63,44,.72)', 0.22);

  ctx.fillStyle = P.inkSoft;
  setFont(ctx, 22, SERIF, 400);
  drawParagraph(ctx, talent.read, x + 22, y + 86, w - 44, 32, { maxLines: 4 });
  ctx.fillStyle = P.muted;
  setFont(ctx, 18, SANS, 500);
  ctx.fillText(`${talent.label} · ${talent.range}`, x + 22, y + h - 18);
}

/**
 * 绘制卦象卡并返回 canvas。
 * @param {{question:string, categoryId:string, createdAt:number, note?:string}} record
 * @param {object} chart buildChart() 结果
 * @param {object} reading generateReading() 结果
 * @param {object} pillars getPillars() 结果
 */
export function drawShareCard(record, chart, reading, pillars) {
  const W = SHARE_CARD.width;
  const H = SHARE_CARD.height;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建画布');

  // 纸底
  ctx.fillStyle = P.paper;
  ctx.fillRect(0, 0, W, H);
  const wash = ctx.createRadialGradient(980, 60, 20, 980, 60, 560);
  wash.addColorStop(0, 'rgba(193,160,100,.20)');
  wash.addColorStop(0.55, 'rgba(193,160,100,.06)');
  wash.addColorStop(1, 'rgba(193,160,100,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  const wash2 = ctx.createRadialGradient(20, 1650, 10, 20, 1650, 460);
  wash2.addColorStop(0, 'rgba(64,103,86,.12)');
  wash2.addColorStop(1, 'rgba(64,103,86,0)');
  ctx.fillStyle = wash2;
  ctx.fillRect(0, 0, W, H);

  // 纸面细微经纬纹
  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 1;
  for (let x = 12; x < W; x += 14) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 11; y < H; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();

  // 边框
  ctx.strokeStyle = 'rgba(160,132,84,.72)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, 32, 32, W - 64, H - 64, 36);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,132,84,.32)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, 47, 47, W - 94, H - 94, 25);
  ctx.stroke();
  // 四角小点
  ctx.fillStyle = 'rgba(161,63,44,.55)';
  for (const [cx, cy] of [[64, 64], [W - 64, 64], [64, H - 64], [W - 64, H - 64]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  }

  // 抬头
  drawSeal(ctx, 86, 82, 72, '易');
  ctx.fillStyle = P.ink;
  setFont(ctx, 51, KAI, 600);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('天机盘', 179, 121);
  ctx.fillStyle = P.muted;
  setFont(ctx, 21, SANS, 500);
  ctx.fillText(`干支演易 · ${reading.category.label} · 卦象卡`, 181, 152);

  ctx.textAlign = 'right';
  ctx.fillStyle = P.inkSoft;
  setFont(ctx, 24, SANS, 500);
  ctx.fillText(formatCompactDate(record.createdAt), 994, 114);
  ctx.fillStyle = P.muted;
  setFont(ctx, 20, SANS, 400);
  const pgz = `${pillars.pillars.year.gz}年 ${pillars.pillars.month.gz}月 ${pillars.pillars.day.gz}日 ${pillars.pillars.hour.gz}时`;
  ctx.fillText(pgz, 994, 146);

  ctx.strokeStyle = P.line;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(86, 184); ctx.lineTo(994, 184); ctx.stroke();

  // 所问
  ctx.textAlign = 'left';
  ctx.fillStyle = P.cinnabar;
  setFont(ctx, 21, SANS, 600);
  ctx.fillText('所问', 86, 221);
  ctx.fillStyle = P.ink;
  setFont(ctx, 31, SERIF, 500);
  drawParagraph(ctx, record.question ? `「${record.question}」` : '未书所问，且观其气象。', 86, 262, 908, 45, { maxLines: 2 });

  // 本卦主卡
  const hx = 70, hy = 334, hw = 940, hh = 410;
  const heroGrad = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
  heroGrad.addColorStop(0, '#2d5143');
  heroGrad.addColorStop(1, '#1b342a');
  roundRect(ctx, hx, hy, hw, hh, 30);
  ctx.fillStyle = heroGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(208,177,116,.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, hx, hy, hw, hh, 30);
  ctx.stroke();

  // 暗纹圆环
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = P.gold;
  ctx.lineWidth = 1.5;
  for (const r of [210, 246, 286]) {
    ctx.beginPath(); ctx.arc(884, hy + 174, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  const hex = chart.baseHex;
  ctx.fillStyle = P.goldSoft;
  setFont(ctx, 21, SANS, 500);
  ctx.fillText(`本卦 · 第 ${hex.id} 卦 · ${hex.palace}`, hx + 44, hy + 55);
  ctx.fillStyle = '#f4ead6';
  setFont(ctx, 75, KAI, 600);
  ctx.fillText(hex.fullName, hx + 42, hy + 141);
  ctx.fillStyle = 'rgba(244,234,214,.75)';
  setFont(ctx, 23, SANS, 400);
  ctx.fillText(`上${hex.upper} · 下${hex.lower} · 气象「${hex.tone}」`, hx + 46, hy + 186);
  ctx.fillStyle = 'rgba(208,177,116,.92)';
  setFont(ctx, 24, SERIF, 500);
  ctx.fillText(hex.theme.join(' · '), hx + 46, hy + 228);

  ctx.fillStyle = 'rgba(244,234,214,.92)';
  setFont(ctx, 28, SERIF, 400);
  drawParagraph(ctx, `卦辞：${hex.guaCi}`, hx + 46, hy + 286, 540, 42, { maxLines: 2 });

  // 六爻图（自上而下：上爻 → 初爻）
  const cx = 842;
  const lineW = 196;
  const rowTop = hy + 73;
  const rowGap = 45;
  for (let r = 0; r < 6; r++) {
    const idx = 6 - r;
    const line = chart.lines[idx - 1];
    const move = line.moving;
    const color = move ? '#efc283' : 'rgba(244,234,214,.85)';
    drawYao(ctx, cx, rowTop + r * rowGap, lineW, 12, line.isYang, color, 0.16);
    if (move) {
      ctx.fillStyle = '#e7a169';
      ctx.beginPath(); ctx.arc(cx + lineW / 2 + 10, rowTop + r * rowGap + 6, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 三才标记
  ctx.fillStyle = 'rgba(208,177,116,.68)';
  setFont(ctx, 21, KAI, 500);
  ctx.textAlign = 'center';
  for (const [label, r] of [['天', 0.5], ['人', 2.5], ['地', 4.5]]) {
    ctx.fillText(label, cx - lineW / 2 - 32, rowTop + (r + 0.5) * rowGap + 2);
  }
  // 右侧小注
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244,234,214,.6)';
  setFont(ctx, 18, SANS, 400);
  ctx.fillText('上爻', cx + lineW / 2 + 23, rowTop + 11);
  ctx.fillText('初爻', cx + lineW / 2 + 23, rowTop + 5 * rowGap + 11);
  ctx.textAlign = 'left';

  // 变化 / 之卦 摘要条
  const changeY = 784;
  ctx.fillStyle = P.cinnabar;
  setFont(ctx, 21, SANS, 600);
  ctx.fillText('变', 86, changeY);
  ctx.fillStyle = P.inkSoft;
  setFont(ctx, 24, SERIF, 500);
  let changeText;
  if (chart.changedHex) {
    changeText = `动爻：${chart.movingPositions.map((i) => chart.lines[i - 1].position).join('、')}　→　之卦《${chart.changedHex.fullName}》 · ${chart.changedHex.theme.join('、')}`;
  } else {
    changeText = `六爻皆静 · 本卦为镜 · ${hex.tone}之象，先照见当下`;
  }
  drawParagraph(ctx, changeText, 128, changeY, 864, 34, { maxLines: 1 });

  // 三才气机
  ctx.fillStyle = P.cinnabar;
  setFont(ctx, 21, SANS, 600);
  ctx.fillText('三才', 86, 842);
  ctx.fillStyle = P.ink;
  setFont(ctx, 35, KAI, 600);
  ctx.fillText('三才气机', 86, 882);

  const cardY = 900;
  const cardH = 214;
  const gap = 18;
  const cw = (940 - gap * 2) / 3;
  reading.talents.forEach((t, i) => drawTalentCard(ctx, t, 70 + i * (cw + gap), cardY, cw, cardH));

  // 三才自解
  ctx.fillStyle = P.cinnabar;
  setFont(ctx, 21, SANS, 600);
  ctx.fillText('自解', 86, 1167);
  ctx.fillStyle = P.ink;
  setFont(ctx, 35, KAI, 600);
  ctx.fillText('三才自解', 86, 1207);
  ctx.fillStyle = P.inkSoft;
  setFont(ctx, 28, SERIF, 400);
  drawParagraph(ctx, `${hex.essence} ${hex.guidance}`, 86, 1250, 908, 41, { maxLines: 2 });

  // 行止三则
  ctx.fillStyle = P.cinnabar;
  setFont(ctx, 21, SANS, 600);
  ctx.fillText('行止', 86, 1354);
  ctx.fillStyle = P.ink;
  setFont(ctx, 35, KAI, 600);
  ctx.fillText('行止三则', 86, 1394);

  const actionY = 1437;
  reading.actions.forEach((a, i) => {
    const y = actionY + i * 43;
    ctx.fillStyle = P.cinnabar;
    ctx.beginPath(); ctx.arc(99, y - 8, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8edd7';
    setFont(ctx, 18, SANS, 600);
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), 99, y - 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = P.inkSoft;
    setFont(ctx, 25, SERIF, 400);
    const fixed = fitLastLine(ctx, wrapText(ctx, a, 868)[0] || '', 868);
    ctx.fillText(fixed, 126, y);
  });

  // 收束句
  ctx.fillStyle = P.muted;
  setFont(ctx, 25, SERIF, 400);
  drawParagraph(ctx, reading.closing, 86, 1562, 908, 35, { maxLines: 2 });

  ctx.strokeStyle = P.line;
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(86, 1630); ctx.lineTo(994, 1630); ctx.stroke();

  ctx.fillStyle = P.muted;
  setFont(ctx, 19, SANS, 400);
  drawParagraph(ctx, reading.disclaimer, 86, 1661, 908, 27, { maxLines: 1 });

  ctx.fillStyle = P.inkSoft;
  setFont(ctx, 21, KAI, 500);
  ctx.fillText('天机盘 · 以象观心', 86, 1700);
  ctx.textAlign = 'right';
  ctx.fillStyle = P.muted;
  setFont(ctx, 18, SANS, 400);
  ctx.fillText('规则即时成文 · 借镜自省', 994, 1700);

  return canvas;
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('图片生成失败'));
    }, 'image/png');
  });
}
