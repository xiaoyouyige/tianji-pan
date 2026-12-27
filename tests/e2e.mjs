// 端到端检查：无头 Edge 走一遍 PC、手机、分享卡与离线 PWA。
// 运行：node tests/e2e.mjs  （需要本机 Edge 和 localhost:4173 上运行的 dev 服务器）
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

function findEdge() {
  if (process.env.EDGE_PATH) return process.env.EDGE_PATH;
  const candidates = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ];
  const edgeCore = 'C:/Program Files (x86)/Microsoft/EdgeCore';
  const edgeCoreCandidates = [];
  if (fsSync.existsSync(edgeCore)) {
    const dirs = fsSync.readdirSync(edgeCore).sort((a, b) => (parseFloat(b) || 0) - (parseFloat(a) || 0));
    for (const dir of dirs) {
      const candidate = path.join(edgeCore, dir, 'msedge.exe');
      if (fsSync.existsSync(candidate)) edgeCoreCandidates.push(candidate);
    }
  }
  const found = [...edgeCoreCandidates, ...candidates].find((candidate) => fsSync.existsSync(candidate));
  if (!found) throw new Error('未找到 Edge，可通过 EDGE_PATH 环境变量指定 Chromium 内核浏览器可执行文件');
  return found;
}

const EXE = findEdge();
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const origin = new URL(BASE).origin;
const outDir = path.resolve('docs/screens');
await fs.mkdir(outDir, { recursive: true });
const shots = JSON.parse(process.env.SHOTS || '1') === 1;

const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const logs = [];
let passed = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  passed++;
}

function hook(page, label) {
  page.on('pageerror', (error) => logs.push(`[${label}] PAGEERROR ${error.stack || error.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') logs.push(`[${label}] console.error ${msg.text()}`);
  });
}

async function screenshot(page, name, options = {}) {
  if (shots) await page.screenshot({ path: path.join(outDir, name), ...options });
}

// =====================================================================
// 1) PC 桌面：首页 → 手动列爻（动爻）→ 解读 → 札记 → 复制 → 卦象卡 → 卦历 → 易例
// =====================================================================
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1,
  reducedMotion: 'reduce', serviceWorkers: 'block',
});
await desktop.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
const dp = await desktop.newPage();
hook(dp, 'desktop');
await dp.goto(BASE, { waitUntil: 'networkidle' });
await dp.waitForSelector('#questionInput');
ok((await dp.textContent('#pageTitle')).trim() === '天机盘', '首页标题应显示 天机盘');
ok(await dp.locator('.cat-chip').count() === 7, '应显示七个问题类别');
ok(await dp.locator('#livePillars .pillar').count() === 4, '首页此刻干支应有四柱');
ok(await dp.locator('.cosmos-orb__disc').count() === 1, '首页应显示宇宙天机盘');
ok(await dp.locator('.cosmos-orb__disc').evaluate((el) => getComputedStyle(el).animationName.includes('cosmic-spin')), '首页天机盘应带有旋转动画');
ok(await dp.locator('.bottom-nav').evaluate((el) => getComputedStyle(el).display) === 'none', '桌面端应隐藏底部导航');
ok(await dp.locator('.top-nav').evaluate((el) => getComputedStyle(el).display) !== 'none', '桌面端应显示顶部导航');
const homeMetrics = await dp.evaluate(() => ({
  iw: innerWidth, sw: document.documentElement.scrollWidth,
  castBottom: Math.round(document.querySelector('.btn--cast').getBoundingClientRect().bottom),
  h1: document.querySelector('#pageTitle').getBoundingClientRect().toJSON(),
  compass: document.querySelector('.hero__art .compass')?.getBoundingClientRect().toJSON(),
  bodyHasBad: /undefined|NaN/.test(document.body.innerText),
}));
ok(homeMetrics.iw === homeMetrics.sw, '桌面首页不应横向溢出');
ok(!homeMetrics.bodyHasBad, '桌面首页不应出现 undefined / NaN');
console.log('desktop home metrics:', JSON.stringify(homeMetrics));
await screenshot(dp, 'desktop-home.png');

// 起卦偏好：动爻保底默认开，关闭后刷新仍保持，再开启
ok(await dp.isChecked('#movingGuardToggle'), '动爻保底默认应开启');
ok((await dp.locator('.cast-rule-row').innerText()).includes('近期重复本卦自动重取'), '首页应说明近期重复会自动重取');
await dp.locator('.cast-switch').click();
ok(!(await dp.isChecked('#movingGuardToggle')), '点击开关应关闭动爻保底');
await dp.reload({ waitUntil: 'networkidle' });
await dp.waitForSelector('#questionInput');
ok(!(await dp.isChecked('#movingGuardToggle')), '关闭动爻保底后刷新应保持偏好');
await dp.locator('.cast-switch').click();
ok(await dp.isChecked('#movingGuardToggle'), '再次点击应开启动爻保底');

await dp.fill('#questionInput', '这个项目接下来该如何推进？');
await dp.click('.cat-chip[data-category="career"]');
ok((await dp.getAttribute('.cat-chip[data-category="career"]', 'aria-pressed')) === 'true', '点击类别后应选中事业');
ok((await dp.getAttribute('#questionInput', 'placeholder')).includes('项目'), '切换类别应更新输入提示');
ok((await dp.textContent('#questionCount')).trim() === '13', '字数统计应随输入更新');

// 手动列爻：兑为泽（初九、九五动）→ 雷水解
await dp.click('[data-action="open-manual"]');
await dp.waitForSelector('#manualDialog[open]');
await screenshot(dp, 'desktop-manual-dialog.png');
const targetValues = { 0: 9, 1: 7, 2: 8, 3: 7, 4: 9, 5: 8 };
for (const [index, value] of Object.entries(targetValues)) {
  await dp.click(`#manualDialog .state-option[data-index="${index}"][data-value="${value}"]`);
}
const previewText = await dp.textContent('#manualPreview');
ok(previewText.includes('兑为泽') && previewText.includes('雷水解'), '手动列爻预览应显示本卦兑为泽与之卦雷水解');
ok(previewText.includes('初九、九五') || (await dp.locator('#manualPreview .mark--move').count()) === 2, '手动列爻预览应标出两处动爻');
await screenshot(dp, 'desktop-manual-dialog-filled.png');
await dp.click('[data-action="manual-cast"]');
await dp.waitForSelector('#readingTitle');
await dp.waitForFunction(() => document.title.includes('兑为泽'));
ok((await dp.textContent('#readingTitle')).trim() === '兑为泽', '手动起卦结果标题应为兑为泽');
const forced = await dp.evaluate(() => ({
  url: location.hash,
  heroText: document.querySelector('.result-hero').innerText,
  movingRows: document.querySelectorAll('.chart-row.is-moving').length,
  movingLines: document.querySelectorAll('.moving-line').length,
  talents: document.querySelectorAll('.talent-card').length,
  rows: document.querySelectorAll('.chart-row[data-idx]').length,
  iw: innerWidth, sw: document.documentElement.scrollWidth,
  bodyHasBad: /undefined|NaN|\[object Object\]/.test(document.body.innerText),
  emDisplay: getComputedStyle(document.querySelector('.cl-spirit em')).display,
  movingPositions: [...document.querySelectorAll('.moving-line .position-seal')].map((x) => x.textContent),
  signals: [...document.querySelectorAll('.moving-line__tags')].map((x) => x.innerText),
}));
ok(forced.heroText.includes('雷水解'), '结果页应显示之卦雷水解');
ok(forced.movingRows === 2 && forced.movingLines === 2, '结果页应显示两条动爻');
ok(forced.talents === 3 && forced.rows === 6, '结果页应显示三才卡与六爻排盘');
ok(forced.iw === forced.sw, '桌面结果页不应横向溢出');
ok(!forced.bodyHasBad, '桌面结果页不应出现模板缺字');
ok(forced.emDisplay === 'none', '桌面排盘不应重复显示移动端字段小标签');
ok(forced.movingPositions.join(',') === '初九,九五', '动爻应为初九、九五，实为 ' + forced.movingPositions.join(','));
console.log('desktop forced cast:', JSON.stringify({ ...forced, heroText: undefined }));
await screenshot(dp, 'desktop-reading.png');
if (shots) await dp.screenshot({ path: path.join(outDir, 'desktop-reading-full.png'), fullPage: true });

// 滚动到各段并截图
for (const [id, name] of [['sec-talent', 'desktop-talent.png'], ['sec-chart', 'desktop-chart.png'], ['sec-classic', 'desktop-classic.png']]) {
  await dp.evaluate((targetId) => {
    const el = document.getElementById(targetId);
    const y = el.getBoundingClientRect().top + window.scrollY - 138;
    window.scrollTo(0, y);
  }, id);
  await dp.waitForTimeout(60);
  await screenshot(dp, name);
}

// 札记自动保存 + 刷新后复现
await dp.locator('#noteInput').scrollIntoViewIfNeeded();
await dp.fill('#noteInput', '先停一停，把能做的第一步做完。');
await dp.waitForTimeout(520);
const stored = await dp.evaluate(() => JSON.parse(localStorage.getItem('tianji-pan:history:v1') || '[]'));
ok(stored.length >= 1 && stored[0].note === '先停一停，把能做的第一步做完。', '札记应写入 localStorage');
await dp.reload({ waitUntil: 'networkidle' });
await dp.waitForSelector('#readingTitle');
ok((await dp.inputValue('#noteInput')) === '先停一停，把能做的第一步做完。', '刷新后卦例与札记应恢复');
ok((await dp.textContent('#readingTitle')).trim() === '兑为泽', '刷新后仍应回到同一卦');

// 复制全文
await dp.click('.reading-toolbar [data-action="copy-reading"]');
await dp.waitForTimeout(120);
const clip = await dp.evaluate(() => navigator.clipboard.readText());
ok(clip.includes('本卦：兑为泽') && clip.includes('之卦：雷水解') && clip.includes('先停一停'), '复制全文应包含本卦、之卦与札记');
ok(clip.includes('初九动：') && clip.includes('九五动：'), '复制全文应包含动爻解读');

// 卦象卡
await dp.click('.reading-toolbar [data-action="save-card"]');
await dp.waitForSelector('.share-preview img');
await dp.waitForFunction(() => { const i = document.querySelector('.share-preview img'); return i && i.complete && i.naturalWidth > 0; });
const imgInfo = await dp.evaluate(async () => {
  const img = document.querySelector('.share-preview img');
  const buf = new Uint8Array(await (await fetch(img.src)).arrayBuffer());
  let binary = '';
  for (let i = 0; i < buf.length; i += 0x8000) binary += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { nw: img.naturalWidth, nh: img.naturalHeight, b64: btoa(binary), filename: (img.getAttribute('alt') || '') };
});
ok(imgInfo.nw === 1080 && imgInfo.nh === 1760, '卦象卡应为 1080 × 1760');
if (shots) await fs.writeFile(path.join(outDir, 'share-card.png'), Buffer.from(imgInfo.b64, 'base64'));
await screenshot(dp, 'desktop-share-dialog.png');
await dp.keyboard.press('Escape');
await dp.waitForFunction(() => !document.querySelector('#shareDialog').open);

// 卦历
await dp.goto(BASE + '#/history');
await dp.waitForSelector('#pageTitle');
ok((await dp.locator('.history-item').count()) >= 1, '卦历应至少有刚起的一卦');
const historyText = await dp.locator('.history-list').innerText();
ok(historyText.includes('兑为泽') && historyText.includes('雷水解') && historyText.includes('有札记'), '卦历条目应含卦名、之卦和札记标记');
await screenshot(dp, 'desktop-history.png');
// 打开条目
await dp.click('.history-link');
await dp.waitForSelector('#readingTitle');
ok((await dp.textContent('#readingTitle')).trim() === '兑为泽', '点击卦历应打开该卦');
// 导出
const [download] = await Promise.all([
  dp.waitForEvent('download'),
  (async () => { await dp.goto(BASE + '#/history'); await dp.waitForSelector('.history-toolbar'); await dp.click('[data-action="export-history"]'); })(),
]);
ok((download.suggestedFilename()).endsWith('.json'), '导出应下载 JSON 文件');
const downloadPath = await download.path();
const exported = JSON.parse(await fs.readFile(downloadPath, 'utf8'));
ok(exported.records && exported.records.length >= 1 && exported.records[0].values.length === 6, '导出的 JSON 应包含六爻记录');

// 删除 / 清空（先造一条记录，再清空确认）
dp.once('dialog', (dialog) => dialog.accept());
await dp.click('[data-action="clear-history"]');
await dp.waitForSelector('.empty-state');
ok((await dp.locator('.history-item').count()) === 0, '清空卦历后应显示空状态');
await screenshot(dp, 'desktop-history-empty.png');

// 易例
await dp.goto(BASE + '#/about');
await dp.waitForSelector('#pageTitle');
ok((await dp.textContent('#pageTitle')).includes('先知其法'), '易例页应正常显示');
ok(await dp.locator('.about-section').count() === 6, '易例页应有六节说明');
ok((await dp.locator('.fact-grid').innerText()).includes('子初换日'), '历法约定应说明子初换日');
await screenshot(dp, 'desktop-about.png');
if (shots) await dp.screenshot({ path: path.join(outDir, 'desktop-about-full.png'), fullPage: true });
await desktop.close();

// =====================================================================
// 2) 手机（iPhone UA / 390×844）：布局、手动列爻、阅读、底部导航、安装提示
// =====================================================================
const iphoneUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: iphoneUA, reducedMotion: 'reduce', serviceWorkers: 'block',
});
const mp = await mobile.newPage();
hook(mp, 'mobile');
await mp.goto(BASE, { waitUntil: 'networkidle' });
await mp.waitForSelector('#questionInput');
const mHome = await mp.evaluate(() => ({
  iw: innerWidth, vw: visualViewport?.width, sw: document.documentElement.scrollWidth,
  nav: document.querySelector('.bottom-nav').getBoundingClientRect().toJSON(),
  navDisplay: getComputedStyle(document.querySelector('.bottom-nav')).display,
  topNav: getComputedStyle(document.querySelector('.top-nav')).display,
  h1w: document.querySelector('#pageTitle').getBoundingClientRect().width,
  castVisible: (() => { const r = document.querySelector('.btn--cast').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })(),
}));
ok(mHome.iw === 390 && mHome.sw === 390, `手机首页不应横向溢出 (${mHome.iw}/${mHome.sw})`);
ok(mHome.navDisplay === 'grid' && mHome.nav.y === 844 - mHome.nav.height, '手机底部导航应固定可见');
ok(mHome.topNav === 'none', '手机端应隐藏顶部导航');
console.log('mobile home metrics:', JSON.stringify(mHome));
await screenshot(mp, 'mobile-home.png');

await mp.fill('#questionInput', '这段关系里，我真正需要说清什么？');
await mp.click('.cat-chip[data-category="love"]');
await screenshot(mp, 'mobile-home-filled.png');
await mp.tap('[data-action="open-manual"]');
await mp.waitForSelector('#manualDialog[open]');
const mDialog = await mp.evaluate(() => ({
  dialog: document.querySelector('#manualDialog').getBoundingClientRect().toJSON(),
  inner: document.querySelector('#manualDialog .modal__inner').getBoundingClientRect().toJSON(),
  optionRects: [...document.querySelectorAll('#manualDialog .state-option')].slice(0, 4).map((x) => x.getBoundingClientRect().toJSON()),
  iw: innerWidth, sw: document.documentElement.scrollWidth,
}));
ok(mDialog.dialog.x >= 0 && mDialog.dialog.right <= 390, '手机手动列爻弹窗应完全在视口内');
ok(mDialog.iw === mDialog.sw, '手机弹窗打开时不应横向溢出');
await screenshot(mp, 'mobile-manual-dialog.png');
for (const [index, value] of Object.entries({ 0: 7, 1: 9, 2: 7, 3: 7, 4: 9, 5: 8 })) {
  await mp.tap(`#manualDialog .state-option[data-index="${index}"][data-value="${value}"]`);
}
await screenshot(mp, 'mobile-manual-dialog-filled.png');
await mp.tap('[data-action="manual-cast"]');
await mp.waitForSelector('#readingTitle');
await mp.waitForTimeout(100);
const mReading = await mp.evaluate(() => ({
  title: document.querySelector('#readingTitle').textContent,
  iw: innerWidth, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
  nav: document.querySelector('.bottom-nav').getBoundingClientRect().toJSON(),
  hero: document.querySelector('.result-hero').getBoundingClientRect().toJSON(),
  diagram: document.querySelector('.diagram-frame').getBoundingClientRect().toJSON(),
  gridCols: getComputedStyle(document.querySelector('.talent-grid')).gridTemplateColumns.split(' ').length,
  bodyHasBad: /undefined|NaN|\[object Object\]/.test(document.body.innerText),
  moving: document.querySelectorAll('.moving-line').length,
}));
ok(mReading.iw === mReading.sw, '手机结果页不应横向溢出');
ok(mReading.gridCols === 1, '手机端三才卡应单列排布');
ok(!mReading.bodyHasBad, '手机结果页不应出现模板缺字');
ok(mReading.moving === 2, '手机端动爻应显示两条');
console.log('mobile reading:', JSON.stringify(mReading));
await screenshot(mp, 'mobile-reading.png');
if (shots) await mp.screenshot({ path: path.join(outDir, 'mobile-reading-full.png'), fullPage: true });

// 手机底部导航：点击「三才」锚点、再进入卦历与易例
await mp.locator('.reading-subnav [data-scroll="sec-talent"]').tap();
await mp.waitForTimeout(80);
const afterScroll = await mp.evaluate(() => ({ y: Math.round(window.scrollY), sec: Math.round(document.getElementById('sec-talent').getBoundingClientRect().top) }));
ok(afterScroll.y > 300, '点击「三才」应滚动到三才段');
await mp.tap('.bottom-nav a[data-nav="history"]');
await mp.waitForSelector('#pageTitle');
ok((await mp.locator('.history-item').count()) >= 1, '手机卦历应显示刚起的一卦');
await screenshot(mp, 'mobile-history.png');
await mp.tap('.bottom-nav a[data-nav="about"]');
await mp.waitForFunction(() => document.querySelector('#pageTitle')?.textContent.includes('先知其法'));
const aboutText = await mp.locator('#app').innerText();
ok(aboutText.includes('Safari 安装步骤'), 'iPhone UA 下易例应显示 Safari 添加到主屏幕提示');
ok(aboutText.includes('添加到主屏幕'), 'iPhone 安装提示应提到添加到主屏幕');
await screenshot(mp, 'mobile-about.png');
// 安装弹窗（无 beforeinstallprompt）
await mp.locator('[data-install-trigger]:visible').first().tap();
await mp.waitForSelector('#installDialog[open]');
ok((await mp.locator('#installDialog').innerText()).includes('添加到主屏幕'), 'iOS 安装弹窗应显示 Safari 安装步骤');
await screenshot(mp, 'mobile-install-dialog.png');
await mp.keyboard.press('Escape');
await mobile.close();

// =====================================================================
// 3) 离线 PWA：新 context，允许 Service Worker，断网后仍能起卦
// =====================================================================
const offline = await browser.newContext({
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'allow',
});
const op = await offline.newPage();
hook(op, 'offline');
await op.goto(BASE, { waitUntil: 'networkidle' });
await op.evaluate(async () => { await navigator.serviceWorker.ready; });
await op.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
await op.reload({ waitUntil: 'networkidle' });
await op.waitForSelector('#questionInput');
const swState = await op.evaluate(async () => ({
  controller: !!navigator.serviceWorker.controller,
  keys: await caches.keys(),
  regs: (await navigator.serviceWorker.getRegistrations()).length,
}));
ok(swState.controller, '刷新后页面应被 Service Worker 接管');
ok(swState.keys.some((k) => k.startsWith('tianji-cache-')), '应建立离线缓存');
console.log('service worker state:', JSON.stringify(swState));
await offline.setOffline(true);
await op.reload({ waitUntil: 'domcontentloaded' });
await op.waitForSelector('#questionInput', { timeout: 15000 });
ok((await op.textContent('#pageTitle')).trim() === '天机盘', '断网刷新后首页仍应从缓存打开');
await op.fill('#questionInput', '断网时也能起一卦吗？');
await op.click('[data-action="cast"]');
await op.waitForSelector('#readingTitle', { timeout: 15000 });
ok((await op.textContent('#readingTitle')).trim().length >= 2, '断网时仍应能生成卦象与解读');
const offlineCheck = await op.evaluate(() => ({
  hasData: document.querySelectorAll('.chart-row[data-idx]').length === 6,
  text: document.body.innerText.length,
  iw: innerWidth, sw: document.documentElement.scrollWidth,
}));
ok(offlineCheck.hasData && offlineCheck.text > 1000, '离线结果页应完整渲染排盘与解读');
ok(offlineCheck.iw === offlineCheck.sw, '离线结果页不应横向溢出');
await offline.setOffline(false);
await offline.close();

// =====================================================================
// 4) 动态演卦遮罩：星云中的罗盘确实在旋转、六爻逐爻出现，然后进入结果页
// =====================================================================
const motion = await browser.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' });
const tp = await motion.newPage();
hook(tp, 'motion');
await tp.goto(BASE, { waitUntil: 'networkidle' });
await tp.waitForSelector('#questionInput');
await tp.fill('#questionInput', '天机如何运转？');
await tp.click('.cat-chip[data-category="general"]');
await tp.click('[data-action="cast"]');
await tp.waitForSelector('#castingOverlay:not([hidden]) .casting__disc img');
await tp.waitForFunction(() => (document.querySelector('.casting__disc img')?.getAnimations()[0]?.currentTime || 0) > 80, null, { timeout: 3000 });
const spinA = await tp.locator('.casting__disc img').evaluate((el) => getComputedStyle(el).transform);
await tp.waitForTimeout(150);
const spinB = await tp.locator('.casting__disc img').evaluate((el) => getComputedStyle(el).transform);
ok(spinA !== spinB, '演卦遮罩中的罗盘应在旋转');
ok(await tp.locator('.casting__core').count() === 1, '演卦遮罩应有六爻卦心');
await tp.waitForSelector('.casting__core.is-complete', { timeout: 4000 });
ok(await tp.locator('.cast-line.is-lit').count() === 6, '演卦过程中应逐爻点亮至六爻齐备');
if (shots) await tp.screenshot({ path: path.join(outDir, 'casting-cosmic.png') });
await tp.waitForSelector('#readingTitle', { timeout: 8000 });
ok(await tp.locator('#castingOverlay').getAttribute('hidden') !== null, '演卦结束应隐藏遮罩');
ok(await tp.locator('#castingOverlay .casting__disc').count() === 0, '演卦结束后应清空遮罩内容');
await motion.close();

// =====================================================================
// 5) 连续时占：默认至少一爻发动，最近 6 次本卦不重复
// =====================================================================
const streak = await browser.newContext({ viewport: { width: 1180, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
const sp = await streak.newPage();
hook(sp, 'streak');
await sp.goto(BASE, { waitUntil: 'networkidle' });
await sp.waitForSelector('#questionInput');
const streakTitles = [];
for (let i = 0; i < 7; i++) {
  if (i > 0) {
    await sp.click('.reading-toolbar [data-action="home-reset"]');
    await sp.waitForSelector('#questionInput');
  }
  await sp.click('.cat-chip[data-category="general"]');
  await sp.click('[data-action="cast"]');
  await sp.waitForSelector('#readingTitle');
  const title = (await sp.textContent('#readingTitle')).trim();
  if (i > 0) ok(!streakTitles.slice(Math.max(0, i - 6), i).includes(title), `连续时占第 ${i + 1} 次不应与近期本卦重复`);
  streakTitles.push(title);
  ok(await sp.locator('.moving-line').count() >= 1, `连续时占第 ${i + 1} 次应至少有一爻发动`);
}
ok(new Set(streakTitles).size === 7, '动爻保底 + 避重下，连续 7 次时占应得到 7 个不同本卦');
console.log('streak titles:', streakTitles.join('、'));
await streak.close();

// =====================================================================
// 6) 静态资源 / manifest / service worker 预缓存清单核对
// =====================================================================
const manifest = JSON.parse(await fs.readFile(path.resolve('manifest.webmanifest'), 'utf8'));
ok(manifest.start_url === './' && manifest.display === 'standalone', 'manifest 应为可安装的 standalone PWA');
for (const entry of manifest.icons) {
  await fs.access(path.resolve(entry.src));
}
ok(manifest.icons.some((x) => x.purpose === 'maskable') && manifest.icons.some((x) => x.sizes === '512x512'), 'manifest 应含 512 与 maskable 图标');
const swSource = await fs.readFile(path.resolve('sw.js'), 'utf8');
for (const required of ['index.html', 'assets/styles.css', 'assets/js/app.js', 'assets/js/casting.js', 'data/hexagrams.json', 'data/jie-times.json', 'assets/img/luopan-disc.jpg', 'assets/img/cosmic-bg.jpg']) {
  ok(swSource.includes(required), `Service Worker 预缓存应包含 ${required}`);
}

await browser.close();

if (logs.length) {
  console.error('\nBrowser logs with errors:\n' + logs.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`\nE2E OK — ${passed} assertions, no page errors.`);
}
