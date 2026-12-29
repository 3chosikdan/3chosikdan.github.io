// 3초식단 Service Worker — 오프라인 + 데이터 보존(iOS 설치 PWA)
const CACHE = 'sikdan-v187';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c =>
      // 하나가 실패해도 설치는 성공시킨다 (fooddb.js 미업로드 대비)
      Promise.all(['./', './fooddb.js', './privacy.html', './food.html', './calc.html', './micro.html', './hypert.html', './machines.html', './move.html', './move.js', './routines.html', './bodymap.js', './moves.js', './rig.js', './shop.html', './affiliate.js', './cloud.js', './gymdb.js', './manifest.json', './favicon.ico', './icon-192.png'].map(u => c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})))   // 브라우저가 10분 들고 있는 옛 파일을 새 저장소에 넣지 않게 서버에 새것인지 묻는다
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // 다른 도메인(구글 로그인·Firestore·통계)은 건드리지 않는다 — 스트리밍 응답을 캐시하면 동기화가 깨짐
  if (new URL(e.request.url).origin !== self.location.origin) return;

  // 음식 DB(2.5MB, 전송 0.6MB)는 캐시 우선 — 앱 열 때마다 다시 받지 않게.
  if (e.request.url.indexOf('fooddb.js') >= 0) {
    e.respondWith(
      caches.match(e.request, { ignoreSearch: true }).then(hit => {
        // 캐시에 있으면 그대로 쓴다(다시 받지 않음 · 데이터 절약). 음식 DB가 바뀌면 버전(CACHE)이 올라가 새로 받는다.
        if (hit) return hit;
        return fetch(e.request).then(res => {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
          return res;
        });
      })
    );
    return;
  }

  // 나머지는 네트워크가 0.8초 안에 오면 최신본, 느리면 캐시로 먼저 연다.
  e.respondWith(raceCache(e.request, 800));
});

function raceCache(req, ms){
  return new Promise(resolve => {
    let done = false;
    const timer = setTimeout(() => {
      caches.match(req, { ignoreSearch: true }).then(hit => {
        if(!done && hit){ done = true; resolve(hit); }
      });
    }, ms);
    // 브라우저 HTTP 캐시(깃허브 10분)를 건너뛰고 서버에 새 버전 확인 — 배포가 바로 보이게
    fetch(req, { cache: 'no-cache' }).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{});
      if(!done){ done = true; clearTimeout(timer); resolve(res); }
    }).catch(() => {
      clearTimeout(timer);
      caches.match(req, { ignoreSearch: true }).then(hit => {
        if(done) return; done = true;
        if(hit) return resolve(hit);
        // 인터넷이 없을 때 처음 여는 기구 페이지(move/이름.html)는 저장해 둔 move.html로 보여 준다
        const u = new URL(req.url), m = u.pathname.match(/\/move\/([a-z0-9-]+)\.html$/);
        if(m && req.mode === 'navigate'){ u.searchParams.set('t', m[1].replace(/-/g,'_')); return resolve(Response.redirect(new URL('move.html' + u.search, self.registration.scope).href, 302)); }
        resolve(new Response('', { status: 504 }));
      });
    });
  });
}

// 매일 알림(웹 푸시) — 보내는 쪽: .github/push/send.mjs
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '3초식단', {
    body: d.body || '오늘 먹은 거 하나만 적어요. 3초면 끝나요.',
    icon: './icon-192.png', badge: './icon-192.png', tag: 'daily', renotify: true,
    data: { url: d.url || './?from=push' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './?from=push', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.startsWith(self.location.origin)) { c.focus(); return c.navigate ? c.navigate(url).catch(()=>{}) : null; } }
    return self.clients.openWindow(url);
  }));
});
