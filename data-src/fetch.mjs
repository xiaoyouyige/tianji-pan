// 原始来源数据下载脚本：node data-src/fetch.mjs（仅开发时使用）
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const items = [
  ['https://raw.githubusercontent.com/qingshano/yijing-data/main/source/gua_data.json', 'gua_data.json'],
  ['https://raw.githubusercontent.com/qingshano/yijing-data/main/data/index.json', 'index.json'],
  ['https://raw.githubusercontent.com/qingshano/yijing-data/main/data/relations.json', 'relations.json'],
  ['https://raw.githubusercontent.com/qingshano/yijing-data/main/LICENSE', 'LICENSE-yijing-data.txt'],
  ['https://raw.githubusercontent.com/Brhiza/mingyu/3b170e9b5c70bbb4727215c5718d69c523c75432/src/data/zhouyi/texts.json', 'mingyu-texts.json'],
];
for (const [remote, local] of items) {
  const res = await fetch(remote);
  if (!res.ok) throw new Error(`${remote}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(path.join(here, local), buf);
  console.log(local, buf.length);
}
