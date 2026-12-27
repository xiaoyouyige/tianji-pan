import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
if (path.dirname(dist) !== root || path.basename(dist) !== 'dist') throw new Error('Refusing to clean unexpected dist path');
await fs.rm(dist, { recursive: true, force: true });
await fs.mkdir(dist, { recursive: true });

const files = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
];
for (const file of files) {
  const from = path.join(root, file);
  try {
    await fs.copyFile(from, path.join(dist, file));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    console.warn('skip missing', file);
  }
}
await fs.cp(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });
await fs.mkdir(path.join(dist, 'data'), { recursive: true });
for (const file of ['hexagrams.json', 'jie-times.json']) {
  await fs.copyFile(path.join(root, 'data', file), path.join(dist, 'data', file));
}
await fs.writeFile(path.join(dist, '.nojekyll'), '', 'utf8');
await fs.writeFile(path.join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\n', 'utf8');

let bytes = 0;
let count = 0;
async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else {
      const stat = await fs.stat(full);
      bytes += stat.size;
      count++;
    }
  }
}
await walk(dist);
console.log(`dist ready: ${count} files, ${(bytes / 1024).toFixed(1)} KB`);
