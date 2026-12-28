// كاش خفيف للموقع: الشبكة أولاً (التحديثات توصل فوراً) والكاش وقت انقطاع النت
const CACHE = 'shamrani-site-v18.3';
const SHELL = ['./', './index.html', './assets/css/site.css?v=3', './assets/js/site.js?v=3', './assets/js/data.js', './assets/js/data-en.js', './assets/js/i18n.js', './assets/js/bot.js', './config.js', './manifest.json', './assets/img/mark.png', './assets/img/icon-192.png', './assets/video/hero-poster.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('shamrani-site-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;               // Firebase والخطوط تمر مباشرة
  if (url.pathname.includes('/basma/')) return;               // البصمة لها Service Worker خاص
  if (req.headers.get('range') || url.pathname.endsWith('.mp4')) return; // الفيديو يتبث مباشرة
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))));
});

// إشعارات وهو مقفول (FCM من سكربت جوجل) — بنعرض الإشعار بنفسنا من غير مكتبة
self.addEventListener('push', e => {
  let j = {}; try { j = e.data ? e.data.json() : {}; } catch (x) { j = { notification: { body: e.data && e.data.text() } }; }
  const n = j.notification || {}, d = j.data || {};
  const title = n.title || d.title || 'الشمراني', body = n.body || d.body || '';
  const url = d.url || (n.click_action) || './';
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, { body, icon: 'assets/img/icon-192.png', badge: 'assets/img/icon-192.png', dir: 'rtl', lang: 'ar', tag: d.tag || undefined, renotify: !!d.tag, data: { url } }),
    (self.navigator && navigator.setAppBadge) ? navigator.setAppBadge(+(d.badge || 1)).catch(() => {}) : null
  ]));
});
// v20.82: دوسة الإشعار بتفتح نفس نافذة الأبلكيشن على الصفحة المطلوبة (الآيفون مايدعمش navigate كويس) — ولو مفيش نافذة بتفتح واحدة
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  const base = u => u.split('#')[0].split('?')[0];
  e.waitUntil((async () => {
    let L = []; try { L = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch (x) { }
    const w = L.find(c => base(c.url) === base(url)) || L.find(c => c.focused) || L.find(c => c.visibilityState === 'visible') || L[0];
    if (w) { try { await w.focus(); w.postMessage({ t: 'sh-nav', url }); return; } catch (x) { } }
    try { await self.clients.openWindow(url); } catch (x) { }
  })());
});
