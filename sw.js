// 앱 서랍 서비스워커 — 인터넷이 잠깐 끊겨도 마지막으로 열었던 화면·앱을 보여줌
// 항상 최신 파일을 먼저 받아오고(네트워크 우선), 실패할 때만 저장본을 씀
const CACHE = 'appdrawer-v2';
const SHELL = ['./', './index.html', './apps/settings.js', './manifest.webmanifest', './pwa/icon-192.png', './pwa/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // cache:'no-cache' → 브라우저 HTTP 캐시(깃허브 Pages는 10분)를 건너뛰고 서버에 바뀌었는지 꼭 물어봄
  // (앱을 다시 잠그고 올렸는데 예전 파일이 열리는 문제 방지)
  const fresh = req.mode === 'navigate'
    ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then(r => r.redirected ? Response.redirect(r.url, 302) : r)
    : fetch(req, { cache: 'no-cache' });
  e.respondWith(
    fresh.then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
