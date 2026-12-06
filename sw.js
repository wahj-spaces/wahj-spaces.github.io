/* Wahaj Spaces PWA service worker v6: instant open from cache, background refresh; fonts cached; sync/API always on network. */
var CACHE = 'wahaj-v6';
var ASSETS = ['./', 'index.html', 'logo.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return; // sync POSTs stay on network
  var u = new URL(e.request.url);

  // Google Fonts: cache-first (immutable, speeds first paint on slow networks)
  if (u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com') {
    e.respondWith(
      caches.match(e.request).then(function (hit) {
        return hit || fetch(e.request).then(function (r) {
          if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
          return r;
        });
      })
    );
    return;
  }

  if (u.origin !== location.origin) return; // cross-origin (sync reads) stay on network

  if (e.request.mode === 'navigate') {
    // stale-while-revalidate: instant open from cache, refresh cache in background for next open
    e.respondWith(
      caches.match('index.html').then(function (hit) {
        var fresh = fetch(e.request).then(function (r) {
          if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put('index.html', cp); }); }
          return r;
        }).catch(function () { return hit; });
        return hit || fresh;
      })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request).then(function (r) {
        if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
        return r;
      });
    })
  );
});
