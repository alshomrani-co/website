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
