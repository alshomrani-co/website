// v19.25: قسم المساحة — «💰 شيت الدفعات»: كل مهندس ليه شيت عملاء بالمبلغ المتفق عليه والدفعات
// مطالبة ← «تم الدفع» ← إيصال بالختم والتوقيع (PDF واتساب) · فلاتر · مدير القسم يحدد مين يضيف معاه · إكسل (تنزيل / تحميل بالباسورد) · الحذف بباسورد الموظف
import * as PS from './pdfshare.js?v=19.41';
import * as SM from './selmode.js?v=19.41';
import * as GR from './greet.js?v=19.41';
import { xlsx } from './xlsx-lite.js?v=19.41';
import { readBook } from './sup-xl.js?v=19.41';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nrm = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
export const num = v => { const x = parseFloat(String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; };
export const money = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('en-US');
const dKey = t => new Date((+t || Date.now()) + 3 * 36e5).toISOString().slice(0, 10);
const dAr = t => { const [y, m, d] = dKey(t).split('-'); return `${d}/${m}/${y}`; };
const MGR_DEPT = 'المساحة';
export const TX_TYPES = ['رفع مساحي', 'تحديد أركان', 'تجزئة', 'دمج', 'فرز', 'تحديث صك', 'تعديل حدود وأطوال', 'مطابقة صك', 'شهادة إطلاق', 'قرار مساحي', 'تخطيط', 'أخرى'];
const OFFICE = { cr: '1010786222', mob: '0570086833' };

// الحسابات
export const paidOf = c => (c.pays || []).filter(p => p.st === 'paid').reduce((s, p) => s + num(p.amt), 0);
export const reqOf = c => (c.pays || []).filter(p => p.st === 'req').reduce((s, p) => s + num(p.amt), 0);
export const restOf = c => Math.max(0, num(c.total) - paidOf(c));
export function sums(L) { const o = { n: L.length, total: 0, paid: 0, rest: 0, req: 0 }; L.forEach(c => { o.total += num(c.total); o.paid += paidOf(c); o.rest += restOf(c); o.req += reqOf(c); }); o.pct = o.total ? Math.round(o.paid / o.total * 100) : 0; return o; }

// تفقيط (المبلغ بالحروف)
const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const HUN = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
const u999 = n => { const h = Math.floor(n / 100), r = n % 100, P = []; if (h) P.push(HUN[h]); if (r) P.push(r < 20 ? ONES[r] : (r % 10 ? ONES[r % 10] + ' و' : '') + TENS[Math.floor(r / 10)]); return P.join(' و'); };
const scale = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? u999(n) + ' ' + few : u999(n) + ' ' + many;
export function tafqit(v) { let n = Math.floor(+v || 0); if (!n) return 'صفر ريال'; const P = [];
  const m = Math.floor(n / 1e6); n %= 1e6; const t = Math.floor(n / 1000); n %= 1000;
  if (m) P.push(scale(m, 'مليون', 'مليونان', 'ملايين', 'مليون')); if (t) P.push(scale(t, 'ألف', 'ألفان', 'آلاف', 'ألف')); if (n) P.push(u999(n));
  return P.join(' و') + ' ريال سعودي فقط لا غير'; }

/* ================= تأكيد بباسورد الحساب (الموظف نفسه أو المالك) ================= */
function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card bk-box">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); return { ov, close, $: s => ov.querySelector(s), $$: s => [...ov.querySelectorAll(s)] }; }
export function pwGuard(ctx, what, go = '🗑 حذف') {
  const { F } = ctx, u = F.auth && F.auth.currentUser; if (!u) return Promise.resolve(false);
  const pwd = (u.providerData || []).some(p => p.providerId === 'password'), goog = (u.providerData || []).some(p => p.providerId === 'google.com');
  return new Promise(res => { const M = modal(`<h3>🔒 تأكيد بالباسورد</h3><p class="hint">${esc(what)}</p>${pwd ? '<div class="fld"><label>باسورد حسابك</label><input class="in" type="password" id="pgP" autocomplete="current-password" dir="ltr"></div>' : ''}<p class="err" id="pgE"></p>
    <div class="xl-acts">${pwd ? `<button class="btn btn-red" id="pgGo">${go}</button>` : ''}${goog ? '<button class="btn btn-ghost" id="pgG">تأكيد بحساب Google</button>' : ''}<button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    let done = false; const fin = v => { if (done) return; done = true; M.close(); res(v); }; M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) fin(false); });
    const bad = e => { M.$('#pgE').textContent = /wrong-password|invalid-credential|invalid-login/.test(String(e && e.code)) ? 'الباسورد غلط' : (F.authMsg ? F.authMsg(e) : String(e)); };
    const b = M.$('#pgGo'); if (b) { const P = M.$('#pgP'); setTimeout(() => P.focus(), 50); P.onkeydown = e => { if (e.key === 'Enter') b.click(); };
      b.onclick = async () => { if (!P.value) return P.focus(); b.disabled = true; try { await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, P.value)); fin(true); } catch (e) { bad(e); b.disabled = false; } }; }
    const g = M.$('#pgG'); if (g) g.onclick = async () => { try { await F.reauthenticateWithPopup(u, new F.GoogleAuthProvider()); fin(true); } catch (e) { bad(e); } };
  });
}

/* ================= الحالة ================= */
let C = null; // ctx
const isMgr = () => C.isOwner || (C.emp && C.emp.mgr === MGR_DEPT);
const myName = () => C.isOwner ? 'المالك' : (C.emp && C.emp.name) || '';
let SHEETS = {}; // uid → sheet doc
async function loadSheets() { const { F, db } = C; SHEETS = {};
  try { const s = await F.getDocs(F.collection(db, 'svpsheets')); s.docs.forEach(d => SHEETS[d.id] = { id: d.id, ...d.data() }); } catch (e) { }
  const u = C.me.uid; if (!SHEETS[u] && !C.isOwner && !C.viewAs) { const d = { uid: u, name: myName(), members: [], names: { [u]: myName() }, at: Date.now() }; try { await F.setDoc(F.doc(db, 'svpsheets', u), d); SHEETS[u] = { id: u, ...d }; } catch (e) { } }
  else if (SHEETS[u] && SHEETS[u].name !== myName() && myName() && !C.isOwner) { try { await F.updateDoc(F.doc(db, 'svpsheets', u), { name: myName(), ['names.' + u]: myName() }); SHEETS[u].name = myName(); } catch (e) { } } }
const canSheet = s => isMgr() || s === C.me.uid || ((SHEETS[s] || {}).members || []).includes(C.me.uid);
const sheetName = s => (SHEETS[s] || {}).name || 'شيت';
async function loadClients(s) { const { F, db } = C; const q = s ? F.query(F.collection(db, 'svpay'), F.where('sheet', '==', s)) : F.collection(db, 'svpay');
  const r = await F.getDocs(q); return r.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.at || 0) - (a.at || 0)); }

export async function route(h, ctx) {
  C = ctx; const p = h.split('/'); // pay · pay/<s> · pay/<s>/c/<id>
  await loadSheets();
  if (p.length === 1) return vSheets();
  const s = p[1]; if (!canSheet(s)) { C.frame(`${C.back('#pay', 'شيت الدفعات')}<div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p class="hint">الشيت ده مش بتاعك — مدير القسم هو اللي يضيفك فيه.</p></div>`); return; }
  if (p[2] === 'c') return vClient(s, p[3]);
  return vSheet(s);
}

/* ================= الشيتات ================= */
async function vSheets() {
  const mine = Object.values(SHEETS).filter(x => canSheet(x.id));
  if (!isMgr() && mine.length <= 1) { location.replace('#pay/' + C.me.uid); return; }
  C.frame(`${C.back('#', 'قسم المساحة')}<h1 class="sv-h">💰 شيتات الدفعات</h1><p class="desc">${isMgr() ? 'كل شيتات مهندسين القسم — وتوتل القسم كله.' : 'شيتك والشيتات اللي مدير القسم ضافك فيها.'}</p>
    <div id="spK"></div><div class="sp-row">${isMgr() ? `<button class="btn btn-red sm" id="spMy">${SHEETS[C.me.uid] ? '💰 شيتي' : '＋ شيت ليّا (أضيف عملاء بنفسي)'}</button>` : ''}<button class="btn btn-ghost sm" id="spX">⬇ إكسل القسم كله</button></div><div class="list" id="spL"><p class="empty">جارٍ التحميل…</p></div>`);
  let all = []; try { all = isMgr() ? await loadClients(null) : (await Promise.all(mine.map(x => loadClients(x.id)))).flat(); } catch (e) { $('#spL').innerHTML = `<p class="empty">${esc(C.F.authMsg(e))}</p>`; return; }
  $('#spK').innerHTML = kpis(sums(all));
  const L = (isMgr() ? Object.values(SHEETS) : mine).map(x => ({ x, S: sums(all.filter(c => c.sheet === x.id)) })).sort((a, b) => b.S.total - a.S.total);
  $('#spL').innerHTML = L.length ? L.map(({ x, S }) => `<a class="li" href="#pay/${esc(x.id)}"><span class="cno">💰</span><div class="main"><b>${esc(x.name || 'شيت')}${x.id === C.me.uid ? ' <em class="sp-t n">شيتي</em>' : ''}</b><span>${S.n} عميل · متفق ${money(S.total)} · مدفوع ${money(S.paid)} · <b style="color:#c01818">باقي ${money(S.rest)}</b>${(x.members || []).length ? ` · 👥 ${(x.members || []).length}` : ''}</span></div><span class="chip ${S.pct >= 80 ? 'ok' : S.pct >= 40 ? 'warn' : 'red'}">${S.pct}%</span></a>`).join('') : '<p class="empty">لسه مفيش شيتات — أول ما أي مهندس يفتح «شيت الدفعات» بيتعمله شيت.<br>عايز تضيف عميل بنفسك؟ دوس «＋ شيت ليّا» فوق، أو افتح شيت أي مهندس ودوس «＋ عميل جديد».</p>';
  $('#spX').onclick = () => exportXl(all, 'القسم كله');
  // v19.28: المالك/المدير يقدر يعمل شيت باسمه ويضيف عملاء بنفسه (العملاء بيتضافوا جوه أي شيت ← «＋ عميل جديد»)
  const my = $('#spMy'); if (my) my.onclick = async () => { const u = C.me.uid; if (!SHEETS[u]) { if (C.viewAs) return C.toast('وضع العرض — مينفعش', 1); my.disabled = true;
    const d = { uid: u, name: myName(), members: [], names: { [u]: myName() }, at: Date.now() }; try { await C.F.setDoc(C.F.doc(C.db, 'svpsheets', u), d); } catch (e) { my.disabled = false; return C.toast(C.F.authMsg(e), 1); } }
    location.hash = '#pay/' + u; };
}
const kpis = S => `<div class="sp-k"><div><small>إجمالي المتفق عليه</small><b>${money(S.total)}</b></div><div class="g"><small>المدفوع</small><b>${money(S.paid)}</b></div><div class="r"><small>الباقي على العملاء</small><b>${money(S.rest)}</b></div><div><small>مطالبات مستنية</small><b>${money(S.req)}</b></div></div>`;

/* ================= شيت مهندس ================= */
let F_ = { pay: 'all', kind: '', st: '', fol: '', q: '' };
async function vSheet(s) {
  const sh = SHEETS[s] || { id: s, name: 'شيت' };
  C.frame(`${C.back('#pay', 'الشيتات')}<h1 class="sv-h">💰 شيت الدفعات — ${esc(sh.name || '')}</h1>
    <div id="spK"></div>
    <div class="sp-row"><a class="btn btn-red" href="#pay/${esc(s)}/c/new">＋ عميل جديد</a><button class="btn btn-ghost sm" id="spX">⬇ تنزيل الشيت (إكسل)</button><button class="btn btn-ghost sm" id="spI">⬆ تحميل شيت</button><button class="btn btn-ghost sm" id="spT">📄 نموذج إكسل فاضي</button>${isMgr() ? '<button class="btn btn-ghost sm" id="spM">👥 مين يضيف في الشيت</button><button class="btn btn-ghost sm" id="spB">🖋 الختم والتوقيع</button>' : ''}</div>
    <div class="sp-f" id="spF1">${[['all', 'الكل'], ['unpaid', '💸 لسه مدفعش'], ['paid', '✓ مدفوع كامل'], ['req', '⏳ عليه مطالبة']].map(([k, l]) => `<button type="button" data-pay="${k}">${l} <i data-n="${k}"></i></button>`).join('')}</div>
    <div class="sp-f" id="spF2">${[['', 'جديد وقديم'], ['new', '🆕 جديد'], ['old', '📁 قديم']].map(([k, l]) => `<button type="button" data-kind="${k}">${l}</button>`).join('')}<span class="sp-sep"></span>${[['', 'كل الحالات'], ['w', '🔨 شغالة'], ['d', '✅ خلصت']].map(([k, l]) => `<button type="button" data-st="${k}">${l}</button>`).join('')}<select class="in sp-fol" id="spFol"><option value="">كل الموظفين (تابع مين)</option></select></div>
    <input class="in" id="spQ" placeholder="🔍 بحث بالاسم أو رقم العميل أو رقم المعاملة" value="${esc(F_.q)}">
    <h3 class="sec-t" id="spH">العملاء</h3><div class="list" id="spL"><p class="empty">جارٍ التحميل…</p></div>`);
  let L = []; try { L = await loadClients(s); } catch (e) { $('#spL').innerHTML = `<p class="empty">${esc(C.F.authMsg(e))}</p>`; return; }
  const fols = [...new Set(L.map(c => c.follow).filter(Boolean))]; $('#spFol').innerHTML += fols.map(f => `<option ${F_.fol === f ? 'selected' : ''}>${esc(f)}</option>`).join('');
  const T = { all: () => true, unpaid: c => restOf(c) > 0, paid: c => num(c.total) > 0 && restOf(c) <= 0, req: c => reqOf(c) > 0 };
  const view = () => { const q = nrm(F_.q).trim(); return L.filter(T[F_.pay]).filter(c => (!F_.kind || (c.kind || 'new') === F_.kind) && (!F_.st || (c.done ? 'd' : 'w') === F_.st) && (!F_.fol || c.follow === F_.fol) && (!q || q.split(/\s+/).every(w => nrm([c.name, c.phone, c.txNo, c.txType, c.follow].join(' ')).includes(w)))); };
  const paint = () => {
    $$('#spF1 [data-pay]').forEach(b => { b.classList.toggle('on', b.dataset.pay === F_.pay); b.querySelector('i').textContent = L.filter(T[b.dataset.pay]).length; });
    $$('#spF2 [data-kind]').forEach(b => b.classList.toggle('on', b.dataset.kind === F_.kind)); $$('#spF2 [data-st]').forEach(b => b.classList.toggle('on', b.dataset.st === F_.st));
    const V = view(); $('#spK').innerHTML = kpis(sums(V));
    $('#spL').innerHTML = V.length ? V.map(c => { const pd = paidOf(c), t = num(c.total), r = restOf(c), pc = t ? Math.min(100, Math.round(pd / t * 100)) : 0;
      return `<a class="li sp-c" data-sid="${esc(c.id)}" href="#pay/${esc(s)}/c/${esc(c.id)}"><div class="main"><b>${esc(c.name || 'بدون اسم')} ${c.kind === 'old' ? '<em class="sp-t o">قديم</em>' : '<em class="sp-t n">جديد</em>'}${c.done ? '<em class="sp-t d">✅ خلصت</em>' : '<em class="sp-t w">🔨 شغالة</em>'}${t && r <= 0 ? '<em class="sp-t d">✓ مدفوع</em>' : ''}${reqOf(c) ? `<em class="sp-t w">⏳ مطالبة ${money(reqOf(c))}</em>` : ''}</b>
        <span>${esc([c.txType, c.txNo && 'معاملة ' + c.txNo, c.phone && 'عميل ' + c.phone, c.follow && 'تابع: ' + c.follow].filter(Boolean).join(' · '))}</span>
        <div class="sp-bar"><i style="width:${pc}%"></i></div><span class="sp-m"><span>مدفوع <b>${money(pd)}</b> من <b>${money(t)}</b></span>${r > 0 ? `<span class="r">باقي <b>${money(r)}</b></span>` : `<span class="g">خالص ✓</span>`}</span></div></a>`; }).join('')
      : `<p class="empty">${L.length ? 'مفيش عملاء بالفلتر ده' : 'لسه مفيش عملاء — دوس «＋ عميل جديد» أو «⬆ تحميل شيت».'}</p>`;
  };
  $('#spF1').onclick = e => { const b = e.target.closest('[data-pay]'); if (b) { F_.pay = b.dataset.pay; paint(); } };
  $('#spF2').onclick = e => { const k = e.target.closest('[data-kind]'), t = e.target.closest('[data-st]'); if (k) F_.kind = k.dataset.kind; if (t) F_.st = t.dataset.st; if (k || t) paint(); };
  $('#spFol').onchange = e => { F_.fol = e.target.value; paint(); }; $('#spQ').oninput = e => { F_.q = e.target.value; paint(); };
  $('#spX').onclick = () => exportXl(view(), sh.name || ''); $('#spI').onclick = () => importXl(s, () => vSheet(s));
  if ($('#spM')) $('#spM').onclick = () => membersUI(s);
  if ($('#spB')) $('#spB').onclick = brandUI;
  $('#spT').onclick = () => PS.download(xlsx([{ name: 'العملاء', rows: [['اسم العميل', 'رقم العميل', 'نوع المعاملة', 'رقم المعاملة', 'تابع مين', 'الحالة (شغالة / خلصت)', 'جديد / قديم', 'المتفق عليه', 'المدفوع', 'ملاحظات'], ['مثال: محمد عبدالله', '0501234567', 'رفع مساحي', '4471236', 'م/ أحمد', 'شغالة', 'قديم', 5000, 2000, '']] }]), 'نموذج شيت الدفعات.xlsx');
  paint();
  SM.attach({ list: $('#spL'), btnHost: $('#spH'), noun: 'عميل متعلّم', actions: [
    { l: '✅ خلصت', run: async ids => bulkUpd(ids, { done: true }, L, paint) }, { l: '📁 قديم', run: async ids => bulkUpd(ids, { kind: 'old' }, L, paint) }, { l: '🆕 جديد', run: async ids => bulkUpd(ids, { kind: 'new' }, L, paint) },
    { l: '🗑 حذف', cls: 'd', run: async ids => { const X = L.filter(c => ids.includes(c.id)); if (!await pwGuard(C, `حذف ${X.length} عميل من الشيت بدفعاتهم: ${X.slice(0, 6).map(c => c.name).join('، ')}`)) return false;
      try { const wb = C.F.writeBatch(C.db); ids.forEach(id => wb.delete(C.F.doc(C.db, 'svpay', id))); await wb.commit(); for (let i = L.length - 1; i >= 0; i--) if (ids.includes(L[i].id)) L.splice(i, 1); paint(); C.toast(`اتحذف ${ids.length} عميل ✓`); return true; } catch (e) { C.toast(C.F.authMsg(e), 1); return false; } } }] });
}
async function bulkUpd(ids, ch, L, paint) { try { const wb = C.F.writeBatch(C.db); ids.forEach(id => wb.update(C.F.doc(C.db, 'svpay', id), { ...ch, upd: Date.now() })); await wb.commit(); L.forEach(c => { if (ids.includes(c.id)) Object.assign(c, ch); }); paint(); C.toast(`اتعدّل ${ids.length} عميل ✓`); return true; } catch (e) { C.toast(C.F.authMsg(e), 1); return false; } }

/* ---------- مدير القسم: مين يضيف معاه في الشيت ---------- */
async function membersUI(s) {
  const { F, db } = C, sh = SHEETS[s] || { members: [] }; let E = [];
  try { const q = C.isOwner ? F.collection(db, 'employees') : F.query(F.collection(db, 'employees'), F.where('dept', '==', MGR_DEPT)); E = (await F.getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() })).filter(e => e.active !== false && e.id !== s && (e.dept === MGR_DEPT || (e.mods || []).includes('survey'))); } catch (e) { C.toast(F.authMsg(e), 1); return; }
  const on = new Set(sh.members || []);
  const M = modal(`<h3>👥 مين يضيف ويشوف شيت «${esc(sh.name || '')}»</h3><p class="hint">صاحب الشيت ومدير القسم والمالك بيشوفوه دايماً. اللي تعلّمه هنا يقدر يضيف عملاء ودفعات ويشوف الشيت.</p>
    <div class="sp-mem">${E.length ? E.map(e => `<label><input type="checkbox" value="${esc(e.id)}" ${on.has(e.id) ? 'checked' : ''}><b>${esc(e.name || '')}</b><small>${esc(e.dept || '')}</small></label>`).join('') : '<p class="empty">مفيش موظفين تانيين في القسم</p>'}</div>
    <div class="xl-acts"><button class="btn btn-red" id="mmS">حفظ</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) M.close(); });
  M.$('#mmS').onclick = async () => { const ids = M.$$('.sp-mem input:checked').map(i => i.value), names = { ...(sh.names || {}) }; ids.forEach(id => { const e = E.find(x => x.id === id); if (e) names[id] = e.name || ''; });
    try { await F.setDoc(F.doc(db, 'svpsheets', s), { members: ids, names, membersBy: myName(), membersAt: Date.now() }, { merge: true }); sh.members = ids; sh.names = names; M.close(); C.toast('اتحفظ ✓'); } catch (e) { C.toast(F.authMsg(e), 1); } };
}

/* ================= العميل والدفعات ================= */
const blank = s => ({ sheet: s, txType: '', name: '', phone: '', follow: '', txNo: '', done: false, kind: 'new', total: '', note: '', pays: [] });
async function vClient(s, id) {
  const { F, db } = C; let c = blank(s), isNew = id === 'new';
  if (!isNew) { try { const d = await F.getDoc(F.doc(db, 'svpay', id)); if (!d.exists()) { C.frame(`${C.back('#pay/' + s, 'الشيت')}<p class="empty">العميل ده مش موجود أو اتمسح.</p>`); return; } c = Object.assign(blank(s), d.data()); } catch (e) { C.frame(`${C.back('#pay/' + s, 'الشيت')}<p class="empty">${esc(F.authMsg(e))}</p>`); return; } }
  const sh = SHEETS[s] || {}, fols = [...new Set([sh.name, ...Object.values(sh.names || {})].filter(Boolean))];
  const fld = (k, l, html) => `<div class="fld"><label>${l}</label>${html}</div>`;
  const inp = (k, ph = '', o = '') => `<input class="in" data-k="${k}" value="${esc(c[k] ?? '')}" placeholder="${esc(ph)}" ${o}>`;
  C.frame(`${C.back('#pay/' + s, 'الشيت')}<h1 class="sv-h">${isNew ? '＋ عميل جديد' : esc(c.name || 'العميل')}</h1>
    <section class="card"><div class="sv-grid">${fld('txType', 'نوع المعاملة', `<input class="in" data-k="txType" list="spTx" value="${esc(c.txType)}" placeholder="اختار أو اكتب"><datalist id="spTx">${TX_TYPES.map(t => `<option>${t}</option>`).join('')}</datalist>`)}
      ${fld('name', 'اسم العميل', inp('name', 'اسم العميل'))}${fld('phone', 'رقم العميل (الجوال)', inp('phone', '05xxxxxxxx', 'dir="ltr" inputmode="tel"'))}
      ${fld('follow', 'تابع مين', `<input class="in" data-k="follow" list="spFo" value="${esc(c.follow)}" placeholder="اسم الموظف"><datalist id="spFo">${fols.map(t => `<option>${esc(t)}</option>`).join('')}</datalist>`)}
      ${fld('txNo', 'رقم المعاملة', inp('txNo', '', 'dir="ltr"'))}
      ${fld('done', 'الحالة', `<select class="in" data-k="done"><option value="">🔨 شغالة (لسه)</option><option value="1" ${c.done ? 'selected' : ''}>✅ خلصت</option></select>`)}
      ${fld('kind', 'العميل', `<select class="in" data-k="kind"><option value="new">🆕 جديد</option><option value="old" ${c.kind === 'old' ? 'selected' : ''}>📁 قديم</option></select>`)}
      ${fld('total', '💰 القيمة الأساسية المتفق عليها (ر.س)', inp('total', '0', 'dir="ltr" inputmode="decimal"'))}</div>
      ${fld('note', 'ملاحظات', `<textarea class="in" data-k="note" rows="2">${esc(c.note || '')}</textarea>`)}
      ${isNew ? '<button class="btn btn-red" id="cSave">حفظ العميل</button>' : '<p class="hint" id="cSt">✓ أي تعديل بيتحفظ لوحده</p>'}</section>
    <div id="payB"></div>`);
  const read = () => { $$('[data-k]').forEach(e => { const k = e.dataset.k; c[k] = k === 'done' ? !!e.value : e.value; }); c.total = num(c.total) || ''; };
  let tmr = null;
  const save = async () => { read(); const data = JSON.parse(JSON.stringify({ ...c, total: num(c.total), upd: Date.now(), updBy: myName() })); delete data.id;
    if (isNew) { if (!c.name.trim()) { C.toast('اكتب اسم العميل', 1); return false; } Object.assign(data, { by: C.me.uid, byName: myName(), at: Date.now() }); const ref = F.doc(F.collection(db, 'svpay')); await F.setDoc(ref, data); id = ref.id; isNew = false; c.id = id; history.replaceState(null, '', `#pay/${s}/c/${id}`); }
    else await F.setDoc(F.doc(db, 'svpay', id), data, { merge: true });
    const st = $('#cSt'); if (st) st.textContent = '✓ اتحفظ ' + new Date().toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }); return true; };
  const safe = async () => { try { return await save(); } catch (e) { C.toast('ماتحفظش: ' + F.authMsg(e), 1); return false; } };
  $('main').addEventListener('input', e => { if (!e.target.closest('[data-k]')) return; if (e.target.dataset.k === 'total') { read(); paintPays(); } if (!isNew) { clearTimeout(tmr); tmr = setTimeout(safe, 1200); const st = $('#cSt'); if (st) st.textContent = '● تعديلات…'; } });
  $('main').addEventListener('change', e => { if (e.target.closest('[data-k]') && !isNew) { clearTimeout(tmr); safe(); } });
  const sb = $('#cSave'); if (sb) sb.onclick = async () => { sb.disabled = true; if (await safe()) { C.toast('اتحفظ العميل ✓'); vClient(s, id); } else sb.disabled = false; };

  function paintPays() {
    const b = $('#payB'); if (isNew) { b.innerHTML = '<p class="hint" style="text-align:center">احفظ العميل الأول وبعدين ضيف الدفعات.</p>'; return; }
    const pd = paidOf(c), t = num(c.total), rq = reqOf(c), r = restOf(c);
    b.innerHTML = `<section class="card"><h3>الدفعات</h3>
      <div class="sp-sum"><span>المتفق عليه <b>${money(t)}</b></span><span class="g">المدفوع <b>${money(pd)}</b></span>${rq ? `<span class="w">مطالبات <b>${money(rq)}</b></span>` : ''}<span class="r">الباقي <b>${money(r)}</b></span></div>
      ${(c.pays || []).length ? `<table class="sp-tb"><tr><th>#</th><th>التاريخ</th><th>المبلغ</th><th>الحالة</th><th></th></tr>${c.pays.map((p, i) => `<tr><td>${i + 1}</td><td>${dAr(p.paidAt || p.at)}</td><td class="n">${money(p.amt)}</td>
        <td>${p.st === 'paid' ? `<em class="sp-t d">✓ تم الدفع${p.rc ? ' · إيصال ' + esc(p.rc) : ''}</em>` : `<em class="sp-t w">⏳ ${p.sent ? 'مطالبة اتبعتت' : 'مطالبة'}</em>`}${p.note ? `<small>${esc(p.note)}</small>` : ''}</td>
        <td class="a">${p.st === 'paid' ? `<button class="btn btn-ghost sm" data-rc="${i}">🧾 الإيصال</button>` : `<button class="btn btn-ok sm" data-ok="${i}">✓ تم الدفع</button><button class="btn btn-ghost sm" data-rq="${i}">📤 مطالبة</button>`}<button class="btn btn-ghost sm" data-px="${i}" aria-label="حذف الدفعة">🗑</button></td></tr>`).join('')}</table>` : '<p class="hint">لسه مفيش دفعات.</p>'}
      <div class="sp-row"><button class="btn btn-red" id="pAdd">＋ دفعة (اكتب المبلغ)</button><button class="btn btn-ghost" id="pSt">📄 كشف حساب</button>${C.isOwner ? '' : ''}<button class="btn btn-ghost" id="cDel" style="color:#c8102e;margin-inline-start:auto">🗑 حذف العميل</button></div>
      <p class="hint">«＋ دفعة» بتسجّل المبلغ المطلوب وتقدر تبعت <b>مطالبة</b> للعميل — ولما يدفع دوس <b>«✓ تم الدفع»</b> والإيصال بيطلع جاهز بالختم والتوقيع تبعته واتساب.</p></section>`;
    $('#pAdd').onclick = addPay; $('#pSt').onclick = () => sendDoc('st', c);
    $('#cDel').onclick = async () => { if (!await pwGuard(C, `حذف العميل «${c.name}» بكل دفعاته من الشيت`)) return; try { await F.deleteDoc(F.doc(db, 'svpay', id)); C.toast('اتحذف ✓'); location.hash = '#pay/' + s; } catch (e) { C.toast(F.authMsg(e), 1); } };
    $$('[data-ok]', b).forEach(x => x.onclick = () => markPaid(+x.dataset.ok));
    $$('[data-rq]', b).forEach(x => x.onclick = () => sendDoc('req', c, c.pays[+x.dataset.rq]));
    $$('[data-rc]', b).forEach(x => x.onclick = () => sendDoc('rc', c, c.pays[+x.dataset.rc]));
    $$('[data-px]', b).forEach(x => x.onclick = async () => { const p = c.pays[+x.dataset.px]; if (!await pwGuard(C, `حذف دفعة ${money(p.amt)} ر.س${p.rc ? ' (إيصال ' + p.rc + ')' : ''} من «${c.name}»`)) return; c.pays.splice(+x.dataset.px, 1); if (await safe()) { paintPays(); C.toast('اتحذفت الدفعة ✓'); } });
  }
  function addPay() {
    const r = restOf(c) - reqOf(c);
    const M = modal(`<h3>＋ دفعة على «${esc(c.name)}»</h3><div class="fld"><label>المبلغ (ر.س)</label><input class="in sp-big" id="paA" dir="ltr" inputmode="decimal" value="${r > 0 ? r : ''}" placeholder="0"></div><div class="fld"><label>البيان (اختياري)</label><input class="in" id="paN" placeholder="مثال: الدفعة الأولى — عند الرفع"></div><p class="err" id="paE"></p>
      <div class="xl-acts"><button class="btn btn-red" id="paR">💾 حفظ وإرسال مطالبة</button><button class="btn btn-ok" id="paP">✓ اتدفع على طول</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) M.close(); }); setTimeout(() => M.$('#paA').focus(), 50);
    const go = async paid => { const a = num(M.$('#paA').value); if (!(a > 0)) { M.$('#paE').textContent = 'اكتب المبلغ'; return; } const p = { id: PS.tok(6), amt: a, note: M.$('#paN').value.trim().slice(0, 120), st: 'req', at: Date.now(), by: myName() }; c.pays = c.pays || []; c.pays.push(p); M.close();
      if (paid) return markPaid(c.pays.length - 1); if (await safe()) { paintPays(); sendDoc('req', c, p, () => { p.sent = Date.now(); safe(); paintPays(); }); } };
    M.$('#paR').onclick = () => go(false); M.$('#paP').onclick = () => go(true);
  }
  async function markPaid(i) {
    const p = c.pays[i]; if (!p || p.st === 'paid') return;
    if (!confirm(`تأكيد استلام ${money(p.amt)} ر.س من «${c.name}»؟`)) return;
    try { const y = new Date().getFullYear(); const n = await F.runTransaction(db, async tx => { const ref = F.doc(db, 'svpmeta', 'counters'); const d = await tx.get(ref); const v = ((d.exists() && d.data()['r' + y]) || 0) + 1; tx.set(ref, { ['r' + y]: v }, { merge: true }); return v; });
      Object.assign(p, { st: 'paid', paidAt: Date.now(), rc: `SV-R-${y}/${String(n).padStart(4, '0')}`, rcBy: myName() }); } catch (e) { C.toast(F.authMsg(e), 1); return; }
    if (await safe()) { paintPays(); C.toast('✓ تم الدفع — الإيصال جاهز'); sendDoc('rc', c, p); }
  }
  paintPays();
}

/* ---------- v19.26: الختم والتوقيع — بيترفعوا مرة واحدة ويفضلوا ثابتين على كل مطالبة وإيصال وكشف حساب ---------- */
// PNG بيحافظ على الشفافية (الختم من غير خلفية بيطلع فوق التوقيع طبيعي)
function imgData(file, max) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('الصورة مش مقروءة'));
  im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    let d = cv.toDataURL('image/png'); if (d.length > 400000) d = cv.toDataURL('image/webp', .9); res(d); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }
function brandUI() {
  const S = C.S = C.S || {}, cur = { stamp: S.stamp || '', mgrSig: S.mgrSig || '', mgr: S.mgr || 'م/ سعد مفرح الشمراني' };
  const box = (k, l, h) => `<div class="sp-br"><b>${l}</b><div class="pv" data-pv="${k}">${cur[k] ? `<img src="${cur[k]}" alt="">` : '<small>لسه ما اترفعش</small>'}</div><small class="hint">${h}</small><input type="file" accept="image/*" data-f="${k}" hidden><div class="sp-row"><button type="button" class="btn btn-red sm" data-up="${k}">⬆ ارفع</button><button type="button" class="btn btn-ghost sm" data-rm="${k}">شيل</button></div></div>`;
  const M = modal(`<h3>🖋 الختم والتوقيع</h3><p class="hint">بيترفعوا مرة واحدة ويفضلوا <b>ثابتين</b> على كل مطالبة وإيصال وكشف حساب (وتقارير المساحة كمان). الأفضل صورة PNG من غير خلفية.</p>
    <div class="sp-brs">${box('stamp', '🔵 ختم الشركة', 'بيتحط فوق التوقيع')}${box('mgrSig', '✍️ توقيع المدير العام', 'تحت اسم المدير')}</div>
    <div class="fld"><label>اسم المدير العام (تحت التوقيع)</label><input class="in" id="brN" value="${esc(cur.mgr)}"></div>
    <p class="hint">معاينة:</p><div class="sp-brp" id="brP"></div><p class="err" id="brE"></p>
    <div class="xl-acts"><button class="btn btn-red" id="brS">حفظ</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) M.close(); });
  const prev = () => { M.$('#brP').innerHTML = `<div class="pd-sg"><div class="m"><small>المدير العام</small><b>${esc(M.$('#brN').value)}</b>${cur.mgrSig ? `<img class="pd-sig" src="${cur.mgrSig}" alt="">` : '<i class="pd-line"></i>'}${cur.stamp ? `<img class="pd-stp" src="${cur.stamp}" alt="">` : ''}</div></div>`;
    ['stamp', 'mgrSig'].forEach(k => { M.$(`[data-pv="${k}"]`).innerHTML = cur[k] ? `<img src="${cur[k]}" alt="">` : '<small>لسه ما اترفعش</small>'; }); };
  M.$('#brN').oninput = prev;
  M.$$('[data-up]').forEach(b => b.onclick = () => M.$(`[data-f="${b.dataset.up}"]`).click());
  M.$$('[data-rm]').forEach(b => b.onclick = () => { cur[b.dataset.rm] = ''; prev(); });
  M.$$('[data-f]').forEach(i => i.onchange = async () => { const f = i.files[0]; if (!f) return; try { cur[i.dataset.f] = await imgData(f, i.dataset.f === 'stamp' ? 520 : 460); prev(); } catch (e) { M.$('#brE').textContent = e.message; } i.value = ''; });
  M.$('#brS').onclick = async () => { const b = M.$('#brS'); b.disabled = true; const d = { stamp: cur.stamp, mgrSig: cur.mgrSig, mgr: M.$('#brN').value.trim() || cur.mgr, brandBy: myName(), brandAt: Date.now() };
    try { await C.F.setDoc(C.F.doc(C.db, 'svSettings', 'main'), d, { merge: true }); Object.assign(S, d); M.close(); C.toast('اتحفظ الختم والتوقيع ✓ — ثابتين على كل الإيصالات'); } catch (e) { M.$('#brE').textContent = C.F.authMsg(e); b.disabled = false; } };
  prev();
}

/* ================= مستندات PDF: مطالبة · إيصال · كشف حساب (بالختم والتوقيع) ================= */
export function docHtml(kind, c, p) {
  const S = C.S || {}, H = S.hdr || {}, pd = paidOf(c), t = num(c.total), r = restOf(c);
  const T = { req: ['مطالبة مالية', 'Payment Request'], rc: ['إيصال استلام مبلغ', 'Payment Receipt'], st: ['كشف حساب عميل', 'Statement of Account'] }[kind];
  const no = kind === 'rc' ? p.rc : kind === 'req' ? `SV-Q-${dKey(p.at).slice(0, 4)}/${(p.id || '').toUpperCase()}` : `SV-S-${dKey().replace(/-/g, '')}`;
  const row = (a, b, cls = '') => `<tr class="${cls}"><th>${a}</th><td>${b}</td></tr>`;
  const tx = esc([c.txType, c.txNo && 'معاملة رقم ' + c.txNo].filter(Boolean).join(' · ') || '—');
  const body = kind === 'rc' ? row('استلمنا من', `<b>${esc(c.name)}</b>`) + row('مبلغ وقدره', `<b class="amt">${money(p.amt)} ر.س</b><div class="tf">${tafqit(p.amt)}</div>`) + row('وذلك عن', `${tx}${p.note ? ' — ' + esc(p.note) : ''}`) + row('تاريخ السداد', dAr(p.paidAt))
      + row('الإجمالي المتفق عليه', money(t) + ' ر.س') + row('إجمالي المدفوع', money(pd) + ' ر.س', 'g') + row('الباقي', money(r) + ' ر.س', 'r')
    : kind === 'req' ? row('السادة / العميل', `<b>${esc(c.name)}</b>`) + row('المطلوب سداده', `<b class="amt">${money(p.amt)} ر.س</b><div class="tf">${tafqit(p.amt)}</div>`) + row('وذلك عن', `${tx}${p.note ? ' — ' + esc(p.note) : ''}`)
      + row('الإجمالي المتفق عليه', money(t) + ' ر.س') + row('المدفوع حتى الآن', money(pd) + ' ر.س', 'g') + row('الباقي بعد هذه الدفعة', money(Math.max(0, r - num(p.amt))) + ' ر.س', 'r')
    : row('العميل', `<b>${esc(c.name)}</b>`) + row('المعاملة', tx) + row('الإجمالي المتفق عليه', money(t) + ' ر.س');
  const tb = kind === 'st' ? `<table class="pd-l"><tr><th>#</th><th>التاريخ</th><th>البيان</th><th>الحالة</th><th>المبلغ</th></tr>${(c.pays || []).map((x, i) => `<tr><td>${i + 1}</td><td>${dAr(x.paidAt || x.at)}</td><td>${esc(x.note || 'دفعة')}</td><td>${x.st === 'paid' ? 'مدفوع' + (x.rc ? ' · ' + esc(x.rc) : '') : 'مطالبة'}</td><td>${money(x.amt)}</td></tr>`).join('')}
      <tr class="g"><td colspan="4">إجمالي المدفوع</td><td>${money(pd)}</td></tr><tr class="r"><td colspan="4">الباقي</td><td>${money(r)}</td></tr></table>` : '';
  const stamp = S.stamp ? `<img class="pd-stp" src="${S.stamp}" alt="">` : '';
  return `<div class="pd-pg"><div class="pd-hd"><img src="${esc(S.logo || 'assets/img/mark.png')}" alt=""><div><b>${esc(H.ar || 'شركة سعد مفرح الشمراني للاستشارات الهندسية')}</b><small dir="ltr">${esc(H.en || 'Saad Al-Shamrani Engineering Consultancy')}</small><small>${esc(H.addr || 'حي العارض - الرياض')} · سجل تجاري ${OFFICE.cr} · ${OFFICE.mob}</small></div></div>
    <h1>${T[0]}<small>${T[1]}</small></h1><div class="pd-no"><span>رقم: <b dir="ltr">${esc(no)}</b></span><span>التاريخ: <b>${dAr(kind === 'rc' ? p.paidAt : kind === 'req' ? p.at : Date.now())}</b></span></div>
    <table class="pd-t">${body}</table>${tb}
    ${kind === 'req' ? '<p class="pd-n">نأمل التكرم بسداد المبلغ المذكور أعلاه، وشاكرين لكم حسن تعاونكم.</p>' : kind === 'rc' ? '<p class="pd-n">وهذا إيصال منا بذلك.</p>' : ''}
    <div class="pd-sg"><div><small>${kind === 'rc' ? 'المستلم' : 'المهندس المسؤول'}</small><b>${esc((kind === 'rc' && p.rcBy) || c.follow || myName())}</b></div><div class="m"><small>المدير العام</small><b>${esc(S.mgr || 'م/ سعد مفرح الشمراني')}</b>${S.mgrSig ? `<img class="pd-sig" src="${S.mgrSig}" alt="">` : '<i class="pd-line"></i>'}${stamp}</div></div>
    <div class="pd-ft">${esc(H.ar || 'شركة سعد مفرح الشمراني للاستشارات الهندسية')} · قسم المساحة</div></div>`;
}
async function buildPdf(kind, c, p) {
  const box = document.createElement('div'); box.className = 'pd-box'; box.innerHTML = docHtml(kind, c, p); document.body.appendChild(box);
  try { await Promise.all($$('img', box).map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); await new Promise(r => setTimeout(r, 120));
    const url = await PS.pageImage(box.firstElementChild, { ratio: 2, quality: .9 }); return await PS.pdfFromPages([url]); } finally { box.remove(); }
}
const docName = (kind, c, p) => `${{ req: 'مطالبة', rc: 'إيصال', st: 'كشف حساب' }[kind]} ${kind === 'rc' ? p.rc : ''} ${c.name || ''}`.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf';
const docMsg = (kind, c, p) => { const g = c.name ? GR.greet(c.name) + '\n' : ''; const tx = [c.txType, c.txNo && 'رقم ' + c.txNo].filter(Boolean).join(' '), r = restOf(c);
  if (kind === 'req') return `السلام عليكم ورحمة الله\n${g}\nمرفق لكم مطالبة بدفعة قدرها *${money(p.amt)} ر.س*${tx ? `\nعن معاملة: *${tx}*` : ''}\nالإجمالي المتفق عليه: *${money(num(c.total))} ر.س* — المدفوع: *${money(paidOf(c))} ر.س*\n\nبعد السداد نرسل لكم الإيصال مباشرة.\n\n*شركة سعد الشمراني للاستشارات الهندسية*`;
  if (kind === 'rc') return `السلام عليكم ورحمة الله\n${g}\nنشكركم على السداد ✓\nمرفق إيصال استلام مبلغ *${money(p.amt)} ر.س*\nرقم الإيصال: *${p.rc}*${tx ? `\nالمعاملة: *${tx}*` : ''}\n${r > 0 ? `الباقي: *${money(r)} ر.س*` : 'تم سداد كامل المبلغ ✓'}\n\n*شركة سعد الشمراني للاستشارات الهندسية*`;
  return `السلام عليكم ورحمة الله\n${g}\nمرفق كشف حسابكم${tx ? ` عن معاملة *${tx}*` : ''}:\nالإجمالي: *${money(num(c.total))} ر.س*\nالمدفوع: *${money(paidOf(c))} ر.س*\nالباقي: *${money(r)} ر.س*\n\n*شركة سعد الشمراني للاستشارات الهندسية*`; };
function sendDoc(kind, c, p, onSent) {
  const ov = document.createElement('div'); ov.className = 'sh-ov'; const touch = PS.isTouch() || PS.canShareFiles();
  ov.innerHTML = `<div class="sh-box"><button type="button" class="sh-cx" data-a="x" aria-label="إغلاق" title="إغلاق">✕</button><h3>${{ req: '📤 إرسال مطالبة', rc: '🧾 إيصال السداد', st: '📄 كشف حساب' }[kind]} — ${esc(c.name || '')}</h3><p class="sh-h">${(C.S || {}).stamp && (C.S || {}).mgrSig ? 'PDF بختم وتوقيع الشركة ✓' : '⚠️ الختم أو التوقيع لسه مش مرفوعين — مدير القسم يرفعهم من «🖋 الختم والتوقيع» في الشيت.'}</p>
    <label>📱 رقم واتساب العميل</label><input id="sdP" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(c.phone || '')}"><label>🗨 الرسالة</label><textarea id="sdM"></textarea>
    <button type="button" class="sh-b sh-wa" data-a="wa">📤 إرسال PDF واتساب</button><button type="button" class="sh-b sh-sv" data-a="dl">💾 تنزيل على الجهاز</button><button type="button" class="sh-b sh-pr" data-a="pv">👁 معاينة</button><button type="button" class="sh-b sh-x" data-a="x">إغلاق</button></div>`;
  document.body.appendChild(ov); ov.querySelector('#sdM').value = docMsg(kind, c, p); let blob = null;
  ov.addEventListener('click', async e => { if (e.target === ov) return ov.remove(); const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'x') return ov.remove();
    const t = b.dataset.t0 || (b.dataset.t0 = b.textContent), fresh = !blob; let rdy = false; b.disabled = true; b.textContent = '⏳ جارٍ تجهيز الـ PDF…';
    try { blob = blob || await buildPdf(kind, c, p); const name = docName(kind, c, p);
      if (a === 'dl') { PS.download(blob, name); return; } if (a === 'pv') { PS.openPdf(blob, name); return; }
      const ph = String(ov.querySelector('#sdP').value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''), txt = ov.querySelector('#sdM').value.trim();
      if (ph && ph.length < 9) return alert('رقم الواتساب ناقص');
      if (touch && fresh && PS.isIOS()) { rdy = true; return; }
      if (touch) { const r = await PS.shareFile(blob, name, txt); if (r === 'cancel') return; if (r === 'downloaded' && ph) PS.waOpen(ph, txt); }
      else { PS.download(blob, name); window.open(ph ? `https://wa.me/${PS.waNo(ph)}?text=${encodeURIComponent(txt)}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, 'shamrani_wa'); }
      if (onSent) onSent();
    } catch (x) { console.error(x); alert('تعذّر عمل الـ PDF: ' + (x && x.message || x)); } finally { b.disabled = false; b.textContent = rdy ? PS.READY : t; b.classList.toggle('rdy', rdy); } });
}

/* ================= إكسل: تنزيل مقسم + تحميل شيت (بالباسورد) ================= */
const HEAD = ['اسم العميل', 'رقم العميل', 'نوع المعاملة', 'رقم المعاملة', 'تابع مين', 'الحالة', 'جديد / قديم', 'المتفق عليه', 'المدفوع', 'الباقي', 'مطالبات مستنية', 'عدد الدفعات', 'الشيت', 'ملاحظات'];
const cRow = c => [c.name || '', c.phone || '', c.txType || '', c.txNo || '', c.follow || '', c.done ? 'خلصت' : 'شغالة', c.kind === 'old' ? 'قديم' : 'جديد', num(c.total), paidOf(c), restOf(c), reqOf(c), (c.pays || []).filter(p => p.st === 'paid').length, sheetName(c.sheet), c.note || ''];
const totRow = (L, label = 'الإجمالي') => { const S = sums(L); return [label, '', '', '', '', '', '', S.total, S.paid, S.rest, S.req, '', `${S.n} عميل`, '']; };
export function exportXl(L, title) {
  const N = L.filter(c => c.kind !== 'old'), O = L.filter(c => c.kind === 'old'), U = L.filter(c => restOf(c) > 0).sort((a, b) => restOf(b) - restOf(a));
  const sRow = (l, X) => { const S = sums(X); return [l, S.n, S.total, S.paid, S.rest, S.req, S.pct + '%']; };
  const sum = [['البند', 'عدد العملاء', 'إجمالي المتفق عليه', 'المدفوع', 'الباقي', 'مطالبات مستنية', 'نسبة التحصيل'], sRow('🆕 العملاء الجدد', N), sRow('📁 العملاء القدام', O), sRow('الإجمالي (كل المشاريع)', L), ['', '', '', '', '', '', ''],
    sRow('— منها خلصت', L.filter(c => c.done)), sRow('— منها شغالة', L.filter(c => !c.done)), sRow('— لسه عليهم فلوس', U), ['', '', '', '', '', '', ''], [`شيت: ${title}`, `تاريخ: ${dAr()}`, '', '', '', '', '']];
  const list = X => [HEAD, ...X.map(cRow), totRow(X)];
  const pays = [['التاريخ', 'العميل', 'نوع المعاملة', 'رقم المعاملة', 'المبلغ', 'الحالة', 'رقم الإيصال', 'البيان', 'سجّلها', 'الشيت']];
  L.forEach(c => (c.pays || []).forEach(p => pays.push([dAr(p.paidAt || p.at), c.name || '', c.txType || '', c.txNo || '', num(p.amt), p.st === 'paid' ? 'مدفوع' : 'مطالبة', p.rc || '', p.note || '', p.rcBy || p.by || '', sheetName(c.sheet)])));
  const sh = [{ name: 'الملخص', rows: sum }, { name: 'العملاء الجدد', rows: list(N) }, { name: 'العملاء القدام', rows: list(O) }, { name: 'لسه مدفعوش', rows: list(U) }, { name: 'كل الدفعات', rows: pays }];
  const by = {}; L.forEach(c => (by[c.sheet] = by[c.sheet] || []).push(c)); if (Object.keys(by).length > 1) sh.push({ name: 'حسب المهندس', rows: [['المهندس', 'عدد العملاء', 'إجمالي المتفق عليه', 'المدفوع', 'الباقي', 'مطالبات مستنية', 'نسبة التحصيل'], ...Object.entries(by).map(([k, X]) => sRow(sheetName(k), X)), sRow('الإجمالي', L)] });
  PS.download(xlsx(sh), `شيت الدفعات - ${title} - ${dKey()}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'));
}
const COLS = { name: /اسم/, phone: /رقم العميل|جوال|هاتف|موبايل/, txType: /نوع/, txNo: /رقم المعامل|المعامله/, follow: /تابع|المسؤول|المهندس/, done: /الحال|خلص/, kind: /قديم|جديد/, total: /المتفق|القيم|الاجمالي|الإجمالي|المبلغ/, paid: /المدفوع|مدفوع/, note: /ملاحظ/ };
export async function parseSheetFile(file) {
  const B = await readBook(file), out = [];
  for (const S of B) { const R = S.rows, rn = Object.keys(R).map(Number).sort((a, b) => a - b); let hr = null, map = {};
    for (const r of rn.slice(0, 12)) { const m = {}; Object.entries(R[r]).forEach(([c, v]) => { const t = String(v); for (const [k, re] of Object.entries(COLS)) if (!m[k] && re.test(t) && !(k === 'name' && /المعامل/.test(t)) && !(k === 'total' && /الباقي/.test(t))) { m[k] = +c; break; } }); if (m.name && (m.total || m.phone || m.txNo)) { hr = r; map = m; break; } }
    if (!hr) continue;
    for (const r of rn.filter(x => x > hr)) { const g = k => map[k] ? R[r][map[k]] : ''; const name = String(g('name') || '').trim(); if (!name || /^(الاجمالي|الإجمالي|المجموع|total|مثال)/i.test(name)) continue;
      out.push({ name, phone: String(g('phone') || '').trim(), txType: String(g('txType') || '').trim(), txNo: String(g('txNo') || '').trim(), follow: String(g('follow') || '').trim(), done: /خلص|منته|تم/.test(String(g('done') || '')), kind: /جديد/.test(String(g('kind') || '')) ? 'new' : 'old', total: num(g('total')), paid: num(g('paid')), note: String(g('note') || '').trim() }); } }
  return out;
}
function importXl(s, done) {
  const fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.xlsx'; fi.onchange = async () => { const f = fi.files[0]; if (!f) return; let L = [];
    try { L = await parseSheetFile(f); } catch (e) { alert('تعذّر قراية الملف: ' + (e.message || e)); return; }
    if (!L.length) { alert('مالقيتش جدول فيه عمود «اسم العميل». نزّل «نموذج فاضي» واملاه.'); return; }
    const T = L.reduce((a, c) => a + c.total, 0), P = L.reduce((a, c) => a + Math.min(c.paid, c.total || c.paid), 0);
    const M = modal(`<h3>⬆ تحميل شيت على «${esc(sheetName(s))}»</h3><p class="hint">لقيت <b>${L.length}</b> عميل · متفق <b>${money(T)}</b> · مدفوع <b>${money(P)}</b> · باقي <b>${money(Math.max(0, T - P))}</b>.<br>العملاء بيتضافوا <b>قدام</b> (إلا اللي مكتوب قدامه جديد)، والمدفوع بيتسجّل دفعة «رصيد سابق من الإكسل».</p>
      <div class="sp-pv">${L.slice(0, 8).map(c => `<div>${esc(c.name)} — ${money(c.total)} / ${money(c.paid)}</div>`).join('')}${L.length > 8 ? `<div>… و${L.length - 8} كمان</div>` : ''}</div>
      <div class="xl-acts"><button class="btn btn-red" id="imGo">🔒 تحميل بالباسورد</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) M.close(); });
    M.$('#imGo').onclick = async () => { M.close(); if (!await pwGuard(C, `تحميل ${L.length} عميل من «${f.name}» على الشيت`, '⬆ تحميل')) return;
      const { F, db } = C; try { for (let i = 0; i < L.length; i += 400) { const wb = F.writeBatch(db); L.slice(i, i + 400).forEach(x => { const paid = x.paid > 0 ? [{ id: PS.tok(6), amt: x.paid, note: 'رصيد سابق من الإكسل', st: 'paid', at: Date.now(), paidAt: Date.now(), by: myName(), rcBy: myName() }] : [];
          wb.set(F.doc(F.collection(db, 'svpay')), { sheet: s, txType: x.txType, name: x.name.slice(0, 80), phone: x.phone, follow: x.follow, txNo: x.txNo, done: x.done, kind: x.kind, total: x.total, note: x.note, pays: paid, by: C.me.uid, byName: myName(), at: Date.now(), upd: Date.now(), imported: f.name.slice(0, 80) }); }); await wb.commit(); }
        C.toast(`اتحمّل ${L.length} عميل ✓`); done(); } catch (e) { C.toast(F.authMsg(e), 1); } };
  }; fi.click();
}
