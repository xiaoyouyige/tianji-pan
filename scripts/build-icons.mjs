import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'assets', 'icons');
await fs.mkdir(outDir, { recursive: true });

// 六爻自上而下：阴阳阳阴阳阳（自下而上为既济 101010 的反序展示用同位图），
// 这里采用纯装饰性的「天地人各有阴阳」：每才一对，一阴一阳。
const rows = [
  { y: 132, yang: false },
  { y: 171, yang: true },
  { y: 219, yang: true },
  { y: 258, yang: false },
  { y: 306, yang: false },
  { y: 345, yang: true },
];

function content({ scale = 1 } = {}) {
  const lineRects = rows.map((row) => {
    if (row.yang) return `<rect x="167" y="${row.y}" width="178" height="15" rx="7.5" fill="#f4e8d0"/>`;
    return `<rect x="167" y="${row.y}" width="71" height="15" rx="7.5" fill="#f4e8d0"/><rect x="274" y="${row.y}" width="71" height="15" rx="7.5" fill="#f4e8d0"/>`;
  }).join('\n      ');
  return `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <circle cx="256" cy="256" r="204" fill="none" stroke="#d6b87b" stroke-width="2.2" opacity=".58"/>
    <circle cx="256" cy="256" r="192" fill="none" stroke="#d6b87b" stroke-width="1" stroke-dasharray="2 10" opacity=".56"/>
    <g opacity=".63" stroke="#d6b87b" stroke-width="2" stroke-linecap="round">
      <path d="M256 45v14M256 453v14M45 256h14M453 256h14"/>
      <path d="M107 107l9 9M405 405l-9-9M405 107l-9 9M107 405l9-9"/>
    </g>
    <g>
      ${lineRects}
    </g>
    <rect x="224" y="385" width="64" height="64" rx="11" fill="#a9412f"/>
    <rect x="228" y="389" width="56" height="56" rx="8" fill="none" stroke="#f1dfbf" stroke-width="1.4" opacity=".5"/>
    <text x="256" y="432" text-anchor="middle" font-family="STKaiti, KaiTi, Kaiti SC, Noto Serif SC, serif" font-size="45" fill="#f8edd7">易</text>
  </g>`;
}

function svg({ rounded = false, maskable = false } = {}) {
  const bg = rounded
    ? '<rect x="0" y="0" width="512" height="512" rx="112" fill="url(#bg)"/>'
    : '<rect x="0" y="0" width="512" height="512" fill="url(#bg)"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="42%" cy="34%" r="92%">
      <stop offset="0" stop-color="#3c6454"/>
      <stop offset=".56" stop-color="#294b3f"/>
      <stop offset="1" stop-color="#193127"/>
    </radialGradient>
    <radialGradient id="halo" cx="50%" cy="42%" r="55%">
      <stop offset="0" stop-color="#d9b67b" stop-opacity=".16"/>
      <stop offset="1" stop-color="#d9b67b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${bg}
  <circle cx="256" cy="256" r="248" fill="url(#halo)"/>
  ${content({ scale: maskable ? 0.8 : 1 })}
</svg>`;
}

const mainSvg = svg();
const roundedSvg = svg({ rounded: true });
const maskableSvg = svg({ maskable: true });

await fs.writeFile(path.join(outDir, 'icon.svg'), roundedSvg.replace('width="512" height="512"', 'width="512" height="512"'), 'utf8');
await fs.writeFile(path.join(outDir, 'icon-maskable.svg'), maskableSvg, 'utf8');
await fs.writeFile(path.join(outDir, 'icon-square.svg'), mainSvg, 'utf8');

const renders = [
  ['icon-192.png', mainSvg, 192],
  ['icon-512.png', mainSvg, 512],
  ['icon-maskable-512.png', maskableSvg, 512],
  ['apple-touch-icon.png', mainSvg, 180],
  ['favicon-32.png', roundedSvg, 32],
];
for (const [name, src, size] of renders) {
  await sharp(Buffer.from(src), { density: Math.max(72, (size / 512) * 96 * 2) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, name));
  console.log('wrote', name, size);
}
