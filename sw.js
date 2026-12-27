/* 天机盘 · 三才六爻 — 离线 Service Worker
   版本发布时请同步更新 VERSION；HTML 用网络优先，其余应用外壳用缓存优先。 */
const VERSION = 'tianji-v1.2.0';
const CACHE_NAME = `tianji-cache-${VERSION}`;

const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/styles.css',
  './assets/js/app.js',
  './assets/js/casting.js',
  './assets/js/cal.js',
  './assets/js/liuyao.js',
  './assets/js/interpretation.js',
  './assets/js/random.js',
  './assets/js/share.js',
  './assets/img/compass.svg',
  './assets/img/paper-grain.svg',
  './assets/img/luopan-disc.jpg',
  './assets/img/cosmic-bg.jpg',
  './assets/img/cosmic-orb.jpg',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png',
  './data/hexagrams.json',
  './data/jie-times.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const scope = self.registration.scope;
    const requests = PRECACHE.map((path) => new Request(new URL(path, scope).href, { cache: 'reload' }));
    await cache.addAll(requests);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => (key.startsWith('tianji-cache-') || key.startsWith('sancai-cache-')) && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(new URL('./index.html', self.registration.scope).href, response.clone()).catch(() => {});
        }
        return response;
      } catch (err) {
        return (await cache.match(new URL('./index.html', self.registration.scope).href))
          || (await cache.match(new URL('./', self.registration.scope).href))
          || new Response('离线状态：请重新联网打开一次天机盘。', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, { ignoreSearch: false });
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
      return response;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
