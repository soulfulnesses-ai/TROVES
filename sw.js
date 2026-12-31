// TROVES — service worker: يجعل التطبيق يعمل بلا إنترنت
// الصفحة: من النسخة المحفوظة فورًا، ويُجلب التحديث بهدوء ليظهر في الفتح التالي. بقية الملفات: من الشبكة أولًا.
// الخطوط: من النسخة المحفوظة أولًا. البيانات نفسها لا تمر من هنا أبدًا (IndexedDB / localStorage).
const CACHE = "troves-v3";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./voyage.js", "./ledger.js", "./ledger.css"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// الشبكة مع مهلة قصيرة؛ إن تأخرت أو انقطعت نعود للنسخة المحفوظة
function networkFirst(req){
  return new Promise(resolve => {
    let done = false;
    const fromCache = () => caches.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : undefined)); // الصفحة البديلة للتنقل فقط، لا للملفات
    const timer = setTimeout(() => {
      fromCache().then(r => { if (r && !done) { done = true; resolve(r); } });
    }, 4000);
    fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      clearTimeout(timer);
      if (!done) { done = true; resolve(res); }
    }).catch(() => {
      clearTimeout(timer);
      fromCache().then(r => { if (!done) { done = true; resolve(r || Response.error()); } });
    });
  });
}

// الصفحة نفسها: المحفوظة الآن، والجديدة تُحفظ للفتح القادم. لا يُعاد التنزيل إن لم يتغيّر شيء
function pageFast(e){
  const req = e.request;
  const saved = caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }));
  const fresh = saved.then(old => {
    const tag = old && old.headers.get("etag"); // الخادم يجيب «لم يتغيّر» بدل إرسال الصفحة كاملة
    return fetch(req.url, tag ? { cache: "no-store", credentials: "same-origin", headers: { "If-None-Match": tag } } : { cache: "no-cache", credentials: "same-origin" });
  }).then(res => {
    if (!res || !res.ok || res.redirected) return res;
    const copy = res.clone();
    return caches.open(CACHE).then(c => c.put(new URL(req.url).origin + new URL(req.url).pathname, copy)).then(() => res, () => res);
  });
  e.waitUntil(fresh.catch(() => {}));
  return saved.then(old => old || fresh.catch(() => caches.match("./index.html").then(r => r || Response.error())));
}

function cacheFirst(req){
  return caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && (res.ok || res.type === "opaque")) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
    }
    return res;
  }));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(cacheFirst(req));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") { e.respondWith(pageFast(e)); return; }
  if (req.cache === "reload") { // سؤال الصفحة عن نسخة جديدة: من الشبكة وحدها، لا من المحفوظ
    e.respondWith(fetch(req).then(res => { if (res && res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url.origin + url.pathname, copy)).catch(() => {})); } return res; }));
    return;
  }
  if (url.pathname.endsWith(".html") || url.pathname.endsWith("/") || url.pathname.endsWith(".js")) {
    e.respondWith(networkFirst(req));
    return;
  }
  e.respondWith(cacheFirst(req));
});
