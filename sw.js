"use strict";

/* Cambiare CACHE solo se cambia l'elenco dei file di SHELL.
   Velisario: ogni risorsa si chiede prima alla rete, così una modifica appare
   già alla prima visita, e la risposta aggiorna la cache. Senza rete, o se la
   rete non risponde entro ATTESA millisecondi, si usa la copia in cache. */
const CACHE = "velisario-v6";
const ATTESA = 4000;
const SHELL = [
  "./",
  "index.html",
  "style.css",
  "testi.js",
  "app.js",
  "data/voci.json",
  "data/voci-es.json",
  "data/voci-cat.json",
  "data/fonti.json",
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((chiavi) =>
        Promise.all(chiavi.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const rete = fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      e.waitUntil(rete);
      const scaduta = new Promise((ok) => setTimeout(() => ok(null), ATTESA));
      const risposta = await Promise.race([rete, scaduta]);
      if (risposta) return risposta;
      const inCache = await cache.match(req);
      return inCache || (await rete) || new Response("Offline", { status: 503 });
    })
  );
});
