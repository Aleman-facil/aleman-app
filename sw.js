/* Alemán en voz alta - offline shell + audio cache */
const V = 'aleman-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// cache first, refresh in the background: keeps clips instant and the page fresh
function staleWhileRevalidate(req, cache) {
  return cache.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(caches.open(V).then(cache => {
    if (req.mode === 'navigate') {
      return staleWhileRevalidate(req, cache).catch(() => cache.match('./index.html'));
    }
    if (url.pathname.includes('/audio/')) {
      return cache.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }));
    }
    return staleWhileRevalidate(req, cache);
  }));
});
