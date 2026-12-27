// WebKit（Safari 引擎）冒烟检查：验证 iOS 关键交互不依赖 Chromium 特性。
// 运行：设置 PLAYWRIGHT_BROWSERS_PATH 后 node tests/webkit-smoke.mjs
import { webkit } from 'playwright-core';
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4174/';
const browser = await webkit.launch({ headless: true });
const logs = [];
const report = [];

async function run(label, contextOptions, mobile) {
  const context = await browser.newContext({ ...contextOptions, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', (error) => logs.push(`[${label}] PAGEERROR ${error.stack || error.message}`));
  page.on('console', (msg) => { if (msg.type() === 'error') logs.push(`[${label}] console.error ${msg.text()}`); });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForSelector('#questionInput', { timeout: 15000 });
  assert.equal((await page.textContent('#pageTitle')).trim(), '天机盘');
  const home = await page.evaluate(() => ({
    iw: innerWidth, sw: document.documentElement.scrollWidth,
    castH: document.querySelector('.btn--cast').getBoundingClientRect().height,
    nav: getComputedStyle(document.querySelector('.bottom-nav')).display,
    ua: navigator.userAgent,
  }));
  assert.equal(home.iw, home.sw, 'home must not overflow horizontally');
  report.push({ label, home });

  if (mobile) {
    await page.fill('#questionInput', 'WebKit 手机尺寸检查');
    await page.locator('[data-action="open-manual"]').click();
    await page.waitForSelector('#manualDialog[open]');
    for (const [index, value] of Object.entries({ 0: 9, 1: 7, 2: 8, 3: 7, 4: 9, 5: 8 })) {
      await page.locator(`#manualDialog .state-option[data-index="${index}"][data-value="${value}"]`).click();
    }
    assert.ok((await page.textContent('#manualPreview')).includes('兑为泽'));
    await page.waitForTimeout(200);
    // Playwright 在 WebKit 里的模拟触摸 tap 有延迟/滚动命中抖动（Chromium E2E 另行覆盖真实 tap）。
    // 这里改用鼠标 click 验证 Safari 引擎下的手动成卦与渲染。
    await page.locator('[data-action="manual-cast"]').click();
  } else {
    await page.fill('#questionInput', 'WebKit 桌面检查');
    await page.click('[data-action="cast"]');
  }
  if (mobile) {
    await page.waitForFunction(() => document.querySelector('#readingTitle')?.textContent.trim() === '兑为泽', null, { timeout: 15000 });
  } else {
    await page.waitForSelector('#readingTitle', { timeout: 15000 });
    const desktopTitle = (await page.textContent('#readingTitle')).trim();
    assert.ok(desktopTitle.length >= 2, '桌面时占应生成一卦');
    report.push({ label, desktopTitle });
  }
  const reading = await page.evaluate(() => ({
    iw: innerWidth, sw: document.documentElement.scrollWidth,
    rows: document.querySelectorAll('.chart-row[data-idx]').length,
    sections: [...document.querySelectorAll('section[id]')].map((s) => s.id),
    bad: /undefined|NaN/.test(document.body.innerText),
  }));
  assert.equal(reading.iw, reading.sw, 'reading must not overflow horizontally');
  assert.equal(reading.rows, 6);
  assert.equal(reading.bad, false);
  report.push({ label, reading });

  // Canvas / blob / dialog 在 WebKit 下应正常
  await page.click('.reading-toolbar [data-action="save-card"]');
  await page.waitForSelector('.share-preview img', { timeout: 15000 });
  await page.waitForFunction(() => { const img = document.querySelector('.share-preview img'); return img && img.naturalWidth === 1080; }, null, { timeout: 15000 });
  await page.keyboard.press('Escape');
  await page.goto(BASE + '#/about');
  await page.waitForFunction(() => document.querySelector('#pageTitle')?.textContent.includes('先知其法'));
  if (mobile) {
    const about = await page.locator('#app').innerText();
    assert.ok(about.includes('Safari 安装步骤'), 'iPhone WebKit 应显示 Safari 安装提示');
  }
  await page.goto(BASE + '#/history');
  await page.waitForFunction(() => document.querySelector('#pageTitle')?.textContent.includes('卦迹留痕'));
  assert.ok((await page.locator('.history-item').count()) >= 1, 'history should contain record');
  await context.close();
}

await run('webkit-iphone', {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
}, true);
await run('webkit-desktop', { viewport: { width: 1440, height: 1000 } }, false);

await browser.close();
console.log(JSON.stringify(report, null, 2));
if (logs.length) {
  console.error('WEBKIT ERRORS:\n' + logs.join('\n'));
  process.exitCode = 1;
} else {
  console.log('WEBKIT SMOKE OK');
}
