/* Wahaj recovery sw v5: one-time self-heal. Clears all caches, unregisters itself, reloads open pages.
   The app then runs straight from the network. A fresh caching worker returns with the next app update. */
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try {
      var ks = await caches.keys();
      await Promise.all(ks.map(function (k) { return caches.delete(k); }));
    } catch (x) {}
    try { await self.registration.unregister(); } catch (x) {}
    try {
      var cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      cs.forEach(function (c) { try { c.navigate(c.url); } catch (x) {} });
    } catch (x) {}
  })());
});
/* no fetch handler: all requests pass through to the network */
