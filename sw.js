// Ambil dari internet dulu (harga selalu terbaru), cache hanya untuk saat offline
const NAMA = "toko:" + self.registration.scope;
const AWAL = ["./", "index.html", "style.css?v=20", "app.js?v=20", "ekstra-toko.js?v=20", "config.js", "csv.js", "produk.csv"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(NAMA).then((c) => c.addAll(AWAL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r, { cache: "no-cache" }).then((h) => {
      if (h.ok) {
        const salinan = h.clone();
        e.waitUntil(caches.open(NAMA).then((c) => c.put(r, salinan)));
      }
      return h;
    }).catch(async () => (await caches.match(r, { cacheName: NAMA })) || Response.error())
  );
});
