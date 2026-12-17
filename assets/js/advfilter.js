// v19.17: «🧩 الفلتر المتقدم» (زي بريمافيرا) — شروط بتترابط بـ «و / أو» + مجموعات جوه بعض + حفظ الفلتر باسم
// علشان تشيله: امسح الملف ده + السطور المعلّمة «الفلتر المتقدم» في sup-task.js + قسم CSS «الفلتر المتقدم» في app.css
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '').toLowerCase().trim();
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
export const OPS = {
  list: [['eq', 'يساوي'], ['ne', 'مش يساوي'], ['has', 'فيه كلمة'], ['nhas', 'مفيهوش'], ['empty', 'فاضي'], ['nempty', 'مش فاضي']],
  date: [['last', 'في آخر'], ['before', 'قبل'], ['after', 'بعد'], ['empty', 'فاضي'], ['nempty', 'مش فاضي']],
  bool: [['yes', 'أيوه'], ['no', 'لأ']]
};
const OPL = Object.fromEntries(Object.values(OPS).flat());
const noVal = o => ['empty', 'nempty', 'yes', 'no'].includes(o);
const DAY = 864e5;
const toMs = v => { if (v == null || v === '') return 0; if (typeof v === 'number') return v; if (v.toMillis) return v.toMillis(); if (v.seconds) return v.seconds * 1000; const t = Date.parse(String(v).replace(/\//g, '-')); return isNaN(t) ? 0 : t; };
function evalC(c, x, F) { const f = F[c.f]; if (!f) return true; const raw = f.get(x);
  if (f.t === 'bool') return c.o === 'no' ? !raw : !!raw;
  if (f.t === 'date') { const t = toMs(raw); if (c.o === 'empty') return !t; if (c.o === 'nempty') return !!t; if (!t) return false;
    if (c.o === 'last') return t >= Date.now() - (+c.v || 0) * DAY; const d = toMs(c.v); if (!d) return true; return c.o === 'before' ? t < d : t >= d + DAY; }
  const A = (Array.isArray(raw) ? raw : [raw]).map(norm).filter(Boolean), v = norm(c.v);
  if (c.o === 'empty') return !A.length; if (c.o === 'nempty') return !!A.length; if (!v) return true;
  if (c.o === 'eq') return A.includes(v); if (c.o === 'ne') return !A.includes(v); if (c.o === 'has') return A.some(a => a.includes(v)); if (c.o === 'nhas') return !A.some(a => a.includes(v)); return true; }
const evalT = (g, x, F) => { const L = (g.items || []).filter(i => i.items ? i.items.length : i.f); if (!L.length) return true; const r = i => i.items ? evalT(i, x, F) : evalC(i, x, F); return g.op === 'or' ? L.some(r) : L.every(r); };
const nC = g => (g.items || []).reduce((n, i) => n + (i.items ? nC(i) : i.f ? 1 : 0), 0);
const cTxt = (c, F) => { const f = F[c.f]; if (!f) return ''; return `${esc(f.l.replace(/^\S+\s/, ''))} <i>${OPL[c.o] || ''}</i> ${noVal(c.o) ? '' : `<b>${esc(c.v)}${c.o === 'last' ? ' يوم' : ''}</b>`}`; };
const opW = op => op === 'or' ? 'أو' : 'و';

/* mount({ key, fields:[{k,l,t:'list'|'date'|'bool',get,opts?}], btn, chips, count:tree=>n, onChange }) ⇒ { test(x), on() } */
export function mount({ key, fields, btn, chips, count, onChange }) {
  const F = Object.fromEntries(fields.map(f => [f.k, f])); const SK = 'sh.af:' + key, SVK = 'sh.afs:' + key;
  let T = ls(SK) || { op: 'and', items: [] };
  const save = () => { ls(SK, T); paintChips(); onChange && onChange(); };
  const test = x => !nC(T) || evalT(T, x, F);
  const paintChips = () => { const n = nC(T); btn.innerHTML = `🧩 فلتر متقدم${n ? ` <b class="af-n">${n}</b>` : ''}`; btn.classList.toggle('on', !!n);
    const L = T.items.filter(i => i.items ? nC(i) : i.f); chips.hidden = !L.length; if (!L.length) { chips.innerHTML = ''; return; }
    chips.innerHTML = `<span class="af-cl">الفلاتر الشغّالة:</span>` + L.map((i, k) => `${k ? `<span class="af-j">${opW(T.op)}</span>` : ''}<span class="af-chip">${i.items ? `( ${i.items.filter(c => c.f).map(c => cTxt(c, F)).join(` <span class="af-j">${opW(i.op)}</span> `)} )` : cTxt(i, F)}<button type="button" data-afx="${T.items.indexOf(i)}" aria-label="شيل">✕</button></span>`).join('') + '<button type="button" class="af-clr" data-afclr>✕ مسح الكل</button>'; };
  chips.onclick = e => { const x = e.target.closest('[data-afx]'); if (x) { T.items.splice(+x.dataset.afx, 1); return save(); } if (e.target.closest('[data-afclr]')) { T = { op: 'and', items: [] }; save(); } };
  btn.onclick = () => panel();
  function panel() {
    let W = JSON.parse(JSON.stringify(T)); if (!W.items.length) W.items.push({ f: fields[0].k, o: OPS[fields[0].t][0][0], v: '' });
    const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = '<div class="xl-box card af-box"></div>'; document.body.appendChild(ov); const X = ov.firstChild;
    const close = () => ov.remove();
    const vIn = (c, p) => { const f = F[c.f]; if (noVal(c.o)) return '<span class="af-nv"></span>';
      if (f.t === 'date') return c.o === 'last' ? `<input class="in" type="number" min="1" max="3650" data-p="${p}" data-k="v" value="${esc(c.v || 30)}" placeholder="عدد الأيام">` : `<input class="in" type="date" data-p="${p}" data-k="v" value="${esc(c.v)}">`;
      const O = f.opts ? f.opts() : []; return `<input class="in" data-p="${p}" data-k="v" value="${esc(c.v)}" list="afl-${esc(c.f)}" placeholder="اختار أو اكتب…"><datalist id="afl-${esc(c.f)}">${O.map(o => `<option value="${esc(o)}">`).join('')}</datalist>`; };
    const row = (c, p, i, op) => `<div class="af-r"><span class="af-w">${i ? opW(op) : 'لو'}</span><select class="in" data-p="${p}" data-k="f">${fields.map(f => `<option value="${f.k}" ${f.k === c.f ? 'selected' : ''}>${esc(f.l)}</option>`).join('')}</select><select class="in" data-p="${p}" data-k="o">${OPS[F[c.f].t].map(([k, l]) => `<option value="${k}" ${k === c.o ? 'selected' : ''}>${l}</option>`).join('')}</select>${vIn(c, p)}<button type="button" class="btn btn-ghost sm" data-rm="${p}" aria-label="شيل الشرط">✕</button></div>`;
    const seg = (op, p) => `<div class="seg af-op" data-opp="${p}"><button type="button" data-op="and" class="${op !== 'or' ? 'on' : ''}">كل الشروط (و)</button><button type="button" data-op="or" class="${op === 'or' ? 'on' : ''}">أي شرط (أو)</button></div>`;
    const at = p => { const s = String(p).split('.').map(Number); let o = W; s.forEach(i => o = o.items[i]); return o; };
    const parent = p => { const s = String(p).split('.').map(Number); s.pop(); let o = W; s.forEach(i => o = o.items[i]); return o; };
    const paint = () => { const n = count(W), S = ls(SVK) || [];
      X.innerHTML = `<h3>🧩 فلتر متقدم</h3><p class="hint">ضيف شروط واربطها ببعض. «كل الشروط» = لازم كلها تتحقق (و) · «أي شرط» = يكفي واحد (أو).</p>
        <div class="af-g af-root"><div class="af-gh"><b>اعرض اللي تنطبق عليه</b>${seg(W.op, '')}</div>
        ${W.items.map((it, i) => it.items ? `<div class="af-g af-sub"><div class="af-gh"><b>مجموعة:</b>${seg(it.op, String(i))}<button type="button" class="btn btn-ghost sm" data-rm="${i}" aria-label="شيل المجموعة">✕</button></div>${it.items.map((c, j) => row(c, i + '.' + j, j, it.op)).join('')}<button type="button" class="af-add" data-addc="${i}">➕ شرط</button></div>` : row(it, String(i), i, W.op)).join('')}
        <div class="af-adds"><button type="button" class="af-add" data-addc="">➕ شرط</button><button type="button" class="af-add" data-addg>➕ مجموعة (أو / و)</button></div></div>
        <div class="af-ft"><b class="af-res">النتيجة: <i>${n}</i></b><span style="flex:1"></span><button type="button" class="btn btn-ghost sm" data-sv>💾 احفظ الفلتر باسم…</button><button type="button" class="btn btn-ghost sm" data-clr>✕ مسح</button><button type="button" class="btn btn-red" data-go>✓ تطبيق</button></div>
        ${S.length ? `<div class="af-saved"><span>⭐ فلاتر محفوظة:</span>${S.map((s, i) => `<span class="af-sc"><button type="button" data-ld="${i}">${esc(s.name)}</button><button type="button" data-dl="${i}" aria-label="امسح">✕</button></span>`).join('')}</div>` : ''}`; };
    const newC = () => ({ f: fields[0].k, o: OPS[fields[0].t][0][0], v: '' });
    X.addEventListener('change', e => { const el = e.target.closest('[data-p]'); if (!el) return; const c = at(el.dataset.p), k = el.dataset.k; c[k] = el.value; if (k === 'v') { const r = X.querySelector('.af-res i'); if (r) r.textContent = count(W); return; } if (k === 'f') { c.o = OPS[F[c.f].t][0][0]; c.v = ''; } if (k === 'o' && F[c.f].t === 'date') c.v = c.o === 'last' ? 30 : ''; paint(); });
    X.addEventListener('input', e => { const el = e.target.closest('[data-k="v"]'); if (!el) return; at(el.dataset.p).v = el.value; const r = X.querySelector('.af-res i'); if (r) r.textContent = count(W); });
    X.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.op) { const g = b.closest('[data-opp]').dataset.opp; (g === '' ? W : at(g)).op = b.dataset.op; return paint(); }
      if (b.dataset.rm != null) { const p = b.dataset.rm, par = parent(p), i = +String(p).split('.').pop(); par.items.splice(i, 1); if (par !== W && !par.items.length) W.items.splice(W.items.indexOf(par), 1); return paint(); }
      if (b.dataset.addc != null) { (b.dataset.addc === '' ? W : at(b.dataset.addc)).items.push(newC()); return paint(); }
      if (b.hasAttribute('data-addg')) { W.items.push({ op: 'or', items: [newC(), newC()] }); return paint(); }
      if (b.hasAttribute('data-clr')) { W = { op: 'and', items: [] }; return paint(); }
      if (b.hasAttribute('data-sv')) { const nm = prompt('اسم الفلتر:', ''); if (!nm || !nm.trim()) return; const S = (ls(SVK) || []).filter(s => s.name !== nm.trim()); S.unshift({ name: nm.trim().slice(0, 40), tree: W }); ls(SVK, S.slice(0, 20)); return paint(); }
      if (b.dataset.ld != null) { const s = (ls(SVK) || [])[+b.dataset.ld]; if (s) W = JSON.parse(JSON.stringify(s.tree)); return paint(); }
      if (b.dataset.dl != null) { const S = ls(SVK) || []; S.splice(+b.dataset.dl, 1); ls(SVK, S); return paint(); }
      if (b.hasAttribute('data-go')) { T = W; save(); close(); } });
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    paint();
  }
  paintChips();
  return { test, on: () => !!nC(T), tree: () => T, evalWith: (tree, x) => !nC(tree) || evalT(tree, x, F) };
}
