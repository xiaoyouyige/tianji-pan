import {
  getPillars, formatCompactDate, formatBeijingDateTime, pillarText,
  ELEMENT_INFO, BRANCHES, WEEKDAYS,
} from './cal.js';
import {
  createHexStore, buildChart, TALENTS, valuesToBinary, movingPositionsFromValues, applyMoves,
} from './liuyao.js';
import {
  CATEGORIES, getCategory, generateReading, readingToText, normalizeQuestion, quoteQuestion,
} from './interpretation.js';
import { secureNonce } from './random.js';
import { drawTimeCast } from './casting.js';
import { drawShareCard, canvasToBlob, SHARE_CARD } from './share.js';

/* ------------------------------------------------------------------ */
/* 基础工具                                                            */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'tianji-pan:history:v1';
const PREFS_KEY = 'tianji-pan:prefs:v1';
const MAX_HISTORY = 80;
const APP_VERSION = '1.2.0';

const ICONS = {
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 16-5-5-8 8"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4m-7.6 6.8 7.6 4.4"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.8-4M4 5v5h5M4 13a8 8 0 0 0 14.8 4M20 19v-5h-5"/>',
  spark: '<path d="M12 3c.7 4.6 3.4 7.3 8 8-4.6.7-7.3 3.4-8 8-.7-4.6-3.4-7.3-8-8 4.6-.7 7.3-3.4 8-8Z"/><path d="M19 3v4M21 5h-4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  install: '<path d="M12 3v11m0 0 4-4m-4 4-4-4M5 19h14"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16ZM4 19h16"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2"/>',
  hex: '<path d="M5 5h14M5 10h6m3 0h5M5 15h14M5 20h6m3 0h5"/>',
  scroll: '<path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 5h8M8 12h8M8 16h5"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/>',
  lightbulb: '<path d="M9 18h6M10 21h4M8.5 14.8A6.5 6.5 0 1 1 15.6 15c-.8.7-.6 1.5-.6 2.2H9c0-.8.2-1.6-.5-2.4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
}

function icon(name, size = 18, className = '') {
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function scrollBehavior() {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

const app = document.getElementById('app');
const overlay = document.getElementById('castingOverlay');
const toast = document.getElementById('toast');
const manualDialog = document.getElementById('manualDialog');
const shareDialog = document.getElementById('shareDialog');
const installDialog = document.getElementById('installDialog');

const state = {
  hexagrams: [],
  jie: null,
  store: null,
  history: [],
  currentRecord: null,
  currentReading: null,
  draft: { question: '', categoryId: 'general' },
  prefs: { movingGuard: true },
  manualValues: [],
  casting: false,
  deferredPrompt: null,
  share: { url: '', blob: null, filename: '', file: null },
  noteTimer: null,
  clockTimer: null,
  lastRouteKey: '',
  clockTick: 0,
};

let toastTimer = 0;
function showToast(message, tone = '') {
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast is-visible${tone ? ' toast--' + tone : ''}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toast.className = 'toast'; }, 2800);
}

/* ------------------------------------------------------------------ */
/* 本地卦历                                                            */
/* ------------------------------------------------------------------ */

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((r) => r && typeof r.id === 'string' && Array.isArray(r.values) && r.values.length === 6 && r.pillars && r.pillars.pillars)
      .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
      .slice(0, MAX_HISTORY);
  } catch (err) {
    console.warn('读取卦历失败', err);
    return [];
  }
}

function persistHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history.slice(0, MAX_HISTORY)));
    return true;
  } catch (err) {
    console.warn('保存卦历失败', err);
    showToast('此浏览器未能写入本地存储，本次记录只保留在当前页面', 'warn');
    return false;
  }
}

function getRecord(id) {
  return state.history.find((r) => r.id === id) || null;
}

function addRecord(record) {
  state.history = [record, ...state.history.filter((r) => r.id !== record.id)].slice(0, MAX_HISTORY);
  return persistHistory();
}

function newId() {
  return 'c' + Date.now().toString(36) + secureNonce(4);
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const data = raw ? JSON.parse(raw) : null;
    return { movingGuard: !(data && data.movingGuard === false) };
  } catch (err) {
    return { movingGuard: true };
  }
}

function persistPrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ movingGuard: state.prefs.movingGuard !== false }));
  } catch (err) {
    console.warn('保存起卦偏好失败', err);
  }
}

/** 最近 6 次「时占」的本卦 id；手动列爻不参与避重。 */
function recentAutoBaseIds(limit = 6) {
  if (!state.store) return [];
  return state.history
    .filter((r) => r.source !== 'manual')
    .slice(0, limit)
    .map((r) => state.store.byBinary[valuesToBinary(r.values)]?.id)
    .filter((id) => id !== undefined);
}

/* ------------------------------------------------------------------ */
/* 卦象与排盘 HTML 片段                                                 */
/* ------------------------------------------------------------------ */

function yaoMarkup(isYang, extraClass = '') {
  return `<span class="yao ${isYang ? 'yao--yang' : 'yao--yin'} ${extraClass}" aria-hidden="true"><i></i>${isYang ? '' : '<i></i>'}</span>`;
}

function miniHexHTML(binary, extraClass = '') {
  let html = `<span class="mini-hex ${extraClass}" aria-hidden="true">`;
  for (const talent of TALENTS) {
    html += '<span class="mini-hex__band">';
    for (const index of [...talent.indices].reverse()) {
      html += yaoMarkup(binary[index - 1] === '1', 'mini-hex__yao');
    }
    html += '</span>';
  }
  return html + '</span>';
}

function miniPairHTML(bits) {
  return `<span class="pair-mark" aria-hidden="true">${yaoMarkup(bits[1] === '1', 'pair-mark__yao')}${yaoMarkup(bits[0] === '1', 'pair-mark__yao')}</span>`;
}

function hexagramAriaLabel(hex, lines) {
  const lower = [...Array(6)].map((_, i) => (hex.binary[i] === '1' ? '阳' : '阴')).join('、');
  const moving = lines ? lines.filter((l) => l.moving).map((l) => l.position) : [];
  return `${hex.fullName}六爻卦象，自下而上为${lower}${moving.length ? '，动爻：' + moving.join('、') : '，六爻皆静'}`;
}

/**
 * 六爻卦象图（上爻在最上，按 天/人/地 三才分组）。
 * @param {object} hex 卦对象
 * @param {Array|null} lines buildChart().lines，可为空（只画卦形）
 * @param {{compact?: boolean, showShiYing?: boolean, className?: string}} opts
 */
function hexagramHTML(hex, lines = null, opts = {}) {
  const { compact = false, showShiYing = true, className = '' } = opts;
  let html = `<div class="hexagram ${compact ? 'hexagram--compact' : ''} ${className}" role="img" aria-label="${esc(hexagramAriaLabel(hex, lines))}">`;
  for (const talent of TALENTS) {
    const rowIndices = [...talent.indices].reverse();
    html += '<div class="hexagram__band">';
    html += `<div class="hexagram__talent"><b>${talent.key}</b>${compact ? '' : `<small>${talent.range}</small>`}</div>`;
    html += '<div class="hexagram__rows">';
    for (const index of rowIndices) {
      const line = lines ? lines[index - 1] : null;
      const isYang = line ? line.isYang : hex.binary[index - 1] === '1';
      const moving = Boolean(line && line.moving);
      const marks = [];
      if (moving) marks.push('<span class="mark mark--move">动</span>');
      if (showShiYing && line && line.shiYing) marks.push(`<span class="mark mark--${line.shiYing === '世' ? 'shi' : 'ying'}">${line.shiYing}</span>`);
      html += `<div class="hexagram__row${moving ? ' is-moving' : ''}">`;
      if (!compact) html += `<span class="hexagram__pos">${line ? line.position : ''}</span>`;
      html += `<span class="hexagram__yao-wrap">${yaoMarkup(isYang, 'hexagram__yao')}</span>`;
      html += `<span class="hexagram__marks">${marks.join('')}</span>`;
      html += '</div>';
    }
    html += '</div></div>';
  }
  html += '</div>';
  return html;
}

function pillarsHTML(pillars) {
  const order = ['year', 'month', 'day', 'hour'];
  return `<div class="pillars">${order.map((key) => {
    const p = pillars.pillars[key];
    const info = ELEMENT_INFO[p.stemElement];
    return `<div class="pillar" title="${esc(p.label)}：${esc(p.stem)}${esc(p.branch)}（${esc(p.stemElement)} · ${esc(p.branchElement)}）">
      <span class="pillar__label">${esc(p.label)}</span>
      <span class="pillar__gz" style="--stem-color:${info.color}"><b>${esc(p.stem)}</b><b>${esc(p.branch)}</b></span>
      <span class="pillar__meta">${esc(p.stemElement)} · ${esc(p.branchElement)}</span>
    </div>`;
  }).join('')}</div>`;
}

const XUN_NAMES = ['甲子旬', '甲戌旬', '甲申旬', '甲午旬', '甲辰旬', '甲寅旬'];
const LINE_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

function xunLabel(pillars) {
  return XUN_NAMES[Math.floor(pillars.dayIndex / 10)] || '甲子旬';
}

function nowFactsHTML(pillars) {
  return `
    <div><dt>月令</dt><dd>${esc(pillars.latestJie.name)}后</dd></div>
    <div><dt>日旬</dt><dd>${esc(xunLabel(pillars))} · 空${esc(pillars.emptyBranches.join(''))}</dd></div>
    <div><dt>换日</dt><dd>子初 23:00</dd></div>`;
}

/* ------------------------------------------------------------------ */
/* 路由                                                                */
/* ------------------------------------------------------------------ */

function parseRoute() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  if (!raw) return { name: 'home' };
  const parts = raw.split('/').filter(Boolean).map((s) => {
    try { return decodeURIComponent(s); } catch { return s; }
  });
  if (parts[0] === 'reading' && parts[1]) return { name: 'reading', id: parts[1] };
  if (parts[0] === 'history') return { name: 'history' };
  if (parts[0] === 'about') return { name: 'about' };
  return { name: 'home' };
}

function setActiveNav(navKey) {
  $$('[data-nav]').forEach((el) => {
    if (el.dataset.nav === navKey) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

function navigate(hash) {
  if (location.hash === hash) handleRoute();
  else location.hash = hash;
}

function closeOpenDialogs() {
  $$('dialog[open]').forEach((d) => { try { d.close(); } catch {} });
}

function handleRoute() {
  if (state.casting) abortCasting();
  closeOpenDialogs();
  closeShareObjectUrl();
  const route = parseRoute();
  const prevKey = state.lastRouteKey;
  state.lastRouteKey = route.name + (route.id ? ':' + route.id : '');
  let title = '天机盘 · 三才六爻';
  let navKey = 'ask';
  let focusTarget = null;

  if (route.name === 'reading') {
    const record = getRecord(route.id);
    if (!record) {
      showToast('没有找到这个卦例，先回到问事台吧');
      history.replaceState(null, '', '#/');
      state.currentRecord = null;
      renderHome();
    } else {
      state.currentRecord = record;
      renderReading(record);
      title = `${state.currentReading.chart.baseHex.fullName} · 天机盘`;
      focusTarget = document.getElementById('readingTitle');
    }
  } else if (route.name === 'history') {
    state.currentRecord = null;
    state.currentReading = null;
    renderHistory();
    title = '卦历 · 天机盘';
    navKey = 'history';
    focusTarget = document.getElementById('pageTitle');
  } else if (route.name === 'about') {
    state.currentRecord = null;
    state.currentReading = null;
    renderAbout();
    title = '易例 · 天机盘';
    navKey = 'about';
    focusTarget = document.getElementById('pageTitle');
  } else {
    state.currentRecord = null;
    state.currentReading = null;
    renderHome();
    focusTarget = document.getElementById('pageTitle');
  }

  document.title = title;
  setActiveNav(navKey);
  window.scrollTo(0, 0);
  syncInstallTriggers();
  if (focusTarget && prevKey !== state.lastRouteKey) {
    requestAnimationFrame(() => { try { focusTarget.focus({ preventScroll: true }); } catch {} });
  }
}

/* ------------------------------------------------------------------ */
/* 首页                                                                */
/* ------------------------------------------------------------------ */

function heroHTML() {
  return `
    <section class="hero" aria-labelledby="pageTitle">
      <div class="hero__copy">
        <p class="eyebrow">天地设位 · 易行乎其中</p>
        <div class="hero__title-row">
          <h1 class="hero__title" id="pageTitle" tabindex="-1">天机盘</h1>
          <span class="hero__seal" aria-hidden="true">三才<span>六爻</span></span>
        </div>
        <p class="hero__lead">以天、地、人三才立六爻，合干支四柱观气机。<br class="desktop-br">不是替你断定命运，而是陪你把此刻看清。</p>
        <ul class="hero__points" aria-label="推演要点">
          <li><span>壹</span>三才定位</li>
          <li><span>贰</span>阴阳成爻</li>
          <li><span>叁</span>干支合参</li>
        </ul>
      </div>
      <div class="hero__art" aria-hidden="true">
        <span class="cosmos-orb">
          <img class="cosmos-orb__bg" src="./assets/img/cosmic-orb.jpg" width="1000" height="1000" alt="" draggable="false">
          <span class="cosmos-orb__halo"></span>
          <img class="cosmos-orb__disc" src="./assets/img/luopan-disc.jpg" width="1200" height="1200" alt="" draggable="false">
          <span class="cosmos-orb__ring cosmos-orb__ring--one"></span>
          <span class="cosmos-orb__ring cosmos-orb__ring--two"></span>
        </span>
      </div>
    </section>`;
}

function principlesHTML() {
  return `
    <section class="principles" aria-label="三才六爻起例">
      <article class="principle">
        <span class="principle__num">壹</span>
        <div><h2>三才定六位</h2><p>初、二为地，三、四为人，五、上为天。三才各具阴阳，两两成象。</p></div>
      </article>
      <article class="principle">
        <span class="principle__num">贰</span>
        <div><h2>阴阳成变化</h2><p>老阳、老阴为动，动则生变。本卦看当下，之卦看气机所归。</p></div>
      </article>
      <article class="principle">
        <span class="principle__num">叁</span>
        <div><h2>干支合气机</h2><p>四柱定节令，纳甲配六亲，世应辨主客，五行观偏全。</p></div>
      </article>
    </section>`;
}

function renderHome() {
  const now = Date.now();
  let pillars;
  try {
    pillars = getPillars(now, state.jie);
  } catch (err) {
    app.innerHTML = `<section class="fatal-card"><h1>排历遇到问题</h1><p>请刷新页面重试。</p></section>`;
    return;
  }
  const draft = state.draft;
  const cat = getCategory(draft.categoryId);
  const count = String(draft.question || '').length;

  app.innerHTML = `
  <div class="home" id="homePage">
    ${heroHTML()}
    <section class="ask-card" aria-labelledby="askTitle">
      <div class="ask-form">
        <p class="section-kicker"><span>问事台</span><i></i></p>
        <h2 id="askTitle">此刻，你想问什么？</h2>
        <p class="ask-sub">一事一问。写下真实困惑，或只在心中默念。</p>
        <div class="textarea-shell">
          <label class="sr-only" for="questionInput">所问之事</label>
          <textarea id="questionInput" class="ask-input" rows="3" maxlength="160" placeholder="${esc(cat.hint)}" autocomplete="off" spellcheck="false" enterkeyhint="done">${esc(draft.question)}</textarea>
          <span class="char-count" aria-hidden="true"><span id="questionCount">${count}</span>/160</span>
        </div>
        <div class="category-wrap">
          <p class="field-label">所问类别 <span>不同类别，自解读的落点不同</span></p>
          <div class="category-list" role="group" aria-label="选择所问类别">
            ${CATEGORIES.map((c) => `<button type="button" class="cat-chip${c.id === cat.id ? ' is-active' : ''}" data-action="pick-category" data-category="${c.id}" aria-pressed="${c.id === cat.id}">${c.label}</button>`).join('')}
          </div>
        </div>
        <div class="cast-rule-row">
          <label class="cast-switch">
            <input type="checkbox" id="movingGuardToggle" ${state.prefs.movingGuard ? 'checked' : ''}>
            <span class="cast-switch__track" aria-hidden="true"><i></i></span>
            <span class="cast-switch__copy"><strong>动爻保底</strong><small>时占至少一爻发动，避免静卦</small></span>
          </label>
          <span class="cast-rule-note">${icon('refresh', 13)}<span>近期重复本卦自动重取</span></span>
        </div>
        <div class="ask-actions">
          <button type="button" class="btn btn--primary btn--cast" id="castBtn" data-action="cast">
            ${icon('spark', 20)}<span>静心起卦</span>${icon('arrowRight', 18)}
          </button>
          <button type="button" class="btn btn--quiet" data-action="open-manual">手动列爻</button>
        </div>
        <p class="privacy-line">${icon('lock', 14)}<span>问念与卦历只留在此设备，不会上传。</span></p>
      </div>
      <aside class="now-panel" aria-label="此刻干支">
        <div class="now-head">
          <div>
            <span class="now-kicker">此刻干支</span>
            <time id="liveDate" datetime="${new Date(now).toISOString()}">${esc(pillars.dateText)}</time>
          </div>
          <span class="now-live"><i></i>北京时间</span>
        </div>
        <div id="livePillars">${pillarsHTML(pillars)}</div>
        <dl class="now-facts" id="nowFacts">${nowFactsHTML(pillars)}</dl>
        <p class="now-note">年柱以立春为界，月柱以节气为界，日柱子初换日。</p>
      </aside>
    </section>
    ${principlesHTML()}
    <div class="home-footlink">
      <a class="text-link" href="#/about">读三才起例 ${icon('arrowRight', 16)}</a>
      ${state.history.length ? `<a class="text-link text-link--muted" href="#/history">已存 ${state.history.length} 个卦例 ${icon('arrowRight', 16)}</a>` : '<span class="home-footlink__note">所有推演均在本机完成</span>'}
    </div>
  </div>`;
}

function updateLivePanel() {
  if (!document.getElementById('livePillars')) return;
  try {
    const pillars = getPillars(Date.now(), state.jie);
    const dateEl = document.getElementById('liveDate');
    if (dateEl) {
      dateEl.textContent = pillars.dateText;
      dateEl.setAttribute('datetime', new Date(pillars.createdAt).toISOString());
    }
    const pEl = document.getElementById('livePillars');
    if (pEl) pEl.innerHTML = pillarsHTML(pillars);
    const fEl = document.getElementById('nowFacts');
    if (fEl) fEl.innerHTML = nowFactsHTML(pillars);
  } catch (err) { /* 时钟偶发错误不打扰用户 */ }
}

/* ------------------------------------------------------------------ */
/* 起卦与演卦动画                                                       */
/* ------------------------------------------------------------------ */

function makeRecord({ values, source, seed = null, nonce = null, createdAt, question, categoryId, castMeta = null }) {
  const pillars = getPillars(createdAt, state.jie);
  return {
    version: 1,
    id: newId(),
    createdAt,
    question: normalizeQuestion(question),
    categoryId: getCategory(categoryId).id,
    values: [...values],
    source,
    seed: seed || null,
    nonce: nonce || null,
    castMeta: castMeta || null,
    pillars,
    note: '',
  };
}

function abortCasting() {
  state.casting = false;
  document.body.classList.remove('is-casting');
  if (overlay) {
    overlay.hidden = true;
    overlay.innerHTML = '';
  }
}

function beginTimeCast() {
  if (state.casting || !state.store) return;
  const createdAt = Date.now();
  const pillars = getPillars(createdAt, state.jie);
  const drawn = drawTimeCast({
    createdAt,
    question: state.draft.question,
    categoryId: state.draft.categoryId,
    pillars,
    store: state.store,
    recentBaseIds: recentAutoBaseIds(),
    movingGuard: state.prefs.movingGuard,
  });
  const record = makeRecord({
    values: drawn.values, source: 'time', seed: drawn.seed, nonce: drawn.nonce, createdAt,
    question: state.draft.question, categoryId: state.draft.categoryId,
    castMeta: {
      movingGuard: Boolean(state.prefs.movingGuard),
      guardApplied: drawn.guardApplied,
      guardPosition: drawn.guardPosition,
      attempts: drawn.attempts,
    },
  });
  startCasting(record);
}

function manualCast() {
  const values = state.manualValues.slice(0, 6);
  if (values.length !== 6) return;
  if (manualDialog?.open) manualDialog.close();
  const record = makeRecord({
    values, source: 'manual', createdAt: Date.now(),
    question: state.draft.question, categoryId: state.draft.categoryId,
  });
  startCasting(record);
}

function startCasting(record) {
  if (state.casting) return;
  state.casting = true;
  addRecord(record);
  const fast = prefersReducedMotion() || new URLSearchParams(location.search).has('fast');
  if (fast) {
    state.casting = false;
    navigate(`#/reading/${encodeURIComponent(record.id)}`);
    return;
  }
  playCasting(record, () => {
    if (!state.casting) return;
    state.casting = false;
    document.body.classList.remove('is-casting');
    if (overlay) { overlay.hidden = true; overlay.innerHTML = ''; }
    navigate(`#/reading/${encodeURIComponent(record.id)}`);
  });
}

function playCasting(record, done) {
  document.body.classList.add('is-casting');
  const lines = record.values.map((value, i) => ({
    moving: value === 6 || value === 9,
    isYang: value === 7 || value === 9,
    label: ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][i],
  }));
  const rows = [];
  for (let r = 5; r >= 0; r--) {
    rows.push(`
      <div class="cast-line${lines[r].moving ? ' is-moving' : ''}" data-step="${r + 1}">
        <span class="cast-line__label">${lines[r].label}</span>
        ${yaoMarkup(lines[r].isYang, 'cast-line__yao')}
        <span class="cast-line__mark">${lines[r].moving ? '动' : ''}</span>
      </div>`);
  }
  overlay.innerHTML = `
    <div class="casting" role="status" aria-live="polite">
      <div class="casting__space" aria-hidden="true">
        <div class="casting__halo"></div>
        <div class="casting__disc">
          <img src="./assets/img/luopan-disc.jpg" width="1200" height="1200" alt="" draggable="false">
        </div>
        <span class="casting__orbit casting__orbit--outer"></span>
        <span class="casting__orbit casting__orbit--inner"></span>
      </div>
      <div class="casting__content">
        <p class="casting__eyebrow">天机运转 · 六爻成象</p>
        <div class="casting__core">
          <div class="casting__hex" aria-hidden="true">${rows.join('')}</div>
        </div>
        <div class="casting__foot">
          <p class="casting__caption" id="castCaption">凝神 · 观象</p>
          <div class="casting__dots" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
        </div>
      </div>
    </div>`;
  overlay.hidden = false;
  const caption = $('#castCaption', overlay);
  const dots = $$('.casting__dots i', overlay);
  const rowEls = $$('.cast-line', overlay).sort((a, b) => Number(a.dataset.step) - Number(b.dataset.step));
  rowEls.forEach((row, i) => {
    window.setTimeout(() => {
      if (!state.casting || overlay.hidden) return;
      row.classList.add('is-lit');
      if (dots[i]) dots[i].classList.add('is-on');
      if (caption) caption.textContent = `${lines[i].label} · ${lines[i].moving ? '老' : '少'}${lines[i].isYang ? '阳' : '阴'}${lines[i].moving ? ' · 动' : ''}`;
      if (i === rowEls.length - 1) overlay.querySelector('.casting__core')?.classList.add('is-complete');
    }, 260 + i * 170);
  });
  window.setTimeout(done, 260 + 6 * 170 + 650);
}

/* ------------------------------------------------------------------ */
/* 卦象详情                                                             */
/* ------------------------------------------------------------------ */

function insightParas(paragraphs) {
  return paragraphs.filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
}

function talentCardHTML(t) {
  const kind = t.key === '天' ? 'heaven' : t.key === '人' ? 'human' : 'earth';
  return `
    <article class="talent-card talent-card--${kind}">
      <div class="talent-card__head">
        <span class="talent-card__glyph" aria-hidden="true">${t.key}</span>
        <div class="talent-card__meta">
          <span class="talent-card__range">${esc(t.label)} · ${esc(t.range)}</span>
          <h4>${esc(t.stateLabel)}<small>${esc(t.short)}</small></h4>
        </div>
        ${miniPairHTML(t.bits)}
      </div>
      <p class="talent-card__read">${esc(t.read)}</p>
      ${t.changeNote ? `<p class="talent-card__change">${icon('spark', 14)}<span>${esc(t.changeNote)}</span></p>` : ''}
      <p class="talent-card__practice">${esc(t.practice)}</p>
    </article>`;
}

function wuxingCardHTML(reading) {
  const wx = reading.wuxing;
  const rows = wx.counts.map(({ element, count }) => {
    const info = ELEMENT_INFO[element];
    const pct = count === 0 ? 0 : Math.max(14, Math.round((count / wx.total) * 100));
    return `<div class="wuxing-row">
      <span class="wuxing-name" style="color:${info.color}">${element}</span>
      <span class="wuxing-track"><i style="width:${pct}%;background:${info.color}"></i></span>
      <span class="wuxing-count">${count}</span>
    </div>`;
  }).join('');
  return `
    <article class="insight-card wuxing-card">
      <header class="insight-card__head">
        <div><span class="insight-kicker">五行 · 四柱明现</span><h3>五行气势</h3></div>
        <span class="round-badge">${wx.total} 字</span>
      </header>
      <div class="wuxing-chart" aria-label="四柱明现五行计数">${rows}</div>
      <div class="wuxing-tags">
        <span class="mini-tag mini-tag--red">偏显 · ${esc(wx.dominant.join('、'))}</span>
        <span class="mini-tag${wx.lacking.length ? '' : ' mini-tag--green'}">${wx.lacking.length ? '不显 · ' + esc(wx.lacking.join('、')) : '五行俱全'}</span>
      </div>
      <div class="insight-prose">${wx.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      <p class="fineprint">只数四柱天干与地支本气，不含藏干。五行是象征语言，不是医学诊断。</p>
    </article>`;
}

function shiYingCardHTML(chart, reading) {
  const shi = chart.shiLine;
  const ying = chart.yingLine;
  const rel = chart.shiYingBranchRelation === '无合冲' ? chart.shiYingElementRelation : chart.shiYingBranchRelation;
  return `
    <article class="insight-card shiy-card">
      <header class="insight-card__head">
        <div><span class="insight-kicker">世应 · 主客</span><h3>世应与主客</h3></div>
        <span class="round-badge">${esc(rel)}</span>
      </header>
      <div class="shiy-diagram" aria-hidden="true">
        <div class="shiy-side"><span>世</span><strong>${esc(shi.position)}</strong><small>${esc(shi.najia)} · ${esc(shi.relative)}</small></div>
        <div class="shiy-link"><span>${esc(rel)}</span><i></i></div>
        <div class="shiy-side shiy-side--right"><span>应</span><strong>${esc(ying.position)}</strong><small>${esc(ying.najia)} · ${esc(ying.relative)}</small></div>
      </div>
      <div class="insight-prose">${reading.shiYing.paragraphs.filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    </article>`;
}

function movingLineHTML(m) {
  const tags = [
    m.isShi ? '<span class="mini-tag mini-tag--jade">世爻</span>' : '',
    m.isYing ? '<span class="mini-tag">应爻</span>' : '',
    ...m.signals.map((s) => `<span class="mini-tag mini-tag--line">辞眼 · ${esc(s)}</span>`),
  ].join('');
  return `
    <article class="moving-line">
      <header class="moving-line__head">
        <span class="position-seal">${esc(m.position)}</span>
        <div class="moving-line__tags">${tags}</div>
        <span class="moving-line__talent">${esc(m.talent)}位</span>
      </header>
      <blockquote class="moving-line__text">${esc(m.text)}</blockquote>
      <p class="moving-line__xiang">${esc(m.xiang)}</p>
      <p class="moving-line__comment">${esc(m.comment)}</p>
    </article>`;
}

function changeCardHTML(chart, reading) {
  const hex = chart.baseHex;
  const changed = chart.changedHex;
  const moving = reading.change.movingLines;
  let changedBlock = '';
  if (changed) {
    changedBlock = `
      <div class="changed-summary">
        <div class="changed-summary__hex">${hexagramHTML(changed, null, { compact: true, showShiYing: false, className: 'hexagram--muted' })}</div>
        <div class="changed-summary__copy">
          <span class="insight-kicker">之卦 · 第 ${changed.id} 卦</span>
          <strong>${esc(changed.fullName)}</strong>
          <p>${esc(changed.essence)} ${esc(changed.guidance)}</p>
        </div>
      </div>`;
  }
  const moved = moving.length ? `
    <div class="moving-lines">
      <div class="moving-lines__title"><h5>动爻参看</h5><span>动爻辞是变化的关节，请连同前置条件一起读。</span></div>
      ${moving.map(movingLineHTML).join('')}
    </div>` : '';
  return `
    <article class="change-card">
      <header class="change-card__head">
        <div>
          <span class="insight-kicker">${esc(reading.change.title)}</span>
          <h4>${changed ? `${esc(hex.fullName)} <span class="change-arrow">→</span> ${esc(changed.fullName)}` : '六爻皆静，守本卦之象'}</h4>
        </div>
        <span class="round-badge">${chart.movingCount ? `${chart.movingCount} 爻动` : '静卦'}</span>
      </header>
      <p class="change-rule">${esc(reading.change.rule)}</p>
      <div class="insight-prose">${reading.change.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      ${changedBlock}
      ${moved}
    </article>`;
}

function chartRowHTML(line, index) {
  const markBits = [];
  if (line.moving) markBits.push('<span class="mark mark--move">动</span>');
  if (line.shiYing) markBits.push(`<span class="mark mark--${line.shiYing === '世' ? 'shi' : 'ying'}">${line.shiYing}</span>`);
  const tags = line.tags.length ? line.tags.map((t) => `<span class="mini-tag mini-tag--plain">${esc(t)}</span>`).join('') : '<span class="cell-empty">—</span>';
  const isRight = line.isYang;
  const moving = line.moving;
  return `
    <div class="chart-row${moving ? ' is-moving' : ''}" role="row" data-idx="${line.index}">
      <span class="cl-talent" role="cell" aria-label="${esc(line.talentLabel)}"><i class="talent-pill">${esc(line.talent)}</i></span>
      <span class="cl-pos" role="cell"><strong>${esc(line.position)}</strong></span>
      <span class="cl-yao" role="cell">${yaoMarkup(isRight, 'chart-yao')}</span>
      <span class="cl-marks" role="cell">${markBits.join('') || '<span class="cell-empty">—</span>'}</span>
      <span class="cl-spirit" role="cell"><em>六神</em>${esc(line.spirit)}</span>
      <span class="cl-relative" role="cell"><em>六亲</em>${esc(line.relative)}</span>
      <span class="cl-najia" role="cell"><em>纳甲</em>${esc(line.najia)}<small>${esc(line.branchElement)}</small></span>
      <span class="cl-tags" role="cell"><em>神煞</em>${tags}</span>
    </div>`;
}

function relationCardHTML(label, hint, hex) {
  return `<article class="related-item">
    ${miniHexHTML(hex.binary)}
    <div>
      <span class="related-item__label">${label} <small>${hint}</small></span>
      <strong>${esc(hex.fullName)}</strong>
      <p>${esc(hex.essence)}</p>
    </div>
  </article>`;
}

function classicBlockHTML(title, text) {
  return `<div class="classic-block"><h3>${title}</h3><p class="classic-text">${esc(text)}</p></div>`;
}

function renderReading(record) {
  let chart;
  let reading;
  try {
    chart = buildChart({ values: record.values, store: state.store, pillars: record.pillars });
    reading = generateReading(chart, record.pillars, { question: record.question, categoryId: record.categoryId });
  } catch (err) {
    console.error(err);
    app.innerHTML = `<section class="fatal-card"><p class="eyebrow">卦例读取失败</p><h1>这一卦无法展开</h1><p>记录可能已损坏，或页面数据尚未载入。请返回问事台重新起卦。</p><a href="#/" class="btn btn--primary">回到问事台</a></section>`;
    return;
  }
  state.currentReading = { record, chart, reading, pillars: record.pillars };
  const hex = chart.baseHex;
  const changed = chart.changedHex;
  const cat = reading.category;
  const pillars = record.pillars;
  const rel = chart.related;
  const movingNames = chart.movingPositions.map((i) => chart.lines[i - 1].position).join('、');

  const actionItems = reading.actions.map((a, i) => `
    <li><span class="action-num" aria-hidden="true">${['一', '二', '三'][i]}</span><p>${esc(a)}</p></li>`).join('');

  let classicYong = '';
  if (hex.yongCi) {
    classicYong = `<div class="classic-line classic-line--yong${chart.movingCount === 6 ? ' is-moving' : ''}">
      <header><span class="classic-pos">${esc(hex.yongCi.position)}</span>${chart.movingCount === 6 ? '<span class="mini-tag mini-tag--red">六爻皆动 · 参用辞</span>' : '<span class="mini-tag mini-tag--plain">用辞</span>'}</header>
      <p class="classic-yao">${esc(hex.yongCi.text)}</p>
    </div>`;
  }

  let changedClassics = '';
  if (changed) {
    changedClassics = `
      <details class="classic-details">
        <summary><span>之卦《${esc(changed.fullName)}》经传</span>${icon('chevronDown', 18)}</summary>
        <div class="classic-details__body">
          ${classicBlockHTML('卦辞', changed.guaCi)}
          ${classicBlockHTML('彖传', changed.tuanCi)}
          ${classicBlockHTML('大象', changed.daXiang)}
          <div class="yao-classics">
            ${changed.yaos.map((y) => `<article class="classic-line">
              <header><span class="classic-pos">${esc(y.position)}</span></header>
              <p class="classic-yao">${esc(y.text)}</p>
              <p class="classic-xiang">${esc(y.xiang)}</p>
            </article>`).join('')}
          </div>
        </div>
      </details>`;
  }

  const allClassicLines = chart.lines.map((l) => `
    <article class="classic-line${l.moving ? ' is-moving' : ''}">
      <header>
        <span class="classic-pos">${esc(l.position)}</span>
        ${l.moving ? '<span class="mini-tag mini-tag--red">动</span>' : ''}
        ${l.shiYing ? `<span class="mini-tag mini-tag--jade">${l.shiYing}爻</span>` : ''}
        <span class="classic-line__nature">${esc(l.nature)}</span>
      </header>
      <p class="classic-yao">${esc(l.text)}</p>
      <p class="classic-xiang">${esc(l.xiang)}</p>
    </article>`).join('');

  app.innerHTML = `
  <div class="reading-page">
    <div class="reading-toolbar">
      <button type="button" class="tool-btn" data-action="home-reset">${icon('arrowLeft', 17)}<span>再占一卦</span></button>
      <div class="reading-toolbar__meta"><span>${esc(formatCompactDate(record.createdAt))}</span><i></i><span>${esc(cat.label)}</span><i></i><span>${record.source === 'manual' ? '手动列爻' : '时占'}</span></div>
      <div class="reading-toolbar__actions">
        <button type="button" class="tool-btn" data-action="save-card">${icon('image', 17)}<span>卦象卡</span></button>
        <button type="button" class="tool-btn" data-action="copy-reading">${icon('copy', 17)}<span>复制</span></button>
      </div>
    </div>

    <header class="result-hero" data-mark="${esc(hex.shortName)}">
      <div class="result-hero__copy">
        <div class="result-hero__eyebrow">
          <span class="hero-cat">${esc(cat.label)}</span>
          <span>本卦 · 第 ${hex.id} 卦</span>
          <span>${esc(hex.palace)}</span>
          <span>${esc(hex.tone)}之象</span>
        </div>
        <div class="result-title-row">
          <h1 id="readingTitle" tabindex="-1">${esc(hex.fullName)}</h1>
          <span class="title-trigram">上${esc(hex.upper)} · 下${esc(hex.lower)}</span>
        </div>
        <p class="result-hero__essence">${esc(hex.essence)}</p>
        <div class="theme-tags">${hex.theme.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <blockquote class="result-hero__judgment">
          <span>卦辞</span>
          <p>${esc(hex.guaCi)}</p>
        </blockquote>
        <div class="result-change">
          ${changed
            ? `<span class="change-flow"><span>${esc(hex.fullName)}</span>${icon('arrowRight', 15)}<span>${esc(changed.fullName)}</span></span><span class="change-tag">${chart.movingCount} 爻动</span>`
            : `<span class="change-flow"><span>六爻皆静</span></span><span class="change-tag">守本卦之象</span>`}
        </div>
        <p class="result-question"><span>所问</span>${record.question ? `「${esc(quoteQuestion(record.question, 72))}」` : '心中默问，未落文字。'}</p>
      </div>
      <div class="result-hero__diagram">
        <div class="diagram-frame">
          <div class="diagram-frame__top"><span>六爻卦象</span><span>上爻在上 · 自下而生</span></div>
          ${hexagramHTML(hex, chart.lines)}
          <div class="diagram-frame__bottom">
            <span>${changed ? `动爻 ${esc(movingNames)}` : '六爻皆静'}</span>
            <span>${changed ? `之卦 ${esc(changed.fullName)}` : '本卦为镜'}</span>
          </div>
        </div>
      </div>
    </header>

    <nav class="reading-subnav" aria-label="本卦内容导航">
      <button type="button" data-scroll="sec-reading">象解</button>
      <button type="button" data-scroll="sec-talent">三才</button>
      <button type="button" data-scroll="sec-chart">卦盘</button>
      <button type="button" data-scroll="sec-classic">经传</button>
      <button type="button" data-scroll="sec-notes">札记</button>
    </nav>

    <div class="reading-body">
      <section class="reading-section" id="sec-reading" aria-labelledby="secReadingTitle">
        <header class="section-head">
          <span class="section-num" aria-hidden="true">壹</span>
          <div>
            <p class="section-kicker">象解 · 三才自解</p>
            <h2 id="secReadingTitle">读这一卦，也读此刻</h2>
          </div>
          <span class="algo-badge">${icon('spark', 13)} 规则即时成文</span>
        </header>

        <div class="prose-card prose-opening">
          ${reading.opening.map((p) => `<p>${esc(p)}</p>`).join('')}
        </div>

        <span class="anchor-alias" id="sec-talent" aria-hidden="true"></span>
        <div class="subsection-head">
          <span class="sub-index">01</span>
          <h3>三才气机</h3>
          <p>天时 · 人心 · 地利 — 每一才各取阴阳两爻</p>
        </div>
        <div class="talent-grid">${reading.talents.map(talentCardHTML).join('')}</div>

        <div class="insight-grid">
          ${wuxingCardHTML(reading)}
          ${shiYingCardHTML(chart, reading)}
        </div>

        <div class="subsection-head">
          <span class="sub-index">02</span>
          <h3>变化之机</h3>
          <p>本卦看当下，之卦看趋归，动爻看关节</p>
        </div>
        ${changeCardHTML(chart, reading)}

        <div class="subsection-head">
          <span class="sub-index">03</span>
          <h3>行止三则</h3>
          <p>把象意落成可以做到的三件小事</p>
        </div>
        <ol class="action-list">${actionItems}</ol>

        <blockquote class="reflection">
          <span>反躬一问</span>
          <p>${esc(reading.reflection)}</p>
        </blockquote>
        <p class="reading-disclaimer">${icon('info', 15)}<span>${esc(reading.disclaimer)}　三才自解由规则即时成文，并非固定签文，也不替你作决定。</span></p>
      </section>

      <section class="reading-section" id="sec-chart" aria-labelledby="secChartTitle">
        <header class="section-head">
          <span class="section-num" aria-hidden="true">贰</span>
          <div>
            <p class="section-kicker">纳甲 · 干支排盘</p>
            <h2 id="secChartTitle">卦盘与四柱</h2>
          </div>
        </header>
        <div class="chart-card">
          <div class="chart-card__top">
            <div>
              <p class="insight-kicker">四柱 · 此刻气机</p>
              <h3>${esc(pillarText(pillars))}</h3>
              <p class="chart-date">${esc(pillars.dateText)} · ${esc(pillars.weekday)} · 北京时间（UTC+8）</p>
            </div>
            <div class="chart-facts">
              <span class="mini-tag mini-tag--plain">月令 ${esc(pillars.latestJie.name)}后</span>
              <span class="mini-tag mini-tag--plain">${esc(xunLabel(pillars))}</span>
              <span class="mini-tag mini-tag--plain">旬空 ${esc(pillars.emptyBranches.join('、'))}</span>
              ${record.source === 'time' && record.castMeta?.guardApplied ? `<span class="mini-tag mini-tag--red">动爻保底 · ${esc((chart.lines[(record.castMeta.guardPosition || 1) - 1] || chart.lines[0]).position)}</span>` : ''}
              ${record.source === 'time' && (record.castMeta?.attempts || 1) > 1 ? '<span class="mini-tag mini-tag--jade">已避开近期重复</span>' : ''}
            </div>
          </div>
          ${pillarsHTML(pillars)}
          <div class="chart-table" role="table" aria-label="纳甲排盘，自上爻至初爻">
            <div class="chart-row chart-row--head" role="row">
              <span role="columnheader">三才</span><span role="columnheader">爻位</span><span role="columnheader">爻象</span><span role="columnheader">世应 · 动</span><span role="columnheader">六神</span><span role="columnheader">六亲</span><span role="columnheader">纳甲 · 五行</span><span role="columnheader">神煞 · 旬空</span>
            </div>
            ${[...chart.lines].reverse().map(chartRowHTML).join('')}
          </div>
          <p class="chart-notes">${icon('info', 14)}<span>六神依日干起例：甲乙青龙、丙丁朱雀、戊勾陈、己螣蛇、庚辛白虎、壬癸玄武。神煞只标临月建、月破、临日辰、日冲、日合与旬空，未展开旺衰、用神与伏神断法。纳甲与世应在此作象意参看。</span></p>
        </div>
        <div class="related-head"><span class="insight-kicker">卦象旁通</span><span>从一个象，看到它的反面、倒影与中段</span></div>
        <div class="related-grid" aria-label="互卦、错卦、综卦">
          ${relationCardHTML('互卦', '事之中段', rel.hu)}
          ${relationCardHTML('错卦', '阴阳反面', rel.cuo)}
          ${relationCardHTML('综卦', '倒转再看', rel.zong)}
        </div>
      </section>

      <section class="reading-section" id="sec-classic" aria-labelledby="secClassicTitle">
        <header class="section-head">
          <span class="section-num" aria-hidden="true">叁</span>
          <div>
            <p class="section-kicker">经传 · 原文</p>
            <h2 id="secClassicTitle">回到《周易》的句子</h2>
          </div>
        </header>
        <div class="classics-card">
          ${classicBlockHTML('卦辞', hex.guaCi)}
          ${classicBlockHTML('彖传', hex.tuanCi)}
          ${classicBlockHTML('大象', hex.daXiang)}
          <div class="yao-classics">
            <h3 class="yao-classics__title">六爻</h3>
            ${allClassicLines}
            ${classicYong}
          </div>
          ${changedClassics}
          <p class="source-note">经文转录自维基文库《周易》整理本（Brhiza/mingyu，CC BY-SA 4.0；原文属公有领域），并据卦象数据交叉校验。版本异文与标点从所据底本。</p>
        </div>
      </section>

      <section class="reading-section" id="sec-notes" aria-labelledby="secNotesTitle">
        <header class="section-head">
          <span class="section-num" aria-hidden="true">肆</span>
          <div>
            <p class="section-kicker">我的札记</p>
            <h2 id="secNotesTitle">把这一卦，写回你的生活</h2>
          </div>
        </header>
        <div class="journal-card">
          <label class="sr-only" for="noteInput">我的札记</label>
          <textarea id="noteInput" class="note-input" rows="4" maxlength="1200" placeholder="把此刻的印证、直觉，或日后回看时才明白的话，写在这里……">${esc(record.note || '')}</textarea>
          <div class="journal-foot">
            <span>${icon('lock', 13)} 只保存在此设备的卦历中</span>
            <span id="noteStatus" class="note-status">${record.note ? '已记录' : ''}</span>
          </div>
        </div>
      </section>

      <div class="reading-footer-actions">
        <button type="button" class="btn btn--primary" data-action="save-card">${icon('image', 18)}<span>保存卦象卡</span></button>
        <button type="button" class="btn btn--quiet" data-action="copy-reading">${icon('copy', 17)}<span>复制全文</span></button>
        <button type="button" class="btn btn--quiet" data-action="home-reset">${icon('plus', 17)}<span>再问一卦</span></button>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 卦历                                                                */
/* ------------------------------------------------------------------ */

function recordSummary(record) {
  const base = state.store.byBinary[valuesToBinary(record.values)];
  const moving = movingPositionsFromValues(record.values);
  const changed = moving.length ? state.store.byBinary[applyMoves(base.binary, moving)] : null;
  return { base, changed, moving, movingCount: moving.length, category: getCategory(record.categoryId) };
}

function historyItemHTML(record) {
  const s = recordSummary(record);
  return `
    <article class="history-item">
      <a class="history-link" href="#/reading/${encodeURIComponent(record.id)}" aria-label="打开卦例：${esc(s.base.fullName)}，${esc(quoteQuestion(record.question, 40) || '未书所问')}">
        <div class="history-topline">
          <time datetime="${new Date(record.createdAt).toISOString()}">${esc(formatCompactDate(record.createdAt))}</time>
          <span class="history-cat">${esc(s.category.label)}</span>
          ${record.note ? '<span class="history-note-flag">有札记</span>' : ''}
        </div>
        <div class="history-main">
          <div class="history-hex">${miniHexHTML(s.base.binary)}</div>
          <div class="history-copy">
            <div class="history-names">
              <strong>${esc(s.base.fullName)}</strong>
              ${s.changed ? `${icon('arrowRight', 15)}<span>${esc(s.changed.fullName)}</span>` : '<span class="history-still">六爻皆静</span>'}
              ${s.movingCount ? `<span class="history-moving">${s.movingCount} 爻动</span>` : ''}
            </div>
            <p class="history-question">${record.question ? `「${esc(quoteQuestion(record.question, 60))}」` : '未书所问，观其气象。'}</p>
            <p class="history-theme">${s.base.theme.map((t) => `<span>${esc(t)}</span>`).join('')}</p>
          </div>
          <span class="history-arrow" aria-hidden="true">${icon('arrowRight', 18)}</span>
        </div>
      </a>
      <button type="button" class="history-delete" data-action="delete-record" data-id="${esc(record.id)}" aria-label="删除这个卦例：${esc(s.base.fullName)}">${icon('trash', 17)}</button>
    </article>`;
}

function renderHistory() {
  const items = state.history;
  const list = items.length
    ? `<div class="history-list">${items.map(historyItemHTML).join('')}</div>`
    : `<div class="empty-state">
        <span class="empty-seal" aria-hidden="true">未</span>
        <h2>卦历尚未落笔</h2>
        <p>每一次认真追问，都值得被记住。<br>起一卦之后，它会安静地留在这里。</p>
        <a class="btn btn--primary" href="#/">去起一卦 ${icon('arrowRight', 18)}</a>
      </div>`;

  app.innerHTML = `
  <section class="subpage history-page">
    <header class="page-head">
      <p class="eyebrow">卦历</p>
      <h1 id="pageTitle" tabindex="-1">卦迹留痕</h1>
      <p class="page-lead">每一次认真追问，都值得被记住。卦历只保存在这台设备上，不会上传云端。</p>
    </header>
    ${items.length ? `
      <div class="history-toolbar">
        <p><strong>${items.length}</strong> 个卦例 <span>· 按时间倒序</span></p>
        <div>
          <button type="button" class="tool-btn" data-action="export-history">${icon('download', 16)}<span>导出备份</span></button>
          <button type="button" class="tool-btn tool-btn--danger" data-action="clear-history">${icon('trash', 16)}<span>清空</span></button>
        </div>
      </div>
      ${list}
      <p class="history-footnote">${icon('lock', 14)} 所有记录保存在浏览器的本地存储中。清理浏览器数据或更换设备后不会自动恢复；如需留存，请先导出备份。</p>
    ` : list}
  </section>`;
}

/* ------------------------------------------------------------------ */
/* 易例                                                                */
/* ------------------------------------------------------------------ */

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function installHintHTML() {
  if (isStandalone()) {
    return `<div class="install-state install-state--done">${icon('install', 18)}<span>你正在以已安装应用的方式使用天机盘。</span></div>`;
  }
  const ios = isIOS();
  return `
    <div class="install-grid">
      <div class="install-card">
        <span class="install-card__label">${ios ? 'iPhone / iPad' : 'PC · Chrome / Edge'}</span>
        <h3>${ios ? 'Safari 安装步骤' : '安装为桌面应用'}</h3>
        ${ios ? `<ol>
          <li>用 <strong>Safari</strong> 打开本页（微信等内置浏览器请先在 Safari 中打开）。</li>
          <li>点底部工具栏的<strong>分享</strong>按钮。</li>
          <li>选择<strong>「添加到主屏幕」</strong>，再点「添加」。</li>
        </ol>` : `<ol>
          <li>点击地址栏右侧的<strong>安装</strong>图标。</li>
          <li>或在浏览器菜单中选择<strong>「安装应用 / 添加到主屏幕」</strong>。</li>
          <li>安装后可像普通应用一样从桌面独立启动。</li>
        </ol>`}
      </div>
      <div class="install-card install-card--soft">
        <span class="install-card__label">关于安装与离线</span>
        <p>本应用是 PWA：首次打开并联网加载后，即使断网也能继续起卦。安装与离线缓存需要 <strong>HTTPS</strong> 或 <strong>localhost</strong> 环境。</p>
        <p>若浏览器支持应用安装，页头会出现可用的「安装」按钮。也可以随时在浏览器菜单中安装。</p>
        <button type="button" class="btn btn--primary btn--small" data-install-trigger>${icon('install', 17)}<span>尝试安装 / 查看提示</span></button>
      </div>
    </div>`;
}

function aboutSection(title, index, body) {
  return `
    <section class="about-section">
      <header class="section-head">
        <span class="section-num" aria-hidden="true">${index}</span>
        <div><p class="section-kicker">易例</p><h2>${title}</h2></div>
      </header>
      <div class="about-card">${body}</div>
    </section>`;
}

function renderAbout() {
  const versionTag = `v${APP_VERSION}`;
  app.innerHTML = `
  <section class="subpage about-page">
    <header class="page-head">
      <p class="eyebrow">易例 · 起例与边界</p>
      <h1 id="pageTitle" tabindex="-1">先知其法，再观其象</h1>
      <p class="page-lead">天机盘不是替你决定命运的机器。它是一套有来历的符号语言，加上一层清醒的现代解读。下面把起例、自解与局限都摊开给你看。</p>
    </header>

    ${aboutSection('三才，如何成为六爻', '壹', `
      <div class="about-prose">
        <p>《说卦》说：「兼三才而两之，故《易》六画而成卦。」本应用把六爻按<strong>初、二为地，三、四为人，五、上为天</strong>分组。每一才位各有上下两爻，各见阴阳，于是三才两两成象，合为六画。</p>
      </div>
      <div class="talent-map" aria-label="六爻三才位示意">
        <div class="talent-map__row"><span class="talent-map__name">天</span><div class="talent-map__lines"><span>上爻 · 天之上</span><span>五爻 · 天之下</span></div><p>时势与大环境</p></div>
        <div class="talent-map__row"><span class="talent-map__name">人</span><div class="talent-map__lines"><span>四爻 · 人之上</span><span>三爻 · 人之下</span></div><p>人心与选择</p></div>
        <div class="talent-map__row"><span class="talent-map__name">地</span><div class="talent-map__lines"><span>二爻 · 地之上</span><span>初爻 · 地之下</span></div><p>根基与资源</p></div>
      </div>
      <div class="about-prose">
        <p>每一才的阴阳组合会落入四象：<strong>太阳（阳·阳）、少阴（阳·阴）、少阳（阴·阳）、太阴（阴·阴）</strong>。自解读里的「天位·少阴」等说法，即由此而来；它描述的是这一层的<em>状态</em>，不是给你打分。</p>
      </div>
    `)}

    ${aboutSection('一次推演，如何完成', '贰', `
      <div class="about-steps">
        <div class="about-step"><span>01</span><div><h3>记下问念</h3><p>写下一个真实的问题，或只在心里默念。可选类别：综合、事业、学业、财运、感情、出行、健康；类别只决定自解读的落点，不改变卦象。</p></div></div>
        <div class="about-step"><span>02</span><div><h3>排出四柱</h3><p>以此刻的北京时间排年、月、日、时四柱：年柱以<strong>立春</strong>为界，月柱以<strong>十二节</strong>为界，日柱以<strong>子初（23:00）换日</strong>，时柱依五鼠遁。干支用于四柱、纳甲与起念种子。</p></div></div>
        <div class="about-step"><span>03</span><div><h3>三才定位，阴阳成爻</h3><p>地、人、天各据两爻。六爻的值取少阳 7、少阴 8、老阳 9、老阴 6，其概率如三枚铜钱：老阴 1/8、少阳 3/8、少阴 3/8、老阳 1/8。时占以四柱、问念、起念时刻与随机盐合成种子；也可在「手动列爻」中亲自指定六爻。</p><p>时占默认开启「<strong>动爻保底</strong>」：若六爻皆静，就按日支、时支的支序（子 0、丑 1……亥 11）相加，除以 6 取余数定一发动之爻（余 0 为初爻），少阳 7 变老阳 9、少阴 8 变老阴 6。它不改本卦，只补出之卦；可在问事台关闭，关闭后完全按三枚铜钱概率，允许六爻皆静。为避免连续停滞，若本次本卦与最近 6 次「时占」重复，还会更换随机盐重取（最多 48 次）；手动列爻不受这两条规则影响。</p></div></div>
        <div class="about-step"><span>04</span><div><h3>动爻生变</h3><p>老阳变阴、老阴变阳，得<strong>之卦</strong>；少阳少阴不动。六爻皆静则只守本卦。卦画自下而上排列，页面上则按上爻在上展示，并标注动爻与世应。</p></div></div>
        <div class="about-step"><span>05</span><div><h3>纳甲合参</h3><p>依京房纳甲把天干地支系于六爻，以卦宫五行定六亲，以日干起六神，依八宫卦次定世应，并标出临月建、月破、临日辰、日冲、日合与旬空等基础信息。</p></div></div>
        <div class="about-step"><span>06</span><div><h3>三才自解</h3><p>规则引擎把卦辞、大象、动爻、三才四象、五行偏显与偏缺、世应关系、所问类别组合成文，并给出行止三则与一个反躬自问。最后，你可以把只属于自己的印证写进「我的札记」。</p></div></div>
      </div>
    `)}

    ${aboutSection('与古法六爻的关系', '叁', `
      <div class="about-prose">
        <p>本应用参考了《周易》经传、京房纳甲、八宫世应、六亲、六神等传统资源，但它<strong>不是传统铜钱摇卦或完整纳甲筮法的复刻</strong>。「以三才两两分组、以四柱时刻入种子」是本站的起例设计，不复古冒充古法。</p>
        <p>取用神、旺衰生克、进神退神、伏神飞神等断法并未展开；纳甲与世应在此用于象意参看。经传原文、卦象与互错综关系有据可查，但「三才自解」是基于卦象的现代规则文本，不是对未来的保证，更不能替代医疗、投资、法律或其他专业意见。</p>
        <p>《易》的重点在「用」，不在「断」。若一卦让你更清醒地看见自己的处境与选择，它就已经尽了本分。</p>
      </div>
      <div class="about-quote"><span>「</span><p>善易者不占。<br>不是不必占，而是不被占。</p></div>
    `)}

    ${aboutSection('干支历法的约定', '肆', `
      <div class="about-prose">
        <div class="fact-grid">
          <div class="fact-box"><span>时区</span><strong>北京时间 UTC+8</strong><p>无论你身在何处，四柱均按北京时间排定，以保证同一条记录可复现。</p></div>
          <div class="fact-box"><span>年柱</span><strong>立春为界</strong><p>小寒之后、立春之前仍属上一个干支年，不以公历元旦或农历新年切换。</p></div>
          <div class="fact-box"><span>月柱</span><strong>十二节为界</strong><p>以立春、惊蛰、清明等十二个「节」定月支，非以中气或朔望月切分。</p></div>
          <div class="fact-box"><span>日柱</span><strong>子初换日</strong><p>以北京时间的 23:00 起用次日日柱，故 23:00–23:59 的日柱与时干均按次日计。</p></div>
        </div>
        <p class="about-fine">十二节交接时刻由 lunar-javascript 预生成，覆盖 1900–2100 年；超出此范围的日期会退化为近似日期，仅供参考。</p>
      </div>
    `)}

    ${aboutSection('安装、离线与隐私', '伍', `
      <div id="install" class="install-section">
        ${installHintHTML()}
      </div>
      <div class="about-prose privacy-prose">
        <p><strong>只在本机：</strong>问念、卦历、札记保存在浏览器的 localStorage 中，不会上传到任何服务器，也没有账号、统计脚本或第三方资源请求。</p>
        <p><strong>离线使用：</strong>首次联网加载后，应用外壳、经文与节气表由 Service Worker 缓存，可在无网络时继续起卦、查看与保存卦象卡。字体使用系统字体。</p>
        <p><strong>可携带：</strong>你可以在「卦历」中导出 JSON 备份。清理浏览器数据、使用无痕模式或更换设备后，记录不会自动迁移。</p>
      </div>
    `)}

    ${aboutSection('来源与致谢', '陆', `
      <div class="about-prose source-list">
        <p><strong>经传原文</strong>：转录自 <a href="https://github.com/Brhiza/mingyu" target="_blank" rel="noopener noreferrer">Brhiza/mingyu</a> 整理的维基文库《周易》各卦文本（CC BY-SA 4.0；古典原文属公有领域）。</p>
        <p><strong>卦象校验</strong>：六十四卦卦画、互错综关系与 <a href="https://github.com/qingshano/yijing-data" target="_blank" rel="noopener noreferrer">qingshano/yijing-data</a>（MIT）交叉核对；世应依京房八宫卦次推得。</p>
        <p><strong>历法数据</strong>：十二节交接时刻由 <a href="https://github.com/6tail/lunar-javascript" target="_blank" rel="noopener noreferrer">lunar-javascript</a>（MIT）预生成，仅构建时使用，不随应用分发。</p>
        <p><strong>星云罗盘图形</strong>：以项目发起人提供的参考图为基础，裁取罗盘圆盘、分离星云与星空，合成为可旋转的「天机盘」及演卦时的宇宙背景。</p>
        <p><strong>今译与自解</strong>：六十四卦提要、三才四象读法、五行与世应说明及「三才自解」规则文本为本项目撰写。应用代码以 MIT 许可发布；经传转录部分沿用 CC BY-SA 4.0。</p>
        <p class="about-fine">天机盘 · 三才六爻 · 干支演易 ${versionTag} · 离线 PWA</p>
      </div>
    `)}
  </section>`;
}

/* ------------------------------------------------------------------ */
/* 手动列爻                                                            */
/* ------------------------------------------------------------------ */

const MANUAL_OPTIONS = [
  { value: 7, name: '少阳', note: '阳 · 静' },
  { value: 9, name: '老阳', note: '阳 · 动' },
  { value: 8, name: '少阴', note: '阴 · 静' },
  { value: 6, name: '老阴', note: '阴 · 动' },
];

function manualPreviewInner() {
  const values = state.manualValues;
  if (!Array.isArray(values) || values.length !== 6) return '';
  const baseBinary = valuesToBinary(values);
  const moving = movingPositionsFromValues(values);
  const changedBinary = applyMoves(baseBinary, moving);
  const base = state.store.byBinary[baseBinary];
  const changed = moving.length ? state.store.byBinary[changedBinary] : null;
  let pillars;
  try { pillars = getPillars(Date.now(), state.jie); } catch { return ''; }
  let chart;
  try { chart = buildChart({ values, store: state.store, pillars }); } catch { return ''; }
  return `
    <div class="manual-preview__hex">${hexagramHTML(base, chart.lines, { compact: true, showShiYing: false })}</div>
    <div class="manual-preview__names">
      <span>本卦</span><strong>${esc(base.fullName)}</strong>
      ${changed ? `<i>${icon('arrowRight', 15)}</i><span>之卦</span><strong>${esc(changed.fullName)}</strong>` : '<span class="manual-preview__still">六爻皆静</span>'}
    </div>
    <p class="manual-preview__rule">${esc(chart.changeRule.title)}<span>·</span>${esc(chart.changeRule.description)}</p>`;
}

function renderManualDialog() {
  const rows = [];
  for (let index = 6; index >= 1; index--) {
    const t = index <= 2 ? '地' : index <= 4 ? '人' : '天';
    const val = state.manualValues[index - 1];
    const options = MANUAL_OPTIONS.map((opt) => {
      const active = val === opt.value;
      return `<button type="button" class="state-option${active ? ' is-active' : ''}" data-action="manual-set" data-index="${index - 1}" data-value="${opt.value}" aria-pressed="${active}">
        ${yaoMarkup(opt.value === 7 || opt.value === 9, 'state-option__yao')}
        <b>${opt.name}</b><small>${opt.note}</small>
      </button>`;
    }).join('');
    rows.push(`
      <div class="manual-row" data-index="${index - 1}">
        <div class="manual-row__label">
          <span class="manual-talent manual-talent--${t}">${t}</span>
          <div><strong>${LINE_NAMES[index - 1]}</strong><small>${index === 1 ? '自下而上第 1 爻' : `自下而上第 ${index} 爻`}</small></div>
        </div>
        <div class="manual-options" role="group" aria-label="${LINE_NAMES[index - 1]}阴阳老少">${options}</div>
      </div>`);
  }

  manualDialog.innerHTML = `
    <div class="modal__inner modal__inner--wide">
      <header class="modal__head">
        <div><p class="section-kicker">手列六爻</p><h2 id="manualTitle">由你落笔成卦</h2></div>
        <button type="button" class="icon-btn" data-dialog-close aria-label="关闭手动列爻">${icon('close', 20)}</button>
      </header>
      <p class="modal__lead">自下而上，为每一爻选定阴阳老少；老阳、老阴为动。三才位与此刻的四柱仍照常排定。</p>
      <div class="manual-layout">
        <div class="manual-board">${rows.join('')}</div>
        <aside class="manual-aside" aria-label="当前卦象预览">
          <p class="insight-kicker">此刻成象</p>
          <div id="manualPreview" class="manual-preview">${manualPreviewInner()}</div>
          <button type="button" class="btn btn--quiet btn--small manual-auto" data-action="manual-auto">${icon('refresh', 16)}<span>借此刻自动填爻</span></button>
          <p class="manual-aside__note">${icon('info', 14)}<span>四柱会以你按下「依此推演」时的时刻重新排定；问念与类别沿用问事台当前所填。</span></p>
        </aside>
      </div>
      <footer class="modal__foot">
        <button type="button" class="btn btn--quiet" data-dialog-close>取消</button>
        <button type="button" class="btn btn--primary" data-action="manual-cast">${icon('hex', 18)}<span>依此推演</span>${icon('arrowRight', 17)}</button>
      </footer>
    </div>`;
}

function updateManualDialog() {
  $$('.state-option', manualDialog).forEach((btn) => {
    const idx = Number(btn.dataset.index);
    const val = Number(btn.dataset.value);
    const active = state.manualValues[idx] === val;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const p = document.getElementById('manualPreview');
  if (p) p.innerHTML = manualPreviewInner();
}

function openManualDialog() {
  if (state.casting) return;
  try {
    state.manualValues = freshAutoValues();
  } catch {
    state.manualValues = [7, 8, 7, 8, 7, 8];
  }
  renderManualDialog();
  if (!manualDialog.open) manualDialog.showModal();
}

function freshAutoValues() {
  const createdAt = Date.now();
  const pillars = getPillars(createdAt, state.jie);
  return drawTimeCast({
    createdAt,
    question: state.draft.question,
    categoryId: state.draft.categoryId,
    pillars,
    store: state.store,
    recentBaseIds: recentAutoBaseIds(),
    movingGuard: state.prefs.movingGuard,
  }).values;
}

/* ------------------------------------------------------------------ */
/* 卦象卡分享                                                          */
/* ------------------------------------------------------------------ */

function closeShareObjectUrl() {
  if (state.share.url) {
    URL.revokeObjectURL(state.share.url);
  }
  state.share = { url: '', blob: null, filename: '', file: null };
}

function makeShareFilename(record, baseHex) {
  const d = new Date(record.createdAt + 8 * 3600 * 1000);
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const hm = `${String(d.getUTCHours()).padStart(2, '0')}${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `天机盘-${baseHex.shortName}-${ymd}-${hm}.png`;
}

async function openShareDialog() {
  const rec = state.currentRecord;
  const bundle = state.currentReading;
  if (!rec || !bundle || bundle.record.id !== rec.id) return;
  closeShareObjectUrl();
  shareDialog.innerHTML = `
    <div class="modal__inner modal__inner--share">
      <header class="modal__head">
        <div><p class="section-kicker">卦象卡</p><h2 id="shareTitle">正在把这一卦，绘成一张卡</h2></div>
        <button type="button" class="icon-btn" data-dialog-close aria-label="关闭卦象卡">${icon('close', 20)}</button>
      </header>
      <div class="share-loading"><span class="spinner" aria-hidden="true"></span><p>研墨 · 列爻 · 成卡</p></div>
    </div>`;
  if (!shareDialog.open) shareDialog.showModal();

  try {
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch {} }
    const canvas = drawShareCard(rec, bundle.chart, bundle.reading, bundle.pillars);
    const blob = await canvasToBlob(canvas);
    if (!shareDialog.open) return;
    const url = URL.createObjectURL(blob);
    const filename = makeShareFilename(rec, bundle.chart.baseHex);
    const file = new File([blob], filename, { type: 'image/png' });
    state.share = { url, blob, filename, file };
    let canNativeShare = false;
    try { canNativeShare = Boolean(navigator.canShare && navigator.canShare({ files: [file] })); } catch { canNativeShare = false; }
    shareDialog.innerHTML = `
      <div class="modal__inner modal__inner--share">
        <header class="modal__head">
          <div><p class="section-kicker">卦象卡</p><h2 id="shareTitle">保存这一卦的象</h2></div>
          <button type="button" class="icon-btn" data-dialog-close aria-label="关闭卦象卡">${icon('close', 20)}</button>
        </header>
        <div class="share-preview">
          <img src="${url}" width="${SHARE_CARD.width}" height="${SHARE_CARD.height}" alt="《${esc(bundle.chart.baseHex.fullName)}》卦象卡">
        </div>
        <p class="share-tip">${icon('info', 14)}<span>电脑上点击「保存 PNG」即可下载；iPhone 若未自动保存，可长按上方图片，选择「存储到照片」。</span></p>
        <div class="modal__foot modal__foot--wrap">
          <a class="btn btn--primary" href="${url}" download="${esc(filename)}" data-action="share-download">${icon('download', 18)}<span>保存 PNG</span></a>
          ${canNativeShare ? `<button type="button" class="btn btn--quiet" data-action="share-file">${icon('share', 17)}<span>系统分享</span></button>` : ''}
          <button type="button" class="btn btn--quiet" data-dialog-close>关闭</button>
        </div>
      </div>`;
  } catch (err) {
    console.error(err);
    if (shareDialog.open) {
      shareDialog.innerHTML = `
        <div class="modal__inner">
          <header class="modal__head">
            <div><p class="section-kicker">卦象卡</p><h2>图片没有绘成</h2></div>
            <button type="button" class="icon-btn" data-dialog-close aria-label="关闭">${icon('close', 20)}</button>
          </header>
          <p class="modal__lead">${esc(err.message || '生成失败，请稍后再试。')}</p>
          <footer class="modal__foot"><button type="button" class="btn btn--primary" data-dialog-close>好</button></footer>
        </div>`;
    }
  }
}

async function nativeShareImage() {
  if (!state.share.file) return;
  try {
    await navigator.share({
      files: [state.share.file],
      title: '天机盘 · 卦象卡',
      text: '以三才观象，以干支参看。',
    });
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    showToast('系统分享没有完成，可改用「保存 PNG」', 'warn');
  }
}

/* ------------------------------------------------------------------ */
/* 安装                                                                */
/* ------------------------------------------------------------------ */

function syncInstallTriggers() {
  const standalone = isStandalone();
  document.body.classList.toggle('is-standalone', standalone);
  $$('[data-install-trigger]').forEach((btn) => {
    const inHeader = btn.classList.contains('header-install');
    if (inHeader) btn.hidden = standalone;
    else btn.hidden = standalone;
  });
}

function installDialogHTML() {
  const ios = isIOS();
  const secure = window.isSecureContext;
  return `
    <div class="modal__inner">
      <header class="modal__head">
        <div><p class="section-kicker">安装到设备</p><h2 id="installTitle">把天机盘带在身边</h2></div>
        <button type="button" class="icon-btn" data-dialog-close aria-label="关闭安装说明">${icon('close', 20)}</button>
      </header>
      <div class="install-dialog-body">
        ${ios ? `<ol class="install-steps">
          <li><span>1</span><p>用 <strong>Safari</strong> 打开本页。<small>若从微信等内置浏览器进入，请先选择在 Safari 中打开。</small></p></li>
          <li><span>2</span><p>点底部工具栏的<strong>分享</strong>按钮。</p></li>
          <li><span>3</span><p>向下找到<strong>「添加到主屏幕」</strong>，再点右上角「添加」。</p></li>
        </ol>` : `<ol class="install-steps">
          <li><span>1</span><p>在地址栏右侧寻找<strong>安装</strong>图标，或打开浏览器菜单。</p></li>
          <li><span>2</span><p>选择<strong>「安装天机盘 / 安装应用 / 添加到主屏幕」</strong>。</p></li>
          <li><span>3</span><p>安装后可从桌面独立启动，并支持离线使用。</p></li>
        </ol>`}
        ${secure ? '' : `<p class="install-warning">${icon('info', 15)}<span>安装与离线缓存需要 HTTPS 或 localhost。当前页面是普通 HTTP 地址，请先通过 HTTPS 静态托管，或在本机 localhost 打开。</span></p>`}
        <p class="install-small">若你已安装过，打开已安装的应用即可；浏览器菜单中的安装入口名称可能因版本略有不同。</p>
      </div>
      <footer class="modal__foot">
        <button type="button" class="btn btn--primary" data-dialog-close>知道了</button>
      </footer>
    </div>`;
}

async function handleInstallClick() {
  if (isStandalone()) {
    showToast('你正在以已安装应用的方式使用天机盘');
    return;
  }
  if (state.deferredPrompt) {
    const promptEvent = state.deferredPrompt;
    state.deferredPrompt = null;
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') showToast('已开始安装');
      else showToast('安装已取消，可稍后从浏览器菜单再次安装');
    } catch (err) {
      console.warn(err);
      openInstallDialog();
    }
    return;
  }
  openInstallDialog();
}

function openInstallDialog() {
  installDialog.innerHTML = installDialogHTML();
  if (!installDialog.open) installDialog.showModal();
}

/* ------------------------------------------------------------------ */
/* 复制、导出与下载                                                    */
/* ------------------------------------------------------------------ */

async function copyText(text, okMessage = '已复制') {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      showToast(okMessage);
      return true;
    }
  } catch (err) { /* fallthrough */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) { showToast(okMessage); return true; }
  } catch (err) { /* ignore */ }
  showToast('复制未成功，请手动选择文本复制', 'warn');
  return false;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function exportHistory() {
  if (!state.history.length) return;
  const payload = {
    app: '天机盘',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    timezone: 'Asia/Shanghai',
    records: state.history,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `天机盘-卦历备份-${new Date().toISOString().slice(0, 10)}.json`);
  showToast('已导出卦历备份');
}

function copyCurrentReading() {
  const bundle = state.currentReading;
  if (!bundle) return;
  const text = readingToText(bundle.record, bundle.reading, bundle.chart, bundle.pillars);
  copyText(text, '全文已复制');
}

/* ------------------------------------------------------------------ */
/* 事件                                                                */
/* ------------------------------------------------------------------ */

function resetDraft() {
  state.draft = { question: '', categoryId: 'general' };
}

function goHome(reset = false) {
  if (reset) resetDraft();
  if (location.hash === '#/' || location.hash === '') handleRoute();
  else navigate('#/');
}

async function onDocumentClick(event) {
  const skip = event.target.closest('[data-skip-link]');
  if (skip) {
    event.preventDefault();
    const mainEl = document.getElementById('main');
    if (mainEl) {
      mainEl.scrollIntoView({ block: 'start' });
      mainEl.focus({ preventScroll: true });
    }
    return;
  }
  const closer = event.target.closest('[data-dialog-close]');
  if (closer) {
    const d = closer.closest('dialog');
    if (d) d.close();
    return;
  }
  const scrollBtn = event.target.closest('[data-scroll]');
  if (scrollBtn) {
    const el = document.getElementById(scrollBtn.dataset.scroll);
    if (el) el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    return;
  }
  const target = event.target.closest('[data-action], [data-install-trigger]');
  if (!target) return;

  if (target.hasAttribute('data-install-trigger')) {
    event.preventDefault();
    await handleInstallClick();
    return;
  }

  const action = target.dataset.action;
  switch (action) {
    case 'pick-category': {
      const cid = target.dataset.category || 'general';
      state.draft.categoryId = getCategory(cid).id;
      $$('.cat-chip').forEach((btn) => {
        const active = btn.dataset.category === state.draft.categoryId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      const qi = document.getElementById('questionInput');
      if (qi) qi.placeholder = getCategory(state.draft.categoryId).hint;
      break;
    }
    case 'cast':
      beginTimeCast();
      break;
    case 'open-manual':
      openManualDialog();
      break;
    case 'manual-set': {
      const idx = Number(target.dataset.index);
      const val = Number(target.dataset.value);
      if (Number.isInteger(idx) && idx >= 0 && idx < 6 && [6, 7, 8, 9].includes(val)) {
        state.manualValues[idx] = val;
        updateManualDialog();
      }
      break;
    }
    case 'manual-auto': {
      try {
        state.manualValues = freshAutoValues();
        updateManualDialog();
        showToast('已借此刻自动填爻');
      } catch { showToast('此刻无法排历，请稍后再试', 'warn'); }
      break;
    }
    case 'manual-cast':
      manualCast();
      break;
    case 'home-reset':
      goHome(true);
      break;
    case 'save-card':
      await openShareDialog();
      break;
    case 'share-file':
      await nativeShareImage();
      break;
    case 'copy-reading':
      copyCurrentReading();
      break;
    case 'delete-record': {
      const id = target.dataset.id;
      const r = getRecord(id);
      if (!r) break;
      if (!window.confirm('删除这个卦例？删除后不可恢复。')) break;
      state.history = state.history.filter((item) => item.id !== id);
      persistHistory();
      if (state.currentRecord && state.currentRecord.id === id) state.currentRecord = null;
      if (parseRoute().name === 'history') renderHistory();
      showToast('已删除这个卦例');
      break;
    }
    case 'clear-history':
      if (!state.history.length) break;
      if (!window.confirm('清空全部卦历？此操作不可恢复。建议先导出备份。')) break;
      state.history = [];
      persistHistory();
      renderHistory();
      showToast('卦历已清空');
      break;
    case 'export-history':
      exportHistory();
      break;
    case 'share-download':
      showToast('已开始保存；若没有自动下载，请长按图片保存');
      break;
    default:
      break;
  }
}

function onDocumentInput(event) {
  const el = event.target;
  if (!(el instanceof HTMLElement)) return;
  if (el.id === 'questionInput') {
    state.draft.question = el.value;
    const countEl = document.getElementById('questionCount');
    if (countEl) countEl.textContent = String(el.value.length);
  } else if (el.id === 'noteInput') {
    const rec = state.currentRecord;
    if (!rec) return;
    rec.note = el.value.slice(0, 1200);
    const status = document.getElementById('noteStatus');
    if (status) status.textContent = '正在记下…';
    clearTimeout(state.noteTimer);
    state.noteTimer = window.setTimeout(() => {
      const ok = persistHistory();
      const st = document.getElementById('noteStatus');
      if (st) st.textContent = ok ? '已存入本机卦历' : '未能写入本地存储';
    }, 380);
  }
}

function onDocumentChange(event) {
  const el = event.target;
  if (el instanceof HTMLInputElement && el.id === 'movingGuardToggle') {
    state.prefs.movingGuard = el.checked;
    persistPrefs();
    showToast(el.checked ? '已开启动爻保底：时占至少一爻发动' : '已关闭动爻保底：时占可能六爻皆静');
  }
}

function onDialogClosed(event) {
  const dialog = event.currentTarget;
  if (dialog === shareDialog) {
    closeShareObjectUrl();
    shareDialog.innerHTML = '';
  }
  if (dialog === manualDialog) manualDialog.innerHTML = '';
  if (dialog === installDialog) installDialog.innerHTML = '';
}

/* ------------------------------------------------------------------ */
/* Service Worker                                                      */
/* ------------------------------------------------------------------ */

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const secure = window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    if (reg && typeof reg.addEventListener === 'function') {
      reg.addEventListener('updatefound', () => {
        // 新版本就绪后会由 Service Worker 自动接管；不打断当前阅读。
      });
    }
  } catch (err) {
    console.warn('Service Worker 注册失败（不影响在线使用）', err);
  }
}

/* ------------------------------------------------------------------ */
/* 启动                                                                */
/* ------------------------------------------------------------------ */

async function loadJson(relativePath) {
  const url = new URL(relativePath, import.meta.url);
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${relativePath} 加载失败（${res.status}）`);
  return res.json();
}

async function init() {
  try {
    const [hexagrams, jie] = await Promise.all([
      loadJson('../../data/hexagrams.json'),
      loadJson('../../data/jie-times.json'),
    ]);
    state.hexagrams = hexagrams;
    state.jie = jie;
    state.store = createHexStore(hexagrams);
    state.history = loadHistory();
    state.prefs = loadPrefs();
  } catch (err) {
    console.error(err);
    app.innerHTML = `<section class="fatal-card"><p class="eyebrow">无法载入数据</p><h1>请刷新页面再试</h1><p>本应用需要加载本地卦象与历法数据。若你刚部署到静态托管，请确认 data 目录随站点一同上传。</p><button type="button" class="btn btn--primary" onclick="location.reload()">重新载入</button></section>`;
    return;
  }

  document.addEventListener('click', onDocumentClick);
  document.addEventListener('input', onDocumentInput);
  document.addEventListener('change', onDocumentChange);
  window.addEventListener('hashchange', handleRoute);
  for (const d of [manualDialog, shareDialog, installDialog]) {
    d.addEventListener('close', onDialogClosed);
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  }
  // 点击对话框内空白处不关闭；点到 ::backdrop 时事件目标为 dialog 本身。

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredPrompt = e;
    document.body.classList.add('can-install');
  });
  window.addEventListener('appinstalled', () => {
    state.deferredPrompt = null;
    showToast('天机盘已安装到设备');
    syncInstallTriggers();
  });
  window.addEventListener('online', () => { /* 离线/在线状态由应用外壳自然处理 */ });

  syncInstallTriggers();
  handleRoute();
  registerServiceWorker();

  state.clockTimer = window.setInterval(() => {
    state.clockTick += 1;
    if (state.clockTick % 2 === 0) updateLivePanel();
  }, 15000);
}

init();
