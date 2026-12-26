// The build inserts the cache name and content list before this script.
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const c = await caches.open(nameKey);
      await c.addAll(urls.map((u) => new Request(u, { cache: "reload" })));
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (k) =>
              k !== nameKey &&
              (k.startsWith("bytey-v-") || k.startsWith("bytetrail-v-")),
          )
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const r = event.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    u.origin !== location.origin ||
    r.headers.has("RSC")
  )
    return;
  if (/^\/(api|admin)(\/|$)/.test(u.pathname)) return;
  const target = r.mode === "navigate" ? "/" : u.pathname;
  if (!urls.includes(target)) return;
  event.respondWith(
    (async () => {
      const c = await caches.open(nameKey);
      return (await c.match(target)) || fetch(r);
    })(),
  );
});
