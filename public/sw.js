// Hors ligne : une page claire à la place de l'erreur du navigateur. Rien d'autre n'est gardé.
const PAGE = "/hors-ligne.html";
self.addEventListener("install", (e) => { e.waitUntil(caches.open("monmenu-1").then((c) => c.add(PAGE))); self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match(PAGE)));
});
