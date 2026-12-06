/* Wahaj Spaces PWA service worker v12: instant open from cache, background refresh; install never fails on a single asset; navigation never hangs. */
var CACHE = 'wahaj-v12';
var ASSETS = ['./', 'index.html', 'logo.png', 'icon-192.png', 'icon-512.png', 'icon-sq-192.png', 'icon-sq-512.png', 'apple-touch-icon.png', 'manifest.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ASSETS.map(function (a) { return c.add(a).catch(function () { return null; }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function fetchWithTimeout(req, ms) {
  return new Promise(function (resolve, reject) {
    var tm = setTimeout(function () { reject(new Error('timeout')); }, ms || 8000);
    fetch(req).then(function (r) { clearTimeout(tm); resolve(r); }, function (err) { clearTimeout(tm); reject(err); });
  });
}

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return; // sync POSTs stay on network
  var u = new URL(e.request.url);

  // Google Fonts: cache-first (immutable)
  if (u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com') {
    e.respondWith(
      caches.match(e.request).then(function (hit) {
        return hit || fetch(e.request).then(function (r) {
          if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
          return r;
        }).catch(function () { return hit; });
      })
    );
    return;
  }

  if (u.origin !== location.origin) return; // cross-origin (sync reads) stay on network
  // other sites hosted under this origin (e.g. /website/) are not part of the app: leave them to the network
  if (u.pathname.indexOf('/website/') === 0 || u.pathname === '/website') return;

  if (e.request.mode === 'navigate') {
    // stale-while-revalidate: instant open from cache; if no cache, network with 8s timeout
    e.respondWith(
      caches.match('index.html').then(function (hit) {
        var fresh = fetchWithTimeout(e.request, 8000).then(function (r) {
          if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put('index.html', cp); }); }
          return r;
        }).catch(function () {
          return hit || new Response('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>وهج المساحات</title></head><body style="font-family:sans-serif;text-align:center;padding:60px 20px;background:#0f1218;color:#d9b64a">لا يوجد اتصال بالشبكة. تأكد من النت وحاول مرة أخرى.</body></html>', { headers: { 'Content-Type': 'text/html;charset=utf-8' } });
        });
        return hit || fresh;
      })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetchWithTimeout(e.request, 8000).then(function (r) {
        if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
        return r;
      }).catch(function () { return hit; });
    })
  );
});
