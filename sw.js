// ===== Garde-fou anti-cache (service worker) =====
// Rôle : garantir que les pages et les scripts servis sont TOUJOURS la
// dernière version publiée — sur tous les appareils, sans manipulation
// de l'utilisateur.
//
// Stratégie « réseau d'abord » : on demande toujours la version en ligne ;
// la copie en cache n'est utilisée que si l'appareil est hors ligne.
// Les requêtes vers les API de cours (CoinGecko) ne sont jamais interceptées.

var CACHE = "suivi-investissements-reseau-dabord-v1";

self.addEventListener("install", function () {
  self.skipWaiting(); // prend effet immédiatement
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (cles) {
      return Promise.all(
        cles.filter(function (c) { return c !== CACHE; })
            .map(function (c) { return caches.delete(c); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return; // mises à jour de cours : non interceptées
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API CoinGecko, etc.

  e.respondWith(
    fetch(req).then(function (rep) {
      if (rep && rep.ok && rep.type === "basic") {
        var copie = rep.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copie); });
      }
      return rep;
    }).catch(function () {
      return caches.match(req);
    })
  );
});
