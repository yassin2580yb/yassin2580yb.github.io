/* Vamos service worker: Firebase Cloud Messaging background push + light offline shell */
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");
firebase.initializeApp({ apiKey: "AIzaSyAe8ZsNisPc2Gnu3O-d9_rXV-L0mBJ9T-0", authDomain: "vamos-padel-ed577.firebaseapp.com", projectId: "vamos-padel-ed577", storageBucket: "vamos-padel-ed577.firebasestorage.app", messagingSenderId: "478749806649", appId: "1:478749806649:web:71ef2fbd5db8c4872efde8" });
const messaging = firebase.messaging();
const SCOPE = self.registration.scope;

messaging.onBackgroundMessage((payload) => {
  const d = payload.data || {};
  const title = d.title || "Vamos";
  const link = d.link || SCOPE;
  // a session reminder carries two buttons on the platforms that support them
  // (Android/Chrome). iOS shows the notification only, so tapping it opens the
  // app straight on the one-tap answer card instead.
  const ask = /sessions\?b=/.test(String(link));
  const opts = {
    body: d.body || "",
    icon: d.icon || SCOPE + "icons/icon-192-w.png",
    badge: d.badge || SCOPE + "icons/badge.png",
    tag: d.nid || undefined,
    data: { link, nid: d.nid },
    vibrate: [120, 60, 120],
    renotify: false,
  };
  if (ask) opts.actions = [{ action: "yes", title: "Coming" }, { action: "no", title: "Not coming" }];
  return self.registration.showNotification(title, opts);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let link = (event.notification.data && event.notification.data.link) || SCOPE;
  if (event.action === "yes" || event.action === "no") {
    link += (String(link).includes("?") ? "&" : "?") + "answer=" + event.action;
  }
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(SCOPE)) {
        await c.focus();
        c.postMessage({ type: "vamos-open", link });
        return;
      }
    }
    await clients.openWindow(link);
  })());
});

const BUILD = "1796916011";
const CACHE = "vamos-shell-" + BUILD;
self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await clients.claim();
})()); });
function networkFirst(url) {
  return url.pathname.endsWith("/") || /index\.html$/.test(url.pathname) ||
    /\.js$/.test(url.pathname) || /\.css$/.test(url.pathname) || /\.webmanifest$/.test(url.pathname);
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const netFirst = networkFirst(u) || e.request.mode === "navigate";
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (netFirst) {
      try {
        const r = await fetch(e.request, { cache: "no-store" });
        if (r && r.ok) c.put(e.request, r.clone());
        return r;
      } catch (err) {
        const hit = (await c.match(e.request)) || (await c.match(SCOPE + "index.html"));
        if (hit) return hit;
        throw err;
      }
    }
    const hit = await c.match(e.request);
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r && r.ok) c.put(e.request, r.clone());
    return r;
  })());
});
