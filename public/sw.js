// Makes Xyron installable and usable offline. Your data stays in IndexedDB, not here.
const CACHE = "xyron-v10";

// Save the page only after all its files are saved
async function update() {
  const cache = await caches.open(CACHE);
  const page = await fetch("./", { cache: "no-cache" });
  if (!page.ok) return page;
  const html = await page.clone().text();
  for (const [, file] of html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g))
    if (!(await cache.match(file, { ignoreVary: true }))) await cache.add(file);
  // the sounds and splash logo, so they also work offline
  for (const file of ["sounds/start.wav", "sounds/click.wav", "splash/logo.webp", "splash/bg.jpg"])
    if (!(await cache.match(file, { ignoreVary: true }))) await cache.add(file);
  await cache.put("./", page.clone());
  return page;
}

self.addEventListener("install", (e) => e.waitUntil(update().then(() => self.skipWaiting())));

self.addEventListener("activate", (e) => e.waitUntil((async () => {
  // Remove older Xyron caches so a new logo or update shows up
  for (const key of await caches.keys())
    if (key.startsWith("xyron-") && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  const font = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (req.method !== "GET" || (url.origin !== location.origin && !font)) return;

  if (req.mode === "navigate") {
    const fresh = update();
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match("./", { cacheName: CACHE }).then((hit) => hit ?? fresh));
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreVary: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok || res.type === "opaque") cache.put(req, res.clone());
    return res;
  })());
});
