// The build inserts the cache name and content list before this script.
function hasStaticMime(path, mime) {
  if (path.endsWith(".js")) return /javascript|ecmascript/.test(mime);
  if (path.endsWith(".css")) return mime.includes("text/css");
  if (path.endsWith(".svg")) return mime.includes("image/svg+xml");
  if (path.endsWith(".png")) return mime.includes("image/png");
  if (path.endsWith(".ico"))
    return /image\/(x-icon|vnd\.microsoft\.icon)/.test(mime);
  return true;
}
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const c = await caches.open(nameKey);
      try {
        const results = await Promise.allSettled(
          precache.map(async (u) => {
            const res = await fetch(
              new Request(u, { cache: u === "/" ? "reload" : "default" }),
            );
            const mime = res.headers.get("content-type") || "";
            if (
              !res.ok ||
              (u !== "/" && mime.includes("text/html")) ||
              !hasStaticMime(u, mime) ||
              (u === "/" &&
                (!mime.includes("text/html") ||
                  !(await res.clone().text()).includes(
                    'name="bytey-build" content="' + buildInfo.buildId + '"',
                  )))
            )
              throw Error("Incomplete build: " + u);
            await c.put(u, res);
          }),
        );
        const failed = results.find((r) => r.status === "rejected");
        if (failed) throw failed.reason;
      } catch (error) {
        // Do not delete or activate the previous working generation.
        await caches.delete(nameKey);
        throw error;
      }
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "GET_BUILD") event.ports[0]?.postMessage(buildInfo);
  if (
    event.data?.type === "ACTIVATE_UPDATE" &&
    event.data.buildId === buildInfo.buildId
  )
    event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const previous = keys
        .filter((k) => k !== nameKey && k.startsWith("bytey-v-"))
        .at(-1);
      await Promise.all(
        keys
          .filter(
            (k) =>
              k !== nameKey &&
              k !== previous &&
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
    r.headers.has("RSC") ||
    /^\/(api|admin)(\/|$)/.test(u.pathname)
  )
    return;
  if (r.mode === "navigate") {
    // Online reload must see the current shell, not an indefinitely cached old build.
    // Keep the installed shell as a bounded offline fallback; never store a new
    // shell in an older generation's cache.
    event.respondWith(
      (async () => {
        const cached = await (await caches.open(nameKey)).match("/");
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 1800);
        try {
          const res = await fetch(r, {
            cache: "no-cache",
            signal: controller.signal,
          });
          return res.ok || !cached ? res : cached;
        } catch {
          return cached ?? Response.error();
        } finally {
          clearTimeout(timeout);
        }
      })(),
    );
    return;
  }
  const target = u.pathname;
  if (!urls.includes(target) && !target.startsWith("/assets/")) return;
  event.respondWith(
    (async () => {
      const c = await caches.open(nameKey);
      const cached = await c.match(target);
      if (cached) return cached;
      // Content-hashed assets are safe across static generations.
      if (target.startsWith("/assets/")) {
        for (const k of (await caches.keys())
          .filter((k) => k !== nameKey && k.startsWith("bytey-v-"))
          .reverse()) {
          const old = await (await caches.open(k)).match(target);
          if (old) return old;
        }
      }
      const res = await fetch(r);
      const mime = res.headers.get("content-type") || "";
      const valid = !mime.includes("text/html") && hasStaticMime(target, mime);
      if (!valid) return new Response("Asset unavailable", { status: 404 });
      if (res.ok && urls.includes(target))
        await c.put(target, res.clone()).catch(() => {});
      return res;
    })(),
  );
});
