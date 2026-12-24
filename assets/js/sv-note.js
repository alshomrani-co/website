// v19.88: «📒 نوتة المساحة» — زي ورقة الطلبات: م · اسم العميل · من طرف · رقم الطلب · ملاحظات
// v19.90: نوع المعاملة (اختصارات + تضيف نوع جديد بنفسك) · عميل جديد / قديم · ⭐ مهم لازم يخلص · الدوسة على العميل بتفتح بياناته كاملة
import { book, kSheet } from './sup-xl.js?v=20.53';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const FL = [['name', 'اسم العميل'], ['from', 'من طرف'], ['no', 'رقم الطلب'], ['type', 'نوع'], ['note', 'ملاحظات']];
const TYPES0 = ['قرار مساحي', 'قرار دمج', 'قرار تجزئة', 'عكس تجزئة', 'تحديث صك', 'رفع مساحي', 'كروكي تنظيمي', 'تعديل حدود وأطوال', 'تصحيح مساحة', 'فرز', 'إفراغ', 'موقع'];
const CST = { new: '🆕 عميل جديد', old: '🔁 عميل قديم' };
let LS = 'sh.svnote.open';
const dt = t => { try { return new Date(t).toLocaleDateString('ar-SA', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };

// v19.93: نفس النوتة لقسم الفحص — cfg بيغيّر المجموعة والعنوان والأنواع
export const CFG_FI = { col: 'fiNotes', meta: 'fiNoteMeta', ls: 'sh.finote.open', title: 'نوتة الفحص', ttl2: 'نوتة قسم الفحص', typeL: 'نوع الفحص', noL: 'رقم التقرير',
  types: ['تشطيبات', 'كهرباء', 'سباكة', 'عزل مائي', 'عزل حراري', 'إنشائي', 'تكييف', 'واجهات', 'فحص خرسانة', 'استلام فيلا', 'فحص قبل الشراء', 'إعادة فحص'] };
export function mountNote({ F, db, me, myName, toast, cfg }) {
  const C = { col: 'svNotes', meta: 'svNoteMeta', ls: 'sh.svnote.open', title: 'نوتة المساحة', ttl2: 'نوتة قسم المساحة', typeL: 'نوع المعاملة', noL: 'رقم الطلب', types: TYPES0, ...(cfg || {}) }; LS = C.ls;
  if (document.getElementById('nbFab')) return;
  let R = [], q = '', mode = null, cur = null, adding = false, unsub = null, X = []; // mode: null (القايمة) · 'v' (عرض) · 'e' (تعديل)
  let draft = {};
  const fab = document.createElement('button'); fab.type = 'button'; fab.id = 'nbFab'; fab.className = 'nb-fab'; fab.innerHTML = '📒 النوتة <i>0</i>';
  const nb = document.createElement('aside'); nb.className = 'nb'; nb.hidden = true; nb.setAttribute('aria-label', C.title);
  nb.innerHTML = `<div class="nb-h"><button type="button" class="nb-x" data-a="x" title="قفل">✕</button><b>📒 ${C.title}</b><small id="nbN">…</small>
    <div class="nb-s"><input type="search" id="nbQ" placeholder="🔍 ابحث بالاسم أو ${C.noL}"><button type="button" class="nb-add" data-a="add">＋ إضافة</button></div></div>
    <div class="nb-l" id="nbL"><p class="nb-e">⏳ بيحمّل…</p></div>
    <div class="nb-f"><button type="button" data-a="xl">⬇️ Excel</button><button type="button" data-a="pr">🖨 طباعة</button></div>`;
  document.body.append(fab, nb);
  // v19.94: الزرار ثابت فوق في الهيدر (جنب الجرس) — ولو الهيدر اتعمل من جديد بيرجع مكانه
  const pin = () => { const who = document.querySelector('header.top .who'); if (who && !who.contains(fab)) { fab.classList.add('nb-top'); who.prepend(fab); } else if (!who && fab.classList.contains('nb-top')) { fab.classList.remove('nb-top'); document.body.append(fab); } };
  pin(); setInterval(pin, 800);
  const $ = s => nb.querySelector(s);
  const types = () => [...new Set([...C.types, ...X, ...R.map(x => x.type).filter(Boolean)])];
  const numOf = () => new Map(R.map((x, i) => [x.id, i + 1]));
  // ---------- الفورم (إضافة / تعديل) ----------
  const form = (x, isNew) => `<div class="nb-c nb-ed" data-ed="${isNew ? '' : esc(x.id)}"><div class="nb-et"><b>${isNew ? '＋ إضافة عميل' : '✏️ تعديل'}</b><button type="button" class="nb-star ${x.star ? 'on' : ''}" data-a="fstar" title="مهم — لازم يخلص">${x.star ? '⭐' : '☆'}</button></div>
    <input data-k="name" placeholder="اسم العميل" value="${esc(x.name || '')}"><input data-k="from" placeholder="من طرف" value="${esc(x.from || '')}"><input data-k="no" placeholder="${C.noL}" value="${esc(x.no || '')}" inputmode="numeric" dir="ltr">
    <label class="nb-lb">${C.typeL}</label><div class="nb-ty">${types().map(t => `<button type="button" data-ty="${esc(t)}" class="${x.type === t ? 'on' : ''}">${esc(t)}</button>`).join('')}<button type="button" class="nb-tyn" data-a="ntype">＋ نوع جديد</button></div>
    <input data-k="type" placeholder="أو اكتب ${C.typeL}" value="${esc(x.type || '')}">
    <label class="nb-lb">العميل</label><div class="nb-cs">${Object.entries(CST).map(([k, l]) => `<button type="button" data-cs="${k}" class="${x.cst === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <textarea data-k="note" rows="2" placeholder="ملاحظات">${esc(x.note || '')}</textarea>
    <div class="nb-eb"><button type="button" class="nb-ok" data-a="save">✓ حفظ</button><button type="button" data-a="cancel">إلغاء</button>${isNew ? '' : '<button type="button" class="nb-del" data-a="del" title="حذف">🗑</button>'}</div></div>`;
  // ---------- الكارت في القايمة ----------
  const card = (x, n) => `<div class="nb-c ${x.star ? 'st' : ''}" data-id="${esc(x.id)}"><em>${n}</em><div class="nb-cb"><div class="nb-t1"><b>${esc(x.name || '—')}</b><button type="button" class="nb-star ${x.star ? 'on' : ''}" data-a="star" data-sid="${esc(x.id)}" title="${x.star ? 'شيل «مهم»' : 'علّمه مهم — لازم يخلص'}">${x.star ? '⭐' : '☆'}</button></div>
    <span>${x.from ? `<u>من طرف:</u> ${esc(x.from)}` : '<u>من طرف: —</u>'}</span>
    <span class="r">${x.no ? `<span class="no">${esc(x.no)}</span>` : ''}${x.type ? `<span class="ty">${esc(x.type)}</span>` : ''}${x.cst ? `<span class="cs ${x.cst}">${CST[x.cst]}</span>` : ''}</span>${x.note ? `<span class="nt">${esc(x.note)}</span>` : ''}</div></div>`;
  // ---------- عرض بيانات العميل كاملة ----------
  const view = (x, n) => `<div class="nb-v ${x.star ? 'st' : ''}"><button type="button" class="nb-bk" data-a="back">→ رجوع للنوتة</button>
    <div class="nb-vh"><em>${n}</em><b>${esc(x.name || '—')}</b><button type="button" class="nb-star ${x.star ? 'on' : ''}" data-a="star" data-sid="${esc(x.id)}">${x.star ? '⭐ مهم' : '☆ علّمه مهم'}</button></div>
    ${x.star ? '<p class="nb-imp">⭐ مهم — لازم يخلص</p>' : ''}
    <dl>${[['من طرف', x.from], [C.noL, x.no ? `<span class="no">${esc(x.no)}</span>` : ''], [C.typeL, x.type ? `<span class="ty">${esc(x.type)}</span>` : ''], ['العميل', x.cst ? `<span class="cs ${x.cst}">${CST[x.cst]}</span>` : ''], ['ملاحظات', x.note]]
      .map(([l, v], i) => `<dt>${l}</dt><dd>${v ? (i === 1 || i === 2 || i === 3 ? v : esc(v)) : '<u>—</u>'}</dd>`).join('')}
      <dt>اتضاف</dt><dd>${esc(x.byName || '')}${x.at ? ' · ' + dt(x.at) : ''}</dd></dl>
    <div class="nb-eb"><button type="button" class="nb-ok" data-a="edit">✏️ تعديل</button><button type="button" class="nb-del" data-a="del">🗑 حذف</button></div></div>`;
  const sorted = () => R.slice().sort((a, b) => (!!b.star - !!a.star) || ((b.at || 0) - (a.at || 0))); // المهم فوق، وبعده الأحدث
  const paint = () => {
    fab.querySelector('i').textContent = R.length; const ns = R.filter(x => x.star).length;
    $('#nbN').textContent = `${R.length} عميل${ns ? ` · ⭐ ${ns} مهم` : ''} · بتتحفظ لوحدها ويشوفها كل القسم`;
    const num = numOf(), x = cur && R.find(y => y.id === cur);
    if (mode && !x) { mode = null; cur = null; }
    if (mode === 'v') { $('#nbL').innerHTML = view(x, num.get(x.id)); return; }
    if (mode === 'e') { $('#nbL').innerHTML = form({ ...x, ...draft }); return; }
    const nq = norm(q), V = sorted().filter(y => !nq || norm(FL.map(([k]) => y[k]).join(' ') + ' ' + (CST[y.cst] || '')).includes(nq));
    $('#nbL').innerHTML = (adding ? form(draft, true) : '') + (V.length ? V.map(y => card(y, num.get(y.id))).join('') : `<p class="nb-e">${R.length ? 'مفيش نتايج' : 'النوتة فاضية — دوس «＋ إضافة» وابدأ'}</p>`);
  };
  const busy = () => (adding || mode === 'e') && nb.contains(document.activeElement);
  const open = v => { nb.hidden = !v; fab.classList.toggle('on', v); try { localStorage.setItem(LS, v ? '1' : ''); } catch (e) { } };
  const listen = () => {
    unsub = F.onSnapshot(F.query(F.collection(db, C.col), F.orderBy('at', 'asc')), s => { R = s.docs.map(d => ({ id: d.id, ...d.data() })); if (!busy()) paint(); else fab.querySelector('i').textContent = R.length; },
      e => { $('#nbL').innerHTML = `<p class="nb-e">⚠️ ${esc(F.authMsg ? F.authMsg(e) : e.message)}</p>`; });
    try { F.onSnapshot(F.doc(db, C.meta, 'types'), s => { X = (s.exists() && s.data().list) || []; }, () => { }); } catch (e) { }
  };
  // القيم من الفورم (مع اللي اتختار بالزراير)
  const grab = box => { const o = { ...draft }; ['name', 'from', 'no', 'type', 'note'].forEach(k => { const i = box.querySelector(`[data-k="${k}"]`); if (i) o[k] = String(i.value || '').trim(); }); return o; };
  const save = async box => { const v = grab(box); if (!v.name && !v.no) { toast('اكتب اسم العميل أو ' + C.noL, 1); return; } const id = box.dataset.ed; const b = box.querySelector('[data-a=save]'); b.disabled = true;
    const d0 = { name: v.name || '', from: v.from || '', no: v.no || '', type: v.type || '', note: v.note || '', cst: v.cst || '', star: !!v.star };
    try { if (id) { await F.updateDoc(F.doc(db, C.col, id), { ...d0, upd: Date.now(), updBy: me.uid }); R = R.map(x => x.id === id ? { ...x, ...d0 } : x); mode = 'v'; cur = id; }
      else { const d = { ...d0, at: Date.now(), by: me.uid, byName: myName() || '' }; const r = await F.addDoc(F.collection(db, C.col), d); if (!R.some(x => x.id === r.id)) R = [...R, { id: r.id, ...d }]; adding = false; }
      draft = {}; paint(); toast('✓ اتحفظ'); } catch (e) { b.disabled = false; toast('⚠️ ' + (F.authMsg ? F.authMsg(e) : e.message), 1); } };
  const del = async id => { const x = R.find(y => y.id === id) || {}; if (!confirm(`تمسح «${x.name || x.no || ''}» من النوتة؟`) || !confirm('⚠️ تأكيد تاني — متأكد إنك عايز تمسحه؟')) return;
    try { await F.deleteDoc(F.doc(db, C.col, id)); R = R.filter(x => x.id !== id); mode = null; cur = null; paint(); toast('🗑 اتمسح'); } catch (e) { toast('⚠️ ' + (F.authMsg ? F.authMsg(e) : e.message), 1); } };
  const star = async id => { const x = R.find(y => y.id === id); if (!x) return; const v = !x.star; R = R.map(y => y.id === id ? { ...y, star: v } : y); paint();
    try { await F.updateDoc(F.doc(db, C.col, id), { star: v, upd: Date.now(), updBy: me.uid }); toast(v ? '⭐ اتعلّم مهم — لازم يخلص' : 'اتشال «مهم»'); } catch (e) { R = R.map(y => y.id === id ? { ...y, star: !v } : y); paint(); toast('⚠️ ' + (F.authMsg ? F.authMsg(e) : e.message), 1); } };
  const newType = async box => { const t = String(prompt(`اسم ${C.typeL} الجديد:`) || '').trim(); if (!t) return; draft = { ...grab(box), type: t };
    if (!types().includes(t)) { X = [...X, t]; try { await F.setDoc(F.doc(db, C.meta, 'types'), { list: X, upd: Date.now(), by: me.uid }); toast('✓ «' + t + '» اتضاف للأنواع'); } catch (e) { toast('⚠️ ' + (F.authMsg ? F.authMsg(e) : e.message), 1); } }
    paint(); };
  const COLS = ['م', 'اسم العميل', 'من طرف', C.noL, C.typeL, 'العميل', 'مهم', 'ملاحظات'];
  const rows = () => R.map((x, i) => [i + 1, x.name || '', x.from || '', x.no || '', x.type || '', x.cst ? CST[x.cst].replace(/^\S+ /, '') : '', x.star ? '⭐' : '', x.note || '']);
  const xl = () => { const blob = book([kSheet({ name: C.title, cols: [6, 30, 26, 16, 18, 13, 6, 26], freeze: 'A2', rows: [COLS.map(v => ({ v, k: 'h' })), ...rows()] })]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${C.title.replace(/ /g, '-')}-${new Date().toISOString().slice(0, 10)}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  const pr = () => { const w = window.open('', '_blank'); if (!w) { toast('المتصفح قفل النافذة — اسمح بالنوافذ المنبثقة', 1); return; }
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>شركة سعد الشمراني — ${C.title}</title><style>@page{size:A4 landscape;margin:10mm}body{font-family:system-ui,Tahoma,sans-serif;margin:0}h2{margin:0 0 4px;font-size:18px}p{margin:0 0 10px;color:#666;font-size:12px}table{width:100%;border-collapse:collapse;font-size:12.5px}th{background:#e5e7eb}th,td{border:1px solid #555;padding:5px 7px;text-align:right}td:first-child,th:first-child,td:nth-child(7){width:26px;text-align:center}td:nth-child(4){direction:ltr;text-align:center}tr.st td{background:#fff7d6}</style></head><body>
      <h2>📒 ${C.ttl2}</h2><p>${R.length} عميل · ${new Date().toLocaleDateString('ar-SA')}</p><table><thead><tr>${COLS.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows().map((r, i) => `<tr class="${R[i].star ? 'st' : ''}">${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><script>onload=()=>{print()}<\/script></body></html>`); w.document.close(); };
  fab.onclick = () => open(nb.hidden);
  $('#nbQ').oninput = e => { q = e.target.value; if (mode) { mode = null; cur = null; } paint(); };
  nb.addEventListener('click', e => { const a = e.target.closest('[data-a]'), k = a && a.dataset.a, box = e.target.closest('.nb-ed');
    if (k === 'x') return open(false);
    if (k === 'add') { adding = true; mode = null; cur = null; draft = {}; q = ''; $('#nbQ').value = ''; paint(); $('#nbL').scrollTop = 0; const f = $('.nb-ed [data-k=name]'); if (f) f.focus(); return; }
    if (k === 'cancel') { const was = mode; adding = false; draft = {}; mode = was === 'e' ? 'v' : null; return paint(); }
    if (k === 'save') return save(box); if (k === 'del') return del(box ? box.dataset.ed : cur);
    if (k === 'back') { mode = null; cur = null; return paint(); } if (k === 'edit') { const x = R.find(y => y.id === cur) || {}; mode = 'e'; draft = { cst: x.cst || '', star: !!x.star }; return paint(); }
    if (k === 'star') { e.stopPropagation(); return star(a.dataset.sid); }
    if (k === 'fstar') { draft = { ...grab(box), star: !grab(box).star }; return paint(); }
    if (k === 'ntype') return newType(box); if (k === 'xl') return xl(); if (k === 'pr') return pr();
    const ty = e.target.closest('[data-ty]'); if (ty && box) { const g = grab(box); draft = { ...g, type: g.type === ty.dataset.ty ? '' : ty.dataset.ty }; return paint(); }
    const cs = e.target.closest('[data-cs]'); if (cs && box) { const g = grab(box); draft = { ...g, cst: g.cst === cs.dataset.cs ? '' : cs.dataset.cs }; return paint(); }
    const c = e.target.closest('.nb-c[data-id]'); if (c) { cur = c.dataset.id; mode = 'v'; adding = false; paint(); $('#nbL').scrollTop = 0; } });
  nb.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.nb-ed input')) { e.preventDefault(); save(e.target.closest('.nb-ed')); }
    if (e.key === 'Escape') { if (adding || mode) { adding = false; mode = null; cur = null; draft = {}; paint(); } else open(false); } });
  listen(); let o = ''; try { o = localStorage.getItem(LS) || ''; } catch (e) { } if (o) open(true);
}
