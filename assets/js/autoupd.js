// v19.4: التحديث بيوصل لوحده على كل الأجهزة (موبايل · آيفون · كمبيوتر · APK) من غير ما تقفل الأبلكيشن
// الصفحة عارفة نسختها من ?v= بتاع السكريبت ده، وبتسأل على version.json كل دقيقة ولما ترجع للأبلكيشن.
// لو فيه نسخة أجدد: تتحدّث لوحدها — إلا لو إنت في نص كتابة، ساعتها يطلع شريط «🔄 فيه نسخة جديدة».
(function () {
  if (window.__shUpd) return; window.__shUpd = 1;
  const me = document.currentScript; if (!me) return;
  const src = new URL(me.src, location.href), CUR = src.searchParams.get('v') || '', ROOT = new URL('../../', src).href;
  // شيل ?_u= من العنوان بعد التحديث
  try { const u = new URL(location.href); if (u.searchParams.has('_u')) { u.searchParams.delete('_u'); history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash); } } catch (e) { }
  try { const r = document.createElement('script'); r.src = new URL('resume.js?v=' + CUR, src).href; (document.head || document.documentElement).appendChild(r); } catch (e) { } // v20.63: نفس المكان لما ترجع + الشاشة المصغّرة
  let pending = '', bar = null;
  const typing = () => { const a = document.activeElement; if (a && (a.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(button|submit|checkbox|radio|range|file)$/.test(a.type || '')))) return true;
    return !!document.querySelector('.xl-ov textarea, .va-ov textarea, #mbBox:not([hidden]) textarea, dialog[open]'); };
  const go = async v => {
    try { const k = 'sh.upd.' + v, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 120e3) return; sessionStorage.setItem(k, Date.now()); } catch (e) { }
    try { if (window.caches) { const K = await caches.keys(); await Promise.all(K.filter(x => /^shamrani-site-/.test(x)).map(x => caches.delete(x))); } } catch (e) { }
    try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) { }
    const u = new URL(location.href); u.searchParams.set('_u', Date.now().toString(36)); location.replace(u.href);
  };
  const showBar = () => { if (bar) return; bar = document.createElement('button'); bar.type = 'button'; bar.className = 'upd-bar'; bar.textContent = '🔄 فيه نسخة جديدة — دوس للتحديث';
    bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:99998;background:#16171A;color:#fff;border:0;border-radius:99px;padding:11px 20px;font:inherit;font-weight:800;font-size:14px;box-shadow:0 14px 30px -10px rgba(0,0,0,.5);cursor:pointer';
    bar.onclick = () => go(pending); document.body.appendChild(bar); };
  const apply = v => { pending = v; if (typing()) { showBar(); return; } go(v); };
  const check = async () => { if (!CUR || document.hidden) return; try { const r = await fetch(ROOT + 'version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const j = await r.json(); if (j && j.v && j.v !== CUR) apply(j.v); } catch (e) { } };
  // لو كان مستني لحد ما تخلّص كتابة: أول ما تسيب الخانة يتحدّث
  document.addEventListener('focusout', () => setTimeout(() => { if (pending && !typing()) go(pending); }, 1500));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  window.addEventListener('focus', check); window.addEventListener('online', check); window.addEventListener('pageshow', e => { if (e.persisted) check(); });
  setInterval(check, 60e3); setTimeout(check, 3000);
})();
// v20.83: الأندرويد (التطبيق المتثبّت): لو الصفحة بتترسم تحت شريط الساعة والبطارية والجهاز مابيقولش مقاسه ⇒ بنسيب مكانه فوق
(function () {
  if (window.__shSat || !/android/i.test(navigator.userAgent)) return; window.__shSat = 1;
  const de = document.documentElement, mm = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const app = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || mm('(display-mode: minimal-ui)');
  const envTop = () => { const b = document.body; if (!b) return 0; const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;width:1px;visibility:hidden;pointer-events:none;height:0;padding-top:env(safe-area-inset-top,0px)'; b.appendChild(d); const h = d.offsetHeight; d.remove(); return h; };
  const fit = () => { if (!document.body) return; let px = 0;
    const sc = screen.width && innerWidth ? innerWidth / screen.width : 1, z = parseFloat(de.style.zoom) || 1;
    if (envTop() < 1) { const cv = de.style.getPropertyValue('--safe-area-inset-top');
      if (cv) px = (parseFloat(cv) || 0) * sc; // تطبيق Capacitor الجديد بيبعت المقاس بنفسه
      else if (app() && screen.height) { const def = screen.height - innerHeight / sc; if (def < 12) px = 32 * sc; } }
    px = Math.round(px / z);
    if (px > 0) { de.style.setProperty('--sat-fb', px + 'px'); de.classList.add('sat-fb'); } else { de.classList.remove('sat-fb'); de.style.removeProperty('--sat-fb'); } };
  const run = () => { try { fit(); } catch (e) { } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  addEventListener('load', run); addEventListener('resize', run); addEventListener('orientationchange', () => setTimeout(run, 300));
  [400, 1200, 3000].forEach(t => setTimeout(run, t));
})();
// v20.82: لما الأبلكيشن يتفتح من إشعار: يروح للصفحة المطلوبة في نفس النافذة
(function () {
  if (window.__shNav || !('serviceWorker' in navigator)) return; window.__shNav = 1;
  const stuck = () => { const r = document.getElementById('root'); return !!(r && r.children.length === 1 && r.firstElementChild.children.length === 1 && r.querySelector(':scope>div>.spinner')); };
  navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.t !== 'sh-nav' || !d.url) return;
    try { const u = new URL(d.url, location.href); if (u.origin !== location.origin) return;
      if (u.pathname === location.pathname && u.search === '' && u.hash) { if (location.hash !== u.hash) location.hash = u.hash; else if (stuck()) location.reload(); }
      else location.href = u.href; } catch (x) { } });
  try { navigator.serviceWorker.startMessages && navigator.serviceWorker.startMessages(); } catch (e) { }
})();
// v20.82: لو الصفحة فضلت على دايرة التحميل الأولى ٨ ثواني (الآيفون ساعات بيعلّق ذاكرة الجهاز لما يصحى من إشعار):
// بنمسح ذاكرة البيانات المؤقتة (مش تسجيل الدخول) ونعيد التحميل مرة واحدة، ولو لسه بيظهر زرار «إعادة التحميل»
(function () {
  if (window.__shWd) return; window.__shWd = 1;
  const stuck = () => { const r = document.getElementById('root'); return !!(r && r.children.length === 1 && r.firstElementChild.children.length === 1 && r.querySelector(':scope>div>.spinner')); };
  if (!stuck()) return;
  const K = 'sh.wd', LIM = 8000; let vis = 0, last = Date.now(), bar = null, done = false;
  const heal = async () => { try { const L = indexedDB.databases ? await Promise.race([indexedDB.databases(), new Promise(r => setTimeout(() => r([]), 1200))]) : [];
    (L || []).filter(d => /firestore/i.test(d.name || '')).forEach(d => { try { indexedDB.deleteDatabase(d.name); } catch (e) { } }); } catch (e) { } };
  const reload = () => { try { sessionStorage.setItem(K, String(Date.now())); } catch (e) { } location.reload(); };
  const showBar = () => { if (bar || !document.body) return; bar = document.createElement('div'); bar.className = 'wd-bar'; bar.setAttribute('dir', 'rtl');
    bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:99999;background:#16171A;color:#fff;border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;font:inherit;font-size:14px;box-shadow:0 14px 30px -10px rgba(0,0,0,.5);width:max-content;max-width:calc(100vw - 24px)';
    bar.innerHTML = '<span style="white-space:nowrap">الصفحة اتأخرت في الفتح</span><button type="button" style="background:#e11d2a;color:#fff;border:0;border-radius:99px;padding:9px 16px;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap">🔄 إعادة التحميل</button>';
    bar.querySelector('button').onclick = () => { try { sessionStorage.removeItem(K); } catch (e) { } heal().finally(() => location.reload()); };
    document.body.appendChild(bar); };
  const tick = () => { if (done) return; const now = Date.now(), dt = Math.min(now - last, 1500); last = now;
    if (!stuck()) { done = true; if (bar) bar.remove(); return; }
    if (!document.hidden) vis += dt; if (vis < LIM) return;
    let prev = 0; try { prev = +sessionStorage.getItem(K) || 0; } catch (e) { }
    if (Date.now() - prev > 120e3) { done = true; heal().finally(reload); } else showBar(); };
  const iv = setInterval(() => { tick(); if (done) clearInterval(iv); }, 500);
})();
