// v20.63:
// 1) الموبايل: لما ترجع للأبلكيشن يفتح على نفس الصفحة ونفس المكان اللي سبته (حتى لو الموبايل قفله في الخلفية)
// 2) الكمبيوتر (كروم/إيدج): زرار «🗗 شاشة مصغّرة» ⇒ نافذة صغيرة فوق أي برنامج تاني وتشتغل منها عادي
(function () {
  if (window.__shRes) return; window.__shRes = 1;
  const me = document.currentScript, ROOT = new URL('../../', (me && me.src) || location.href).href;
  const K = 'sh.resume', HOLD = 3 * 3600e3, inFrame = window.top !== window;
  const clean = h => { try { const u = new URL(h); u.searchParams.delete('_u'); return u.href; } catch (e) { return h; } };
  const key = () => { const u = new URL(clean(location.href)); return u.pathname + u.search + u.hash; };
  const get = () => { try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { return {}; } };
  const standalone = (() => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } })();
  let restoring = false;
  const save = () => { if (restoring) return; try { const A = get(), now = Date.now(); A.y = A.y || {};
    A.y[key()] = { y: Math.round(scrollY), t: now };
    for (const k of Object.keys(A.y)) if (now - A.y[k].t > HOLD * 4) delete A.y[k];
    const ks = Object.keys(A.y).sort((a, b) => A.y[b].t - A.y[a].t); ks.slice(40).forEach(k => delete A.y[k]);
    if (!inFrame) A.last = { u: clean(location.href), t: now };
    localStorage.setItem(K, JSON.stringify(A)); } catch (e) { } };
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  let st = 0; addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(save, 700); }, { passive: true });
  // فتحت الأبلكيشن من جديد ⇒ الصفحة الرئيسية (index.html) بترجّعك لآخر صفحة كنت فيها (من أقل من 3 ساعات)
  const A0 = get();
  // نفس المكان في الصفحة: المحتوى بيتحمّل بالتدريج ⇒ نحاول لحد 5 ثواني أو لحد ما تحرّك انت الصفحة
  const r = (A0.y || {})[key()];
  if (r && r.y > 40 && Date.now() - r.t < HOLD) { restoring = true; const t0 = Date.now(); let stop = false;
    const quit = () => { stop = true; restoring = false; }; ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(e => addEventListener(e, quit, { once: true, passive: true }));
    const go = () => { if (stop) return; const max = document.documentElement.scrollHeight - innerHeight; if (max >= r.y - 4) { scrollTo(0, r.y); if (Math.abs(scrollY - r.y) < 6) { setTimeout(() => { if (!stop && Math.abs(scrollY - r.y) > 30) scrollTo(0, r.y); restoring = false; }, 600); return; } } if (Date.now() - t0 < 5000) setTimeout(go, 150); else restoring = false; };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go); else go(); }
  // ── الشاشة المصغّرة (الكمبيوتر) ──
  if (inFrame || !('documentPictureInPicture' in window)) return;
  if (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) return; // الموبايل مابيدعمش الشاشة المصغّرة التفاعلية
  let pipW = null;
  const css = `.pip-b{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9990;width:42px;height:42px;border-radius:13px;border:0;background:#16171A;color:#fff;cursor:pointer;display:grid;place-items:center;box-shadow:0 10px 24px -10px rgba(0,0,0,.55);opacity:.82;transition:opacity .2s,transform .2s}
.pip-b:hover{opacity:1;transform:translateY(-2px)}.pip-b svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pip-b::after{content:attr(data-t);position:absolute;left:50px;white-space:nowrap;background:#16171A;color:#fff;font:700 12px Cairo,sans-serif;padding:5px 10px;border-radius:8px;opacity:0;pointer-events:none;transition:opacity .15s}.pip-b:hover::after{opacity:1}
.pip-ov{position:fixed;inset:0;z-index:99997;background:rgba(22,23,26,.88);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:grid;place-items:center;color:#fff;font-family:Cairo,sans-serif;direction:rtl;text-align:center}
.pip-ov b{display:block;font-size:20px;margin-bottom:6px}.pip-ov p{margin:0 0 18px;opacity:.75;font-size:14px}.pip-ov button{font:inherit;font-weight:800;font-size:15px;border:0;border-radius:12px;padding:11px 22px;background:#E1262B;color:#fff;cursor:pointer}
@media print{.pip-b,.pip-ov{display:none!important}}`;
  const add = () => { if (document.querySelector('.pip-b')) return; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pip-b no-pdf'; b.dataset.t = 'شاشة مصغّرة فوق البرامج التانية'; b.setAttribute('aria-label', 'شاشة مصغّرة');
    b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><rect x="11" y="10" width="8" height="6" rx="1" fill="currentColor"/></svg>'; b.onclick = open; document.body.appendChild(b); };
  async function open() { if (pipW) { pipW.focus(); return; } save();
    let w; try { w = await documentPictureInPicture.requestWindow({ width: 430, height: 720 }); } catch (e) { alert('المتصفح رفض يفتح الشاشة المصغّرة'); return; }
    pipW = w; const d = w.document; d.title = document.title; d.documentElement.lang = 'ar';
    d.body.style.cssText = 'margin:0;background:#16171A;overflow:hidden';
    const f = d.createElement('iframe'); f.src = location.href; f.style.cssText = 'border:0;width:100vw;height:100vh;display:block;background:#fff'; f.allow = 'clipboard-write; geolocation; camera; microphone'; d.body.appendChild(f);
    // الصفحة الأصلية بتستنى (علشان ماتكتبش فوق اللي بتعمله في المصغّرة)
    const ov = document.createElement('div'); ov.className = 'pip-ov no-pdf'; ov.innerHTML = '<div><b>🗗 الشغل دلوقتي في الشاشة المصغّرة</b><p>اللي تعمله هناك بيتحفظ ويرجع هنا لما تقفلها</p><button type="button">⤶ رجّعها هنا</button></div>';
    ov.querySelector('button').onclick = () => w.close(); document.body.appendChild(ov);
    let to = location.href; const trk = () => { try { const h = f.contentWindow.location.href; if (h && h.startsWith(location.origin)) to = clean(h); } catch (e) { } };
    f.addEventListener('load', trk); const iv = setInterval(trk, 800);
    w.addEventListener('pagehide', () => { clearInterval(iv); trk(); pipW = null; ov.remove(); location.replace(to); }); }
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);
})();
