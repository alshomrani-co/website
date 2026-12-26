// v17: «➕ إضافة عملاء (إكسل)» — شيت الشركة نفسه جوه الإشراف: نفس الألوان والدمج والعناوين والأوراق
// تكتب في الخانات، تلوّن بكليك يمين (أو ضغطة طويلة على الموبايل)، وتحفظ ⇒ العملاء الجداد بيتضافوا والتعديلات بتتسجل
import * as TP from './sup-tpl.js?v=20.68';
import * as SXL from './sup-xl.js?v=20.68';
import { openBook, renderSheet } from './xl-view.js?v=20.68';
import * as CD from './sup-codes.js?v=20.68';
import { ownerGuard, actNote, SUP } from './sup-task.js?v=20.68';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const norm = s => toEn(String(s || '')).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const colL = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const COL = { y: '#FFFF00', b: '#0070C0', r: '#FF0000' };
const MENU = [['y', '🟨', 'محتاج مراجعة البلدية'], ['b', '🟦', 'محتاج رفع المرحلة القادمة'], ['r', '🟥', 'تم إصدار شهادة الإشغال'], ['', '⬜', 'من غير لون']];
const X = () => ({ parseYearSheet: SXL.parseYearSheet, sameName: SXL.sameName, projFields: SXL.projFields, clientRows: SXL.clientRows, sq: SXL.sq, STAGE_COLS: SXL.STAGE_COLS, splitPair: SXL.splitPair });
// تاريخ مكتوب (12/5/2026 أو 2026-12-05) ← yyyy-mm-dd
const toISO = v => { v = toEn(v).trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v); if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`; return null; };

export async function vSheetX(host, ctx) {
  const { F, db, toast, loadClients, canUpload, onUpload, importFile, fallback } = ctx;
  host.innerHTML = `<div class="ld-box"><img class="ld-mark" src="assets/img/mark.png" alt=""><b>جارٍ فتح شيت الإكسل…</b><div class="ld-sk"><i></i><i></i><i></i></div></div>`;
  let T = null; try { T = await TP.loadTemplate(F, db); } catch (e) { console.warn(e); }
  if (!T) { // v17.1: لسه شيت الشركة ما اترفعش ⇒ زرار رفع واحد (مفيش جدول بسيط)
    host.innerHTML = `<div class="card xs-up"><div class="xs-up-ic">📊</div><h2>شيت متابعة مراحل المشاريع</h2>${canUpload ? `<p class="hint">ارفع ملف الإكسل بتاعكم <b>مرة واحدة بس</b> — وبعدها هيفتح هنا كل مرة بنفس شكله وألوانه وتاباته، وتضيف وتعدّل فيه على طول.</p><label class="btn btn-red lg">⬆ ارفع شيت الإكسل (مرة واحدة)<input type="file" accept=".xlsx" hidden id="xsUp0"></label>` : '<p class="hint">الشيت لسه ما اترفعش على الموقع — لازم الإدارة ترفعه مرة واحدة الأول، وبعدها هيفتح هنا لكل الناس.</p>'}</div>`;
    const u0 = host.querySelector('#xsUp0'); if (u0) u0.onchange = () => { const f = u0.files[0]; u0.value = ''; if (f) onUpload(f); };
    return;
  }
  let clients = []; try { clients = await loadClients(true); } catch (e) { }
  try { const TK = await import('./sup-task.js?v=20.68'); const FS = await TK.flowStatuses(F, db, clients); clients = clients.map(c => ({ ...c, flSt: FS[String(c.no)] || '' })); } catch (e) { console.warn('flow', e); } // v20.51: الحالة بتتحدّث في الشيت كل ما يتفتح
  let buf; try { const r = await TP.exportFromTemplate({ buf: T.buf, clients, X: X() }); buf = await r.blob.arrayBuffer(); } catch (e) { console.error(e); buf = T.buf; }
  const B = await openBook(buf);
  let st = document.getElementById('xsCss'); if (!st) { st = document.createElement('style'); st.id = 'xsCss'; document.head.appendChild(st); } st.textContent = B.css.replaceAll('.xv .s', '.xs-w .xv-t td.s');
  const tabs = B.sheets.map((s, i) => ({ ...s, i })).filter(s => !s.hidden);
  const yNow = String(new Date().getFullYear()); let si = (tabs.find(s => s.name.includes(yNow)) || tabs.find(s => /20\d\d/.test(s.name)) || tabs[0]).i;
  const EDIT = new Map(), CLR = new Map(), UNDO = []; let R = null, sel = null, editing = null, hits = [], hitI = -1;
  const when = T.meta.at ? new Date(T.meta.at).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  host.innerHTML = `<div class="xs-bar"><h2>📊 شيت متابعة مراحل المشاريع</h2><span class="xs-at">${when ? `آخر حفظ: ${esc(when)}${T.meta.by ? ' — ' + esc(T.meta.by) : ''}` : ''}</span><span class="xs-sp"></span>
      <input class="xs-q" id="xsQ" placeholder="🔍 بحث في الشيت (اسم، رقم، رخصة…)" autocomplete="off">
      <span class="xs-zm" title="🔍 تكبير وتصغير الشيت (Ctrl + العجلة · صباعين على الموبايل)"><span class="xs-zi">🔍</span><button type="button" data-z="-1">−</button><input type="range" id="xsZr" min="30" max="200" step="5" aria-label="الزوم"><button type="button" data-z="1">+</button><b id="xsZ">100%</b><select id="xsZp" aria-label="زوم سريع"><option value="">⋯</option><option value="50">50%</option><option value="75">75%</option><option value="100">100%</option><option value="125">125%</option><option value="fit">↔ ملاءمة</option></select><button type="button" class="xs-fit" id="xsFit" title="الشيت كله على قد عرض الشاشة">↔ ملاءمة</button></span><button class="btn btn-ghost sm" id="xsNew">＋ عميل جديد</button><button class="btn btn-ghost sm" id="xsUndo" disabled>↶ تراجع</button><button class="btn btn-ghost sm" id="xsDl">⬇ تنزيل إكسل</button><button class="btn btn-ghost sm" id="xsPdf">📄 استخراج PDF</button>${canUpload ? '<label class="btn btn-ghost sm">⬆ رفع ملف إكسل كامل<input type="file" accept=".xlsx" hidden id="xsUp"></label>' : ''}${ctx.isOwner ? '<button class="btn btn-ghost sm" id="xsDel" title="للمالك بس — بالباسورد">🗑 حذف الشيت</button>' : ''}<button class="btn btn-red" id="xsSave">💾 حفظ <span id="xsN"></span></button></div>
    <div class="xs-fx"><b id="xsRef">—</b><span>fx</span><input id="xsFx" autocomplete="off" placeholder="اختار خانة واكتب…"></div>
    <div class="xs-w" id="xsW"></div>
    <div class="xs-tabs" id="xsTabs">${tabs.map(s => `<button data-i="${s.i}" class="${s.i === si ? 'on' : ''}">${esc(s.name)}</button>`).join('')}</div>
    <p class="hint xs-help">اضغط على الخانة واكتب على طول · Enter ينزل · Tab يروح للي بعدها · كليك يمين (أو ضغطة طويلة) للألوان · العميل الجديد في أول صف فاضي وبياخد رقم لوحده.</p>`;
  host.insertAdjacentHTML('beforeend', '<button type="button" class="xs-fab" id="xsFab" disabled>💾 حفظ <b id="xsFabN" hidden></b></button>');
  host.querySelector('#xsFab').onclick = () => host.querySelector('#xsSave').click();
  const W = host.querySelector('#xsW'), FX = host.querySelector('#xsFx');
  let zoom = +(localStorage.getItem('sh.xsZoom') || (innerWidth < 700 ? .6 : .85)); const setZ = z => { zoom = Math.min(2, Math.max(.3, Math.round(z * 100) / 100)); const zr = host.querySelector('#xsZr'); if (zr) zr.value = Math.round(zoom * 100); W.style.setProperty('--xz', zoom); host.querySelector('#xsZ').textContent = Math.round(zoom * 100) + '%'; try { localStorage.setItem('sh.xsZoom', zoom); } catch (e) { } if (R) { W.querySelectorAll('.stk').forEach(c => { c.classList.remove('stk'); c.style.top = ''; }); pinHead(); } };
  // v17.2: عدسة الزوم — شريط سحب · أزرار سريعة · ملاءمة العرض · Ctrl+العجلة · صباعين
  const fit = () => { const t = W.querySelector('table'); if (!t) return; const nat = t.getBoundingClientRect().width / zoom; if (nat > 0) setZ((W.clientWidth - 6) / nat); };
  host.querySelector('.xs-zm').onclick = e => { const b = e.target.closest('[data-z]'); if (b) setZ(Math.round((zoom + (+b.dataset.z) * .1) * 10) / 10); if (e.target.closest('#xsFit')) fit(); };
  host.querySelector('#xsZr').oninput = e => setZ(+e.target.value / 100);
  host.querySelector('#xsZp').onchange = e => { const v = e.target.value; e.target.value = ''; if (v === 'fit') fit(); else if (v) setZ(+v / 100); };
  W.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZ(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
  let pz = null; W.addEventListener('touchstart', e => { if (e.touches.length === 2) { const [a, b] = e.touches; pz = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: zoom }; } }, { passive: true });
  W.addEventListener('touchmove', e => { if (!pz || e.touches.length !== 2) return; e.preventDefault(); const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (!pz.raf) pz.raf = requestAnimationFrame(() => { if (pz) { pz.raf = 0; setZ(pz.z * d / pz.d); } }); }, { passive: false });
  W.addEventListener('touchend', e => { if (e.touches.length < 2) pz = null; }, { passive: true });
  setZ(zoom);
  const PX = document.createElement('input'); PX.className = 'xs-px'; PX.setAttribute('aria-hidden', 'true'); PX.autocomplete = 'off'; host.appendChild(PX); let touch = false;
  PX.addEventListener('input', () => { if (editing || !sel || !PX.value) { PX.value = ''; return; } const v = PX.value; PX.value = ''; startEdit(sel, v); });
  const key = (r, c) => `${si}|${r}|${c}`;
  const sheetY = () => { const m = /(20\d\d)/.exec(B.sheets[si].name); return m ? +m[1] : 0; };
  const usedIn = Y => new Set(clients.flatMap(c => CD.codesOf(c)).filter(k => +k.split('/')[0] === Y).map(k => +k.split('/')[1]));
  const namedA = (n, skip) => { let f = false; W.querySelectorAll('td[data-c="1"]').forEach(e => { if (+e.dataset.r !== skip && +toEn(shown(+e.dataset.r, 1)) === n && String(shown(+e.dataset.r, 2)).trim()) f = true; }); return f; };
  // الرقم الجاي في السنة = أكبر من أرقام العملاء على الموقع وأرقام الشيت اللي عليها أسماء
  const nextNo = () => { const Y = sheetY(); let m = Math.max(0, ...usedIn(Y)); W.querySelectorAll('td[data-c="1"]').forEach(e => { const r = +e.dataset.r, n = +toEn(shown(r, 1)); if (n > 0 && n < 100000 && String(shown(r, 2)).trim()) m = Math.max(m, n); }); return m + 1; };
  const rowData = (r, from = 2) => { for (let c = from; c <= 37; c++) { const x = td(r, c); if (x && !x.classList.contains('fx') && String(shown(r, c)).trim()) return true; } return false; };
  const td = (r, c) => W.querySelector(`td[data-r="${r}"][data-c="${c}"]`);
  const cnt = () => { const n = EDIT.size + CLR.size; host.querySelector('#xsN').textContent = n ? `(${n})` : ''; host.querySelector('#xsUndo').disabled = !UNDO.length; const fb = host.querySelector('#xsFab'), fn = host.querySelector('#xsFabN'); fb.disabled = !n; fn.hidden = !n; fn.textContent = n; };
  const orig = (r, c) => { const cell = (R.data[r] || {})[c]; return cell ? cell : null; };
  const shown = (r, c) => { const k = key(r, c); if (EDIT.has(k)) return EDIT.get(k); const x = td(r, c); return x ? x.dataset.o ?? x.textContent : ''; };
  async function paint() {
    const S = await B.sheet(si); R = renderSheet(B, S, { extraRows: 40 }); W.innerHTML = R.html; W.scrollTop = 0;
    pinHead();
    W.querySelectorAll('td[data-r]').forEach(x => { x.dataset.o = x.textContent; const k = key(+x.dataset.r, +x.dataset.c); if (EDIT.has(k)) { x.textContent = EDIT.get(k); x.classList.add('xs-ed'); } if (CLR.has(k)) { x.style.background = COL[CLR.get(k)] || '#fff'; x.classList.add('xs-ed'); } });
    host.querySelectorAll('#xsTabs button').forEach(b => b.classList.toggle('on', +b.dataset.i === si)); select(null); hits = []; }
  // الجزء المتثبّت فوق: صف الحروف + صفوف رأس الجدول (من تحت لفوق) على قد ما ياخد ~40% من الشاشة — والعنوان الكبير بيطلع لفوق مع التمرير
  function pinHead() {
    const hd = W.querySelector('thead.xv-th'); if (!hd) return; const trs = [...hd.rows]; if (!trs.length) return;
    const k0 = trs[0].getBoundingClientRect().height / (trs[0].offsetHeight || 1) || zoom || 1, H = tr => tr.getBoundingClientRect().height / k0, limit = W.getBoundingClientRect().height * .42 / k0;
    const keep = new Set(); let h = H(trs[0]); for (let i = trs.length - 1; i >= 1; i--) { const rh = H(trs[i]); if (h + rh > limit && keep.size) break; keep.add(i); h += rh; }
    let grew = true; while (grew) { grew = false; trs.forEach((tr, j) => { if (j === 0 || keep.has(j)) return; [...tr.cells].forEach(td => { if (td.rowSpan > 1) for (let k = j + 1; k < j + td.rowSpan; k++) if (keep.has(k)) { keep.add(j); grew = true; } }); }); }
    let top = H(trs[0]) - .5; [...trs[0].cells].forEach(c => { c.classList.add('stk'); c.style.top = '0px'; });
    trs.forEach((tr, i) => { if (!i || !keep.has(i)) return; [...tr.cells].forEach(c => { c.classList.add('stk'); c.style.top = top.toFixed(2) + 'px'; }); top += H(tr) - .5; });
  }
  function select(x) {
    W.querySelectorAll('.xs-sel').forEach(e => e.classList.remove('xs-sel')); sel = x; if (!x) { host.querySelector('#xsRef').textContent = '—'; FX.value = ''; return; }
    x.classList.add('xs-sel'); if (!touch && !editing) PX.focus({ preventScroll: true }); const r = +x.dataset.r, c = +x.dataset.c; host.querySelector('#xsRef').textContent = colL(c) + r; FX.value = shown(r, c); FX.disabled = x.classList.contains('fx');
    if (!x.classList.contains('stk')) { x.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const wr = W.getBoundingClientRect(), xr = x.getBoundingClientRect(), stks = [...W.querySelectorAll('.stk')], fzB = stks.length ? Math.max(...stks.map(e => e.getBoundingClientRect().bottom)) : wr.top + 24;
      if (xr.top < fzB + 2) W.scrollTop -= (fzB + 2 - xr.top) / (zoom || 1) * (zoom || 1); }
  }
  function setVal(r, c, v, noUndo) {
    const k = key(r, c), x = td(r, c); if (!x) return; if (x.classList.contains('fx')) return toast('دي خانة معادلة — بتتحسب لوحدها', 1);
    const prev = EDIT.has(k) ? EDIT.get(k) : undefined; v = String(v ?? '');
    if (!noUndo) UNDO.push({ t: 'v', k, r, c, prev, s: si });
    if (v === x.dataset.o) EDIT.delete(k); else EDIT.set(k, v);
    x.textContent = v; x.classList.toggle('xs-ed', EDIT.has(k) || CLR.has(k));
    // عميل جديد: الاسم اتكتب في صف فاضي ⇒ رقم المشروع بيتملى لوحده
    if (c === 2 && v.trim() && r > (R.ySplit || 4) && !String(x.dataset.o).trim() && sheetY()) { const a0 = +toEn(shown(r, 1)), Y = sheetY();
      if ((!a0 && !rowData(r, 3)) || (a0 && usedIn(Y).has(a0) && !namedA(a0, r))) { setVal(r, 1, String(nextNo()), true); UNDO[UNDO.length - 1].also = [r, 1]; } }
    cnt();
  }
  function setClr(r, c, v) { const k = key(r, c), x = td(r, c); if (!x) return; UNDO.push({ t: 'c', k, r, c, prev: CLR.has(k) ? CLR.get(k) : undefined, s: si, bg: x.style.background }); CLR.set(k, v); x.style.background = COL[v] || '#fff'; x.classList.add('xs-ed'); cnt(); }
  function undo() { const u = UNDO.pop(); if (!u) return; if (u.s !== si) { si = u.s; } const x = td(u.r, u.c);
    if (u.t === 'v') { if (u.prev === undefined) EDIT.delete(u.k); else EDIT.set(u.k, u.prev); if (x) x.textContent = u.prev ?? x.dataset.o; if (u.also) { const k2 = key(u.also[0], u.also[1]); EDIT.delete(k2); const y = td(u.also[0], u.also[1]); if (y) y.textContent = y.dataset.o; } }
    else { if (u.prev === undefined) CLR.delete(u.k); else CLR.set(u.k, u.prev); if (x) x.style.background = u.prev === undefined ? '' : (COL[u.prev] || '#fff'); }
    if (x) { x.classList.toggle('xs-ed', EDIT.has(u.k) || CLR.has(u.k)); select(x); } cnt(); }
  // التحرير جوه الخانة
  function startEdit(x, initial) {
    if (!x || x.classList.contains('fx')) { if (x) toast('دي خانة معادلة — بتتحسب لوحدها', 1); return; } stopEdit(true); select(x); editing = x;
    x.contentEditable = 'true'; x.classList.add('xs-editing'); if (initial != null) x.textContent = initial; x.focus();
    const rg = document.createRange(); rg.selectNodeContents(x); if (initial != null) rg.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(rg);
  }
  function stopEdit(commit) { const x = editing; if (!x) return; editing = null; x.contentEditable = 'false'; x.classList.remove('xs-editing'); const r = +x.dataset.r, c = +x.dataset.c;
    if (commit) { const v = x.textContent.replace(/ /g, ' '); const was = shown(r, c); x.textContent = was; if (v !== was) setVal(r, c, v); } else x.textContent = shown(r, c); FX.value = shown(r, c); }
  const move = (x, dr, dc) => { if (!x) return; let r = +x.dataset.r, c = +x.dataset.c; for (let i = 0; i < 60; i++) { r += dr; c += dc; if (r < 1 || c < 1 || r > R.maxR || c > R.maxC) return; const y = td(r, c); if (y) { select(y); return; } } };
  W.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
  W.addEventListener('click', e => { const x = e.target.closest('td[data-r]'); if (!x || x === editing) return; stopEdit(true); select(x); });
  W.addEventListener('dblclick', e => { const x = e.target.closest('td[data-r]'); if (x) startEdit(x); });
  W.addEventListener('keydown', e => { if (!editing) return; if (['Enter', 'Tab', 'Escape'].includes(e.key)) e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const x = editing; stopEdit(true); move(x, 1, 0); } else if (e.key === 'Tab') { e.preventDefault(); const x = editing; stopEdit(true); move(x, 0, e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') { e.preventDefault(); stopEdit(false); } });
  W.addEventListener('focusout', e => { if (editing && e.target === editing) stopEdit(true); });
  const onKey = e => {
    if (!document.body.contains(W)) return removeEventListener('keydown', onKey);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !editing && document.activeElement !== FX) { e.preventDefault(); return undo(); }
    if (editing || !sel || (document.activeElement !== PX && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName)) || document.querySelector('.xl-ov')) return;
    const rtl = true, k = e.key;
    if (k === 'ArrowDown') { e.preventDefault(); move(sel, 1, 0); } else if (k === 'ArrowUp') { e.preventDefault(); move(sel, -1, 0); }
    else if (k === 'ArrowLeft') { e.preventDefault(); move(sel, 0, rtl ? 1 : -1); } else if (k === 'ArrowRight') { e.preventDefault(); move(sel, 0, rtl ? -1 : 1); }
    else if (k === 'Enter') { e.preventDefault(); move(sel, 1, 0); } else if (k === 'Tab') { e.preventDefault(); move(sel, 0, e.shiftKey ? -1 : 1); }
    else if (k === 'F2') { e.preventDefault(); startEdit(sel); }
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); setVal(+sel.dataset.r, +sel.dataset.c, ''); FX.value = ''; }
    else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); startEdit(sel, k); }
  };
  addEventListener('keydown', onKey);
  FX.addEventListener('keydown', e => { if (e.key === 'Enter' && sel) { e.preventDefault(); setVal(+sel.dataset.r, +sel.dataset.c, FX.value); move(sel, 1, 0); } });
  FX.addEventListener('change', () => { if (sel && FX.value !== shown(+sel.dataset.r, +sel.dataset.c)) setVal(+sel.dataset.r, +sel.dataset.c, FX.value); });
  // الألوان: كليك يمين أو ضغطة طويلة
  const menu = (x, px, py) => { document.querySelectorAll('.xs-menu').forEach(m => m.remove()); select(x); const m = document.createElement('div'); m.className = 'xs-menu';
    m.innerHTML = MENU.map(([k, ic, l]) => `<button data-k="${k}"><i style="background:${COL[k] || '#fff'}"></i>${ic} ${l}</button>`).join('') + `<hr><button data-x="1">🧹 مسح الخانة</button><button data-e="1">✏️ تعديل</button>`;
    document.body.appendChild(m); const w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.max(8, Math.min(px, innerWidth - w - 8)) + 'px'; m.style.top = Math.max(8, Math.min(py, innerHeight - h - 8)) + 'px';
    const off = ev => { if (!m.contains(ev.target)) { m.remove(); removeEventListener('pointerdown', off, true); } }; setTimeout(() => addEventListener('pointerdown', off, true), 0);
    m.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const r = +x.dataset.r, c = +x.dataset.c; if (b.dataset.x) setVal(r, c, ''); else if (b.dataset.e) startEdit(x); else setClr(r, c, b.dataset.k); m.remove(); }; };
  W.addEventListener('contextmenu', e => { const x = e.target.closest('td[data-r]'); if (!x) return; e.preventDefault(); stopEdit(true); menu(x, e.clientX, e.clientY); });
  let lp = null; W.addEventListener('touchstart', e => { const x = e.target.closest('td[data-r]'); if (!x || x === editing) return; const t = e.touches[0]; lp = setTimeout(() => { lp = null; menu(x, t.clientX, t.clientY); }, 550); }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach(ev => W.addEventListener(ev, () => { if (lp) { clearTimeout(lp); lp = null; } }, { passive: true }));
  host.querySelector('#xsTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; stopEdit(true); si = +b.dataset.i; paint(); };
  host.querySelector('#xsUndo').onclick = undo;
  // بحث
  const Q = host.querySelector('#xsQ'); const find = () => { const q = norm(Q.value); W.querySelectorAll('.xs-hit').forEach(e => e.classList.remove('xs-hit')); hits = []; hitI = -1; if (q.length < 2) return; W.querySelectorAll('td[data-r]').forEach(x => { if (norm(x.textContent).includes(q)) { x.classList.add('xs-hit'); hits.push(x); } }); if (hits.length) { hitI = 0; select(hits[0]); } else toast('مفيش نتيجة في الورقة دي'); };
  Q.oninput = () => { clearTimeout(Q._t); Q._t = setTimeout(find, 350); };
  Q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!hits.length) return find(); hitI = (hitI + 1) % hits.length; select(hits[hitI]); toast(`${hitI + 1} من ${hits.length}`); } };
  // عميل جديد: أول صف فاضي بعد آخر عميل
  host.querySelector('#xsNew').onclick = () => { if (!/20\d\d/.test(B.sheets[si].name)) { const y = tabs.find(s => s.name.includes(yNow)) || tabs.find(s => /20\d\d/.test(s.name)); if (y) { si = y.i; return paint().then(() => host.querySelector('#xsNew').click()); } }
    // بعد آخر اسم: أول صف متجهّز برقم ومن غير اسم، وإلا أول صف فاضي (مش صف رخصة تانية لعميل قبله)
    let last = R.ySplit || 4; for (let r = last + 1; r <= R.maxR; r++) { if (String(shown(r, 2)).trim()) last = r; }
    const nx = nextNo(); let r = 0; W.querySelectorAll('td[data-c="1"]').forEach(e => { const rr = +e.dataset.r; if (!r && rr > (R.ySplit || 4) && +toEn(shown(rr, 1)) === nx && !String(shown(rr, 2)).trim()) r = rr; });
    if (!r) { r = last + 1; while (r <= R.maxR && (!td(r, 2) || (!String(shown(r, 1)).trim() && rowData(r, 3)))) r++; } const x = td(r, 2); if (x) { select(x); startEdit(x); } };
  // بناء ملف الإكسل بالتعديلات
  async function build() {
    stopEdit(true); const z = B.z, out = {}; const per = {}; [...EDIT.keys(), ...CLR.keys()].forEach(k => { const [s] = k.split('|'); per[s] = 1; });
    const stDoc = new DOMParser().parseFromString(await z.text('xl/styles.xml'), 'application/xml'); const SI = TP.stylesInfo(await z.text('xl/styles.xml'));
    const fillsEl = stDoc.getElementsByTagNameNS(NS, 'fills')[0], xfsEl = stDoc.getElementsByTagNameNS(NS, 'cellXfs')[0]; const fc = {}, xc = {};
    const fillFor = rgb => { if (fc[rgb] != null) return fc[rgb]; const i = SI.fills.findIndex(f => f === rgb); if (i >= 0) return fc[rgb] = i; const f = stDoc.createElementNS(NS, 'fill'), p = stDoc.createElementNS(NS, 'patternFill'); p.setAttribute('patternType', 'solid'); const fg = stDoc.createElementNS(NS, 'fgColor'); fg.setAttribute('rgb', rgb); const bg = stDoc.createElementNS(NS, 'bgColor'); bg.setAttribute('indexed', '64'); p.append(fg, bg); f.appendChild(p); fillsEl.appendChild(f); const id = fillsEl.getElementsByTagNameNS(NS, 'fill').length - 1; fillsEl.setAttribute('count', id + 1); SI.fills.push(rgb); return fc[rgb] = id; };
    const xfWith = (s, fid) => { const k = (s || 0) + '|' + fid; if (xc[k] != null) return xc[k]; const all = xfsEl.getElementsByTagNameNS(NS, 'xf'); const nx = all[+s || 0].cloneNode(true); nx.setAttribute('fillId', fid); nx.setAttribute('applyFill', '1'); xfsEl.appendChild(nx); const id = xfsEl.getElementsByTagNameNS(NS, 'xf').length - 1; xfsEl.setAttribute('count', id + 1); return xc[k] = id; };
    for (const s of Object.keys(per)) {
      const S = B.sheets[+s], doc = new DOMParser().parseFromString(await z.text(S.path), 'application/xml'), E = TP.sheetEditor(doc);
      for (const [k, v] of EDIT) { const [s2, r, c] = k.split('|').map(Number); if (s2 !== +s) continue; const xf = B.xfs[+(E.style(r, c) || 0)] || {}; const iso = B.isDateFmt(xf.nf) ? toISO(v) : null; if (iso) E.set(r, c, iso, { date: true }); else { const vv = v.trim(); E.set(r, c, /^[\d٠-٩۰-۹.]+$/.test(vv) ? toEn(vv) : vv); } }
      for (const [k, v] of CLR) { const [s2, r, c] = k.split('|').map(Number); if (s2 !== +s) continue; const s0 = E.style(r, c); E.restyle(r, c, xfWith(s0, v ? fillFor(TP.STATUS[v][2]) : 0)); }
      out[S.path] = new XMLSerializer().serializeToString(doc);
    }
    out['xl/styles.xml'] = new XMLSerializer().serializeToString(stDoc);
    const ents = z.list.filter(e => e.name !== 'xl/calcChain.xml').map(e => out[e.name] != null ? { name: e.name, data: out[e.name] } : { name: e.name, keep: e });
    return TP.zipWrite(ents);
  }
  const fname = () => (T.meta.name || 'شيت-المتابعة.xlsx').replace(/(-محدث-[\d-]+)?\.xlsx$/i, '');
  host.querySelector('#xsDl').onclick = async () => { const blob = EDIT.size + CLR.size ? await build() : new Blob([buf]); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${fname()}-محدث-${new Date().toISOString().slice(0, 10)}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  host.querySelector('#xsPdf').onclick = () => { stopEdit(true); select(null); const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(fr);
    const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>${esc(B.sheets[si].name)}</title><style>@page{size:A3 landscape;margin:7mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Calibri,Arial,"IBM Plex Sans Arabic",sans-serif}
      .xs-w .xv-t{border-collapse:collapse;table-layout:fixed;zoom:.62}.xs-w .xv-t td{border:1px solid #d4d4d4;padding:1px 4px;overflow:hidden;font-size:13.75px}.xv-hd,.xv-rn,col:first-child{display:none}.xs-w .xv-t td,.xs-w .xv-th{position:static!important}.xs-w .xv-th{box-shadow:none}${st.textContent}</style></head><body><div class="xs-w">${W.innerHTML.replace(/<th class="xv-rn[^>]*>[^<]*<\/th>/g, '').replace(/<tr class="xv-hd">.*?<\/tr>/, '').replace('<col style="width:40px">', '')}</div></body></html>`); d.close();
    setTimeout(() => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 4000); }, 350); };
  const up = host.querySelector('#xsUp'); if (up) up.onchange = () => { const f = up.files[0]; up.value = ''; if (f) onUpload(f); };
  host.querySelector('#xsSave').onclick = async () => { if (!EDIT.size && !CLR.size) return toast('مفيش تعديلات لسه'); const b = host.querySelector('#xsSave'); b.disabled = true;
    try { const blob = await build(); const file = new File([blob], fname() + '.xlsx', { type: blob.type }); importFile(file, () => vSheetX(host, ctx)); } catch (e) { console.error(e); toast('تعذّر الحفظ: ' + (e.message || e), 1); } b.disabled = false; };
  // تحذير لو في تعديلات مش محفوظة
  const bu = e => { if (!document.body.contains(W)) return removeEventListener('beforeunload', bu); if (EDIT.size + CLR.size) { e.preventDefault(); e.returnValue = ''; } }; addEventListener('beforeunload', bu);
  const del = host.querySelector('#xsDel'); if (del) del.onclick = async () => {
    if (!await ownerGuard(ctx, 'حذف شيت الإكسل المحفوظ علشان ترفع واحد جديد. العملاء ومراحلهم مش هيتمسحوا.')) return;
    try { const n = +(T.meta.parts || 0); for (let i = 0; i < n; i++) await F.deleteDoc(F.doc(db, 'meta', 'xlTpl_' + i)); await F.deleteDoc(F.doc(db, 'meta', 'xlTpl'));
      actNote(ctx, SUP, '🗑 المالك حذف شيت الإكسل', 'هيترفع شيت جديد', 'supervision.html#sheet'); toast('اتحذف الشيت ✓ — ارفع الجديد'); EDIT.clear(); CLR.clear(); vSheetX(host, ctx); } catch (e) { toast(F.authMsg(e), 1); } };
  ctx.dirty = () => EDIT.size + CLR.size;
  await paint();
}
