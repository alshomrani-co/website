// v19.21: «☑️ تحديد» لأي قايمة — تعلّم اللي عايزه (أو ضغطة طويلة على الصف) ويظهر تحت شريط خيارات (🗑 حذف …)
// الصفوف لازم يكون عليها data-sid (أو attr تاني) — والقايمة ممكن تترسم من جديد عادي، التحديد بيفضل
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let BAR = null, CUR = null;
const closeBar = () => { if (CUR) CUR._off(true); };
addEventListener('hashchange', closeBar);

export function attach(o) {
  const { list } = o; if (!list) return null; if (list._sm) { list._sm.o = o; return list._sm; }
  const attr = o.attr || 'data-sid', q = `[${attr}]`, S = new Set(); let on = false, lp = null, eat = false, tick = null;
  const api = { o, S, get on() { return on; } }; list._sm = api;
  const idOf = r => r.getAttribute(attr);
  const rows = () => [...list.querySelectorAll(q)];
  const sync = () => { list.classList.toggle('sm-on', on); rows().forEach(r => r.classList.toggle('sm-sel', on && S.has(idOf(r)))); paintBar(); };
  const paintBar = () => { if (!on || CUR !== api) return; const A = (api.o.actions || []).filter(a => a.show !== false);
    BAR.innerHTML = `<b>☑️ ${S.size} ${esc(api.o.noun || 'متعلّم')}</b><button type="button" data-sm="all">تحديد الكل</button>${S.size ? '<button type="button" data-sm="none">مسح الاختيار</button>' : ''}${A.map((a, i) => `<button type="button" data-sa="${i}" class="${a.cls || ''}" ${S.size ? '' : 'disabled'}>${a.l}</button>`).join('')}<button type="button" data-sm="x" title="قفل" aria-label="قفل">✕</button>`; };
  const start = id => { if (CUR && CUR !== api) CUR._off(); on = true; CUR = api; if (id != null) S.add(id);
    if (!BAR) { BAR = document.createElement('div'); BAR.className = 'sm-bar'; BAR.addEventListener('click', onBar); } document.body.appendChild(BAR); document.body.classList.add('sm-open');
    clearInterval(tick); tick = setInterval(() => { if (!document.body.contains(list)) api._off(true); }, 800); sync(); if (btn) btn.classList.add('on'); };
  api._off = gone => { on = false; S.clear(); clearInterval(tick); if (CUR === api) { CUR = null; if (BAR) BAR.remove(); document.body.classList.remove('sm-open'); } if (!gone) sync(); else list.classList.remove('sm-on'); if (btn) btn.classList.remove('on'); };
  async function onBar(e) { if (!CUR) return; const a = CUR, b = e.target.closest('button'); if (!b) return; const k = b.dataset.sm;
    if (k === 'x') return a._off(); if (k === 'all') { a._rows().forEach(r => a.S.add(a._id(r))); return a._sync(); } if (k === 'none') { a.S.clear(); return a._sync(); }
    const act = (a.o.actions || []).filter(x => x.show !== false)[+b.dataset.sa]; if (!act || !a.S.size) return;
    b.disabled = true; let ok = false; try { ok = await act.run([...a.S]); } catch (x) { console.error(x); } b.disabled = false; if (ok) a._off(); else a._sync(); }
  api._rows = rows; api._id = idOf; api._sync = sync; api.start = start; api.stop = () => api._off();
  list.addEventListener('click', e => { if (eat) { eat = false; e.preventDefault(); e.stopPropagation(); return; } if (!on) return; const r = e.target.closest(q); if (!r || !list.contains(r)) return;
    if (e.target.closest('[data-sm-keep]')) return; e.preventDefault(); e.stopPropagation(); const id = idOf(r); S.has(id) ? S.delete(id) : S.add(id); sync(); }, true);
  // ضغطة طويلة (موبايل/ماوس) بتفتح التحديد
  list.addEventListener('pointerdown', e => { if (on || e.button > 0) return; const r = e.target.closest(q); if (!r) return; const x0 = e.clientX, y0 = e.clientY;
    clearTimeout(lp); lp = setTimeout(() => { eat = true; start(idOf(r)); try { navigator.vibrate && navigator.vibrate(15); } catch (x) { } setTimeout(() => eat = false, 900); }, 550);
    const mv = ev => { if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 10) cancel(); }, cancel = () => { clearTimeout(lp); removeEventListener('pointermove', mv); removeEventListener('pointerup', cancel); };
    addEventListener('pointermove', mv); addEventListener('pointerup', cancel); });
  list.addEventListener('contextmenu', e => { if (e.target.closest(q) && (eat || on)) e.preventDefault(); });
  new MutationObserver(() => { if (on) { list.classList.add('sm-on'); rows().forEach(r => r.classList.toggle('sm-sel', S.has(idOf(r)))); } }).observe(list, { childList: true, subtree: true });
  let btn = null;
  if (o.btnHost !== false) { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn btn-ghost sm sm-go'; btn.textContent = '☑️ تحديد'; btn.onclick = () => on ? api._off() : start();
    if (o.btnHost) o.btnHost.appendChild(btn); else { const tb = document.createElement('div'); tb.className = 'sm-tb'; tb.appendChild(btn); list.parentNode.insertBefore(tb, list); } }
  return api;
}
