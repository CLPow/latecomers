const VERSION = 'my33km01';
const CACHE = 'lc-hub-' + VERSION;
const SHELL = ['./', './index.html', './manifest.webmanifest', './hub/icon-192.png', './hub/icon-512.png', './hub/favicon-64.png'];
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('lc-hub-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const nav = request.mode === 'navigate';
  const here = new URL(request.url);
  const root = new URL('./', self.location).pathname;
  const key = !nav ? request : here.pathname === root || here.pathname === root + 'index.html' ? './index.html' : here.origin + here.pathname;
  const net = fetch(request).then((res) => {
    if (res.ok) cache.put(key, res.clone());
    return res;
  });
  const fallback = async () => (await cache.match(key)) || (nav && key !== './index.html' ? Response.redirect(root) : Response.error());
  if (nav) {
    const hit = await cache.match(key);
    if (hit) {
      const slow = new Promise((resolve) => setTimeout(() => resolve(hit), 3000));
      return Promise.race([net.catch(fallback), slow]);
    }
  }
  try { return await net; } catch { return fallback(); }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req));
    return;
  }
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith('/sw.js')) return;
    event.respondWith(url.search.includes('v=') ? cacheFirst(req) : networkFirst(req));
    return;
  }
  if (CDN.test(req.url)) event.respondWith(cacheFirst(req));
});
