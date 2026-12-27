// Al-Nibras Studio offline cache
var V = 'nibras-v26';
var CORE = ['./', 'poster/', 'video/', 'rates/', 'hark.css', 'hark.js', 'logo-480.png', 'BahijJanna-Bold.woff2', 'BahijJanna-Regular.woff2'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(CORE).catch(function () {}); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return; // rates/weather APIs go straight to network
  var isStatic = /\.(woff2|png|jpg|webp|mp3)$/.test(u.pathname); // js/css/html/json: network first so updates show at once
  if (isStatic) {
    // cache first, refresh in background
    e.respondWith(caches.open(V).then(function (c) {
      return c.match(r).then(function (hit) {
        var net = fetch(r).then(function (res) { if (res.ok) c.put(r, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
  } else {
    // pages: network first (fresh updates), cache when offline/slow
    e.respondWith(caches.open(V).then(function (c) {
      return fetch(r, { cache: 'no-cache' }).then(function (res) { if (res.ok) c.put(r, res.clone()); return res; })
        .catch(function () { return c.match(r); });
    }));
  }
});
