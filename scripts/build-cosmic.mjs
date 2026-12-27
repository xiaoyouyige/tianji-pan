// 从用户提供的「星云 · 罗盘」参考图派生可独立旋转的罗盘与宇宙背景。
// 源图：source-art/reference-luopan.jpg（1508 × 2780）
// 输出：assets/img/luopan-disc.jpg、cosmic-bg.jpg、cosmic-orb.jpg
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = path.join(root, 'source-art', 'reference-luopan.jpg');
const outDir = path.join(root, 'assets', 'img');
await fs.mkdir(outDir, { recursive: true });
try {
  await fs.access(srcPath);
} catch {
  throw new Error('缺少 source-art/reference-luopan.jpg，无法生成星云罗盘素材');
}

// 源图中的罗盘外缘：圆心 (747, 1502)，半径约 600px。
const CX = 747, CY = 1502, R = 600;

// 1) 罗盘圆盘：留 4px 呼吸边，导出为方图，CSS 用 border-radius: 50% 裁圆。
const pad = 4;
const discSize = 1200;
await sharp(srcPath)
  .extract({ left: CX - R - pad, top: CY - R - pad, width: (R + pad) * 2, height: (R + pad) * 2 })
  .resize(discSize, discSize)
  .modulate({ brightness: 0.98, saturation: 1.04 })
  .jpeg({ quality: 89, chromaSubsampling: '4:4:4', mozjpeg: true })
  .toFile(path.join(outDir, 'luopan-disc.jpg'));
console.log('luopan-disc.jpg', (await fs.stat(path.join(outDir, 'luopan-disc.jpg'))).size);

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function starSvg(W, H, seed, { count = 190, bright = 14, bottomStart = 0.36 } = {}) {
  const rand = mulberry32(seed);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const x = (rand() * W).toFixed(1);
    const y = (bottomStart * H + rand() * H * (1 - bottomStart)).toFixed(1);
    const r = (0.45 + Math.pow(rand(), 2.5) * 2.3).toFixed(2);
    const alpha = (0.28 + rand() * 0.65).toFixed(2);
    const color = rand() > 0.7 ? '#efd9b5' : rand() > 0.55 ? '#d9d9ea' : '#ffffff';
    parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${alpha}"/>`);
  }
  for (let i = 0; i < bright; i++) {
    const x = (rand() * W).toFixed(1);
    const y = (bottomStart * H + rand() * H * (1 - bottomStart)).toFixed(1);
    const len = (3 + rand() * 5).toFixed(1);
    const w = (0.6 + rand() * 0.8).toFixed(2);
    parts.push(`<path d="M${x} ${Number(y) - Number(len)}V${Number(y) + Number(len)}M${Number(x) - Number(len)} ${y}H${Number(x) + Number(len)}" stroke="#f8e5be" stroke-width="${w}" stroke-linecap="round" opacity="${(0.35 + rand() * 0.4).toFixed(2)}"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

function fadeSvg(W, H, { start = 0.30, solid = 0.84 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#030306" stop-opacity="0"/>
        <stop offset="${start}" stop-color="#030306" stop-opacity="0"/>
        <stop offset="${start + (solid - start) * 0.55}" stop-color="#030306" stop-opacity="0.58"/>
        <stop offset="${solid}" stop-color="#030306" stop-opacity="1"/>
        <stop offset="1" stop-color="#030306" stop-opacity="1"/>
      </linearGradient>
      <radialGradient id="vig" cx="50%" cy="42%" r="72%">
        <stop offset="0.45" stop-color="#000" stop-opacity="0"/>
        <stop offset="0.82" stop-color="#000" stop-opacity="0.34"/>
        <stop offset="1" stop-color="#000" stop-opacity="0.72"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#fade)"/>
    <rect width="${W}" height="${H}" fill="url(#vig)"/>
  </svg>`;
}

// 2) 宽屏宇宙背景（用于全屏演卦遮罩）
const W = 2000, H = 1300;
const nebulaCrop = await sharp(srcPath)
  .extract({ left: 0, top: 0, width: 1508, height: 894 })
  .resize(W, 1186)
  .modulate({ brightness: 0.8, saturation: 1.06 })
  .jpeg({ quality: 92 })
  .toBuffer();
await sharp({ create: { width: W, height: H, channels: 3, background: '#030306' } })
  .composite([
    { input: nebulaCrop, top: 0, left: 0 },
    { input: Buffer.from(fadeSvg(W, H, { start: 0.30, solid: 0.86 })) },
    { input: Buffer.from(starSvg(W, H, 20261227, { count: 240, bright: 18, bottomStart: 0.3 })) },
  ])
  .jpeg({ quality: 84, chromaSubsampling: '4:2:0' })
  .toFile(path.join(outDir, 'cosmic-bg.jpg'));
console.log('cosmic-bg.jpg', (await fs.stat(path.join(outDir, 'cosmic-bg.jpg'))).size);

// 3) 方形宇宙球背景（用于首页「天机盘」）
const S = 1000;
const orbNebula = await sharp(srcPath)
  .extract({ left: 0, top: 0, width: 1508, height: 820 })
  .resize(S, 545)
  .modulate({ brightness: 0.86, saturation: 1.08 })
  .jpeg({ quality: 92 })
  .toBuffer();
const orbOverlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <linearGradient id="f2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#030306" stop-opacity="0"/>
      <stop offset="0.18" stop-color="#030306" stop-opacity="0"/>
      <stop offset="0.36" stop-color="#030306" stop-opacity="0.52"/>
      <stop offset="0.52" stop-color="#030306" stop-opacity="1"/>
      <stop offset="1" stop-color="#030306" stop-opacity="1"/>
    </linearGradient>
    <radialGradient id="v2" cx="50%" cy="45%" r="68%">
      <stop offset="0.5" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.86" stop-color="#000" stop-opacity="0.38"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.86"/>
    </radialGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#f2)"/>
  <rect width="${S}" height="${S}" fill="url(#v2)"/>
</svg>`;
await sharp({ create: { width: S, height: S, channels: 3, background: '#030306' } })
  .composite([
    { input: orbNebula, top: 0, left: 0 },
    { input: Buffer.from(orbOverlay) },
    { input: Buffer.from(starSvg(S, S, 1207, { count: 130, bright: 9, bottomStart: 0.42 })) },
  ])
  .jpeg({ quality: 86, chromaSubsampling: '4:2:0' })
  .toFile(path.join(outDir, 'cosmic-orb.jpg'));
console.log('cosmic-orb.jpg', (await fs.stat(path.join(outDir, 'cosmic-orb.jpg'))).size);
