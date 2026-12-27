#!/usr/bin/env node
// 零依赖静态服务器：npm start（默认服务 dist/，--dev 服务项目根目录）
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const dev = process.argv.includes('--dev') || process.env.SERVE_DEV === '1';
const distDir = path.join(projectRoot, 'dist');
const envDir = process.env.SERVE_DIR ? path.resolve(process.env.SERVE_DIR) : '';
const serveRoot = envDir || (dev ? projectRoot : (fs.existsSync(path.join(distDir, 'index.html')) ? distDir : projectRoot));
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.zip': 'application/zip',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...headers,
  });
  res.end(body);
}

function localAddresses() {
  const out = [];
  for (const values of Object.values(os.networkInterfaces())) {
    for (const info of values || []) {
      if (info.family === 'IPv4' && !info.internal) out.push(info.address);
    }
  }
  return out;
}

const server = http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
      return;
    }
    const url = new URL(req.url, 'http://localhost');
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch { send(res, 400, 'Bad Request'); return; }
    if (pathname.includes('\0')) { send(res, 400, 'Bad Request'); return; }

    let filePath = path.resolve(serveRoot, '.' + pathname);
    if (!filePath.startsWith(serveRoot + path.sep) && filePath !== serveRoot) {
      send(res, 403, 'Forbidden');
      return;
    }
    let stat;
    try { stat = await fsp.stat(filePath); } catch { send(res, 404, 'Not Found'); return; }
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      try { stat = await fsp.stat(filePath); } catch { send(res, 404, 'Not Found'); return; }
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const isHtml = ext === '.html';
    const isWorker = path.basename(filePath) === 'sw.js';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': isHtml || isWorker || ext === '.webmanifest' ? 'no-cache' : 'public, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cross-Origin-Resource-Policy': 'same-origin',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => { try { res.destroy(); } catch {} });
    stream.pipe(res);
  } catch (err) {
    console.error('Request error:', err);
    if (!res.headersSent) send(res, 500, 'Internal Server Error');
    else res.destroy();
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`端口 ${port} 已被占用。可以用环境变量换一个端口，例如：PORT=4180 node server.mjs`);
  } else {
    console.error('服务启动失败：', err.message);
  }
  process.exitCode = 1;
});

server.listen(port, host, () => {
  const local = `http://localhost:${port}/`;
  console.log('');
  console.log('  天机盘 · 三才六爻');
  console.log('  ─────────────────────────────');
  console.log(`  本机打开： ${local}`);
  if (host === '0.0.0.0' || host === '::') {
    const list = localAddresses();
    if (list.length) {
      console.log('  同一 Wi-Fi 的 iPhone / iPad 可打开：');
      for (const ip of list) console.log(`    http://${ip}:${port}/`);
      console.log('  （局域网 HTTP 可正常使用；完整离线安装请使用 HTTPS 部署）');
    }
  }
  console.log(`  当前服务目录： ${serveRoot}`);
  console.log('  按 Ctrl+C 结束。');
  console.log('');
});
