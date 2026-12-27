import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'assets', 'img');
await fs.mkdir(outDir, { recursive: true });

const C = { x: 280, y: 280 };
const rad = (deg) => (deg - 90) * Math.PI / 180;
const pt = (r, deg) => [C.x + r * Math.cos(rad(deg)), C.y + r * Math.sin(rad(deg))].map((n) => n.toFixed(2)).join(' ');
const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const stems = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const laterHeaven = ['离', '坤', '兑', '乾', '坎', '艮', '震', '巽'];

let ticks = '';
for (let i = 0; i < 72; i++) {
  const angle = i * 5;
  const major = i % 6 === 0;
  const outer = 262;
  const inner = major ? 247 : 253;
  const [x1, y1] = pt(inner, angle).split(' ');
  const [x2, y2] = pt(outer, angle).split(' ');
  ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#3c4a3f" stroke-width="${major ? 1.6 : 0.8}" opacity="${major ? 0.34 : 0.2}"/>\n    `;
}

const branchChars = branches.map((ch, i) => {
  const angle = i * 30;
  return `<text x="${C.x}" y="${C.y}" transform="rotate(${angle} ${C.x} ${C.y}) translate(0 -233)" text-anchor="middle" dominant-baseline="central" font-size="27" fill="#2d4c40" opacity=".9">${ch}</text>`;
}).join('\n    ');

const stemChars = stems.map((ch, i) => {
  const angle = i * 36;
  return `<text x="${C.x}" y="${C.y}" transform="rotate(${angle} ${C.x} ${C.y}) translate(0 -188)" text-anchor="middle" dominant-baseline="central" font-size="21" fill="#a44230" opacity=".86">${ch}</text>`;
}).join('\n    ');

const trigramChars = laterHeaven.map((ch, i) => {
  const angle = i * 45;
  return `<text x="${C.x}" y="${C.y}" transform="rotate(${angle} ${C.x} ${C.y}) translate(0 -135)" text-anchor="middle" dominant-baseline="central" font-size="25" fill="#3d4c3f" opacity=".88">${ch}</text>`;
}).join('\n    ');

const cardinalDots = [0, 90, 180, 270].map((angle) => {
  const [x, y] = pt(272, angle).split(' ');
  return `<circle cx="${x}" cy="${y}" r="3.2" fill="#a44230" opacity=".8"/>`;
}).join('\n    ');

const compass = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560">
  <title>三才干支罗盘</title>
  <defs>
    <radialGradient id="halo" cx="50%" cy="48%" r="50%">
      <stop offset="0.45" stop-color="#d3b478" stop-opacity=".22"/>
      <stop offset="0.82" stop-color="#d3b478" stop-opacity=".07"/>
      <stop offset="1" stop-color="#d3b478" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="core" cx="40%" cy="32%" r="85%">
      <stop offset="0" stop-color="#3d6655"/>
      <stop offset="0.7" stop-color="#294a3f"/>
      <stop offset="1" stop-color="#1d372d"/>
    </radialGradient>
  </defs>

  <circle cx="280" cy="280" r="278" fill="url(#halo)"/>
  <circle cx="280" cy="280" r="262" fill="none" stroke="#7e765d" stroke-opacity=".34" stroke-width="1.2"/>
  ${cardinalDots}
  <g>
    ${ticks}
  </g>
  <circle cx="280" cy="280" r="258" fill="none" stroke="#8a7e62" stroke-opacity=".36" stroke-width="1"/>
  <circle cx="280" cy="280" r="249" fill="none" stroke="#8a7e62" stroke-opacity=".26" stroke-width="1" stroke-dasharray="1.5 7" stroke-linecap="round"/>
  <circle cx="280" cy="280" r="211" fill="none" stroke="#8a7e62" stroke-opacity=".38" stroke-width="1"/>
  <circle cx="280" cy="280" r="204" fill="none" stroke="#8a7e62" stroke-opacity=".26" stroke-width="1" stroke-dasharray="2 8"/>
  <circle cx="280" cy="280" r="163" fill="none" stroke="#8a7e62" stroke-opacity=".36" stroke-width="1"/>
  <circle cx="280" cy="280" r="110" fill="none" stroke="#8a7e62" stroke-opacity=".32" stroke-width="1"/>

  <g font-family="STKaiti, KaiTi, Kaiti SC, Noto Serif SC, Songti SC, serif">
    ${branchChars}
    ${stemChars}
    ${trigramChars}
  </g>

  <!-- 八隅小点 -->
  <g fill="#8a7e62" opacity=".45">
    ${[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((a) => {
      const [x, y] = pt(162, a).split(' ');
      return `<circle cx="${x}" cy="${y}" r="1.8"/>`;
    }).join('')}
  </g>

  <!-- 中心：天人地 -->
  <circle cx="280" cy="280" r="99" fill="none" stroke="#c7a76a" stroke-opacity=".45" stroke-width="1"/>
  <circle cx="280" cy="280" r="92" fill="url(#core)" stroke="#c7a76a" stroke-opacity=".8" stroke-width="1.5"/>
  <circle cx="280" cy="280" r="83" fill="none" stroke="#d6b87b" stroke-opacity=".32" stroke-width="1" stroke-dasharray="2 9"/>
  <g font-family="STKaiti, KaiTi, Kaiti SC, Noto Serif SC, serif" text-anchor="middle">
    <text x="280" y="248" font-size="31" fill="#f0e4cc">天</text>
    <text x="280" y="287" font-size="31" fill="#f0e4cc">人</text>
    <text x="280" y="326" font-size="31" fill="#f0e4cc">地</text>
  </g>
  <g stroke="#d6b87b" stroke-width="1" opacity=".48">
    <path d="M263 229h14M303 229h-10M263 342h14M303 342h-10"/>
  </g>
  <circle cx="280" cy="171" r="3" fill="#d6b87b" opacity=".8"/>
  <circle cx="280" cy="389" r="3" fill="#d6b87b" opacity=".8"/>
</svg>
`;

await fs.writeFile(path.join(outDir, 'compass.svg'), compass, 'utf8');

const grain = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <filter id="n" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncA type="linear" slope=".58" intercept="0"/></feComponentTransfer>
  </filter>
  <rect width="240" height="240" filter="url(#n)" opacity=".7"/>
</svg>`;

await fs.writeFile(path.join(outDir, 'paper-grain.svg'), grain, 'utf8');
console.log('wrote compass.svg and paper-grain.svg');
