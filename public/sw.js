// Lets PassUK be put on the phone's home screen and open without a connection. The network always comes first, so nobody gets old pages.
const C = 'passuk-1';
const CORE = ['/', '/content.js', '/pictures.js', '/app.js', '/world.js', '/vendor/three.min.js', '/i18n/bn.js', '/bn/', '/icon-192.png', '/manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(u.pathname, c)); } return r; }).catch(() => caches.match(u.pathname).then(r => r || Response.error())));
});
