// v19.88: «📒 نوتة المساحة» — زي ورقة الطلبات: م · اسم العميل · من طرف · رقم الطلب · ملاحظات
// زرار عايم تحت على الشمال ⇒ شاشة شكل موبايل على الشمال (ربع الصفحة). بتتحفظ لوحدها وكل القسم بيشوفها لحظياً.
import { book, kSheet } from './sup-xl.js?v=19.88';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const FL = [['name', 'اسم العميل'], ['from', 'من طرف'], ['no', 'رقم الطلب'], ['note', 'ملاحظات']];
const LS = 'sh.svnote.open';

export function mountNote({ F, db, me, myName, toast }) {
  if (document.getElementById('nbFab')) return;
  let R = [], q = '', edit = null, adding = false, unsub = null;
  const fab = document.createElement('button'); fab.type = 'button'; fab.id = 'nbFab'; fab.className = 'nb-fab'; fab.innerHTML = '📒 النوتة <i>0</i>';
  const nb = document.createElement('aside'); nb.className = 'nb'; nb.hidden = true; nb.setAttribute('aria-label', 'نوتة المساحة');
  nb.innerHTML = `<div class="nb-h"><button type="button" class="nb-x" data-a="x" title="قفل">✕</button><b>📒 نوتة المساحة</b><small id="nbN">…</small>
    <div class="nb-s"><input type="search" id="nbQ" placeholder="🔍 ابحث بالاسم أو رقم الطلب"><button type="button" class="nb-add" data-a="add">＋ سطر</button></div></div>
    <div class="nb-l" id="nbL"><p class="nb-e">⏳ بيحمّل…</p></div>
    <div class="nb-f"><button type="button" data-a="xl">⬇️ Excel</button><button type="button" data-a="pr">🖨 طباعة</button></div>`;
  document.body.append(fab, nb);
  const $ = s => nb.querySelector(s);
  const form = (x, isNew) => `<div class="nb-c nb-ed" data-ed="${isNew ? '' : esc(x.id)}"><b>${isNew ? '＋ سطر جديد' : '✏️ تعديل'}</b>
    ${FL.map(([k, t]) => k === 'note' ? `<textarea data-k="${k}" rows="2" placeholder="${t}">${esc(x[k] || '')}</textarea>` : `<input data-k="${k}" placeholder="${t}" value="${esc(x[k] || '')}"${k === 'no' ? ' inputmode="numeric" dir="ltr"' : ''}>`).join('')}
    <div class="nb-eb"><button type="button" class="nb-ok" data-a="save">✓ حفظ</button><button type="button" data-a="cancel">إلغاء</button>${isNew ? '' : '<button type="button" class="nb-del" data-a="del" title="حذف">🗑</button>'}</div></div>`;
  const card = (x, n) => `<div class="nb-c" data-id="${esc(x.id)}" title="دوس للتعديل"><em>${n}</em><b>${esc(x.name || '—')}</b><span>${x.from ? `<u>من طرف:</u> ${esc(x.from)}` : '<u>من طرف: —</u>'}</span>
    <span class="r">${x.no ? `<span class="no">${esc(x.no)}</span>` : '<u>بدون رقم طلب</u>'}${x.note ? `<span class="tg">${esc(x.note)}</span>` : ''}</span></div>`;
  const paint = () => {
    fab.querySelector('i').textContent = R.length; $('#nbN').textContent = `${R.length} طلب · بتتحفظ لوحدها ويشوفها كل القسم`;
    const nq = norm(q), num = new Map(R.map((x, i) => [x.id, i + 1]));
    const V = R.filter(x => !nq || norm(FL.map(([k]) => x[k]).join(' ')).includes(nq)).slice().reverse(); // الأحدث فوق
    $('#nbL').innerHTML = (adding ? form({}, true) : '') + (V.length ? V.map(x => edit === x.id ? form(x) : card(x, num.get(x.id))).join('') : `<p class="nb-e">${R.length ? 'مفيش نتايج' : 'النوتة فاضية — دوس «＋ سطر» وابدأ'}</p>`);
    const f = $('.nb-ed input'); if (f && (adding || edit) && !nb.contains(document.activeElement)) f.focus();
  };
  const open = v => { nb.hidden = !v; fab.classList.toggle('on', v); try { localStorage.setItem(LS, v ? '1' : ''); } catch (e) { } if (v && !unsub) listen(); };
  const listen = () => { unsub = F.onSnapshot(F.query(F.collection(db, 'svNotes'), F.orderBy('at', 'asc')), s => { R = s.docs.map(d => ({ id: d.id, ...d.data() })); if (edit && !R.some(x => x.id === edit)) edit = null; if (!nb.querySelector('.nb-ed') || !nb.contains(document.activeElement)) paint(); else fab.querySelector('i').textContent = R.length; },
    e => { $('#nbL').innerHTML = `<p class="nb-e">⚠️ ${esc(F.authMsg ? F.authMsg(e) : e.message)}</p>`; }); };
  const vals = box => Object.fromEntries(FL.map(([k]) => [k, String((box.querySelector(`[data-k="${k}"]`) || {}).value || '').trim()]));
  const save = async box => { const v = vals(box); if (!v.name && !v.no) { toast('اكتب اسم العميل أو رقم الطلب', 1); return; } const id = box.dataset.ed; const b = box.querySelector('[data-a=save]'); b.disabled = true;
    try { if (id) { await F.updateDoc(F.doc(db, 'svNotes', id), { ...v, upd: Date.now(), updBy: me.uid }); R = R.map(x => x.id === id ? { ...x, ...v } : x); } else { const d = { ...v, at: Date.now(), by: me.uid, byName: myName() || '' }; const r = await F.addDoc(F.collection(db, 'svNotes'), d); if (!R.some(x => x.id === r.id)) R = [...R, { id: r.id, ...d }]; }
      adding = false; edit = null; paint(); toast('✓ اتحفظ'); } catch (e) { b.disabled = false; toast('⚠️ ' + (F.authMsg ? F.authMsg(e) : e.message), 1); } };
  const del = async id => { const x = R.find(y => y.id === id) || {}; if (!confirm(`تمسح «${x.name || x.no || ''}» من النوتة؟`) || !confirm('⚠️ تأكيد تاني — متأكد إنك عايز تمسحه؟')) return;
    try { await F.deleteDoc(F.doc(db, 'svNotes', id)); R = R.filter(x => x.id !== id); edit = null; paint(); toast('🗑 اتمسح'); } catch (e) { toast('⚠️ ' + (F.authMsg ? F.authMsg(e) : e.message), 1); } };
  const rows = () => R.map((x, i) => [i + 1, x.name || '', x.from || '', x.no || '', x.note || '']);
  const xl = () => { const H = ['م', 'اسم العميل', 'من طرف', 'رقم الطلب', 'ملاحظات'];
    const blob = book([kSheet({ name: 'نوتة المساحة', cols: [6, 34, 30, 18, 26], freeze: 'A2', rows: [H.map(v => ({ v, k: 'h' })), ...rows().map(r => r.map((v, j) => j === 3 && /^\d+$/.test(v) ? String(v) : v))] })]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `نوتة-المساحة-${new Date().toISOString().slice(0, 10)}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  const pr = () => { const w = open2(); if (!w) return; w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>نوتة المساحة</title><style>@page{size:A4;margin:12mm}body{font-family:system-ui,Tahoma,sans-serif;margin:0}h2{margin:0 0 4px;font-size:18px}p{margin:0 0 10px;color:#666;font-size:12px}table{width:100%;border-collapse:collapse;font-size:13px}th{background:#e5e7eb}th,td{border:1px solid #555;padding:6px 8px;text-align:right}td:first-child,th:first-child{width:28px;text-align:center}td.n{direction:ltr;text-align:center}</style></head><body>
      <h2>📒 نوتة قسم المساحة</h2><p>${R.length} طلب · ${new Date().toLocaleDateString('ar-SA')}</p><table><thead><tr><th>م</th><th>اسم العميل</th><th>من طرف</th><th>رقم الطلب</th><th>ملاحظات</th></tr></thead><tbody>${rows().map(r => `<tr>${r.map((v, j) => `<td${j === 3 ? ' class="n"' : ''}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><script>onload=()=>{print()}<\/script></body></html>`); w.document.close(); };
  const open2 = () => { const w = window.open('', '_blank'); if (!w) toast('المتصفح قفل النافذة — اسمح بالنوافذ المنبثقة', 1); return w; };
  fab.onclick = () => open(nb.hidden);
  $('#nbQ').oninput = e => { q = e.target.value; paint(); };
  nb.addEventListener('click', e => { const a = e.target.closest('[data-a]'), k = a && a.dataset.a;
    if (k === 'x') return open(false); if (k === 'add') { adding = true; edit = null; q = ''; $('#nbQ').value = ''; paint(); $('#nbL').scrollTop = 0; return; }
    if (k === 'cancel') { adding = false; edit = null; return paint(); } if (k === 'save') return save(a.closest('.nb-ed')); if (k === 'del') return del(a.closest('.nb-ed').dataset.ed);
    if (k === 'xl') return xl(); if (k === 'pr') return pr();
    const c = e.target.closest('.nb-c[data-id]'); if (c) { edit = c.dataset.id; adding = false; paint(); } });
  nb.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.nb-ed input')) { e.preventDefault(); save(e.target.closest('.nb-ed')); } if (e.key === 'Escape') { if (adding || edit) { adding = false; edit = null; paint(); } else open(false); } });
  let o = ''; try { o = localStorage.getItem(LS) || ''; } catch (e) { } if (o) open(true); else listen();
}
