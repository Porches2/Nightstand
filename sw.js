/* Nightstand offline cache */
const V = "nightstand-caa704d939", VOICE = "nightstand-voice-1";
const CORE = ["./", "index.html", "manifest.webmanifest", "books/11.json", "books/120.json", "books/1232.json", "books/1260.json", "books/132.json", "books/1342.json", "books/1661.json", "books/174.json", "books/20203.json", "books/205.json", "books/219.json", "books/2680.json", "books/2701.json", "books/345.json", "books/35.json", "books/36.json", "books/43.json", "books/4507.json", "books/64317.json", "books/6435.json", "books/76.json", "books/78634.json", "books/84.json", "books/98.json", "covers/11.jpg", "covers/120.jpg", "covers/1232.jpg", "covers/1260.jpg", "covers/132.jpg", "covers/1342.jpg", "covers/1661.jpg", "covers/174.jpg", "covers/20203.jpg", "covers/205.jpg", "covers/219.jpg", "covers/2680.jpg", "covers/2701.jpg", "covers/345.jpg", "covers/35.jpg", "covers/36.jpg", "covers/43.jpg", "covers/64317.jpg", "covers/76.jpg", "covers/78634.jpg", "covers/98.jpg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "vendor/jszip.min.js", "vendor/pdf.min.js", "vendor/pdf.worker.min.js"];
const FONTS = "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;500;600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap";
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(V);
  await c.addAll(CORE.map(u => new Request(u, { cache: "reload" })));
  try {
    const r = await fetch(FONTS); const css = await r.clone().text(); await c.put(FONTS, r);
    const urls = []; css.split("/*").forEach(block => { if (/^\s*latin(-ext)?\s*\*\//.test(block)) (block.match(/url\((https:[^)]+)\)/g) || []).forEach(m => urls.push(m.slice(4, -1))); });
    await Promise.all([...new Set(urls)].map(u => fetch(u).then(x => c.put(u, x)).catch(() => {})));
  } catch (err) {}
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V && k !== VOICE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url), same = url.origin === self.location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;
  e.respondWith((async () => {
    const voice = same && url.pathname.includes("/tts/"), cache = await caches.open(voice ? VOICE : V);
    const hit = await cache.match(req, { ignoreSearch: same }) || (req.mode === "navigate" ? await cache.match("index.html") : null);
    if (hit) return hit;
    try { const res = await fetch(req); if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()).catch(() => {}); return res; }
    catch (err) { if (req.mode === "navigate") { const idx = await cache.match("index.html"); if (idx) return idx; } throw err; }
  })());
});
