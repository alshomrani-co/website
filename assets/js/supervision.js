import './click.js';
// الإشراف: البحث عن العملاء (من الإكسل)، صفحة العميل، تقارير مرقّمة، عميل جديد، تصدير Excel
import * as F from './fb.js';
import { xlsx } from './xlsx-lite.js';
const { auth, db } = F;
import * as SX from './sup-x.js';
import * as CD from './sup-codes.js';
import * as SXL from './sup-xl.js';
import * as SXT from './sup-tpl.js';
import * as DECO from './deco.js';
import './uizoom.js';
try { DECO.applyLite(); } catch (e) { }
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#root');
function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(e._t); e._t = setTimeout(() => e.className = 'toast', 2800); }
const norm = s => F.toEn(String(s ?? '')).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const pad2 = n => String(n).padStart(2, '0');
const irNo = (no, seq) => `${no}-${pad2(seq)}`;
const waL = p => { const d = F.toEn(String(p || '')).replace(/\D/g, ''); return 'https://wa.me/966' + d.replace(/^966/, '').replace(/^0/, ''); };
const DEC = { approved: ['معتمد', 'ok'], conditional: ['معتمد بشروط', 'warn'], rejected: ['مرفوض', 'red'] };
const fmt = ts => ts && ts.toDate ? ts.toDate().toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : '';

let me = null, emp = null, isOwner = false, clients = null, unsubs = [];
const can = m => isOwner || (emp && emp.active !== false && Array.isArray(emp.mods) && emp.mods.includes(m));
const seeAll = () => can('reports');

const top = () => `<header class="top"><div class="top-in"><a class="brand" href="portal.html"><img src="assets/img/mark.png" data-brand="logo" alt="">الإشراف</a><div class="who"><span class="av">${esc(((isOwner ? 'المالك' : (emp && emp.name)) || '').slice(0, 1))}</span><button class="btn btn-ghost sm" id="lo">خروج</button></div></div></header>`;
const back = (href, label = 'رجوع') => `<a class="glass-back" href="${href}" data-back>→ ${label}</a>`;
function frame(html) { root.innerHTML = top() + `<main class="shell sup">${html}</main>`; $('#lo').onclick = () => F.signOut(auth); }

/* ---------- العملاء ---------- */
// العملاء بيتحفظوا على الجهاز: الصفحة بتفتح فوراً بالنسخة المحفوظة، وفي الخلفية بتتحدّث
const CKEY = 'sh.clients2';
async function fetchClients() {
  const s = await F.getDocs(F.collection(db, 'clients'));
  const list = s.docs.map(d => d.data()).sort((a, b) => a.no - b.no);
  try { localStorage.setItem(CKEY, JSON.stringify({ t: Date.now(), list })); } catch (e) { }
  return list;
}
async function loadClients(force) {
  if (clients && !force) return clients;
  if (!force) { try { const c = JSON.parse(localStorage.getItem(CKEY) || 'null'); if (c && c.list && c.list.length) { clients = c.list; if (Date.now() - c.t > 60e3) fetchClients().then(L => { clients = L; const q = document.getElementById('qName'); if (q) q.dispatchEvent(new Event('input')); }).catch(() => { }); return clients; } } catch (e) { } }
  clients = await fetchClients(); return clients;
}
const setDup = L => { DUP = CD.dupMap(L || []); return L; };
// مرة واحدة (المالك أو الإدارة): يثبّت رقم السنة/المشروع لكل عميل ويدي رقم للي مالهمش رقم في الشيت
async function ensureCodes(L) {
  if (!(isOwner || seeAll())) return false;
  const need = L.filter(c => !Array.isArray(c.codes)); if (!need.length) return false;
  const mx = {}; const bump = y => (mx[y] = (mx[y] ?? CD.maxInYear(L, y)) + 1);
  const upd = need.map(c => { let codes = CD.refCodes(c); if (!codes.length) codes = [`${CD.yearOf(c)}/${bump(CD.yearOf(c))}`]; c.codes = codes; c.year = +codes[codes.length - 1].split('/')[0]; return c; });
  try {
    for (let i = 0; i < upd.length; i += 400) { const wb = F.writeBatch(db); upd.slice(i, i + 400).forEach(c => wb.update(F.doc(db, 'clients', String(c.no)), { codes: c.codes, year: c.year })); await wb.commit(); }
    const ys = {}; [...new Set(L.flatMap(c => CD.codesOf(c).map(k => +k.split('/')[0])))].forEach(y => ys['y' + y] = CD.maxInYear(L, y));
    await F.setDoc(F.doc(db, 'meta', 'counters'), ys, { merge: true });
    try { localStorage.removeItem(CKEY); } catch (e) { } return true;
  } catch (e) { console.warn('codes', e); return false; }
}
const LOADING = (txt = 'جارٍ تحميل بيانات العملاء…') => `<div class="ld-box"><img class="ld-mark" src="assets/img/mark.png" alt=""><b>${txt}</b><div class="ld-sk"><i></i><i></i><i></i></div><small class="ld-slow" hidden>أول مرة على الجهاز ده بتاخد وقت أطول شوية…</small></div>`;
setInterval(() => { document.querySelectorAll('.ld-box:not([data-t])').forEach(b => { b.dataset.t = Date.now(); setTimeout(() => { const sl = b.querySelector('.ld-slow'); if (sl && document.body.contains(b)) sl.hidden = false; }, 4000); }); }, 300);
const dropCache = () => { clients = null; try { sessionStorage.removeItem('sh.clients'); localStorage.removeItem(CKEY); } catch (e) { } };
let DUP = {};
function match(c, qNo, qName, qDoc) {
  if (qNo && !CD.matchNo(c, qNo)) return false;
  if (qName) { const n = norm(c.name); if (!qName.split(' ').every(w => n.includes(w))) return false; }
  if (qDoc) { const all = [...(c.licenses || []).map(l => l.no), c.service, c.superReq, ...Object.values(c.stages || {})].map(x => F.toEn(String(x || ''))); if (!all.some(x => x.includes(qDoc))) return false; }
  return true;
}
const isDup = c => CD.codesOf(c).some(k => (DUP[k] || []).length > 1);
const cRow = c => `<a class="li cl" href="#c/${c.no}"><span class="cno yc">${esc(CD.label(c))}</span><div class="main"><b>${esc(c.name)}${isDup(c) ? ' <em class="dupw" title="الرقم ده متكرر لأكتر من عميل في الشيت">⚠️ رقم مكرر</em>' : ''}${CD.codesOf(c).length > 1 ? ` <small class="alt">(${esc(CD.codesOf(c).filter(k => k !== CD.primary(c)).join('، '))})</small>` : ''}</b><span>${esc([c.type, c.district, (c.licenses || []).length ? 'رخصة ' + c.licenses.map(l => l.no).join('، ') : ''].filter(Boolean).join(' · '))}</span></div>${c.reportsCount ? `<span class="chip">${c.reportsCount} تقرير</span>` : ''}</a>`;

/* ---------- الصفحة الأولى ---------- */
async function vHome() {
  frame(`${back('portal.html', 'البوابة')}<div class="hello"><div><h1>الإشراف الميداني</h1><p>ابدأ تقرير جديد، أو ابحث عن العميل وشوف كل تقاريره.</p></div></div>
  <div class="big2"><a class="bigbtn red" href="#new"><span>➕</span><b>تقرير جديد</b><small>اختار العميل وابدأ على طول</small></a><a class="bigbtn" href="#search"><span>🔍</span><b>ابحث عن عميل</b><small>بالرقم أو الاسم أو الرخصة</small></a></div>
  <div class="row-acts"><a class="btn btn-ghost" href="#add">➕ عميل جديد</a><button class="btn btn-ghost" id="xl">⬇ تنزيل شيت الإكسل (2025 · 2026)</button>${isOwner || seeAll() ? '<label class="btn btn-ghost" id="xlIn">➕ إضافة عملاء (إكسل)<input type="file" accept=".xlsx" hidden></label>' : ''}${isOwner ? '<button class="btn btn-ghost" id="seed" hidden>⬆ تحميل عملاء الإكسل</button>' : ''}</div>
  <h3 class="sec-t">آخر التقارير</h3><div class="list" id="rl">${LOADING('جارٍ تحميل البيانات…')}</div>`);
  const xl = $('#xl'); if (xl) xl.onclick = exportExcel;
  const xi = $('#xlIn input'); if (xi) xi.onchange = () => { const f = xi.files[0]; xi.value = ''; if (f) importExcel(f); };
  SX.homeExtras($('main.shell'), toast);
  try {
    const cl = setDup(await loadClients());
    if (cl.length && await ensureCodes(cl)) { setDup(clients = await fetchClients()); }
    if (isOwner && !cl.length) { const b = $('#seed'); b.hidden = false; b.onclick = seedClients; toast('قاعدة العملاء فاضية — اضغط «تحميل عملاء الإكسل»'); }
  } catch (e) { toast(F.authMsg(e), 1); }
  try {
    // v16.7: أي حد معاه صلاحية الإشراف يشوف آخر تقارير الكل
    const s = await F.getDocs(F.query(F.collection(db, 'reports'), F.orderBy('at', 'desc'), F.limit(15))); const L = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0)).slice(0, 15);
    $('#rl').innerHTML = L.length ? L.map(repRow).join('') : '<p class="empty">لسه مفيش تقارير</p>';
  } catch (e) { $('#rl').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; }
}
const repRow = r => `<a class="li" href="report/?id=${encodeURIComponent(r.id)}"><span class="cno ir">${esc(r.irNo || '—')}</span><div class="main"><b>${esc(r.clientName || r.project || 'بدون اسم')}</b><span>${esc(r.type || '')} — ${esc(r.byName || '')} — ${fmt(r.at)}</span></div>${r.decision && DEC[r.decision] ? `<span class="chip ${DEC[r.decision][1]}">${DEC[r.decision][0]}</span>` : ''}</a>`;

/* ---------- البحث (٣ خانات مستقلة) ---------- */
async function vSearch(forNew) {
  frame(`${back('#')}<div class="hello"><div><h1>${forNew ? 'تقرير جديد — لأي عميل؟' : 'ابحث عن عميل'}</h1><p>اكتب في أي خانة — مش لازم تملا التلاتة.</p></div><a class="btn btn-red" href="#add">➕ عميل جديد</a></div>
  <div class="s3 card"><div class="fld"><label>١. رقم العميل (السنة/الرقم)</label><input id="qNo" inputmode="text" dir="ltr" placeholder="مثلاً 2026/55 أو 55" autocomplete="off"></div>
  <div class="fld"><label>٢. الاسم (أو جزء منه)</label><input id="qName" placeholder="مثلاً الصانع" autocomplete="off"></div>
  <div class="fld"><label>٣. رقم الرخصة أو الوثيقة</label><input id="qDoc" inputmode="numeric" dir="ltr" placeholder="رقم الرخصة / الخدمة / الطلب" autocomplete="off"></div></div>
  <p class="count" id="cnt"></p><div class="list" id="res">${LOADING()}</div>`);
  let cl; try { cl = setDup(await loadClients()); } catch (e) { $('#res').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const run = () => {
    const qNo = CD.parseNo(F.toEn($('#qNo').value)), qName = norm($('#qName').value), qDoc = F.toEn($('#qDoc').value).replace(/\s/g, '');
    const any = qNo || qName || qDoc; const L = any ? cl.filter(c => match(c, qNo, qName, qDoc)).sort((a, b) => CD.rankNo(a, qNo) - CD.rankNo(b, qNo) || CD.yearOf(b) - CD.yearOf(a) || (+String(CD.primary(a)).split('/')[1] || 1e9) - (+String(CD.primary(b)).split('/')[1] || 1e9) || a.no - b.no) : cl.slice(-30).reverse();
    const yc = y => cl.filter(c => CD.yearOf(c) === y).length;
    $('#cnt').textContent = any ? `${L.length} نتيجة${qNo && qNo.y ? ' في سنة ' + qNo.y : ''}` : `${cl.length} عميل (2025: ${yc(2025)} · 2026: ${yc(2026)}) — دول آخر المضافين`;
    $('#res').innerHTML = L.length ? L.slice(0, 80).map(c => forNew ? cRow(c).replace(`href="#c/${c.no}"`, `href="report/?client=${c.no}"`) : cRow(c)).join('') : `<p class="empty">مفيش عميل بالبيانات دي. <a href="#add" style="color:var(--red);font-weight:800">أضف عميل جديد</a></p>`;
  };
  ['qNo', 'qName', 'qDoc'].forEach(id => $('#' + id).oninput = run); run(); $('#qNo').focus();
}

/* ---------- صفحة العميل ---------- */
async function vClient(no) {
  frame(`${back('#search', 'رجوع للبحث')}${LOADING('جارٍ تحميل بيانات العميل…')}`);
  let c; try { const s = await F.getDoc(F.doc(db, 'clients', String(no))); if (!s.exists()) { frame(`${back('#search')}<p class="empty">العميل ده مش موجود.</p>`); return; } c = s.data(); } catch (e) { frame(`${back('#search')}<p class="empty">${esc(F.authMsg(e))}</p>`); return; }
  const phones = String(c.phones || '').split(/\s*\/\s*|\s+/).filter(x => x.replace(/\D/g, '').length >= 9);
  const st = Object.entries(c.stages || {});
  frame(`${back('#search', 'رجوع للبحث')}
  <div class="client-hero card"><span class="cno big yc">${esc(CD.label(c))}</span><div style="flex:1;min-width:0"><h1>${esc(c.name)}</h1><p>${esc([c.type, c.district].filter(Boolean).join(' · ') || '—')}</p></div><a class="btn btn-red lg" href="report/?client=${c.no}">➕ تقرير جديد <small>${esc(CD.repLabel(c, (c.reportsCount || 0) + 1))}</small></a></div>
  <div class="grid2"><div class="card"><h3>📋 البيانات</h3><dl class="kv">
    <dt>رقم العميل</dt><dd><b dir="ltr">${esc(CD.label(c))}</b>${CD.codesOf(c).length > 1 ? ` <small>(كمان: ${esc(CD.codesOf(c).filter(k => k !== CD.primary(c)).join('، '))})</small>` : ''} <small style="color:var(--mut)">· داخلي #${c.no}</small>${isOwner ? ' <button class="btn btn-ghost sm" id="edCode">✏️ تعديل الرقم</button>' : ''}${CD.codesOf(c).some(k => (DUP[k] || []).length > 1) ? '<br><em class="dupw">⚠️ الرقم ده متكرر لأكتر من عميل في الشيت</em>' : ''}</dd>${(c.licenses || []).map(l => `<dt>رقم الرخصة</dt><dd>${esc(l.no)}${l.date ? ` <small>(${esc(l.date)})</small>` : ''}${l.note ? ` <small>${esc(l.note)}</small>` : ''}</dd>`).join('')}
    ${c.service ? `<dt>رقم الخدمة</dt><dd>${esc(c.service)} ${c.serviceYear ? `<small>(${esc(c.serviceYear)})</small>` : ''}</dd>` : ''}${c.superYear ? `<dt>طلب الإشراف</dt><dd>${esc(c.superYear)}</dd>` : ''}${c.occupancy ? `<dt>شهادة الإشغال</dt><dd>${esc(c.occupancy)}</dd>` : ''}
    ${c.notes ? `<dt>ملاحظات</dt><dd>${esc(c.notes)}</dd>` : ''}<dt>المرجع في الإكسل</dt><dd>${(c.refs || []).length ? esc([...new Set((c.refs || []).map(r => { const m = /^(\d{4})(?:-[A-Z])?#(\d*)$/.exec(r); return m ? `شيت ${m[1]} · مشروع ${m[2] || '—'}` : r; }))].join('، ')) : 'اتضاف من الإشراف'}</dd>
    ${c.createdAt ? `<dt>اتضاف</dt><dd>${fmt(c.createdAt)} ${c.createdByName ? '— ' + esc(c.createdByName) : ''}</dd>` : ''}</dl>
    ${phones.length ? `<div class="ph">${phones.map(p => `<a class="btn btn-ghost sm" href="tel:${esc(p)}" dir="ltr">📞 ${esc(p)}</a><a class="btn btn-ok sm" target="_blank" rel="noopener" href="${waL(p)}">واتساب</a>`).join('')}</div>` : ''}</div>
  <div class="card"><h3 style="display:flex;justify-content:space-between;align-items:center;gap:8px">🏗 مراحل التنفيذ (رقم الطلب — تاريخ الرفع) <button type="button" class="btn btn-ghost sm" id="stEd">✏️ تعديل المراحل</button></h3><p class="hint st-lg">${Object.entries(SXT.STATUS).map(([k, v]) => `<span class="sc sc-${k}">${v[0]} ${v[1]}</span>`).join('')} <small>— اضغط على الدايرة جنب المرحلة تغيّر حالتها، وبتطلع بنفس اللون في الإكسل</small></p>
    <table class="stg">${SXL.STAGE_COLS.flatMap(([, k]) => { const L = (c.licenses || []).length ? c.licenses : [{ no: '' }]; return L.map((l, i) => i === 0 ? k : `${k} (رخصة ${l.no})`); }).filter(k => (c.stages || {})[k] || (c.stageColors || {})[k] || !k.includes('(رخصة')).map(k => { const v = (c.stages || {})[k] || '', sc = (c.stageColors || {})[k] || ''; return `<tr class="${v ? '' : 'nov'}" data-row="${esc(k)}"><td>${esc(k)}</td><td dir="ltr" style="text-align:right" class="stv">${esc(v) || '—'}</td><td><button type="button" class="scb sc-${sc || 'n'}" data-k="${esc(k)}" title="${sc ? SXT.STATUS[sc][1] : 'من غير حالة'}">${sc ? SXT.STATUS[sc][0] : '⚪'}</button></td></tr>`; }).join('')}
    ${st.filter(([k]) => !SXL.STAGE_COLS.some(([, b]) => k === b || k.startsWith(b + ' (رخصة'))).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td><td></td></tr>`).join('')}</table></div></div>
  <h3 class="sec-t">التقارير <span class="chip" id="rc">…</span></h3><div class="list" id="rl">${LOADING('جارٍ تحميل البيانات…')}</div>`);
  try {
    // v16.7: كل تقارير العميل لأي حد معاه صلاحية الإشراف (التعديل للمالك بس)
    const s = await F.getDocs(F.query(F.collection(db, 'reports'), F.where('clientNo', '==', c.no))); const L = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.seq || 0) - (a.seq || 0) || ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0));
    $('#rc').textContent = L.length; $('#rl').innerHTML = L.length ? L.map(repRow).join('') : '<p class="empty">مفيش تقارير للعميل ده لسه — اضغط «تقرير جديد» فوق.</p>';
  } catch (e) { $('#rl').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; }
  // v16.8: إدخال رقم الطلب وتاريخ الرفع يدوي — بيتسجل في الشيت لما تنزّله
  const PAIR = new Set(SXL.STAGE_COLS.filter(x => x[2] === 2).map(x => x[1]));
  const baseKey = k => k.replace(/ \(رخصة [^)]*\)$/, '');
  $('#stEd').onclick = async () => {
    const tb = $('table.stg'); const on = !tb.classList.contains('edit');
    if (on) { tb.classList.add('edit'); $('#stEd').textContent = '💾 حفظ المراحل';
      $$('tr[data-row]', tb).forEach(tr => { const k = tr.dataset.row, v = (c.stages || {})[k] || '', [a, b] = SXL.splitPair(v), td = tr.querySelector('.stv');
        td.innerHTML = `<input class="in stn" inputmode="numeric" dir="ltr" placeholder="رقم الطلب" value="${esc(PAIR.has(baseKey(k)) ? a : v)}">${PAIR.has(baseKey(k)) ? `<input class="in std" type="date" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(b) ? b : '')}" title="تاريخ الرفع">` : ''}`; });
      const f = $('tr[data-row] .stn', tb); if (f) f.focus(); return; }
    const st = { ...(c.stages || {}) };
    $$('tr[data-row]', tb).forEach(tr => { const k = tr.dataset.row, n = F.toEn(tr.querySelector('.stn').value).trim(), d = tr.querySelector('.std') ? tr.querySelector('.std').value : '';
      const v = PAIR.has(baseKey(k)) ? [n, d].filter(Boolean).join(' — ') : n; if (v) st[k] = v; else delete st[k]; });
    $('#stEd').disabled = true;
    try { await F.updateDoc(F.doc(db, 'clients', String(c.no)), { stages: st, stagesBy: isOwner ? 'المالك' : (emp && emp.name) || '', stagesAt: F.serverTimestamp() }); dropCache(); toast('اتحفظت المراحل ✓ — هتطلع في الإكسل لما تنزّله'); vClient(c.no); }
    catch (e) { toast(F.authMsg(e), 1); $('#stEd').disabled = false; }
  };
  $$('.scb').forEach(b => b.onclick = async () => { const k = b.dataset.k, order = ['', 'y', 'b', 'r', 'o'], cur = (c.stageColors || {})[k] || '', nx = order[(order.indexOf(cur) + 1) % order.length];
    const sc = { ...(c.stageColors || {}) }; if (nx) sc[k] = nx; else delete sc[k]; b.disabled = true;
    try { await F.updateDoc(F.doc(db, 'clients', String(c.no)), { stageColors: sc }); c.stageColors = sc; b.className = 'scb sc-' + (nx || 'n'); b.textContent = nx ? SXT.STATUS[nx][0] : '⚪'; b.title = nx ? SXT.STATUS[nx][1] : 'من غير حالة'; dropCache(); toast(nx ? SXT.STATUS[nx][1] : 'اتشالت الحالة'); } catch (e) { toast(F.authMsg(e), 1); } b.disabled = false; });
  const ec = $('#edCode'); if (ec) ec.onclick = async () => {
    const v = prompt('الرقم الجديد (السنة/الرقم) — مثلاً 2026/55', CD.primary(c) || `${CD.nowYear()}/`); if (v == null) return; const q = CD.parseNo(v);
    if (!q || !q.y || q.n == null) return toast('اكتبه كده: 2026/55', 1); const k = `${q.y}/${q.n}`;
    try { const L = await loadClients(true); const o = L.find(x => x.no !== c.no && CD.codesOf(x).includes(k)); if (o && !confirm(`الرقم ${k} مستخدم لـ «${o.name}». تكمّل برضه؟`)) return;
      const codes = [...CD.codesOf(c).filter(x => x !== CD.primary(c)), k]; await F.updateDoc(F.doc(db, 'clients', String(c.no)), { codes, year: q.y }); dropCache(); toast('اتغيّر الرقم ✓'); vClient(c.no); } catch (e) { toast(F.authMsg(e), 1); } };
  SX.clientExtras($('main.shell'), c, { me, isOwner, emp, toast });
}

/* ---------- عميل جديد (رقم مسلسل) ---------- */
function vAdd() {
  frame(`${back('#search')}<div class="hello"><div><h1>➕ عميل جديد</h1><p>بياخد رقم السنة الحالية بعد آخر عميل فيها (زي <b dir="ltr" id="nxt">…</b>).</p></div></div>
  <form class="card form" id="af" style="display:grid;gap:14px;max-width:720px">
    <div class="fld"><label>اسم العميل / المشروع *</label><input id="aName" maxlength="120" required></div>
    <div class="row2"><div class="fld"><label>رقم الجوال</label><input id="aPhone" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"></div><div class="fld"><label>الحي</label><input id="aDist"></div></div>
    <div class="row2"><div class="fld"><label>نوع المشروع</label><select id="aType"><option>فيلا سكنية</option><option>دوبلكس</option><option>فلل متلاصقة</option><option>عمارة سكنية</option><option>مجمع تجاري سكني</option><option>مبنى تجاري</option><option>استراحة</option><option>أخرى</option></select></div><div class="fld"><label>رقم الرخصة</label><input id="aLic" inputmode="numeric" dir="ltr"></div></div>
    <div class="fld"><label>ملاحظات</label><textarea id="aNotes" rows="3"></textarea></div>
    <button class="btn btn-red" id="aGo">حفظ العميل</button><p class="err" id="aErr"></p></form>`);
  loadClients().then(L => { const y = CD.nowYear(); $('#nxt').textContent = `${y}/${CD.maxInYear(L, y) + 1}`; }).catch(() => { });
  $('#af').onsubmit = async e => {
    e.preventDefault(); const name = $('#aName').value.trim(); if (name.length < 2) return $('#aErr').textContent = 'اكتب اسم العميل';
    const ph = F.toEn($('#aPhone').value).replace(/\D/g, ''), lic = F.toEn($('#aLic').value).replace(/\s/g, '');
    try { const cl = await loadClients(true); const dup = cl.find(c => (lic && (c.licenses || []).some(l => l.no === lic)) || norm(c.name) === norm(name)); if (dup && !confirm(`في عميل مسجّل بنفس ${lic && (dup.licenses || []).some(l => l.no === lic) ? 'رقم الرخصة' : 'الاسم'}: رقم ${CD.label(dup)} — ${dup.name}\nتضيف عميل جديد برضه؟`)) { location.hash = '#c/' + dup.no; return; } } catch (x) { }
    $('#aGo').disabled = true; $('#aGo').textContent = 'جارٍ الحفظ…';
    try {
      let L0 = []; try { L0 = await loadClients(true); } catch (x) { }
      const Y = CD.nowYear();
      const [no, code] = await F.runTransaction(db, async tx => {
        const mref = F.doc(db, 'meta', 'counters'); const m = await tx.get(mref); const md = m.exists() ? m.data() : {}; const n = (md.clientNo || 0) + 1;
        const yn = Math.max(md['y' + Y] || 0, CD.maxInYear(L0, Y)) + 1, code = `${Y}/${yn}`;
        const c = { no: n, codes: [code], year: Y, name, type: $('#aType').value, district: $('#aDist').value.trim(), licenses: lic ? [{ no: lic, date: '' }] : [], service: '', serviceYear: '', phones: ph, notes: $('#aNotes').value.trim(), occupancy: '', stages: {}, refs: [], reportsCount: 0, createdAt: F.serverTimestamp(), createdBy: me.uid, createdByName: isOwner ? 'المالك' : (emp && emp.name) || '' };
        c.search = [n, code, norm(name), lic].join(' ');
        tx.set(mref, { clientNo: n, ['y' + Y]: yn }, { merge: true }); tx.set(F.doc(db, 'clients', String(n)), c); return [n, code];
      });
      dropCache(); toast('اتضاف العميل رقم ' + code + ' ✓'); location.hash = '#c/' + no;
    } catch (x) { $('#aErr').textContent = F.authMsg(x); $('#aGo').disabled = false; $('#aGo').textContent = 'حفظ العميل'; }
  };
}

/* ---------- تحميل عملاء الإكسل (مرة واحدة — المالك) ---------- */
async function seedClients() {
  const b = $('#seed'); b.disabled = true; b.textContent = 'جارٍ التحميل…';
  try {
    const j = await (await fetch('assets/data/clients-seed.json', { cache: 'no-store' })).json(); const L = j.clients;
    for (let i = 0; i < L.length; i += 400) {
      const wb = F.writeBatch(db); L.slice(i, i + 400).forEach(c => wb.set(F.doc(db, 'clients', String(c.no)), { ...c, reportsCount: 0, imported: j.generated }));
      if (i + 400 >= L.length) wb.set(F.doc(db, 'meta', 'counters'), { clientNo: Math.max(...L.map(c => c.no)) }, { merge: true });
      await wb.commit(); b.textContent = `جارٍ التحميل… ${Math.min(L.length, i + 400)}/${L.length}`;
    }
    dropCache(); toast(`اتحمّل ${L.length} عميل ✓`); vHome();
  } catch (e) { toast(F.authMsg(e), 1); b.disabled = false; b.textContent = '⬆ تحميل عملاء الإكسل'; }
}

/* ---------- v16.7: شيت الإكسل بنفس شكل شيت الشركة (ورقة لكل سنة) ---------- */
async function exportExcel() {
  const b = $('#xl'); b.disabled = true; const t0 = b.textContent; b.textContent = 'جارٍ التجهيز…';
  try { const cl = await loadClients(true); const r = await SXL.exportSheet(cl, null, { F, db, toast }); toast(r && r.template ? 'اتنزّل شيتك محدّث بنفس التنسيق ✓' : 'اتنزّل الشيت ✓ (لسه مفيش نسخة من شيتك — اعمل استيراد مرة)'); } catch (e) { console.error(e); toast(F.authMsg(e), 1); }
  b.disabled = false; b.textContent = t0;
}
async function importExcel(file) {
  const L = await loadClients(true);
  SXL.importSheet(file, L, { F, db, toast, me, byName: isOwner ? 'المالك' : (emp && emp.name) || '', done: () => { dropCache(); vHome(); } });
}

/* ---------- router ---------- */
function route() {
  if (!me) return; const h = location.hash.slice(1);
  if (h === 'search') return vSearch(false);
  if (h === 'new') return vSearch(true);
  if (h === 'add') return vAdd();
  if (h.startsWith('c/')) return vClient(+h.slice(2));
  vHome();
}
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
F.onAuthStateChanged(auth, async u => {
  unsubs.forEach(x => x()); unsubs = [];
  if (!u) { location.replace('portal.html'); return; }
  me = u; isOwner = await F.ownerOf(u.uid);
  if (isOwner) { try { localStorage.setItem('sh.staff', '1'); } catch (e) { } }
  if (!isOwner) { try { const s = await F.getDoc(F.doc(db, 'employees', u.uid)); emp = s.exists() ? s.data() : null; } catch (e) { emp = null; } if (emp) { try { localStorage.setItem('sh.staff', '1'); } catch (e) { } } }
  if (!can('report') && !can('reports')) { frame(`${back('portal.html', 'البوابة')}<div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p style="color:var(--mut);margin-top:8px">الإشراف محتاج صلاحية من المالك.</p></div>`); return; }
  route();
});
