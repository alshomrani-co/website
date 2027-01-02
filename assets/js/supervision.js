import './click.js?v=20.95';
// الإشراف: البحث عن العملاء (من الإكسل)، صفحة العميل، تقارير مرقّمة، عميل جديد، تصدير Excel
import * as F from './fb.js?v=20.95';
import * as VA from './viewas.js?v=20.95';
import { xlsx } from './xlsx-lite.js?v=20.95';
const { auth, db } = F;
import * as SX from './sup-x.js?v=20.95';
import * as CD from './sup-codes.js?v=20.95';
import * as SXL from './sup-xl.js?v=20.95';
import * as SHT from './sup-sheet.js?v=20.95';
import * as BK from './sup-book.js?v=20.95';
import * as DPK from './datepick.js?v=20.95';
import * as GT from './greet.js?v=20.95';
import * as SXE from './sup-xled.js?v=20.95';
import * as TK from './sup-task.js?v=20.95';
import * as DP from './sup-dup.js?v=20.95';
import * as BS from './sup-stage.js?v=20.95';
import * as DECO from './deco.js?v=20.95';
import * as GR from './sup-grid.js?v=20.95';
import * as MP from './sup-map.js?v=20.95';
import * as LP from './locpick.js?v=20.95';
import * as PN from './pnotes.js?v=20.95';
import * as RST from './sup-reset.js?v=20.95';
import * as CK from './ckeys.js?v=20.95';
import * as SM from './selmode.js?v=20.95';
import * as DEL from './sup-del.js?v=20.95';
import './uizoom.js?v=20.95';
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
const canSup = () => can('report') || can('reports');
const isMgr = () => isOwner || !!(emp && emp.active !== false && emp.mgr); // v18.2: المدير = المالك أو مدير القسم
const byNm = () => isOwner ? 'المالك' : (emp && emp.name) || '';
const tctx = (x = {}) => ({ F, db, toast, me, emp, isOwner, byName: byNm(), canSup: canSup(), loadClients, dropCache, delClients: C => DEL.delClients(tctx(), C), delDocs: (col, ids, what) => DEL.delDocs(tctx(), col, ids, what), SM, ...x });
const ccls = c => { const k = SXL.clientColor(c); return k ? ' cc-' + k : ''; };

// v19.2: أول اسم + صورة صاحب الحساب (لو ليه صورة) بدل الحرف
const AVN = (nm, e, noName) => { const n = String(nm || '').trim().split(/\s+/)[0] || 'حسابي'; let ph = (e && (e.photoSm || e.photo)) || ''; try { ph = ph || (F.auth.currentUser && F.auth.currentUser.photoURL) || ''; } catch (x) { } ph = /^(https:|data:image\/)/.test(ph) ? ph : ''; return `<span class="av av-n${noName ? ' av-p' : ''}" title="${esc(String(nm || ''))}">${ph ? `<img src="${esc(ph)}" alt="">` : '<i>👤</i>'}${noName ? '' : `<b>${esc(n)}</b>`}</span>`; };

const top = () => `<header class="top"><div class="top-in"><a class="brand" href="portal.html"><img src="assets/img/mark.png" data-brand="logo" alt="">${SEC() === 'struct' ? 'قسم الإتمام' : SEC() === 'arch' ? 'قسم المعماري' : 'الإشراف'}</a><div class="who"><span id="bellS"></span>${AVN(isOwner ? 'المالك' : (emp && emp.name), emp)}<button class="btn btn-ghost sm" id="lo">خروج</button></div></div></header>`;
// v19.3: الإنشائي معزول عن الإشراف — بنفتكر القسم اللي دخلت منه علشان «رجوع» والعنوان
const SEC = () => { try { return sessionStorage.getItem('sh.sec') || 'sup'; } catch (e) { return 'sup'; } };
const setSec = v => { try { sessionStorage.setItem('sh.sec', v); } catch (e) { } };
const secBack = (def = '#') => SEC() === 'struct' ? back('#struct', 'قسم الإتمام') : SEC() === 'arch' ? back('arch.html', 'قسم المعماري') : back(def); // v19.12
const back = (href, label = 'رجوع') => `<a class="glass-back" href="${href}" data-back>→ ${label}</a>`;
function frame(html) { root.innerHTML = top() + `<main class="shell sup">${html}</main>`; $('#lo').onclick = () => F.signOut(auth); TK.mountBell($('#bellS'), tctx()); PN.mountNotes($('#bellS'), tctx()); }

/* ---------- العملاء ---------- */
// العملاء بيتحفظوا على الجهاز: الصفحة بتفتح فوراً بالنسخة المحفوظة، وفي الخلفية بتتحدّث
const CKEY = 'sh.clients2';
async function fetchClients() {
  const s = await TK.LQ(F, 'clients:all', F.collection(db, 'clients')); // v20.94: مستمع حي بدل إعادة تحميل كل العملاء
  const list = s.docs.map(d => d.data()).sort((a, b) => a.no - b.no);
  try { localStorage.setItem(CKEY, JSON.stringify({ t: Date.now(), list })); } catch (e) { }
  if (isOwner || canSup()) CK.syncKeys(F, db, list).then(n => { if (n) console.info('ckeys', n); }); // v19.50: مفاتيح الربط الأوتوماتيك للعملاء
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
const cRow = c => `<a class="li cl" data-sid="${c.no}" href="#c/${c.no}"><span class="cno yc${ccls(c)}" ${SXL.clientColor(c) ? `title="${esc(SXL.COLOR_L[SXL.clientColor(c)])}"` : ''}>${esc(CD.label(c))}</span><div class="main"><b>${esc(c.name)}${isDup(c) ? ` <em class="dupw" data-dup="${c.no}" role="button" title="دوس تشوف مين عليه نفس الرقم">⚠️ رقم مكرر</em>` : ''}${CD.codesOf(c).length > 1 ? ` <small class="alt">(${esc(CD.codesOf(c).filter(k => k !== CD.primary(c)).join('، '))})</small>` : ''}</b><span>${esc([c.type, c.district, (c.licenses || []).length ? 'رخصة ' + c.licenses.map(l => l.no).join('، ') : ''].filter(Boolean).join(' · '))}</span></div>${c.reportsCount ? `<span class="chip">${c.reportsCount} تقرير</span>` : ''}</a>`;

/* ---------- v18: أرقام «الجديد» فوق زراير الإشراف — بتختفي أول ما تفتح الزرار ---------- */
const tms = v => v && v.toMillis ? v.toMillis() : v && v.seconds ? v.seconds * 1000 : +v || 0;
const seenK = k => 'sh.seen.' + (me ? me.uid : '') + '.' + k;
const seenAt = k => { try { const v = +localStorage.getItem(seenK(k)); if (v) return v; const d = Date.now() - 3 * 864e5; localStorage.setItem(seenK(k), d); return d; } catch (e) { return Date.now(); } };
const markSeen = k => { try { sessionStorage.setItem('sh.prevSeen.' + k, String(seenAt(k))); localStorage.setItem(seenK(k), String(Date.now())); } catch (e) { } };
async function homeBadges() {
  const put = (k, n) => { const b = document.querySelector(`[data-nb="${k}"]`); if (!b) return; let i = b.querySelector('.nbadge'); b.classList.toggle('nb-on', n > 0); if (!n) { if (i) i.remove(); return; } if (!i) { i = document.createElement('span'); i.className = 'nbadge'; b.appendChild(i); } i.textContent = n > 99 ? '99+' : n; };
  try { const s = await TK.LQ(F, 'bk:new', F.query(F.collection(db, 'bookings'), F.where('status', '==', 'new'))); put('bk', s.docs.filter(d => tms(d.data().at) > seenAt('bk')).length); } catch (e) { }
  try { const L = await loadClients(); put('add', L.filter(c => tms(c.createdAt) > seenAt('add') && c.createdByName && !String(c.createdByName).startsWith(byNm())).length); } catch (e) { }
  try { const s = await TK.LQ(F, 'tasks:800', F.query(F.collection(db, 'tasks'), F.limit(800))); const T = s.docs.map(d => d.data()).filter(t => !t.archived && t.updBy && t.updBy !== byNm());
    put('fl', T.filter(t => tms(t.upd) > seenAt('fl')).length);
    const sm = seenAt('my'); put('my', s.docs.map(d => d.data()).filter(t => !t.archived && t.to === me.uid && t.toDept !== 'الإنشائي' && ((!TK.isDone(t.status) && tms(t.upd || t.at) > sm && t.updBy !== byNm()) || +t.seenAt > sm)).length); put('bs', T.filter(t => tms(t.upd) > seenAt('bs')).length); } catch (e) { }
}
setInterval(() => { if (document.querySelector('[data-nb]')) homeBadges(); }, 90e3);

/* ---------- الصفحة الأولى ---------- */
async function vHome() {
  frame(`${back('portal.html', 'البوابة')}<div class="hello"><div><h1>الإشراف الميداني</h1><p>ابدأ تقرير جديد، أو ابحث عن العميل وشوف كل تقاريره.</p></div></div>
  <div class="big2"><a class="bigbtn red" href="#new"><span>➕</span><b>تقرير جديد</b><small>اختار العميل وابدأ على طول</small></a><a class="bigbtn" href="#search"><span>🔍</span><b>ابحث عن عميل</b><small>بالرقم أو الاسم أو الرخصة</small></a></div>
  ${isMgr() ? '' : '<a class="btn btn-red my-big nb-h" href="#my" data-nb="my">📋 مهامي</a>'}<div class="row-acts"><a class="btn btn-red nb-h" href="#bookings" data-nb="bk">📅 حجوزات الإشراف <span class="chip" id="bkN" hidden></span></a><a class="btn btn-ghost" href="#add">➕ عميل جديد</a><a class="btn btn-ghost nb-h" href="#sheet" data-nb="add">➕ إضافة عملاء (إكسل)</a>${isMgr() ? '<a class="btn btn-red nb-h" href="#follow" data-nb="fl">📋 متابعة الطلبات</a><a class="btn btn-ghost nb-h" href="#my" data-nb="my">📋 مهامي</a><a class="btn btn-ghost nb-h" href="#bystage" data-nb="bs">📊 حسب المرحلة</a>' : ''}<button class="btn btn-ghost" id="xl">⬇ تنزيل شيت الإكسل (2025 · 2026)</button><a class="btn btn-blue" href="#map">🗺️ خريطة المواقع</a>${isOwner ? '<button class="btn btn-ghost rs-open" id="rsOpen">🔄 ريستارت الإشراف</button>' : ''}</div>
  <section id="repSec"><h3 class="sec-t">التقارير</h3><div class="rp-f"><div class="rp-b" id="rpF">${[['today', 'النهارده'], ['yest', 'امبارح'], ['7', 'آخر ٧ أيام'], ['30', 'آخر ٣٠ يوم'], ['all', 'الكل'], ['rg', '📅 من … لـ …']].map(([k, l]) => `<button type="button" data-k="${k}" class="${k === 'today' ? 'on' : ''}">${l}${k === 'rg' ? '' : ` <i data-n="${k}">0</i>`}</button>`).join('')}</div>
    <div class="st-rg" id="rpRg" hidden><label>من <input type="date" id="rpA"></label><label>لـ <input type="date" id="rpB"></label><button class="btn btn-red sm" id="rpGo">عرض</button></div></div>
  <div class="list" id="rl">${LOADING('جارٍ تحميل البيانات…')}</div><button class="btn btn-ghost" id="rpMore" hidden style="margin:10px auto;display:block">عرض المزيد</button></section>`);
  const xl = $('#xl'); if (xl) xl.onclick = exportExcel;
  const rso = $('#rsOpen'); if (rso) rso.onclick = () => RST.restartModal(tctx({ done: () => { dropCache(); clients = null; vHome(); } }));
  SX.homeExtras($('main.shell'), toast, tctx()); $('main.shell').appendChild($('#repSec')); // v17.2: التقارير تحت
  BK.convertNew(tctx()).then(() => BK.newCount(F, db)).then(n => { const b = $('#bkN'); if (b && n) { b.hidden = false; b.textContent = n + ' جديد'; } });
  homeBadges();
  try {
    const cl = setDup(await loadClients());
    if (cl.length && await ensureCodes(cl)) { setDup(clients = await fetchClients()); }
    if (isOwner && !cl.length) { let rs = false; try { const m = await F.getDoc(F.doc(db, 'meta', 'relink')); rs = m.exists() && (m.data().list || []).length > 0; } catch (e) { }
      if (rs) toast('اتعمل ريستارت — ارفع شيت الإكسل الجديد من «➕ إضافة عملاء (إكسل)» والتقارير هترجع لعملائها'); // v19.20
      else toast('قاعدة العملاء فاضية — ارفع شيت الإكسل من «➕ إضافة عملاء (إكسل)»'); } // v20.80: ملف العملاء العام اتشال من الموقع (أمان)
  } catch (e) { toast(F.authMsg(e), 1); }
  // v17.2: فلتر التقارير بالتاريخ (النهارده · امبارح · ٧ · ٣٠ · الكل · من…لـ)
  let RL = []; try { const s = await F.getDocs(F.query(F.collection(db, 'reports'), F.orderBy('at', 'desc'), F.limit(400))); RL = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0)); }
  catch (e) { $('#rl').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const dk = t => new Date((t && t.seconds ? t.seconds * 1000 : +t || 0) + 3 * 36e5).toISOString().slice(0, 10), T = dk(Date.now()), Yd = dk(Date.now() - 864e5), ago = n => dk(Date.now() - (n - 1) * 864e5);
  const test = { today: r => dk(r.at) === T, yest: r => dk(r.at) === Yd, 7: r => dk(r.at) >= ago(7), 30: r => dk(r.at) >= ago(30), all: () => true };
  const CNT = {}; Object.keys(test).forEach(k => { const n = CNT[k] = RL.filter(test[k]).length, i = $(`#rpF i[data-n="${k}"]`); if (i) { i.textContent = k === 'all' && RL.length >= 400 ? '400+' : n; i.classList.toggle('has', n > 0); } });
  const LBL = { today: 'النهارده', yest: 'امبارح', 7: 'آخر ٧ أيام', 30: 'آخر ٣٠ يوم', all: 'الكل' };
  let cur = 'today', show = 20, rg = null;
  const paint = () => { const f = cur === 'rg' && rg ? (r => dk(r.at) >= rg[0] && dk(r.at) <= rg[1]) : test[cur] || test.all; const R = RL.filter(f);
    const nx = ['yest', '7', '30', 'all'].find(k => k !== cur && CNT[k] > 0 && (cur === 'today' || ['30', 'all'].includes(k)));
    $('#rl').innerHTML = R.length ? R.slice(0, show).map(repRow).join('') : `<p class="empty">${cur === 'today' ? 'مفيش تقارير النهارده' : 'مفيش تقارير في الفترة دي'}${nx ? ` — <button type="button" class="lnk" data-go="${nx}">فيه ${CNT[nx]} ${LBL[nx]} ←</button>` : ''}</p>`; $('#rpMore').hidden = R.length <= show;
    const g = $('#rl [data-go]'); if (g) g.onclick = () => $(`#rpF [data-k="${g.dataset.go}"]`).click(); };
  $('#rpF').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; $$('#rpF button').forEach(x => x.classList.toggle('on', x === b)); $('#rpRg').hidden = b.dataset.k !== 'rg'; if (b.dataset.k === 'rg') { if (!$('#rpA').value) { $('#rpA').value = ago(30); $('#rpB').value = T; } return; } cur = b.dataset.k; show = 20; paint(); };
  $('#rpGo').onclick = () => { const a = $('#rpA').value, b = $('#rpB').value || a; if (!a) return toast('اختار التاريخ', 1); rg = a <= b ? [a, b] : [b, a]; cur = 'rg'; show = 20; paint(); };
  $('#rpMore').onclick = () => { show += 20; paint(); };
  paint();
  // v19.21: «☑️ تحديد» + حذف (المالك)
  if (isOwner) SM.attach({ list: $('#rl'), btnHost: $('#repSec .sec-t'), noun: 'تقرير متعلّم', actions: [{ l: '🗑 حذف', cls: 'd', run: async ids => { const ok = await DEL.delReports(tctx(), RL.filter(r => ids.includes(r.id))); if (ok) { RL = RL.filter(r => !ids.includes(r.id)); paint(); } return ok; } }] });
}
const relDay = t => { const ms = t && t.seconds ? t.seconds * 1000 : +t || 0; if (!ms) return ''; const d = new Date(ms + 3 * 36e5).toISOString().slice(0, 10), td = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), yd = new Date(Date.now() - 864e5 + 3 * 36e5).toISOString().slice(0, 10), tm = new Date(ms).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
  return d === td ? 'النهارده ' + tm : d === yd ? 'امبارح ' + tm : new Date(ms).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long', year: d.slice(0, 4) === td.slice(0, 4) ? undefined : 'numeric' }) + ' ' + tm; };
const repRow = r => `<a class="li" data-sid="${esc(r.id)}" href="report/?id=${encodeURIComponent(r.id)}"><span class="cno ir">${esc(r.irNo || '—')}</span><div class="main"><b>${esc(r.clientName || r.project || 'بدون اسم')}</b><span>${esc(r.type || '')} — ${esc(r.byName || '')} — ${relDay(r.at)}</span></div>${r.decision && DEC[r.decision] ? `${r.decision === 'conditional' || r.decision === 'rejected' ? '<span class="act-now">⚠️ مطلوب تعديل الملاحظات</span>' : ''}<span class="chip ${DEC[r.decision][1]}">${DEC[r.decision][0]}</span>` : ''}</a>`;

/* ---------- البحث (٣ خانات مستقلة) ---------- */
async function vSearch(forNew) {
  const inS = SEC() !== 'sup' && !forNew; frame(`${inS ? secBack() : back('#')}<div class="hello"><div><h1>${forNew ? 'تقرير جديد — لأي عميل؟' : 'ابحث عن عميل'}${inS ? ' <small class="fl-dp">🏛️ قسم الإتمام</small>' : ''}</h1><p>اكتب في أي خانة — مش لازم تملا الأربعة.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${(isOwner || seeAll()) && Object.values(DUP).some(v => v.length > 1) ? '<button class="btn btn-ghost" id="dpAll">🔧 تصليح الأرقام المكررة</button>' : ''}<a class="btn btn-red" href="#add">➕ عميل جديد</a></div></div>
  <div class="s3 card"><div class="fld"><label>١. رقم العميل (السنة/الرقم)</label><input id="qNo" inputmode="text" dir="ltr" placeholder="مثلاً 2026/55 أو 55" autocomplete="off"></div>
  <div class="fld"><label>٢. الاسم (أو جزء منه)</label><input id="qName" placeholder="مثلاً الصانع" autocomplete="off"></div>
  <div class="fld"><label>٣. رقم الرخصة أو الوثيقة</label><input id="qDoc" inputmode="numeric" dir="ltr" placeholder="رقم الرخصة / الوثيقة" autocomplete="off"></div>
  <div class="fld"><label>٤. رقم الطلب أو رقم الخدمة</label><input id="qReq" dir="ltr" placeholder="مثلاً 5630" autocomplete="off"></div></div>
  <div id="reqRes"></div>
  <p class="count" id="cnt"></p><div class="list" id="res">${LOADING()}</div>`);
  let cl; try { cl = setDup(await loadClients()); } catch (e) { $('#res').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  if ((isOwner || seeAll()) && !$('#dpAll') && Object.values(DUP).some(v => v.length > 1)) { const b = $('.hello a.btn-red'); if (b) b.insertAdjacentHTML('beforebegin', '<button class="btn btn-ghost" id="dpAll">🔧 تصليح الأرقام المكررة</button>'); }
  // v19.43: البحث برقم الطلب في أوامر الشغل (المالك والمدير: كل الطلبات · الموظف: اللي معاه)
  let TKS = null, RQ = null; const loadT = async () => { if (TKS) return TKS; const all = isOwner || seeAll() || TK.isBoss(tctx());
    const s = await F.getDocs(all ? F.query(F.collection(db, 'tasks'), F.limit(1500)) : F.query(F.collection(db, 'tasks'), F.where('to', '==', me.uid), F.limit(400))); TKS = s.docs.map(d => ({ id: d.id, ...d.data() })); return TKS; };
  const tRow = t => { const st = TK.stLabel(t) || ['🆕', 'جديد']; return `<a class="li rq-li" href="#t/${esc(t.id)}"><span class="cno ir">${esc(t.reqNo || '—')}</span><div class="main"><b>${esc(t.stage || 'طلب')} — ${esc(t.clientName || '')}</b><span>${esc([t.code, t.toName ? 'مع ' + t.toName : ''].filter(Boolean).join(' · '))}</span></div><span class="tsk st-${esc(TK.nst(t.status))}">${st[0]} ${esc(st[1])}</span>${t.clientNo ? `<button type="button" class="btn btn-ghost sm" data-cno="${esc(t.clientNo)}">👤 الملف</button>` : ''}</a>`; };
  const rqKey = v => F.toEn(String(v || '')).replace(/[\s\-_/]/g, '').toLowerCase(); // v19.44: رقم الطلب أو رقم الخدمة
  const runReq = async () => { const q = rqKey($('#qReq').value), box = $('#reqRes'); if (!q) { RQ = null; box.innerHTML = ''; return run(); }
    box.innerHTML = `<p class="count">⏳ بدوّر في أوامر الشغل…</p>`; let T; try { T = await loadT(); } catch (e) { box.innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
    if (rqKey($('#qReq').value) !== q) return; const M = T.filter(t => rqKey(t.reqNo).includes(q) || rqKey(t.svcNo).includes(q)).sort((a, b) => (tms(b.upd) || tms(b.at)) - (tms(a.upd) || tms(a.at)));
    RQ = new Set(M.map(t => String(t.clientNo || '')).filter(Boolean));
    box.innerHTML = `<section class="rq-box"><h3 class="sec-t">📋 أوامر شغل بالرقم ده <small>${M.length}</small></h3><div class="list">${M.length ? M.slice(0, 40).map(tRow).join('') : '<p class="empty">مفيش أمر شغل بالرقم ده</p>'}</div></section>`; run(); };
  let rqT = 0; $('#qReq').oninput = () => { clearTimeout(rqT); rqT = setTimeout(runReq, 250); };
  $('#reqRes').onclick = e => { const b = e.target.closest('[data-cno]'); if (!b) return; e.preventDefault(); e.stopPropagation(); location.hash = '#c/' + b.dataset.cno; };
  const run = () => {
    const qNo = CD.parseNo(F.toEn($('#qNo').value)), qName = norm($('#qName').value), qDoc = F.toEn($('#qDoc').value).replace(/\s/g, '');
    const any = qNo || qName || qDoc || RQ; const L = any ? cl.filter(c => (!RQ || RQ.has(String(c.no))) && match(c, qNo, qName, qDoc)).sort((a, b) => CD.rankNo(a, qNo) - CD.rankNo(b, qNo) || CD.yearOf(b) - CD.yearOf(a) || (+String(CD.primary(a)).split('/')[1] || 1e9) - (+String(CD.primary(b)).split('/')[1] || 1e9) || a.no - b.no) : cl.slice(-30).reverse();
    const yc = y => cl.filter(c => CD.yearOf(c) === y).length;
    $('#cnt').textContent = any ? `${L.length} نتيجة${qNo && qNo.y ? ' في سنة ' + qNo.y : ''}` : `${cl.length} عميل (2025: ${yc(2025)} · 2026: ${yc(2026)}) — دول آخر المضافين`;
    $('#res').innerHTML = L.length ? L.slice(0, 80).map(c => forNew ? cRow(c).replace(`href="#c/${c.no}"`, `href="report/?client=${c.no}"`) : cRow(c)).join('') : `<p class="empty">مفيش عميل بالبيانات دي. <a href="#add" style="color:var(--red);font-weight:800">أضف عميل جديد</a></p>`;
  };
  ['qNo', 'qName', 'qDoc'].forEach(id => $('#' + id).oninput = run); run(); $('#qNo').focus();
  // v19.21: «☑️ تحديد» العملاء + حذف (المالك)
  if (isOwner && !forNew) SM.attach({ list: $('#res'), noun: 'عميل متعلّم', actions: [{ l: '🗑 حذف', cls: 'd', run: async ids => { const C = cl.filter(c => ids.includes(String(c.no))); const ok = await DEL.delClients(tctx(), C); if (ok) { const D = new Set(C.map(c => c.no)); cl = cl.filter(c => !D.has(c.no)); clients = null; run(); } return ok; } }] });
}

/* ---------- صفحة العميل ---------- */
async function vClient(no) {
  frame(`${back('#search', 'رجوع للبحث')}${LOADING('جارٍ تحميل بيانات العميل…')}`);
  // v17.1: لو قاعدة البيانات اتأخرت أو وقعت، الملف بيفتح من نسخة البحث المحفوظة على الجهاز
  let c; try { const s = await F.getDoc(F.doc(db, 'clients', String(no))); if (!s.exists()) { frame(`${back('#search')}<p class="empty">العميل ده مش موجود.</p>`); return; } c = s.data(); }
  catch (e) { let L = []; try { L = await loadClients(); } catch (x) { } c = (L || []).find(x => +x.no === +no); if (!c) { frame(`${back('#search')}<p class="empty">${esc(F.authMsg(e))}</p>`); return; } setTimeout(() => toast('اتفتح من النسخة المحفوظة على الجهاز', 1), 50); F.authMsg(e); }
  const phones = String(c.phones || '').split(/\s*\/\s*|\s+/).filter(x => x.replace(/\D/g, '').length >= 9);
  const st = Object.entries(c.stages || {});
  const allStages = SXL.STAGE_COLS.flatMap(([, k]) => { const Ls = (c.licenses || []).length ? c.licenses : [{ no: '' }]; return Ls.map((l, i) => i === 0 ? k : `${k} (رخصة ${l.no})`); });
  const nextStage = allStages.find(k => !(c.stages || {})[k]) || allStages[0];
  st.sort((x, y) => { const i = allStages.indexOf(x[0]), j = allStages.indexOf(y[0]); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); });
  const SC = c.stageColors || {}, SD = c.stageDates || {}, SV = c.stageSvc || {};
  const parts = (k, v) => SXL.stageType(k) === 2 ? SXL.splitPair(v) : [String(v || ''), SD[k] || ''];
  const LIC = (c.licenses || []).filter(l => l.no), multi = LIC.length > 1; // v19.13: كل رخصة ليها مراحلها لوحدها
  const licIx = k => { const ln = licOf(k); if (!ln) return 0; const i = LIC.findIndex(l => l.no === ln); return i < 0 ? 0 : i; };
  const stRow = (k, v) => { const [n, d] = parts(k, v); return `<tr data-k="${esc(k)}"><td>${esc(multi ? stName(k) : k)}<span class="tk-slot"></span></td><td class="stv2"><button type="button" class="rq${SC[k] ? ' cc-' + SC[k] : ''}" data-open title="${esc(SC[k] ? SXL.COLOR_L[SC[k]] + ' — ' : '')}دوس تشوف حالة الطلب">${esc(n)}</button>${d ? `<span class="rqd">${esc(d)}</span>` : ''}${SV[k] ? `<span class="rqs" title="رقم الخدمة">🔢 خدمة <b dir="ltr">${esc(SV[k])}</b></span>` : ''}</td><td class="sta"><button type="button" data-ed title="تعديل">✏️</button><button type="button" data-fw title="تحويل لموظف">↪️</button><button type="button" data-del title="حذف">🗑</button></td></tr>`; };
  frame(`${back('#search', 'رجوع للبحث')}
  <div class="client-hero card"><span class="cno big yc${ccls(c)}">${esc(CD.label(c))}</span><div style="flex:1;min-width:0"><h1>${esc(c.name)}</h1><p>${esc([c.type, c.district].filter(Boolean).join(' · ') || '—')}</p>${SXL.clientColor(c) ? `<span class="cc-tag cc-${SXL.clientColor(c)}">${esc(SXL.COLOR_L[SXL.clientColor(c)])}</span>` : ''}${c.bookHold ? '<span class="hold-tag" id="holdTag">⛔ الحجز موقوف</span>' : ''}</div><button class="btn btn-ghost" id="bkLink">📅 حجز إشراف</button><a class="btn btn-red lg" href="report/?client=${c.no}">➕ تقرير جديد <small>${esc(CD.repLabel(c, (c.reportsCount || 0) + 1))}</small></a></div>
  <div class="grid2"><div class="card"><h3>📋 البيانات${canSup() ? ' <button class="btn btn-ghost sm" id="edCl" type="button">✏️ تعديل البيانات</button>' : ''}</h3><dl class="kv">
    <dt>رقم العميل</dt><dd><b dir="ltr">${esc(CD.label(c))}</b>${CD.codesOf(c).length > 1 ? ` <small>(كمان: ${esc(CD.codesOf(c).filter(k => k !== CD.primary(c)).join('، '))})</small>` : ''} <small style="color:var(--mut)">· داخلي #${c.no}</small>${isOwner ? ' <button class="btn btn-ghost sm" id="edCode">✏️ تعديل الرقم</button>' : ''}${CD.codesOf(c).some(k => (DUP[k] || []).length > 1) ? '<br><em class="dupw">⚠️ الرقم ده متكرر لأكتر من عميل في الشيت</em>' : ''}</dd>${(c.licenses || []).map(l => `<dt>رقم الرخصة</dt><dd>${esc(l.no)}${l.date ? ` <small>(${esc(l.date)})</small>` : ''}${l.note ? ` <small>${esc(l.note)}</small>` : ''}</dd>`).join('')}${Object.entries(XF_L).filter(([k]) => c[k]).map(([k, l]) => `<dt>${l}</dt><dd>${esc(c[k])}</dd>`).join('')}${c.salut && GT.SALUT[c.salut] ? `<dt>✉️ المخاطبة</dt><dd>${esc(GT.SALUT[c.salut])}</dd>` : ''}${c.waGroup ? `<dt>👥 جروب الواتساب</dt><dd>${esc(c.waGroup)}</dd>` : ''}
    ${canSup() || c.supType ? `<dt>🛡 الإشراف</dt><dd>${canSup() ? `${BK.supCardsHtml('supT', c.supType || '')}<small class="sup-h">بنود الحجز اللي بتظهر للعميل على حسب النوع — دوس على المختار تاني تشيله</small>` : esc(BK.SUP_L[c.supType] || '')}</dd>` : ''}
    ${canSup() ? `<dt>⛔ الحجز</dt><dd><label class="hold-t"><input type="checkbox" id="bkHold" ${c.bookHold ? 'checked' : ''}> إيقاف الحجز — ملفات ناقصة</label><small class="sup-h">لما يتفعّل، العميل لما يفتح رابط الحجز بيشوف رسالة الملفات الناقصة ومش بيقدر يحجز</small><div id="holdD"></div></dd>` : c.bookHold ? '<dt>⛔ الحجز</dt><dd><span class="hold-tag">⛔ الحجز موقوف — ملفات ناقصة</span></dd>' : ''}
    <dt>📍 موقع المشروع</dt><dd class="geo-dd"><div id="cGeo"></div>${c.geoFrom === 'booking' && LP.okGeo(c.geo) ? `<small class="sup-h" style="color:#1f7a3a;font-weight:700">↩︎ اتسحب أوتوماتيك من حجز العميل${c.geoAt ? ' يوم ' + new Date(+c.geoAt).toLocaleDateString('ar-SA', { day: 'numeric', month: 'numeric' }) : ''}</small>` : ''}<small class="sup-h">منفصل عن «خريطة المواقع» — ده بيظهر في خريطة الحجوزات بس.</small></dd>
    ${c.service ? `<dt>رقم الخدمة</dt><dd>${esc(c.service)} ${c.serviceYear ? `<small>(${esc(c.serviceYear)})</small>` : ''}</dd>` : ''}${c.superYear ? `<dt>طلب الإشراف</dt><dd>${esc(c.superYear)}</dd>` : ''}${c.occupancy ? `<dt>شهادة الإشغال</dt><dd>${esc(c.occupancy)}</dd>` : ''}
    ${c.notes ? `<dt>ملاحظات</dt><dd>${esc(c.notes)}</dd>` : ''}<dt>المرجع في الإكسل</dt><dd>${(c.refs || []).length ? esc([...new Set((c.refs || []).map(r => { const m = /^(\d{4})(?:-[A-Z])?#(\d*)$/.exec(r); return m ? `شيت ${m[1]} · مشروع ${m[2] || '—'}` : r; }))].join('، ')) : 'اتضاف من الإشراف'}</dd>
    ${c.createdAt ? `<dt>اتضاف</dt><dd>${fmt(c.createdAt)} ${c.createdByName ? '— ' + esc(c.createdByName) : ''}</dd>` : ''}</dl>
    ${phones.length ? `<div class="ph">${phones.map(p => `<a class="btn btn-ghost sm" href="tel:${esc(p)}" dir="ltr">📞 ${esc(p)}</a><a class="btn btn-ok sm" target="shamrani_wa" rel="noopener" href="${waL(p)}">واتساب</a>`).join('')}</div>` : ''}</div>
  <div class="card"><h3>🏗 مراحل التنفيذ (أرقام الطلبات)</h3>${st.length ? `<table class="stg" id="stT">${multi ? LIC.map((l, i) => { const R = st.filter(([k]) => licIx(k) === i); return `<tr class="lic-h"><th colspan="3">📄 رخصة ${esc(l.no)}${l.date ? ` <small>(${esc(l.date)})</small>` : ''} <i>${R.length}</i></th></tr>` + (R.map(([k, v]) => stRow(k, v)).join('') || '<tr class="lic-e"><td colspan="3">لسه مفيش أرقام طلبات للرخصة دي</td></tr>'); }).join('') : st.map(([k, v]) => stRow(k, v)).join('')}</table>` : '<p class="empty" style="padding:10px">لسه مفيش مراحل مسجلة</p>'}
    <form class="st-add" id="stAdd"><select id="stK" class="in">${(() => { const op = k => `<option value="${esc(k)}" ${k === nextStage ? 'selected' : ''}>${esc(multi ? stName(k) : k)}${(c.stages || {})[k] ? ' ✓' : ''}</option>`; return multi ? LIC.map((l, i) => `<optgroup label="📄 رخصة ${esc(l.no)}">${allStages.filter(k => licIx(k) === i).map(op).join('')}</optgroup>`).join('') : allStages.map(op).join(''); })()}</select><input id="stN" class="in" inputmode="numeric" dir="ltr" placeholder="رقم الطلب" autocomplete="off"><input id="stS" class="in" dir="ltr" maxlength="40" placeholder="رقم الخدمة" autocomplete="off" title="🔢 رقم الخدمة (اختياري)"><input id="stD" class="in" type="date" value="${TK.today()}" title="📅 تاريخ الرفع"><button class="btn btn-red sm">➕ إضافة</button></form><div class="st-ask" id="stAskBox" title="ابعت المرحلة دي لموظف يشتغل عليها — رقم الطلب مش لازم"></div></div></div>
  <h3 class="sec-t">التقارير <span class="chip" id="rc">…</span></h3><div class="list" id="rl">${LOADING('جارٍ تحميل البيانات…')}</div>`);
  { const gh = $('#cGeo'); if (gh) LP.locField(gh, { value: c.geo, readOnly: !canSup(), note: 'حدد مكان المشروع — حجوزات العميل هتظهر عليه في خريطة الحجوزات', onChange: async g => {
    try { await F.updateDoc(F.doc(db, 'clients', String(c.no)), { geo: g, geoFrom: g ? 'office' : '', geoAt: Date.now() }); c.geo = g; c.geoFrom = g ? 'office' : ''; dropCache(); BK.syncGeo(tctx(), c.no, g); toast(g ? '📍 اتحفظ موقع المشروع ✓ — حجوزاته هتظهر عليه' : 'اتشال موقع المشروع'); } catch (x) { toast(F.authMsg(x), 1); } } }); }
  try {
    // v16.7: كل تقارير العميل لأي حد معاه صلاحية الإشراف (التعديل للمالك بس)
    const s = await F.getDocs(F.query(F.collection(db, 'reports'), F.where('clientNo', '==', c.no))); const L = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.seq || 0) - (a.seq || 0) || ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0));
    let RLc = L; const pr = () => { $('#rc').textContent = RLc.length; $('#rl').innerHTML = RLc.length ? RLc.map(repRow).join('') : '<p class="empty">مفيش تقارير للعميل ده لسه — اضغط «تقرير جديد» فوق.</p>'; }; pr();
    if (isOwner && L.length) SM.attach({ list: $('#rl'), btnHost: $('#rc').parentNode, noun: 'تقرير متعلّم', actions: [{ l: '🗑 حذف', cls: 'd', run: async ids => { const ok = await DEL.delReports(tctx(), RLc.filter(r => ids.includes(r.id))); if (ok) { RLc = RLc.filter(r => !ids.includes(r.id)); pr(); } return ok; } }] });
  } catch (e) { $('#rl').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; }
  // v17: رقم الطلب + تاريخ الرفع · تعديل · حذف · تحويل لموظف
  const by = byNm();
  const saveStage = async (k, n, d, del, quiet, sv) => { const S = { ...(c.stages || {}) }, D = { ...(c.stageDates || {}) }, K = { ...(c.stageColors || {}) }, V = { ...(c.stageSvc || {}) };
    if (del) { delete S[k]; delete D[k]; delete K[k]; delete V[k]; } else { S[k] = SXL.stageType(k) === 2 && d ? `${n} — ${d}` : n; if (SXL.stageType(k) !== 2 && d) D[k] = d; else delete D[k]; if (sv !== undefined) { if (sv) V[k] = sv; else delete V[k]; } }
    await F.updateDoc(F.doc(db, 'clients', String(c.no)), { stages: S, stageDates: D, stageColors: K, stageSvc: V, stagesBy: by, stagesAt: F.serverTimestamp() }); dropCache(); c.stageSvc = V;
    return TK.trackReq(tctx({ code: CD.label(c) }), c, k, n, d, del ? 'del' : quiet ? 'quiet' : 'new', sv); };
  $('#stAdd').onsubmit = async e => { e.preventDefault(); const k = $('#stK').value, n = F.toEn($('#stN').value).replace(/\s/g, ''), d = $('#stD').value, sv = F.toEn($('#stS').value).trim().slice(0, 40); const AB0 = $('#stAskBox'), pick0 = AB0 && AB0._pick && AB0._pick();
    // v19.3: من غير رقم طلب — لو فيه موظف متحدد الطلب يروح له، والموظف يكتب الرقم بعدين
    if (!n) { if (!pick0) { $('#stN').focus(); return toast('اكتب رقم الطلب — أو اختار موظف تحت ويكتبه هو', 1); } const w0 = AB0._wa() ? window.open('', TK.WA_WIN) : null; try { await AB0._send(w0); } catch (x) { if (w0) w0.close(); toast(F.authMsg(x), 1); } return; }
    const old = (c.stages || {})[k]; if (old && !confirm(`«${k}» عليها رقم ${parts(k, old)[0]}\nتستبدله بـ ${n}؟`)) return;
    const b = $('#stAdd button'); b.disabled = true; const AB = $('#stAskBox'), pick = AB && AB._pick && AB._pick();
    // v19.1: لو فيه موظف متحدد في «اطلب من موظف» ⇒ الرقم يتسجل ويروح للموظف ده (مهامه + إشعاره) من غير إشعار للقسمين
    const w = pick && AB._wa() ? window.open('', TK.WA_WIN) : null;
    try { await saveStage(k, n, d, false, !!pick, sv || undefined); if (pick) { await AB._send(w); } else { toast('اتضاف رقم الطلب ✓'); vClient(c.no); } } catch (x) { if (w) w.close(); toast(F.authMsg(x), 1); b.disabled = false; } };
  const stClick = async e => { const tr = e.target.closest('tr[data-k]'); if (!tr) return; const k = tr.dataset.k, [n, d] = parts(k, (c.stages || {})[k]);
    if (e.target.closest('[data-del]')) { if (!await TK.ownerGuard(tctx(), `حذف رقم الطلب ${n} من «${k}» — ${CD.label(c)} ${c.name}`)) return; try { await saveStage(k, '', '', true); toast('اتحذف ✓'); vClient(c.no); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (e.target.closest('[data-open]')) return TK.openReq(tctx({ code: CD.label(c) }), c, k, n, d, TM[k]);
    if (e.target.closest('[data-fw]')) return TK.forwardModal(c, k, n, tctx({ code: CD.label(c), taskId: TM[k] && TM[k].id, done: () => vClient(c.no) }));
    if (e.target.closest('[data-ed]')) { tr.classList.add('ste'); tr.innerHTML = `<td>${esc(k)}</td><td class="stv2"><input class="e-n" dir="ltr" inputmode="numeric" value="${esc(n)}"> <input class="e-d" type="date" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '')}"> <input class="e-s" dir="ltr" maxlength="40" placeholder="رقم الخدمة" value="${esc(SV[k] || '')}"></td><td class="sta"><button type="button" data-sv title="حفظ">💾</button><button type="button" data-cx title="إلغاء">✕</button></td>`; tr.querySelector('.e-n').focus(); return; }
    if (e.target.closest('[data-cx]')) return vClient(c.no);
    if (e.target.closest('[data-sv]')) { const nn = F.toEn(tr.querySelector('.e-n').value).replace(/\s/g, ''), dd = tr.querySelector('.e-d').value, ss = F.toEn(tr.querySelector('.e-s').value).trim().slice(0, 40); if (!nn) return toast('اكتب رقم الطلب', 1); try { await saveStage(k, nn, dd, false, false, ss); toast('اتعدّل ✓'); vClient(c.no); } catch (x) { toast(F.authMsg(x), 1); } } };
  const stT = $('#stT'); if (stT) stT.onclick = stClick;
  const eB = $('#edCl'); if (eB) eB.onclick = () => editClient(c);
  TK.askInline($('#stAskBox'), c, tctx({ code: CD.label(c), done: () => vClient(c.no) }), () => { const k = $('#stK').value; return { k, n: F.toEn($('#stN').value).replace(/\s/g, '') || (c.stages || {})[k] && parts(k, c.stages[k])[0] || '', taskId: TM[k] && TM[k].id }; });
  let TM = {}; TK.clientTasks(F, db, c.no).then(M => { TM = M;
    // v17.6: مراحل اتطلبت من موظف ولسه مالهاش رقم
    const miss = Object.values(M).filter(t => !(c.stages || {})[t.stage]); if (miss.length) { let T = $('#stT'); if (!T) { const e = $('#stAdd').previousElementSibling; if (e && e.classList.contains('empty')) e.remove(); $('#stAdd').insertAdjacentHTML('beforebegin', '<table class="stg" id="stT"></table>'); T = $('#stT'); T.onclick = stClick; }
      miss.forEach(t => T.insertAdjacentHTML('beforeend', `<tr data-k="${esc(t.stage)}" data-tk="${esc(t.id)}"><td>${esc(t.stage)}<span class="tk-slot"></span></td><td class="stv2"><a class="rq rq-none ${t.reqNo ? '' : 'nr-w'}" href="#t/${esc(t.id)}">${t.reqNo ? esc(t.reqNo) : '⏳ رقم الطلب لسه متسجلش'}</a></td><td class="sta"><button type="button" data-fw title="تحويل لموظف">↪️</button></td></tr>`)); }
    $$('#stT tr[data-k]').forEach(tr => { const t = M[tr.dataset.k]; const sl = tr.querySelector('.tk-slot'); if (t && sl) sl.innerHTML = TK.taskChip(t); }); });
  $('#bkLink').onclick = () => BK.bookModal(c, tctx());
  const sT = $('#supT'); if (sT) sT.onclick = async e => { const b = e.target.closest('[data-v]'); if (!b || sT._busy) return; const v = b.classList.contains('on') ? '' : b.dataset.v; // v19.11/v19.14: نوع الإشراف (كارتين) — دوسة تانية تشيله
    sT._busy = 1; try { await F.updateDoc(F.doc(db, 'clients', String(c.no)), { supType: v }); c.supType = v; dropCache(); sT.querySelectorAll('[data-v]').forEach(x => { x.classList.toggle('on', x.dataset.v === v); x.setAttribute('aria-pressed', x.dataset.v === v); }); try { await BK.syncLinks(tctx(), c.no, v); } catch (x) { } toast(v ? `اتسجّل ${BK.SUP_L[v]} ✓` : 'اتشال نوع الإشراف ✓'); } catch (x) { toast(F.authMsg(x), 1); } sT._busy = 0; };
  // v19.14: إيقاف الحجز يدوي (ملفات ناقصة) — بيتنقل لروابط الحجز الشغالة
  const hB = $('#bkHold'), hD = $('#holdD');
  // v19.17: المستندات الناقصة مع إيقاف الحجز — العميل بيشوف المعلّم بس في صفحة الحجز
  const holdSave = async (v, miss) => { await F.updateDoc(F.doc(db, 'clients', String(c.no)), { bookHold: v, missDocs: v ? miss : [] }); c.bookHold = v; c.missDocs = v ? miss : []; dropCache(); await BK.syncHold(tctx(), c.no, v, c.missDocs);
    const tg = $('#holdTag'); if (v && !tg) $('.client-hero h1').parentElement.insertAdjacentHTML('beforeend', '<span class="hold-tag" id="holdTag">⛔ الحجز موقوف</span>'); else if (!v && tg) tg.remove(); };
  const holdView = () => { if (!hD) return; const M = c.missDocs || [];
    hD.innerHTML = !c.bookHold ? '' : `<div class="hold-box"><b>📄 المستندات الناقصة اللي بتظهر للعميل</b>${M.length ? `<ul>${M.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : '<p class="hint">مفيش مستندات متعلّمة — العميل بيشوف الرسالة الثابتة بس.</p>'}<div class="hold-a"><button type="button" class="btn btn-ghost sm" id="hdEd">✏️ تعديل المستندات</button>${M.length ? '<button type="button" class="btn btn-ok sm" id="hdWa">💬 ابعت الناقص للعميل</button>' : ''}</div></div>`;
    const ed = $('#hdEd'); if (ed) ed.onclick = holdEdit; const wa = $('#hdWa'); if (wa) wa.onclick = () => BK.sendMsg(c, `السلام عليكم ورحمة الله\n${GT.greet(c.name, c.salut)}\n\nلا يمكن حجز زيارة الإشراف لمشروعكم (*${CD.label(c)}*) نظرًا لوجود ملفات ناقصة، يجب توفيرها استكمالًا للحجز:\n${(c.missDocs || []).map(d => '• ' + d).join('\n')}\n\n*شركة سعد الشمراني للاستشارات الهندسية*`); };
  const holdEdit = () => { const M = new Set(c.missDocs || []), ALL = [...new Set([...TK.DOCS_REQ, ...M])];
    hD.innerHTML = `<div class="hold-box ed"><b>📄 علّم على الناقص</b><div class="hold-l">${ALL.map(d => `<label class="dc-i"><input type="checkbox" data-md="${esc(d)}" ${M.has(d) ? 'checked' : ''}> ${esc(d)}</label>`).join('')}</div><div class="hold-x"><input class="in" id="hdNew" maxlength="120" placeholder="✏️ مطلوب تاني مش في القايمة… اكتبه هنا"><button type="button" class="btn btn-ghost sm" id="hdAdd">➕ إضافة</button></div><div class="hold-a"><button type="button" class="btn btn-red sm" id="hdSv">💾 حفظ</button>${c.bookHold ? '<button type="button" class="btn btn-ghost sm" id="hdCx">إلغاء</button>' : ''}</div></div>`;
    $('#hdAdd').onclick = () => { const v = $('#hdNew').value.trim(); if (!v) return; $('.hold-l', hD).insertAdjacentHTML('beforeend', `<label class="dc-i"><input type="checkbox" data-md="${esc(v)}" checked> ${esc(v)}</label>`); $('#hdNew').value = ''; };
    $('#hdNew').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#hdAdd').click(); } };
    const cx = $('#hdCx'); if (cx) cx.onclick = holdView;
    $('#hdSv').onclick = async () => { const miss = [...hD.querySelectorAll('[data-md]:checked')].map(x => x.dataset.md); const b = $('#hdSv'); b.disabled = true; const was = c.bookHold;
      try { await holdSave(true, miss); hB.checked = true; if (!was) TK.actNote(tctx(), TK.SUP, `⛔ ${byNm()} وقّف الحجز (ملفات ناقصة) — ${CD.label(c)}`, miss.join('، ') || c.name || '', `supervision.html#c/${c.no}`); toast('⛔ اتحفظ — العميل هيشوف المستندات دي في صفحة الحجز'); holdView(); } catch (x) { toast(F.authMsg(x), 1); b.disabled = false; } }; };
  holdView();
  if (hB) hB.onchange = async () => { if (hB.checked) { hB.checked = false; holdEdit(); hD.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; } // التفعيل بيتم لما تدوس «حفظ»
    hB.disabled = true; try { await holdSave(false, []); TK.actNote(tctx(), TK.SUP, `✅ ${byNm()} فتح الحجز — ${CD.label(c)}`, c.name || '', `supervision.html#c/${c.no}`); toast('✅ الحجز اتفتح — العميل يقدر يحجز عادي'); holdView(); } catch (x) { hB.checked = true; toast(F.authMsg(x), 1); } hB.disabled = false; };
  // v20.95: تعديل رقم ملف العميل ⇒ كل حاجة تتنقل معاه (التقارير وأرقامها، الحجوزات ورابط الحجز، المطالبات، المتابعة)
  const ec = $('#edCode'); if (ec) ec.onclick = () => codeDlg(c);
  SX.clientExtras($('main.shell'), c, { me, isOwner, emp, toast, SM, delDocs: (col, ids, what) => DEL.delDocs(tctx(), col, ids, what) });
}

/* ---------- v19.13: بيانات المشروع للتقرير (القطعة · المخطط · المدينة · النوع · المقاول · التأمين) + أكتر من رخصة ---------- */
const PTYPES = ['شقة', 'فيلا', 'عمارة سكنية', 'دوبلكس', 'تاون هاوس', 'فيلا متلاصقة', 'عمارة تجارية', 'عمارة سكني تجاري'];
const CITIES = ['الرياض', 'جدة', 'مكة المكرمة', 'المدينة المنورة', 'الدمام', 'أبها', 'تبوك', 'أخرى'];
const XF = [['idNo', '🪪 رقم الهوية (المسجّل بالرخصة)', 'numeric'], ['plot', 'رقم القطعة', 'numeric'], ['plan', 'رقم المخطط', ''], ['contractor', 'المقاول', ''], ['insNo', 'رقم وثيقة التأمين', ''], ['insRef', 'الرقم المرجعي لوثيقة التأمين', ''], ['drawRef', 'مرجع الرسم', '']];
const XF_L = { ptype: 'نوع المشروع', city: 'المدينة', ...Object.fromEntries(XF.map(([k, l]) => [k, l])) };
const xfHtml = c => `<div class="row2"><div class="fld"><label>نوع المشروع <small class="hint">(في التقرير)</small></label><select class="in" id="xf_ptype"><option value="">— اختار —</option>${PTYPES.map(t => `<option ${c.ptype === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="fld"><label>المدينة / المنطقة</label><select class="in" id="xf_city">${CITIES.map(t => `<option ${(c.city || 'الرياض') === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
  <div class="fld"><label>✉️ صيغة المخاطبة في الرسايل <small class="hint">(تلقائي: شركة ⇐ السادة · م. ⇐ المهندس · د. ⇐ الدكتور · غير كده ⇐ الأستاذ)</small></label><select class="in" id="xf_salut">${Object.entries(GT.SALUT).map(([k, l]) => `<option value="${k}" ${(c.salut || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="fld"><label>👥 جروب الواتساب <small class="hint">(اختياري — اسم الجروب علشان تفتكره وانت بتبعت)</small></label><input class="in" id="xf_wag" maxlength="80" value="${esc(c.waGroup || '')}" placeholder="مثلاً: مشروع فيلا الصانع"></div>
  <div class="fld"><label>رقم القطعة <small class="hint">(لو أكتر من قطعة دوس «➕ قطعة تانية»)</small></label><div class="lic-b pl-b" id="xf_plot" data-v="${esc(c.plot || '')}"></div></div>
  <div class="row2">${XF.filter(([k]) => k !== 'plot' && k !== 'idNo').map(([k, l, im]) => `<div class="fld"><label>${l}</label><input class="in" id="xf_${k}" maxlength="80" ${im ? `inputmode="${im}" dir="ltr"` : ''} value="${esc(c[k] || '')}"></div>`).join('')}</div>`;
// v19.14: أكتر من رقم قطعة — بيتحفظوا في نفس الخانة «1250، 1251»
const plSplit = v => String(v || '').split(/\s*[،,]\s*/).map(x => x.trim()).filter(Boolean);
function plotBox(host) { let P = plSplit(host.dataset.v); if (!P.length) P = [''];
  const paint = () => { host.innerHTML = P.map((v, i) => `<div class="lic-r pl-r" data-i="${i}"><b class="lic-n">🧱 ${i + 1}</b><input class="in" inputmode="numeric" dir="ltr" maxlength="30" placeholder="رقم القطعة" value="${esc(v)}">${P.length > 1 ? `<button type="button" class="btn btn-ghost sm" data-rm="${i}" title="شيل القطعة">✕</button>` : ''}</div>`).join('') + '<button type="button" class="btn btn-ghost sm" data-add>➕ قطعة تانية</button>'; };
  host.oninput = e => { const r = e.target.closest('[data-i]'); if (r) P[+r.dataset.i] = e.target.value; };
  host.onclick = e => { if (e.target.closest('[data-add]')) { P.push(''); paint(); host.querySelector(`[data-i="${P.length - 1}"] input`).focus(); return; } const rm = e.target.closest('[data-rm]'); if (rm) { P.splice(+rm.dataset.rm, 1); paint(); } };
  paint(); host._get = () => [...new Set(P.map(v => F.toEn(v).replace(/\s/g, '')).filter(Boolean))].join('، '); }
const xfInit = r => plotBox($('#xf_plot', r));
// v19.76: رقم الهوية جنب الجوال فوق — العميل لما يدخل الموقع ويكتبه بيتربط بملفه أوتوماتيك
const idFld = c => `<div class="fld"><label>🪪 رقم هوية العميل <small class="hint">(المسجّل بالرخصة — العميل يدخل بيه على ملفه ويتربط أوتوماتيك)</small></label><input class="in" id="xf_idNo" maxlength="10" inputmode="numeric" dir="ltr" placeholder="1xxxxxxxxx" value="${esc(c.idNo || '')}"></div>`;
const xfGet = r => { const o = { ptype: $('#xf_ptype', r).value, city: $('#xf_city', r).value, salut: $('#xf_salut', r).value, waGroup: $('#xf_wag', r).value.trim() }; XF.forEach(([k]) => { o[k] = k === 'plot' ? $('#xf_plot', r)._get() : F.toEn($('#xf_' + k, r).value).trim(); }); return o; };
// الرخص: رقم + تاريخ لكل رخصة · «➕ رخصة تانية» · ✕
function licBox(host, lics) { let L = (lics && lics.length ? lics : [{ no: '', date: '' }]).map(l => ({ ...l }));
  const paint = () => { host.innerHTML = L.map((l, i) => `<div class="lic-r" data-i="${i}"><b class="lic-n">📄 ${i + 1}</b><input class="in" data-f="no" inputmode="numeric" dir="ltr" placeholder="رقم الرخصة" value="${esc(l.no || '')}"><input class="in" data-f="date" data-dp="h" dir="ltr" maxlength="20" placeholder="التاريخ 1446/05/12" value="${esc(l.date || '')}">${L.length > 1 ? `<button type="button" class="btn btn-ghost sm" data-rm="${i}" title="شيل الرخصة">✕</button>` : ''}</div>`).join('') + '<button type="button" class="btn btn-ghost sm" data-add>➕ رخصة تانية</button>'; DPK.enhance(host); };
  host.oninput = e => { const r = e.target.closest('[data-i]'); if (r && e.target.dataset.f) L[+r.dataset.i][e.target.dataset.f] = e.target.value; };
  host.onclick = e => { if (e.target.closest('[data-add]')) { L.push({ no: '', date: '' }); paint(); host.querySelector(`[data-i="${L.length - 1}"] input`).focus(); return; } const rm = e.target.closest('[data-rm]'); if (rm) { const i = +rm.dataset.rm; if (host._canRm && !host._canRm(i)) return; L.splice(i, 1); paint(); } };
  paint(); return () => L.map(l => ({ ...l, no: F.toEn(l.no || '').replace(/\s/g, ''), date: F.toEn(l.date || '').trim() })).filter(l => l.no); }
const licOf = k => { const m = / \(رخصة (.+)\)$/.exec(k); return m ? m[1] : null; };
const stName = k => String(k).replace(/ \(رخصة .+\)$/, '');
// v20.95: تعديل رقم ملف العميل + نقل كل اللي متسجّل بالرقم القديم للرقم الجديد (دفعة واحدة)
const CODE_COLS = [['reports', ['clientCode'], true], ['bookings', ['code']], ['bookLinks', ['code']], ['tasks', ['code']], ['accMiles', ['code'], true], ['finReqs', ['code']]];
const CODE_LBL = { reports: '📋 تقارير استلام', bookings: '📅 حجوزات زيارة', bookLinks: '🔗 روابط حجز', tasks: '📝 طلبات متابعة', accMiles: '🏗 تذكيرات محاسبة', finReqs: '💰 مطالبات' };
async function codeDlg(c) {
  const old = CD.primary(c) || '', ov = document.createElement('div'); ov.className = 'xl-ov';
  ov.innerHTML = `<div class="xl-box card" style="max-width:440px"><h3>✏️ تعديل رقم ملف العميل</h3>
    <div class="row2"><div class="fld"><label>الرقم الحالي</label><input class="in" dir="ltr" value="${esc(old || '#' + c.no)}" disabled></div><div class="fld"><label>الرقم الجديد</label><input class="in" id="cdN" dir="ltr" placeholder="2026/55" value="${esc(old || CD.nowYear() + '/')}"></div></div>
    <div class="hint" id="cdA" style="background:var(--paper,#f6f3ee);border-radius:12px;padding:10px 12px;line-height:1.9">⏳ بشوف اللي متسجّل بالرقم ده…</div><div id="cdW"></div>
    <button class="btn btn-ok" id="cdGo" style="width:100%" disabled>💾 غيّر الرقم في كل حاجة</button><button class="btn btn-ghost" data-x style="width:100%">إلغاء</button><p class="err" id="cdE"></p></div>`;
  document.body.appendChild(ov); const Q = s => ov.querySelector(s), close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
  // اللي هيتغير (قراية مرة واحدة لكل مجموعة — بالعميل ده بس)
  const H = {}; let site = null;
  try { await Promise.all(CODE_COLS.map(async ([col]) => { try { H[col] = (await F.getDocs(F.query(F.collection(db, col), F.where('clientNo', '==', c.no)))).docs; } catch (e) { H[col] = []; } }));
    try { const st = await F.getDoc(F.doc(db, 'sites', String(c.no))); if (st.exists()) site = st; } catch (e) { } } catch (e) { }
  const n = col => (H[col] || []).length, rep = n('reports');
  Q('#cdA').innerHTML = `<b>هيتغير معاه كل حاجة للعميل ده:</b><br>${CODE_COLS.map(([col]) => n(col) ? `${CODE_LBL[col]}: ${n(col)}` : '').filter(Boolean).join('<br>') || 'مفيش حاجة تانية متسجّلة بالرقم ده — هيتغير ملف العميل بس.'}${rep ? '<br><small>أرقام التقارير بتتغير كمان (مثلاً <bdi dir="ltr">' + esc(old) + '-01</bdi> ← <bdi dir="ltr">الرقم الجديد-01</bdi>)</small>' : ''}`;
  let list = null; const chk = async () => { const q = CD.parseNo(Q('#cdN').value); Q('#cdW').innerHTML = ''; Q('#cdGo').disabled = true;
    if (!q || !q.y || q.n == null) { Q('#cdW').innerHTML = '<p class="hint">اكتبه كده: 2026/55</p>'; return null; }
    const k = `${q.y}/${q.n}`; if (k === old) { Q('#cdW').innerHTML = '<p class="hint">ده نفس الرقم الحالي</p>'; return null; }
    try { list = list || await loadClients(); } catch (e) { list = []; }
    const o = list.find(x => x.no !== c.no && CD.codesOf(x).includes(k));
    Q('#cdW').innerHTML = o ? `<p class="hint" style="background:#fff8e6;border:1.5px solid #f0d08a;color:#7a4d00;border-radius:12px;padding:9px 12px;font-weight:700">⚠️ الرقم <bdi dir="ltr">${esc(k)}</bdi> مستخدم لـ «${esc(o.name || '')}»</p>` : `<p class="hint" style="background:#e6f6ec;border:1.5px solid #86efac;color:#15803d;border-radius:12px;padding:9px 12px;font-weight:700">✓ الرقم <bdi dir="ltr">${esc(k)}</bdi> مش مستخدم لعميل تاني</p>`;
    Q('#cdGo').disabled = false; return { k, q, o }; };
  Q('#cdN').oninput = () => { clearTimeout(Q('#cdN')._t); Q('#cdN')._t = setTimeout(chk, 250); }; chk();
  Q('#cdGo').onclick = async () => { const r = await chk(); if (!r) return; const { k, q, o } = r;
    if (o && !confirm(`الرقم ${k} مستخدم لـ «${o.name}». تكمّل برضه؟`)) return;
    const go = Q('#cdGo'); go.disabled = true; go.textContent = '⏳ جارٍ تغيير الرقم في كل حاجة…';
    const fix = v => { v = String(v || ''); return old && v.startsWith(old + '-') ? k + v.slice(old.length) : v; };
    const W = [[F.doc(db, 'clients', String(c.no)), { codes: [...CD.codesOf(c).filter(x => x !== old), k], year: q.y }]];
    CODE_COLS.forEach(([col, flds, ir]) => (H[col] || []).forEach(d => { const x = d.data(), u = {}; flds.forEach(f => { if (!x[f] || String(x[f]) === old || String(x[f]) === '#' + c.no) u[f] = k; }); if (ir && x.irNo) { const nv = fix(x.irNo); if (nv !== x.irNo) u.irNo = nv; } if (Object.keys(u).length) W.push([d.ref, u]); }));
    if (site) { const x = site.data(), u = { code: k }; if (x.irNo) u.irNo = fix(x.irNo); W.push([site.ref, u]); }
    try { for (let i = 0; i < W.length; i += 400) { const b = F.writeBatch(db); W.slice(i, i + 400).forEach(([ref, u]) => b.update(ref, u)); await b.commit(); }
      dropCache(); TK.actNote(tctx(), TK.STRUCT, `✏️ ${byNm()} غيّر رقم العميل ${old} ← ${k} (${W.length - 1} سجل)`, c.name || '', `supervision.html#c/${c.no}`);
      close(); toast(`✓ اتغيّر الرقم لـ ${k}` + (W.length > 1 ? ` في ${W.length - 1} سجل` : '')); vClient(c.no);
    } catch (e) { go.disabled = false; go.textContent = '💾 غيّر الرقم في كل حاجة'; Q('#cdE').textContent = 'ماتغيّرش: ' + F.authMsg(e) + ' — لو جزء اتغيّر دوس تاني وهيكمّل الباقي'; } };
}
// تعديل بيانات العميل (الاسم · الجوال · الحي · الوصف · بيانات التقرير · الرخص)
function editClient(c) {
  const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card" style="max-width:720px"><h3>✏️ تعديل بيانات العميل — ${esc(CD.label(c))}</h3><div style="display:grid;gap:12px">
    <div class="fld"><label>اسم العميل / المشروع</label><input class="in" id="ecN" maxlength="120" value="${esc(c.name || '')}"></div>
    <div class="row2"><div class="fld"><label>رقم الجوال</label><input class="in" id="ecP" dir="ltr" value="${esc(c.phones || '')}"></div><div class="fld"><label>الحي</label><input class="in" id="ecD" value="${esc(c.district || '')}"></div></div>
    <div class="fld geo-dd"><label>📍 لوكيشن الموقع <small class="hint">(الصق لينك جوجل ماب، أو اختار من الخريطة — بيظهر في خريطة الحجوزات)</small></label><div id="ecG"></div></div>
    <div class="fld"><label>وصف المشروع</label><input class="in" id="ecT" maxlength="160" value="${esc(c.type || '')}"></div>${idFld(c)}${xfHtml(c)}
    <div class="fld"><label>📄 الرخص <small class="hint">(كل رخصة ليها مراحلها وأرقام طلباتها لوحدها)</small></label><div id="ecL" class="lic-b"></div></div></div>
    <p class="err" id="ecE"></p><div class="xl-acts"><button class="btn btn-red" id="ecGo">💾 حفظ</button><button class="btn btn-ghost" data-close>إلغاء</button></div></div>`;
  document.body.appendChild(ov); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) ov.remove(); };
  const old = (c.licenses || []).map(l => l.no), S0 = c.stages || {}; const hasSt = no => Object.keys(S0).some(k => S0[k] && licOf(k) === no);
  const LB = $('#ecL', ov); LB._canRm = i => { const no = old[i]; if (i === 0 && Object.keys(S0).some(k => S0[k] && !licOf(k))) { toast('الرخصة الأولى عليها مراحل — مينفعش تتشال', 1); return false; } if (no && hasSt(no)) { toast(`رخصة ${no} عليها أرقام طلبات — امسحها من المراحل الأول`, 1); return false; } return true; };
  const getL = licBox(LB, c.licenses); xfInit(ov); const eG = LP.locField($('#ecG', ov), { value: c.geo, note: 'حدد مكان المشروع — حجوزات العميل هتظهر عليه في خريطة الحجوزات' }); // v20.89
  $('#ecGo', ov).onclick = async () => { const name = $('#ecN', ov).value.trim(); if (name.length < 2) return $('#ecE', ov).textContent = 'اكتب اسم العميل'; const lics = getL(); const b = $('#ecGo', ov); b.disabled = true;
    // رخصة اتغيّر رقمها (غير الأولى) ⇒ مراحلها تنتقل معاها
    const ren = {}; lics.forEach((l, i) => { const o = (c.licenses || [])[i]; if (i > 0 && o && o.no && o.no !== l.no && (c.licenses || []).length === lics.length) ren[o.no] = l.no; });
    const mv = M => { const R = {}; Object.entries(M || {}).forEach(([k, v]) => { const ln = licOf(k); R[ln && ren[ln] ? `${stName(k)} (رخصة ${ren[ln]})` : k] = v; }); return R; };
    const up = { name, phones: F.toEn($('#ecP', ov).value).trim(), district: $('#ecD', ov).value.trim(), type: $('#ecT', ov).value.trim(), ...xfGet(ov), licenses: lics };
    if (Object.keys(ren).length) Object.assign(up, { stages: mv(c.stages), stageDates: mv(c.stageDates), stageColors: mv(c.stageColors) });
    const g1 = eG.get(), gCh = JSON.stringify(LP.geoClean(c.geo)) !== JSON.stringify(g1); if (gCh) Object.assign(up, { geo: g1, geoFrom: g1 ? 'office' : '', geoAt: Date.now() });
    up.search = [c.no, ...CD.codesOf(c), norm(name), ...lics.map(l => l.no), ...plSplit(up.plot)].filter(Boolean).join(' ');
    try { await F.updateDoc(F.doc(db, 'clients', String(c.no)), up); if (gCh) BK.syncGeo(tctx(), c.no, g1); dropCache(); ov.remove(); toast('اتحفظت البيانات ✓'); vClient(c.no); } catch (x) { $('#ecE', ov).textContent = F.authMsg(x); b.disabled = false; } };
}
/* ---------- عميل جديد (رقم مسلسل) ---------- */
function vAdd() {
  frame(`${SEC() !== 'sup' ? secBack() : back('#search')}<div class="hello"><div><h1>➕ عميل جديد</h1><p>بياخد رقم السنة الحالية بعد آخر عميل فيها (زي <b dir="ltr" id="nxt">…</b>).</p></div><a class="btn btn-ghost" href="#sheet">＋ شيت إكسل</a></div>
  <form class="card form" id="af" style="display:grid;gap:14px;max-width:720px">
    <div class="fld"><label>اسم العميل / المشروع *</label><input id="aName" maxlength="120" required></div>
    <div class="row2"><div class="fld"><label>رقم الجوال</label><input id="aPhone" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"></div><div class="fld"><label>الحي</label><input id="aDist"></div></div>${idFld({})}
    <div class="fld geo-dd"><label>📍 لوكيشن الموقع <small class="hint">(الصق لينك جوجل ماب، أو اختار من الخريطة — بيظهر في خريطة الحجوزات، وأي حجز للعميل بياخده أوتوماتيك)</small></label><div id="aGeo"></div></div>
    <div class="fld"><label>وصف المشروع</label><input id="aType" list="aTypeL" maxlength="160" placeholder="مثلاً: فيلا سكنية دورين وملحق" autocomplete="off"><datalist id="aTypeL"><option value="فيلا سكنية"><option value="دوبلكس"><option value="فلل متلاصقة"><option value="عمارة سكنية"><option value="مجمع تجاري سكني"><option value="مبنى تجاري"><option value="استراحة"></datalist></div>
    <div class="fld"><label>📄 الرخص <small class="hint">(كل رخصة ليها مراحلها وأرقام طلباتها لوحدها)</small></label><div id="aLics" class="lic-b"></div></div>
    <details class="xf-d" open><summary>🏗 بيانات المشروع للتقرير <small class="hint">(بتتملي في التقرير لوحدها)</small></summary>${xfHtml({})}</details>
    <div class="fld sup-add"><label>🛡 نوع الإشراف <small class="hint">(اختياري — دوس على المختار تاني تشيله)</small></label>${BK.supCardsHtml('aSupT', '')}<p class="hint">العميل لما يحجز من الرابط بيظهرله بنود الإشراف على حسب النوع ده (من غير ما يظهرله اسم النوع).</p></div>
    <div class="fld"><label>📋 المراحل اللي هيحتاجها <small class="hint">(اختياري — كل بند بيتعمل طلب من غير رقم)</small></label><div id="aStg" class="sp"></div></div>
    <div class="fld"><label>👤 لمين؟ <small class="hint">(الطلبات هتروح «مهامي» عنده)</small></label><div id="aWho"></div><label class="ak-wa ak-imp" style="margin-top:6px"><input type="checkbox" id="aImp"> ⭐ مهم</label></div>
    <div class="fld"><label>ملاحظات</label><textarea id="aNotes" rows="3"></textarea></div>
    <button class="btn btn-red" id="aGo">حفظ العميل</button><p class="err" id="aErr"></p></form>`);
  TK.setStages(SXL.STAGE_COLS.map(x => x[1])); const getStg = TK.stagePicker($('#aStg')); let getWho = () => ({ kind: 'all', dept: TK.STRUCT }); TK.whoPicker($('#aWho'), tctx(), { dept: TK.STRUCT }).then(g => getWho = g).catch(() => { });
  const getLics = licBox($('#aLics'), []); xfInit($('#af')); const aG = LP.locField($('#aGeo'), { note: 'حدد مكان المشروع — حجوزات العميل هتظهر عليه في خريطة الحجوزات' });
  let aSup = ''; $('#aSupT').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; aSup = aSup === b.dataset.v ? '' : b.dataset.v; $('#aSupT').querySelectorAll('[data-v]').forEach(x => { x.classList.toggle('on', x.dataset.v === aSup); x.setAttribute('aria-pressed', x.dataset.v === aSup); }); };
  loadClients().then(L => { const y = CD.nowYear(); $('#nxt').textContent = `${y}/${CD.maxInYear(L, y) + 1}`; }).catch(() => { });
  $('#af').onsubmit = async e => {
    e.preventDefault(); const name = $('#aName').value.trim(); if (name.length < 2) return $('#aErr').textContent = 'اكتب اسم العميل';
    const ph = F.toEn($('#aPhone').value).replace(/\D/g, ''), lics = getLics(), lic = (lics[0] || {}).no || '', xf = xfGet($('#af'));
    try { const cl = await loadClients(true); const dup = cl.find(c => lics.some(L => (c.licenses || []).some(l => l.no === L.no)) || norm(c.name) === norm(name)); if (dup && !confirm(`في عميل مسجّل بنفس ${lic && (dup.licenses || []).some(l => l.no === lic) ? 'رقم الرخصة' : 'الاسم'}: رقم ${CD.label(dup)} — ${dup.name}\nتضيف عميل جديد برضه؟`)) { location.hash = '#c/' + dup.no; return; } } catch (x) { }
    $('#aGo').disabled = true; $('#aGo').textContent = 'جارٍ الحفظ…';
    try {
      let L0 = []; try { L0 = await loadClients(true); } catch (x) { }
      const Y = CD.nowYear();
      const [no, code] = await F.runTransaction(db, async tx => {
        const mref = F.doc(db, 'meta', 'counters'); const m = await tx.get(mref); const md = m.exists() ? m.data() : {}; const n = (md.clientNo || 0) + 1;
        const yn = Math.max(md['y' + Y] || 0, CD.maxInYear(L0, Y)) + 1, code = `${Y}/${yn}`;
        const c = { no: n, codes: [code], year: Y, name, type: $('#aType').value.trim(), district: $('#aDist').value.trim(), licenses: lics, ...xf, service: '', serviceYear: '', phones: ph, notes: $('#aNotes').value.trim(), occupancy: '', stages: {}, refs: [], reportsCount: 0, ...(aSup ? { supType: aSup } : {}), ...(aG.get() ? { geo: aG.get(), geoFrom: 'office', geoAt: Date.now() } : {}), createdAt: F.serverTimestamp(), createdBy: me.uid, createdByName: isOwner ? 'المالك' : (emp && emp.name) || '' };
        c.search = [n, code, norm(name), ...lics.map(l => l.no), ...plSplit(xf.plot)].filter(Boolean).join(' ');
        tx.set(mref, { clientNo: n, ['y' + Y]: yn }, { merge: true }); tx.set(F.doc(db, 'clients', String(n)), c); return [n, code];
      });
      dropCache(); const stg = getStg(), who = getWho();
      // v19.12: إشعار لقسم الإتمام كله وقسم المعماري كله · والبنود تتعمل طلبات في «مهامي» عند المدير (أو اللي اخترته)
      { const nt = { kind: 'client', title: `🆕 عميل جديد: ${name}${stg.length ? ` — ${stg.length} ${stg.length === 1 ? 'بند' : 'بنود'}` : ''} — أضافه ${byNm()}`, body: [code, stg.slice(0, 6).join('، ') + (stg.length > 6 ? ' …' : ''), $('#aType').value.trim()].filter(Boolean).join(' · '), url: `supervision.html#c/${no}`, by: me.uid }; TK.notify(F, db, { ...nt, to: 'd:' + TK.STRUCT }); TK.notify(F, db, { ...nt, to: 'd:المعماري' }); }
      if (stg.length) { try { await TK.createTasks(tctx({ code }), { no, code, name }, stg, who, $('#aImp').checked, '🆕 مع إضافة العميل'); } catch (x) { toast(F.authMsg(x), 1); } } TK.actNote(tctx(), TK.SUP, `🆕 ${byNm()} ضاف عميل جديد ${code}`, name, `supervision.html#c/${no}`); toast('اتضاف العميل رقم ' + code + ' ✓'); location.hash = '#c/' + no;
    } catch (x) { $('#aErr').textContent = F.authMsg(x); $('#aGo').disabled = false; $('#aGo').textContent = 'حفظ العميل'; }
  };
}

/* ---------- v16.7: شيت الإكسل بنفس شكل شيت الشركة (ورقة لكل سنة) ---------- */
async function exportExcel() {
  const b = $('#xl'); b.disabled = true; const t0 = b.textContent; b.textContent = 'جارٍ التجهيز…';
  try { const cl = await loadClients(true); let more = []; try { b.textContent = 'جارٍ تجميع الطلبات والتقارير…'; more = await TK.recordSheets(tctx()); } catch (x) { console.warn('rec', x); }
    { const RS = await TK.reqStatuses(F, db); cl.forEach(c => { const x = RS[String(c.no)]; if (x) c.reqSt = x.t; }); } { const FS = await TK.flowStatuses(F, db, cl); cl.forEach(c => { c.flSt = FS[String(c.no)] || ''; }); } const r = await SXL.exportSheet(cl, more, { F, db, toast }); toast(r && r.template ? 'اتنزّل شيتك محدّث بنفس التنسيق ✓' : 'اتنزّل الشيت ✓ (لسه مفيش نسخة من شيتك — اعمل استيراد مرة)'); } catch (e) { console.error(e); toast(F.authMsg(e), 1); }
  b.disabled = false; b.textContent = t0;
}
async function importExcel(file, after) {
  const L = await loadClients(true); let plan = null;
  SXL.importSheet(file, L, { F, db, toast, me, byName: byNm(), onPlan: p => plan = p, afterImport: (C, onP) => TK.syncXlTasks(tctx({ colorOf: SXL.clientColor }), C, SXL.STAGE_COLS.map(x => x[1]), onP), done: () => { dropCache(); if (plan) TK.actNote(tctx(), TK.SUP, `📊 ${byNm()} حفظ شيت الإكسل`, `${plan.add.length} عميل جديد · ${plan.upd.filter(u => !u.quiet).length} اتحدّث`, 'supervision.html#sheet'); if (plan && plan.add.length) TK.notify(F, db, { to: 'd:' + TK.STRUCT, kind: 'client', title: `🆕 ${plan.add.length} عميل جديد من شيت الإكسل`, body: plan.add.slice(0, 6).map(a => a.p.name).join('، '), url: 'supervision.html#search', by: me.uid }); after ? after() : vHome(); } });
}

/* ---------- router ---------- */
function route() {
  if (!me) return; let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { }
  if (!route._stg) { route._stg = 1; BK.loadStages(tctx()); } // v19.17: بنود الإشراف المتعدّلة
  if (['', 'my', 'follow', 'tasks', 'open', 'bystage', 'bookings', 'new', 'map'].includes(h)) setSec('sup'); TK.setStages(SXL.STAGE_COLS.map(x => x[1])); if (h === 'struct') setSec('struct');
  if (h.startsWith('t/')) { const sS = SEC() === 'struct'; frame(`${sS ? back('#struct', 'قسم الإتمام') : back(canSup() ? '#follow' : 'portal.html', canSup() ? 'متابعة الطلبات' : 'البوابة')}<div id="tkV">${LOADING('جارٍ التحميل…')}</div>`); return TK.vTask($('#tkV'), h.slice(2), tctx()); }
  if (h === 'grid') { frame(`<div id="grV"></div>`); $('main.shell').classList.add('xs-full'); return GR.vGrid($('#grV'), tctx()); }
  if (h === 'map' && (canSup() || isMgr())) { frame(`<div id="mpV"></div>`); $('main.shell').classList.add('xs-full'); return MP.vMap($('#mpV'), tctx()); }
  if (h === 'follow' || h === 'tasks' || h === 'open') markSeen('fl'); if (h === 'my') markSeen('my'); if (h === 'struct') markSeen('struct');
  if (h === 'my') { frame(`${back(canSup() ? '#' : 'portal.html', canSup() ? 'الإشراف' : 'البوابة')}<div id="tkV"></div>`); return TK.vFollow($('#tkV'), tctx(), 'mt', TK.SUP); } if (h === 'bystage') markSeen('bs'); if (h === 'bookings') markSeen('bk'); if (h === 'sheet') markSeen('add');
  if (h === 'struct') { frame(`${back('portal.html', 'البوابة')}<div class="hello dept-h"><div><h1>🏛️ قسم الإتمام</h1><p>طلبات المراحل ومتابعتها — المهام المسندة للقسم وحالتها.</p></div></div>${canSup() || can('struct') ? '<div class="big2"><a class="bigbtn red" href="#add"><span>➕</span><b>إضافة عميل</b><small>رقم مسلسل جديد للسنة</small></a><a class="bigbtn" href="#search"><span>🔍</span><b>ابحث عن عميل</b><small>بالرقم أو الاسم أو الرخصة</small></a></div>' : ''}<div id="tkV"></div>`); return TK.vFollow($('#tkV'), tctx(), isMgr() ? undefined : 'mt', TK.STRUCT); }
  if (h === 'tasks' || h === 'follow') { frame(`${back(canSup() ? '#' : 'portal.html')}<div id="tkV"></div>`); return TK.vFollow($('#tkV'), tctx()); }
  if (h === 'bystage') { if (!canSup()) return; frame(`${back('#')}<div id="tkV"></div>`); $('main.shell').classList.add('xs-full'); return BS.vByStage($('#tkV'), tctx()); }
  if (h === 'open') { frame(`${back(canSup() ? '#' : 'portal.html')}<div id="tkV"></div>`); return TK.vFollow($('#tkV'), tctx(), 'open'); }
  if (!canSup() && (can('struct') || can('arch')) && (h === 'search' || h.startsWith('c/'))) { if (h === 'search') return vSearch(false); return vClient(+h.slice(2)); }
  if (!canSup() && !((can('struct') || can('arch')) && (h === 'add' || h === 'sheet'))) { frame(`${back('portal.html', 'البوابة')}<div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p style="color:var(--mut);margin-top:8px">الإشراف محتاج صلاحية من المالك.</p><a class="btn btn-ghost" href="#tasks" style="margin-top:14px">📌 الطلبات المحوّلة ليا</a></div>`); return; }
  if (h === 'search') return vSearch(false);
  if (h === 'new') return vSearch(true);
  if (h === 'add') return vAdd();
  if (h === 'sheet') { frame(`${secBack('#')}<div id="shV"></div>`); $('main.shell').classList.add('xs-full');
    const fb = el => SHT.vSheet(el, { F, db, toast, loadClients, dropCache, me, byName: byNm(), canUpload: isOwner || canSup(), onUpload: f => importExcel(f, () => route()), onAdded: L => TK.notify(F, db, { to: 'd:' + TK.STRUCT, kind: 'client', title: `🆕 ${L.length} عميل جديد`, body: L.slice(0, 6).join('، '), url: 'supervision.html#search', by: me.uid }) });
    return SXE.vSheetX($('#shV'), { F, db, toast, loadClients, isOwner, me, emp, canUpload: isOwner || canSup(), onUpload: f => importExcel(f, () => route()), importFile: (f, after) => importExcel(f, after), fallback: fb }); }
  if (h === 'bookings') { frame(`${back('#')}<div id="bkV"></div>`); return BK.vBookings($('#bkV'), tctx()); }
  if (h.startsWith('c/')) return vClient(+h.slice(2));
  vHome();
}
// v19.17: زرار الرجوع بيرجّع للصفحة اللي كنت فيها (بنفس مكان الصفحة) — ولو مفيش صفحة قبلها بيروح للّينك الأصلي
const NAV = { get: () => { try { return JSON.parse(sessionStorage.getItem('sh.nav') || '[]'); } catch (e) { return []; } }, set: L => { try { sessionStorage.setItem('sh.nav', JSON.stringify(L.slice(-40))); } catch (e) { } } };
let navCur = location.hash, navY = 0, navBack = null;
addEventListener('scroll', () => { navY = scrollY; }, { passive: true });
document.addEventListener('click', e => { const a = e.target.closest('a[data-back]'); if (!a || e.ctrlKey || e.metaKey) return; const href = a.getAttribute('href') || ''; if (!href.startsWith('#')) return; /* v19.35: صفحة تانية (البوابة) ⇒ تروح لها على طول */ const L = NAV.get(); if (!L.length || (L[L.length - 1].h || '#') !== href) return; /* المكتوب على الزرار مش الصفحة اللي قبلها ⇒ يروح للمكتوب */ e.preventDefault(); const p = L.pop(); NAV.set(L); navBack = p; if (p.h === location.hash) { route(); setTimeout(() => scrollTo(0, p.y || 0), 60); } else location.hash = p.h || '#'; });
addEventListener('hashchange', () => { const L = NAV.get();
  if (navBack) { navCur = location.hash; route(); const y = navBack.y || 0; navBack = null; [60, 300, 900].forEach(t => setTimeout(() => scrollTo(0, y), t)); return; }
  if (navCur !== location.hash) { L.push({ h: navCur || '#', y: navY }); NAV.set(L); } navCur = location.hash; route(); scrollTo(0, 0); });
F.onAuthStateChanged(auth, async u => {
  unsubs.forEach(x => x()); unsubs = [];
  if (!u) { location.replace('portal.html'); return; }
  me = u; isOwner = await F.ownerOf(u.uid); const VAx = await VA.resolve(u, isOwner); if (VAx) { me = VAx.me; emp = VAx.emp; isOwner = false; VA.banner(); }
  if (isOwner) { try { localStorage.setItem('sh.staff', '1'); } catch (e) { } }
  if (!isOwner && !VAx) { try { const s = await F.getDoc(F.doc(db, 'employees', u.uid)); emp = s.exists() ? s.data() : null; } catch (e) { emp = null; } if (emp) { try { localStorage.setItem('sh.staff', '1'); } catch (e) { } } }
  if (!VAx) TK.syncMyPhone(F, db, me, emp);
  if (!canSup() && !emp) { frame(`${back('portal.html', 'البوابة')}<div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p style="color:var(--mut);margin-top:8px">الإشراف محتاج صلاحية من المالك.</p></div>`); return; }
  route();
});

// v17.2: «⚠️ رقم مكرر» بتفتح مين عليه نفس الرقم · «🔧 تصليح الأرقام المكررة»
document.addEventListener('click', e => { const d = e.target.closest('[data-dup]'), a = e.target.closest('#dpAll'); if (!d && !a) return; e.preventDefault(); e.stopPropagation();
  const cx = tctx({ canFix: isOwner || seeAll(), done: () => { dropCache(); route(); } });
  if (a) return DP.repairModal(cx); loadClients().then(L => { const c = L.find(x => +x.no === +d.dataset.dup); if (c) DP.dupModal(c, cx); }); }, true);
