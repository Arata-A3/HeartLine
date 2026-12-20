// ページ類はネットワークを優先し、つながらないときだけ保存分を使う。
const CACHE = 'heartline-v8';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/data.js', 'js/stories.js', 'js/version-history.js', 'version.json', 'icon.svg', 'manifest.webmanifest', 'img/mina.webp', 'img/seil.webp', 'img/lydia.webp', 'img/kai.webp'];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('heartline-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
    const fresh = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
    e.respondWith(fetch(fresh).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
});
