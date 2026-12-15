/* IronLog 서비스 워커: 네트워크 우선 → 실패하면 캐시 (정적 파일을 바꾸면 CACHE 숫자를 올린다) */
const CACHE = 'ironlog-cache-21';
const FILES = [
  './', './index.html', './styles.css', './app.js', './exercises.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/muscles/chest.png', './icons/muscles/back.png', './icons/muscles/traps.png', './icons/muscles/lowerback.png', './icons/muscles/shoulders.png', './icons/muscles/biceps.png', './icons/muscles/triceps.png', './icons/muscles/forearms.png', './icons/muscles/abs.png', './icons/muscles/thighs.png', './icons/muscles/glutes.png', './icons/muscles/calves.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // GitHub Pages 는 파일을 10분(max-age=600) 동안 다시 쓰게 해서, 그대로 받으면 올린 직후 옛 버전이 보인다.
  // cache: 'no-cache' = 매번 서버에 바뀌었는지 물어봄(안 바뀌었으면 짧은 304 응답만).
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});

/* 휴식 알림 누름: 버튼(+15초·건너뛰기)은 앱에 전달, 알림 자체를 누르면 앱 열기 */
self.addEventListener('notificationclick', e => {
  const action = e.action;
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list[0];
    if (action === 'plus' || action === 'skip') {
      if (c) c.postMessage({ restAction: action });
      return;
    }
    if (c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
