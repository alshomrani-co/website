// v16: «حجم الصفحة» — شريط في هيدر لوحة التحكم والبوابة والأقسام. كل جهاز بيفتكر الحجم بتاعه.
const KEY = () => 'sh.ui.' + (matchMedia('(max-width:860px)').matches ? 'm' : 'd');
const def = () => innerWidth >= 2200 ? 135 : innerWidth >= 1800 ? 125 : innerWidth >= 1400 ? 112 : 100;
// v16.5: الحجم والوضع العام (اللي المالك بيظبطه من لوحة التحكم) — بيتطبق على كل الموظفين، وأي حد غيّر لنفسه اختياره بيتحفظ عنده
const isM = () => matchMedia('(max-width:860px)').matches;
const gGet = () => { try { return JSON.parse(localStorage.getItem('sh.uiG') || '{}') || {}; } catch (e) { return {}; } };
const gSet = o => { try { localStorage.setItem('sh.uiG', JSON.stringify({ ...gGet(), ...o })); } catch (e) { } };
const GLOBAL = () => !!window.__shGlobal; // لوحة التحكم + المالك: الشريط بيغيّر للكل
const gZ = () => { const g = gGet(), v = +(isM() ? g.m : g.d); return v >= 70 && v <= 160 ? v : 0; };
const get = () => { if (GLOBAL()) return gZ() || def(); try { const v = +localStorage.getItem(KEY()); return v >= 70 && v <= 160 ? v : (gZ() || def()); } catch (e) { return gZ() || def(); } };
export function applyZoom(v) {
  v = Math.max(70, Math.min(160, Math.round(v))); const d = document.documentElement;
  d.style.zoom = v === 100 ? '' : (v / 100).toFixed(2); d.style.setProperty('--uiz', (v / 100).toFixed(2)); return v;
}
applyZoom(get());
// v16.1: الوضع الليلي في البوابة ولوحة التحكم والأقسام — نفس اختيار الموقع (sh.theme): فاتح / غامق / تلقائي
const thGet = () => { const g = gGet().theme || 'light'; if (GLOBAL()) return g; try { return localStorage.getItem('sh.theme') || g; } catch (e) { return g; } };
export function applyTheme(m) { const d = document.documentElement, dk = m === 'dark' || (m === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); if (dk) d.dataset.theme = 'dark'; else delete d.dataset.theme; }
applyTheme(thGet());
(async () => { try { const F = await import('./fb.js?v=19.17'); const d = await F.getDoc(F.doc(F.db, 'site', 'content')); if (!d.exists()) return; const x = d.data(), c = x.json ? JSON.parse(x.json) : x.data || {}, ds = c.design || {}; const o = { d: +ds.scaleD || 100, m: +ds.scaleM || 100, theme: ds.theme || 'light' }; const old = JSON.stringify(gGet()); gSet(o); if (JSON.stringify(gGet()) !== old) { applyZoom(get()); applyTheme(thGet()); document.querySelectorAll('.uiz').forEach(w => w._sync && w._sync()); } } catch (e) { } })();
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => thGet() === 'auto' && applyTheme('auto')); } catch (e) { }
function css() {
  if (document.getElementById('uizCss')) return; const s = document.createElement('style'); s.id = 'uizCss';
  s.textContent = `.uiz{display:inline-flex;align-items:center;gap:6px;background:var(--card,#fff);border:1px solid var(--line,#e4e0d8);border-radius:12px;padding:4px 8px;font-size:12.5px;font-weight:700}
  .uiz button{width:26px;height:26px;border-radius:8px;background:var(--paper,#f4f2ee);font-weight:800;line-height:1}
  .uiz input{width:110px;accent-color:var(--red,#E1262B)}.uiz b{min-width:38px;text-align:center}.uiz .rs{width:auto;padding:0 8px;font-size:11.5px}
  .uiz-g{background:#e8f7ee;color:#1f7a45;border:1px solid #bfe6cf;border-radius:8px;padding:2px 7px;font-size:11.5px;font-weight:800;white-space:nowrap}.theme-tg.glob{position:relative}.theme-tg.glob::after{content:'🌐';position:absolute;bottom:-4px;inset-inline-end:-4px;font-size:11px}
  @media (max-width:860px){.uiz input{width:70px}.uiz .lbl{display:none}}
  @media (max-width:600px){.uiz input,.uiz .rs{display:none}.uiz{padding:3px 5px;gap:3px}.uiz b{min-width:32px;font-size:11.5px}.top .who{gap:4px;min-width:0;flex-wrap:nowrap}.top .who .btn{padding:6px 8px;font-size:12px}.top .who .av{display:none}.top-in{overflow:hidden}}`;
  document.head.appendChild(s);
}
// بيحط الشريط جوه العنصر اللي يتبعت (أو أول .who في الهيدر)
export function mountZoom(host) {
  host = host || document.querySelector('header.top .who, header .who'); if (!host || host.querySelector('.uiz')) return; css();
  const w = document.createElement('div'); w.className = 'uiz'; w.title = 'حجم الصفحة';
  w.innerHTML = `<span class="lbl">🔍 الحجم</span><button type="button" data-z="-">−</button><input type="range" min="70" max="160" step="5"><button type="button" data-z="+">+</button><b></b><button type="button" class="rs">100%</button><span class="uiz-g" hidden title="بيتطبق على كل الزوار والموظفين">🌐 للكل · ${isM() ? '📱' : '💻'}</span>`;
  const r = w.querySelector('input'), b = w.querySelector('b');
  const set = v => { v = applyZoom(v); r.value = v; b.textContent = v + '%'; if (GLOBAL()) { gSet({ [isM() ? 'm' : 'd']: v }); window.__shGlobal('scale', isM() ? 'm' : 'd', v); } else { try { localStorage.setItem(KEY(), v); } catch (e) { } } };
  w._sync = () => { r.value = get(); b.textContent = r.value + '%'; };
  r.value = get(); b.textContent = r.value + '%';
  r.oninput = () => set(+r.value);
  w.querySelector('[data-z="-"]').onclick = () => set(+r.value - 5);
  w.querySelector('[data-z="+"]').onclick = () => set(+r.value + 5);
  w.querySelector('.rs').onclick = () => set(100);
  host.prepend(w);
  const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'theme-tg'; const ic = { light: '☀️', dark: '🌙', auto: '🌓' }, nm = { light: 'نهاري', dark: 'ليلي', auto: 'تلقائي حسب الجهاز' };
  const paintTg = () => { const m = thGet(); tg.textContent = ic[m]; tg.title = 'الوضع: ' + nm[m]; }; paintTg();
  tg.onclick = () => { const order = ['light', 'dark', 'auto'], m = order[(order.indexOf(thGet()) + 1) % 3]; if (GLOBAL()) { gSet({ theme: m }); window.__shGlobal('theme', null, m); } else { try { localStorage.setItem('sh.theme', m); } catch (e) { } } applyTheme(m); paintTg(); };
  const syncG = () => { const on = GLOBAL(); if (on) { applyZoom(get()); applyTheme(thGet()); } w.querySelector('.uiz-g').hidden = !on; w.classList.toggle('glob', on); tg.classList.toggle('glob', on); tg.dataset.g = on ? '🌐' : ''; paintTg(); w._sync(); if (on) tg.title = 'الوضع لكل الناس: ' + nm[thGet()]; };
  syncG(); addEventListener('sh-global', syncG);
  w.after(tg);
  // زرار البوابة واضح في كل الأقسام
  if (!/portal\.html/.test(location.pathname) && !host.querySelector('a[href^="portal.html"]')) { const a = document.createElement('a'); a.className = 'btn btn-ghost sm go-out'; a.href = 'portal.html'; a.textContent = '🏠 البوابة'; w.after(a); }
}
// بيركّب نفسه أول ما الهيدر يظهر (الصفحات بترسم الهيدر بعد تسجيل الدخول)
if (window.MutationObserver) { const mo = new MutationObserver(() => { const h = document.querySelector('header.top .who'); if (h && !h.querySelector('.uiz')) mountZoom(h); }); addEventListener('DOMContentLoaded', () => mo.observe(document.body, { childList: true, subtree: true })); if (document.body) mo.observe(document.body, { childList: true, subtree: true }); }
