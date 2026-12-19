// 앱 파일을 휴대폰에 저장해 두고(인터넷이 약해도 열림), 열 때마다 서버에 새 판이 있는지 확인한다.
const C = 'trvm-v4';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './maps/route-station.jpg', './maps/route-air.jpg'];
const CDN = ['https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js', 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE).then(() => Promise.all(CDN.map(u => c.add(u).catch(() => {})))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  // 앱·유가 자료는 새 판 우선(안 되면 저장본), 라이브러리·글꼴은 저장본 우선
  if (u.origin === location.origin) e.respondWith(fetch(e.request, {cache:'no-cache'}).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, {ignoreSearch:true})));
  else e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })));
});
