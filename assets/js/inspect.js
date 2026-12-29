// v19.22: قسم الفحص — تقرير فحص بنفس فكرة تقرير الإشراف: حفظ في الأرشيف (وتلقائي) · موقع العقار · PDF واتساب / تنزيل / طباعة
import './click.js?v=20.92';
import * as F from './fb.js?v=20.92';
import * as VA from './viewas.js?v=20.92';
import * as PS from './pdfshare.js?v=20.92';
import * as LP from './locpick.js?v=20.92';
import * as GR from './greet.js?v=20.92';
import * as SM from './selmode.js?v=20.92';
import * as D from './fi-data.js?v=20.92';
import * as CO from './fi-co.js?v=20.92';
import { ownerGuard } from './sup-task.js?v=20.92';
import './uizoom.js?v=20.92';
const { auth, db } = F;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#root');
function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(e._t); e._t = setTimeout(() => e.className = 'toast', 3000); }
const ms = x => x && x.toMillis ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : +x || 0;
const dk = t => new Date((ms(t) || Date.now()) + 3 * 36e5).toISOString().slice(0, 10);
const hm = t => new Date(t).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
const nrm = s => F.toEn(String(s || '')).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
let me = null, emp = null, isOwner = false;
const can = m => isOwner || (emp && emp.active !== false && Array.isArray(emp.mods) && emp.mods.includes(m));
const myName = () => isOwner ? 'المالك' : (emp && emp.name) || '';
const top = () => `<header class="top"><div class="top-in"><a class="brand" href="portal.html"><img src="assets/img/mark.png" alt="">قسم الفحص</a><div class="who"><b class="small">${esc(myName())}</b><button class="btn btn-ghost sm" id="lo">خروج</button></div></div></header>`;
const coCtx = () => ({ F, db, toast, me, isOwner, myName });
const back = (href, label = 'رجوع') => `<a class="glass-back" href="${href}">→ ${label}</a>`;
function frame(html) { document.body.classList.remove('fi-form'); root.innerHTML = top() + `<main class="shell">${html}</main>`; $('#lo').onclick = () => F.signOut(auth); }

/* ================= الرئيسية: الأرشيف ================= */
const DECL = D.DECS;
const row = r => { const s = r.score; return `<a class="li" data-sid="${esc(r.id)}" href="#r/${esc(r.id)}"><span class="cno ir">${esc(r.no || '—')}</span><div class="main"><b>${esc((r.client && r.client.name) || 'بدون اسم')}${r.draft ? ' <em class="fi-dr">مسودة</em>' : ''}${r.co ? ` <em class="fi-co">🏢 ${esc(r.co.ar || r.co.en || '')}</em>` : ''}</b><span>${esc(r.title || '')} — ${esc([(r.prop || {}).type, (r.prop || {}).district].filter(Boolean).join(' · '))} — ${esc(r.byName || '')} — ${dk(r.at)}</span></div>${s != null ? `<span class="chip ${s >= 85 ? 'ok' : s >= 50 ? 'warn' : 'red'}">${s}/100</span>` : ''}</a>`; };
async function vHome() {
  frame(`${back('portal.html', 'البوابة')}<div class="hello"><div><h1>🔎 قسم الفحص</h1><p>فحص العقارات · الإنشائي · التسربات · الكهرباء والسباكة · السلامة — اختار أكتر من فحص في نفس التقرير.</p></div></div>
  <div class="big2"><a class="bigbtn red" href="#new"><span>➕</span><b>تقرير فحص جديد</b><small>اختار الفحوصات وابدأ</small></a><a class="bigbtn" href="#" id="goQ"><span>🔍</span><b>بحث في الأرشيف</b><small>بالرقم أو اسم العميل أو الحي</small></a><a class="bigbtn" href="#map"><span>🗺️</span><b>خريطة التقارير</b><small>كل تقرير مكانه فين على الخريطة</small></a><a class="bigbtn" href="#" id="goCo"><span>🏢</span><b>تقرير لشركة تانية</b><small>لوجو وبيانات شركة تانية — بتتحفظ للمرة الجاية</small></a></div>
  <section><h3 class="sec-t" id="fiH">الأرشيف</h3><div class="fi-q"><input class="in" id="fiQ" placeholder="🔍 بحث (رقم التقرير، العميل، الجوال، الحي، نوع الفحص)"></div>
  <div class="rp-f"><div class="rp-b" id="rpF">${[['today', 'النهارده'], ['7', 'آخر ٧ أيام'], ['30', 'آخر ٣٠ يوم'], ['all', 'الكل']].map(([k, l]) => `<button type="button" data-k="${k}" class="${k === 'all' ? 'on' : ''}">${l} <i data-n="${k}">0</i></button>`).join('')}</div></div>
  <div class="list" id="rl"><p class="empty">جارٍ التحميل…</p></div></section>`);
  $('#goQ').onclick = e => { e.preventDefault(); $('#fiQ').focus(); };
  $('#goCo').onclick = e => { e.preventDefault(); CO.picker(coCtx(), { onPick: c => { try { sessionStorage.setItem('fi.co', c ? c.id : ''); } catch (x) { } if (location.hash === '#new') vForm(null); else location.hash = '#new'; } }); };
  let L = []; try { const s = await F.getDocs(F.query(F.collection(db, 'freports'), F.orderBy('at', 'desc'), F.limit(400))); L = s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { $('#rl').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const T = dk(Date.now()), ago = n => dk(Date.now() - (n - 1) * 864e5), test = { today: r => dk(r.at) === T, 7: r => dk(r.at) >= ago(7), 30: r => dk(r.at) >= ago(30), all: () => true };
  Object.keys(test).forEach(k => { const i = $(`#rpF i[data-n="${k}"]`); if (i) i.textContent = L.filter(test[k]).length; });
  let cur = 'all';
  const paint = () => { const q = nrm($('#fiQ').value).trim(); const R = L.filter(test[cur]).filter(r => !q || q.split(/\s+/).every(w => nrm([r.no, r.title, (r.client || {}).name, (r.client || {}).phone, (r.prop || {}).district, (r.prop || {}).type, r.byName].join(' ')).includes(w)));
    $('#rl').innerHTML = R.length ? R.slice(0, 200).map(row).join('') : `<p class="empty">${L.length ? 'مفيش تقارير بالبحث ده' : 'لسه مفيش تقارير فحص — اضغط «تقرير فحص جديد»'}</p>`; };
  $('#rpF').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; $$('#rpF button').forEach(x => x.classList.toggle('on', x === b)); cur = b.dataset.k; paint(); };
  $('#fiQ').oninput = paint; paint();
  if (isOwner) SM.attach({ list: $('#rl'), btnHost: $('#fiH'), noun: 'تقرير متعلّم', actions: [{ l: '🗑 حذف', cls: 'd', run: async ids => { const X = L.filter(r => ids.includes(r.id)); if (!await ownerGuard({ F, toast, isOwner }, `حذف ${X.length} تقرير فحص نهائي بالصور: ${X.slice(0, 8).map(r => r.no).join('، ')}`)) return false;
    try { for (const r of X) { const m = await F.getDocs(F.query(F.collection(db, 'fmedia'), F.where('rid', '==', r.id))); const wb = F.writeBatch(db); m.docs.forEach(d => wb.delete(d.ref)); wb.delete(F.doc(db, 'freports', r.id)); await wb.commit(); }
      L = L.filter(r => !ids.includes(r.id)); paint(); toast(`اتمسح ${X.length} تقرير ✓`); return true; } catch (e) { toast(F.authMsg(e), 1); return false; } } }] });
}

/* ================= التقرير ================= */
const blank = () => ({ no: '', title: '', client: { name: '', phone: '', purpose: '' }, prop: { type: '', use: '', city: 'الرياض', district: '', area: '', age: '', floors: '', deed: '', plot: '', plan: '', contractor: '' }, loc: null, co: null, visit: { date: dk(Date.now()), time: '' },
  types: [], custom: {}, items: {}, read: {}, decision: '', recs: '', summary: '', insp: { name: myName(), title: 'مهندس فحص' }, sig: { x: '', c: '', m: '' }, fv: { on: false, contract: '', exec: '', def: '', un: '', vat: 'ex' }, areas: [], hid: {}, hidS: {}, draft: true });
let R = null, RID = null, MEDIA = [], dirty = false, saving = null, savedAt = 0, readOnly = false;
window.SH_dirty = () => dirty || !!saving; // v19.82: مفيش رفرش لوحده وفيه تعديل مش محفوظ
const get = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const set = (o, p, v) => { const k = p.split('.'), l = k.pop(); let a = o; k.forEach(x => { if (a[x] == null || typeof a[x] !== 'object') a[x] = {}; a = a[x]; }); a[l] = v; };
const inp = (p, ph = '', o = {}) => `<input class="fi-in" data-f="${p}" value="${esc(get(R, p) ?? '')}" placeholder="${esc(ph)}" ${o.dir ? `dir="${o.dir}"` : ''} ${o.type ? `type="${o.type}"` : ''} ${o.im ? `inputmode="${o.im}"` : ''}>`;
// v19.59: «الغرض من الفحص» — تقدر تضيف غرض جديد وبيتحفظ لكل التقارير (fmeta/lists.purp)
let LISTS = null;
async function loadLists() { if (LISTS) return LISTS; LISTS = { purp: [] }; try { const d = await F.getDoc(F.doc(db, 'fmeta', 'lists')); if (d.exists()) LISTS.purp = d.data().purp || []; } catch (e) { } return LISTS; }
const purpOpts = () => { const cur = (R.client || {}).purpose || '', base = D.PURPOSES.filter(x => x !== 'أخرى'); return [...new Set([...base, ...((LISTS || {}).purp || []), cur].filter(Boolean)).values(), 'أخرى']; };
const selP = () => sel('client.purpose', purpOpts()).replace('</select>', '<option value="__add">＋ إضافة غرض جديد…</option></select>');
const sel = (p, L, ph = '— اختار —') => `<select class="fi-in" data-f="${p}"><option value="">${ph}</option>${L.map(x => `<option ${get(R, p) === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
const fld = (ar, en, html) => `<div class="fi-fld"><label>${ar} <small>/ ${en}</small></label>${html}</div>`;
const sec = (n, ar, en, id) => `<div class="fi-sec" data-sk="${esc(en)}"${id ? ` id="${id}"` : ''}><i>${n}</i><b>${ar}</b><small>${en}</small>${readOnly ? '' : `<button type="button" class="fi-eye fi-seye no-pdf" data-hs="${esc(en)}" title="إخفاء / إظهار القسم ده في التقرير" aria-label="إخفاء القسم">${EYE}</button>`}</div>`;
// v19.69: أيقونة عين (مش إيموجي) — عين مفتوحة = ظاهر في التقرير · عين عليها شرطة = مخفي
const EYE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.6-.6 5-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
const isHid = k => !!(R.hid && R.hid[k]); // v19.58: بند مخفي = مش في التقرير ولا في الدرجة
// v19.62: الملاحظات المخفية (تقرير التشطيب) مش بتترقّم ولا بتدخل في الحساب · وأي قسم كامل تقدر تخفيه من التقرير
const visAreas = () => (R.areas || []).map(A => ({ ...A, notes: (A.notes || []).filter(x => !isHid('n:' + x.id)) }));
const isHidS = k => !!(R.hidS && R.hidS[k]); // v19.84: إخفاء «بنود الفحص» بيخفي النسبة بس — التوصيات والأسعار بتفضل (وليها عين لوحدها)
const keys = () => D.keysOf(R.types, R.custom).filter(k => !isHid(k));
const itemName = k => { if (k === 'facade') return 'واجهة المشروع'; if (k.startsWith('n:')) return `ملحوظة رقم (${D.noteNos(visAreas())[k.slice(2)] || ''})`; const [t, i] = k.split('-'); if (String(i).startsWith('c')) return ((R.custom || {})[t] || [])[+i.slice(1)] || ''; return (D.TMAP[t] || { items: [] }).items[+i] || ''; };
const typeItems = t => [...(D.TMAP[t] ? D.TMAP[t].items.map((_, i) => D.itemKey(t, i)) : []), ...((R.custom || {})[t] || []).map((_, i) => D.itemKey(t, 'c' + i))];

async function vForm(id) {
  document.body.classList.add('fi-form'); RID = id || null; MEDIA = []; dirty = false; savedAt = 0; readOnly = false;
  root.innerHTML = `<p class="empty" style="padding:60px">جارٍ التحميل…</p>`;
  R = blank();
  if (RID) { try { const s = await F.getDoc(F.doc(db, 'freports', RID)); if (!s.exists()) { frame(`${back('#', 'قسم الفحص')}<p class="empty">التقرير ده مش موجود أو اتمسح.</p>`); return; } const d = s.data(); R = Object.assign(blank(), d); R.fv = Object.assign(blank().fv, d.fv || {}); R.areas = d.areas || []; R.sig = Object.assign({ x: '', c: '', m: '' }, d.sig || {}); savedAt = ms(d.upd) || Date.now();
      const m = await F.getDocs(F.query(F.collection(db, 'fmedia'), F.where('rid', '==', RID))); MEDIA = m.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => (a.t || 0) - (b.t || 0));
      readOnly = false; /* v19.64: أي حد في قسم الفحص يعدّل أي تقرير */ } catch (e) { frame(`${back('#', 'قسم الفحص')}<p class="empty">${esc(F.authMsg(e))}</p>`); return; } }
  if (!RID) { let pc = ''; try { pc = sessionStorage.getItem('fi.co') || ''; sessionStorage.removeItem('fi.co'); } catch (x) { } if (pc) { await CO.load(F, db); const c = CO.get(pc); if (c) R.co = CO.TXT(c); } }
  else if (R.co) await CO.load(F, db);
  await loadLists();
  root.innerHTML = `<div class="fi-tb no-print"><a class="fi-bk" href="#">→ رجوع</a><span class="fi-tt">تقرير فحص <b id="tbNo">${esc(R.no)}</b></span><span id="svSt" class="fi-st"></span><span style="flex:1"></span>
    <button type="button" class="fi-ic" id="tbNew" title="تقرير جديد" aria-label="تقرير جديد">↻</button><button type="button" class="fi-ic" id="tbSh" title="حفظ / إرسال" aria-label="حفظ / إرسال">⬇</button><button type="button" class="fi-ic" id="tbPr" title="طباعة / PDF" aria-label="طباعة">🖨</button></div>
  <div class="fi-wrap"><div class="fi-page" id="pg"></div></div>`;
  paintPage(); stState();
  $('#tbNew').onclick = () => { if (location.hash === '#new') vForm(null); else location.hash = '#new'; };
  $('#tbSh').onclick = shareUI; $('#tbPr').onclick = doPrint;
}
function paintPage() {
  const pg = $('#pg'); const yr = R.visit.date || dk(Date.now()); let sn = 0; const S = () => sn++;
  const K = R.co, OF = K ? { name: K.ar || K.en, addr: K.addr, mob: K.mob, cr: K.cr, gm: K.gm } : D.OFFICE, lg = K ? CO.logoOf(K) : 'assets/img/mark.png';
  pg.innerHTML = `${readOnly ? '' : `<div class="fco-bar no-pdf"><span>🏢 التقرير باسم: <b>${esc(K ? K.ar || K.en : 'شركتنا — سعد مفرح الشمراني')}</b></span><button type="button" data-co="1">${K ? 'تغيير الشركة' : 'باسم شركة تانية؟'}</button></div>`}
  <div class="fi-hd fi-blk">${lg ? `<img src="${lg}" alt="">` : ''}<div class="co">${esc(K ? K.ar : 'شركة سعد مفرح الشمراني للاستشارات الهندسية')}</div><div class="en">${esc(K ? K.en : 'Saad M. Al-Shamrani Engineering Consultancy')}</div>
    <h1 id="fiTitle">${esc(ttl())}</h1><div class="sb">${FV() ? 'FINISHING WORKS TECHNICAL REPORT' : 'PROPERTY INSPECTION REPORT'}</div>
    <div class="fi-no"><span>رقم التقرير / Report No</span><b id="pgNo">${esc(R.no || 'FI-' + yr.slice(0, 4) + '/—')}</b><span>تاريخ الزيارة ${esc(R.visit.date || '')}${R.visit.time ? ' · ' + esc(R.visit.time) : ''}</span></div></div>
  ${FV() ? `${sec('★', 'بيانات المكتب الاستشاري', 'Consultant')}<div class="fi-blk"><table class="fi-off"><tr><td>اسم المكتب</td><td>${esc(OF.name)}</td></tr><tr><td>العنوان</td><td>${esc(OF.addr)}</td></tr><tr><td>الجوال</td><td dir="ltr">${OF.mob}</td></tr><tr><td>السجل التجاري</td><td dir="ltr">${OF.cr}</td></tr><tr><td>المدير العام</td><td>${esc(OF.gm)}</td></tr></table></div>` : ''}
  ${sec(S(), 'بيانات الطلب', 'Request')}
  <div class="fi-blk">${fld('اسم العميل', 'Client', inp('client.name', 'اسم العميل'))}<div class="fi-r2">${fld('الجوال', 'Mobile', inp('client.phone', '05xxxxxxxx', { dir: 'ltr', im: 'tel' }))}${fld('الغرض من الفحص', 'Purpose', selP())}</div>
    <div class="fi-r2">${fld('تاريخ الزيارة', 'Visit date', inp('visit.date', '', { type: 'date' }))}${fld('وقت الزيارة', 'Visit time', inp('visit.time', '', { type: 'time' }))}</div></div>
  ${sec(S(), FV() ? 'بيانات المبنى' : 'بيانات العقار', FV() ? 'Building' : 'Property')}
  <div class="fi-blk"><div class="fi-r2">${fld('نوع العقار', 'Type', sel('prop.type', D.PTYPES))}${fld('نوع المبنى', 'Use', sel('prop.use', D.USES))}</div>
    <div class="fi-r2">${fld('المدينة', 'City', inp('prop.city', 'الرياض'))}${FV() ? fld('المقاول / المنفّذ', 'Contractor', inp('prop.contractor', 'اختياري')) : ''}</div>
    <div class="fi-r2">${fld('الحي', 'District', inp('prop.district', 'الحي'))}${fld('المساحة م²', 'Area', inp('prop.area', '', { im: 'decimal', dir: 'ltr' }))}</div>
    <div class="fi-r3">${fld('عمر المبنى', 'Age', inp('prop.age', 'سنين'))}${fld('عدد الأدوار', 'Floors', inp('prop.floors', '', { im: 'numeric' }))}${fld('رقم الصك', 'Deed', inp('prop.deed', '', { dir: 'ltr' }))}</div>
    <div class="fi-r2">${fld('رقم القطعة', 'Plot', inp('prop.plot', '', { dir: 'ltr' }))}${fld('رقم المخطط', 'Plan', inp('prop.plan', '', { dir: 'ltr' }))}</div>
    <div id="locB"></div><div class="fi-fac" id="facB"></div></div>
  ${sec(S(), 'الفحوصات المطلوبة', 'Scope', 'scH')}
  <div class="fi-blk no-pdf"><button type="button" class="fi-fvb ${FV() ? 'on' : ''}" data-fv="1">${FV() ? '✓ ' : ''}🧾 ${D.FV_T} <small>(حصر وتقييم مالي)</small></button>
    ${FV() ? `<div class="fi-sum">✓ بيتضاف للتقرير: <b>الملاحظات حسب المكان</b> بأرقام وصور + <b>التقييم المالي</b> (المنفّذ · المعيب «الخساير» · اللي لم يُنفذ)${R.types.length ? '' : ' — وتقدر تعلّم فحوصات تانية معاه'}</div>` : ''}
    <p class="fi-h">علّم فحص أو أكتر — البنود اللي تحت بتظهر للفحوصات اللي اخترتها بس. الباقة بتعلّم فحوصاتها كلها وتقدر تشيل أو تزوّد.</p>
    <div class="fi-chips fi-pk">${D.PACKS.map(p => `<button type="button" data-pack="${p.k}">${p.ic} ${esc(p.t)}</button>`).join('')}</div>
    <div class="fi-chips" id="tyC">${D.TYPES.map(t => `<button type="button" data-ty="${t.k}" class="${R.types.includes(t.k) ? 'on' : ''}">${R.types.includes(t.k) ? '✓ ' : ''}${t.ic} ${esc(t.t)}</button>`).join('')}</div><div id="tySum" class="fi-sum"></div></div>
  <div class="fi-blk pdf-only" id="tyPdf"></div>
  ${FV() && !R.types.length ? '<div id="chk" hidden></div>' : `${sec(S(), 'بنود الفحص', 'Inspection Checklist')}<div class="fi-blk" id="chk"></div>`}
  ${FV() ? `${sec(S(), 'الملاحظات حسب المكان', 'Findings by area')}<div class="fi-blk" id="arB"></div>
  ${sec(S(), 'التقييم المالي', 'Valuation')}<div class="fi-blk" id="fvB"></div>` : ''}
  <div data-opt="read">${sec(S(), 'قراءات الأجهزة', 'Readings')}<div class="fi-blk"><div class="fi-rd">${D.READINGS.map(([k, l, u]) => `<label class="${get(R, 'read.' + k) ? '' : 'pdf-hide'}"><input class="fi-in" data-f="read.${k}" value="${esc(get(R, 'read.' + k) || '')}" inputmode="decimal" dir="ltr" placeholder="—"><span>${l} <small dir="ltr">${u}</small></span></label>`).join('')}</div></div></div>
  <div data-opt="ph">${sec(S(), 'الصور والتوثيق', 'Photos')}<div class="fi-blk"><div class="fi-ph" id="phG"></div><button type="button" class="fi-btn red no-pdf" data-cam="" ${readOnly ? 'hidden' : ''}>+ إضافة صورة</button></div></div>
  ${sec(S(), R.types.length || !FV() ? 'النتيجة والتوصيات' : 'التوصيات', 'Result', 'rsH')}<div class="fi-blk"><div id="res" ${FV() && !R.types.length ? 'hidden' : ''}></div>
    <div class="fi-dec">${Object.entries(D.DECS).map(([k, [e, a, en]]) => `<button type="button" data-dec="${k}" class="${R.decision === k ? 'on ' + k : ''}"><span>${e}</span>${a}<small>${en}</small></button>`).join('')}</div>
    ${fld('التوصيات وتكلفة الإصلاح التقديرية', 'Recommendations', `<textarea class="fi-in" data-f="recs" rows="4" placeholder="• البند — الإصلاح المطلوب — التكلفة التقديرية">${esc(R.recs || '')}</textarea>`)}
    ${fld('ملخص للعميل', 'Summary', `<textarea class="fi-in" data-f="summary" rows="2" placeholder="ملخص قصير بحالة العقار">${esc(R.summary || '')}</textarea>`)}</div>
  ${sec(S(), 'التوقيعات', 'Signatures')}<div class="fi-blk">${FV() ? `<div class="fi-sg fi-gm">${fld('المدير العام', 'General Manager', `<input class="fi-in" value="${esc(OF.gm)}" disabled>`)}${sigPad('m', '✍️ التوقيع + الختم')}</div>` : ''}<div class="fi-r2"><div class="fi-sg">${fld('المهندس الفاحص', 'Inspector', inp('insp.name', 'الاسم'))}${sigPad('x')}</div><div class="fi-sg">${fld('العميل', 'Client', `<input class="fi-in" value="${esc(R.client.name || '')}" disabled>`)}${sigPad('c')}</div></div></div>
  <div class="fi-auto no-pdf" id="autoB"></div>
  <button type="button" class="fi-save no-pdf" id="fiSave" ${readOnly ? 'hidden' : ''}><span>☁️</span><div><b>حفظ في الأرشيف</b><small>بيتحفظ في أرشيف قسم الفحص ويتشاف من أي جهاز</small></div></button>
  <div class="fi-ft fi-blk">${esc(K ? [K.ar || K.en, K.addr, K.mob && 'جوال ' + K.mob, K.cr && 'س.ت ' + K.cr, K.email].filter(Boolean).join(' · ') : 'شركة سعد مفرح الشمراني للاستشارات الهندسية · الرياض، حي العارض · واتساب 0570086833')}</div>`;
  if (readOnly) $$('.fi-in, [data-ty], [data-pack], [data-dec]', pg).forEach(x => x.disabled = true);
  paintSecHid();
  paintTypes(); paintChecks(); paintRes(); paintPhotos(); paintLoc(); paintFacade(); if (FV()) { paintAreas(); paintFv(); } wireSig(); wire();
}
function sigPad(w, ph = '✍️ وقّع هنا') { return `<div class="fi-pad" data-sig="${w}"><canvas width="600" height="200"></canvas>${R.sig[w] ? `<img src="${R.sig[w]}" alt="">` : `<span>${ph}</span>`}${readOnly ? '' : '<button type="button" class="no-pdf" data-sclr="' + w + '">مسح</button>'}</div>`; }
function wireSig() {
  if (readOnly) return;
  $$('.fi-pad').forEach(p => { const cv = p.querySelector('canvas'), g = cv.getContext('2d'), w = p.dataset.sig; let on = false, n = 0;
    const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
    cv.onpointerdown = e => { on = true; n = 0; cv.setPointerCapture(e.pointerId); const im = p.querySelector('img'); if (im) { g.clearRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); im.remove(); } const s = p.querySelector('span'); if (s) s.remove(); g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = '#0b1f4a'; g.beginPath(); g.moveTo(...pt(e)); };
    cv.onpointermove = e => { if (!on) return; g.lineTo(...pt(e)); g.stroke(); n++; };
    cv.onpointerup = () => { if (!on) return; on = false; if (n > 2) { R.sig[w] = cv.toDataURL('image/png'); touch(); } }; });
}
function wire() {
  const pg = $('#pg'); const io0 = () => { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && !readOnly && (dirty || !RID) && hasData()) save({ auto: true }); }, { threshold: .4 }); io.observe($('#fiSave')); $('#fiSave').onclick = () => save({ manual: true }); };
  if (pg._w) return io0(); pg._w = 1; // paintPage بيتنادى تاني (تقرير التشطيب) — الـ listeners مرة واحدة بس
  pg.addEventListener('click', e => { const b = e.target.closest('[data-nst]'); if (!b || readOnly) return; const w = b.closest('[data-nstp]'), k = b.dataset.nst, path = w.dataset.nstp + '.st';
    const v = get(R, path) === k ? '' : k; set(R, path, v); $$('[data-nst]', w).forEach(x => x.classList.toggle('on', x.dataset.nst === v)); paintFv(); touch(); }); // v19.93
  pg.addEventListener('input', e => { const f = e.target.closest('[data-f]'); if (!f || f.value === '__add') return; set(R, f.dataset.f, f.value); if (f.dataset.f === 'client.name') { const c = $('.fi-sg:last-child input', pg); if (c) c.value = f.value; } if (f.dataset.f.startsWith('visit.')) $('.fi-no span:last-child').textContent = `تاريخ الزيارة ${R.visit.date || ''}${R.visit.time ? ' · ' + R.visit.time : ''}`; if (f.dataset.f.startsWith('items.')) paintRes(); if (/^(areas|fv)\./.test(f.dataset.f)) { if (f.tagName === 'TEXTAREA') fit(f); if (/\.(val|st)$|^fv\./.test(f.dataset.f)) paintFv(); } touch(); });
  pg.addEventListener('change', async e => { const f = e.target.closest('[data-f]'); if (!f) return;
    if (f.value === '__add') { const v = (prompt('اكتب الغرض من الفحص:') || '').trim().slice(0, 80); if (!v) { f.value = get(R, f.dataset.f) || ''; return; }
      await loadLists(); if (!LISTS.purp.includes(v) && !D.PURPOSES.includes(v)) { try { await F.setDoc(F.doc(db, 'fmeta', 'lists'), { purp: F.arrayUnion(v) }, { merge: true }); LISTS.purp.push(v); toast(`اتضاف «${v}» واتحفظ لكل التقارير ✓`); } catch (x) { toast(F.authMsg(x), 1); } }
      set(R, f.dataset.f, v); f.outerHTML = selP(); touch(); return; } set(R, f.dataset.f, f.value); if (/\.st$/.test(f.dataset.f)) { f.className = 'fi-in st-' + f.value; paintFv(); } touch(); });
  pg.addEventListener('click', async e => {
    if (readOnly) return;
    const ty = e.target.closest('[data-ty]'); if (ty) return toggleType(ty.dataset.ty);
    if (e.target.closest('[data-fv]')) return toggleFv();
    const aa = e.target.closest('[data-arn]'); if (aa) return addArea(aa.dataset.arn);
    const ax = e.target.closest('[data-arx]'); if (ax) return delArea(+ax.dataset.arx);
    const na = e.target.closest('[data-nadd]'); if (na) { const A = R.areas[+na.dataset.nadd]; A.notes.push({ id: PS.tok(6), t: '', st: 'd', val: '' }); paintAreas(); paintFv(); touch(); const L = $$(`[data-ai="${na.dataset.nadd}"] textarea`); if (L.length) L[L.length - 1].focus(); return; }
    const nx = e.target.closest('[data-ntx]'); if (nx) return delNote(nx.dataset.ntx);
    const vt = e.target.closest('[data-vat]'); if (vt) { R.fv.vat = vt.dataset.vat; paintFv(); touch(); return; }
    const pk = e.target.closest('[data-pack]'); if (pk) { const P = D.PACKS.find(x => x.k === pk.dataset.pack); P.types.forEach(t => { if (!R.types.includes(t)) R.types.push(t); }); R.pack = P.k; afterTypes(); return; }
    const v = e.target.closest('[data-v]'); if (v) { const k = v.closest('[data-it]').dataset.it; const it = R.items[k] = R.items[k] || {}; it.v = it.v === v.dataset.v ? '' : v.dataset.v; paintChecks(); paintRes(); touch(); return; }
    const dc = e.target.closest('[data-dec]'); if (dc) { R.decision = R.decision === dc.dataset.dec ? '' : dc.dataset.dec; $$('[data-dec]', pg).forEach(b => b.className = R.decision === b.dataset.dec ? 'on ' + b.dataset.dec : ''); touch(); return; }
    const ad = e.target.closest('[data-add]'); if (ad) { const n = (prompt('اسم البند الجديد:') || '').trim(); if (!n) return; (R.custom[ad.dataset.add] = R.custom[ad.dataset.add] || []).push(n.slice(0, 80)); paintChecks(); paintRes(); touch(); return; }
    const cm = e.target.closest('[data-cam]'); if (cm) return addPhoto(cm.dataset.cam);
    const hs = e.target.closest('[data-hs]'); if (hs) { const k = hs.dataset.hs; R.hidS = R.hidS || {}; if (R.hidS[k]) delete R.hidS[k]; else R.hidS[k] = 1; paintSecHid(); touch(); toast(R.hidS[k] ? 'القسم اتخفى — مش هيظهر في التقرير' : 'القسم رجع للتقرير'); return; }
    const hb = e.target.closest('[data-hid]'); if (hb) { const k = hb.dataset.hid; R.hid = R.hid || {}; if (R.hid[k]) delete R.hid[k]; else R.hid[k] = 1; paintChecks(); paintRes(); if (k.startsWith('n:')) { paintAreas(); paintFv(); } touch(); toast(R.hid[k] ? 'البند اتخفى — مش هيظهر في التقرير' : 'البند رجع'); return; }
    if (e.target.closest('[data-co]')) return CO.picker(coCtx(), { current: R.co ? R.co.id : '', title: '🏢 التقرير ده باسم أنهي شركة؟', onPick: c => { R.co = c ? CO.TXT(c) : null; paintPage(); touch(); toast(c ? `التقرير بقى باسم «${c.ar || c.en}» ✓` : 'التقرير رجع باسم شركتنا ✓'); } });
    const px = e.target.closest('[data-phx]'); if (px) return delPhoto(px.dataset.phx);
    const sc = e.target.closest('[data-sclr]'); if (sc) { R.sig[sc.dataset.sclr] = ''; const p = sc.closest('.fi-pad'); p.querySelector('canvas').getContext('2d').clearRect(0, 0, 600, 200); const im = p.querySelector('img'); if (im) im.remove(); touch(); return; }
    const lc = e.target.closest('[data-loc]'); if (lc) return pinLoc();
  });
  // v19.22: أول ما تنزل لآخر التقرير بيتحفظ لوحده (مسودة) — حتى لو مادستش حفظ
  io0();
}
const hasData = () => !!(R.client.name || R.client.phone || R.prop.district || R.types.length || Object.keys(R.items).length || FV() || R.areas.length);
const FV = () => !!(R && R.fv && R.fv.on);
const ttl = () => D.titleOf(R.types, FV());
const fit = t => { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; };
/* ---------- v19.23: تقرير فني عن أعمال التشطيب ---------- */
function toggleFv() {
  if (FV()) { const n = R.areas.reduce((s, a) => s + a.notes.length, 0); if ((n || D.num(R.fv.contract) != null) && !confirm(`تشيل «${D.FV_T}» من التقرير؟${n ? ` (فيه ${n} ملاحظة — بيتحفظوا لو رجّعته)` : ''}`)) return; R.fv.on = false; }
  else { R.fv.on = true; if (!R.areas.length) R.areas = []; }
  R.title = ttl(); paintPage(); touch();
}
function addArea(n) { let ic = '📍', name = n; const P = D.AREAS.find(a => a[1] === n); if (P) ic = P[0]; else { name = (prompt('اسم المكان:') || '').trim().slice(0, 60); if (!name) return; }
  R.areas.push({ id: PS.tok(6), ic, name, notes: [{ id: PS.tok(6), t: '', st: 'd', val: '' }] }); paintAreas(); paintFv(); touch(); const L = $$(`[data-ai="${R.areas.length - 1}"] textarea`); if (L[0]) L[0].focus(); }
async function delArea(i) { const A = R.areas[i]; if (!A) return; if (A.notes.some(x => x.t || x.val) && !confirm(`تمسح «${A.name}» بملاحظاته (${A.notes.length}) وصورها؟`)) return;
  for (const x of A.notes) await dropPhotos('n:' + x.id); R.areas.splice(i, 1); paintAreas(); paintFv(); touch(); }
async function delNote(id) { const A = R.areas.find(a => a.notes.some(x => x.id === id)); if (!A) return; const x = A.notes.find(x => x.id === id); if ((x.t || x.val || MEDIA.some(m => m.item === 'n:' + id)) && !confirm('تمسح الملاحظة دي؟')) return;
  await dropPhotos('n:' + id); A.notes = A.notes.filter(y => y.id !== id); paintAreas(); paintFv(); touch(); }
async function dropPhotos(item) { const L = MEDIA.filter(m => m.item === item); for (const m of L) { try { await F.deleteDoc(F.doc(db, 'fmedia', m.id)); } catch (e) { } } MEDIA = MEDIA.filter(m => m.item !== item); }
function paintAreas() {
  const b = $('#arB'); if (!b) return; const N = D.noteNos(visAreas()), ro = readOnly ? 'disabled' : '';
  b.innerHTML = (R.areas.length ? R.areas.map((A, ai) => `<div class="fi-ar" data-ai="${ai}"><h5><span>${A.ic || '📍'}</span><input class="fi-in fi-arn" data-f="areas.${ai}.name" value="${esc(A.name)}" ${ro}><small>${A.notes.length} ملاحظة</small><small class="pdf-only fi-nc">${A.notes.filter(x => !isHid('n:' + x.id) && (x.t || x.val)).length} ملاحظة</small>${readOnly ? '' : `<button type="button" class="no-pdf" data-arx="${ai}" title="امسح المكان" aria-label="امسح المكان">✕</button>`}</h5>
    ${A.notes.map((x, ni) => { const P = MEDIA.filter(m => m.item === 'n:' + x.id), p = `areas.${ai}.notes.${ni}`;
      const hd = isHid('n:' + x.id);
      // v19.93: ترتيب الملاحظة: الرقم ← الصور ← نص الملاحظة ← الحالة (3 دواير) ← تقييم التكلفة
      return `<div class="fi-nl ${x.t || x.val ? '' : 'pdf-hide'} ${hd ? 'fi-nhid' : ''}" data-nt="${x.id}"><div class="pdf-only fi-nar"><span>${A.ic || '📍'}</span><b>${esc(A.name)}</b></div><div class="fi-nh">${readOnly ? '' : `<button type="button" class="fi-eye no-pdf ${hd ? 'on' : ''}" data-hid="n:${x.id}" title="${hd ? 'إظهار الملاحظة' : 'إخفاء الملاحظة من التقرير'}" aria-label="إخفاء الملاحظة">${hd ? EYE_OFF : EYE}</button>`}<span class="n">${hd ? 'مخفية — مش هتظهر في التقرير' : `ملحوظة رقم (${N[x.id]})`}</span>
        ${readOnly ? '' : `<span class="fi-nsp"></span><button type="button" class="fi-cam no-pdf" data-cam="n:${x.id}" title="صورة للملاحظة">📷${P.length ? ' ' + P.length : ''}</button><button type="button" class="fi-cam no-pdf" data-ntx="${x.id}" title="امسح الملاحظة" aria-label="امسح الملاحظة">🗑</button>`}</div>
        ${P.length ? `<div class="fi-ph sm">${P.map(phHtml).join('')}</div>` : ''}
        <textarea class="fi-in" data-f="${p}.t" rows="1" placeholder="اكتب الملاحظة — مثال: شروخ في ديكور CNC" ${ro}>${esc(x.t || '')}</textarea>
        <div class="fi-nst" data-nstp="${p}"><span class="lb">الحالة <small>Status</small></span>${D.NST3.map(([k, a, en]) => `<button type="button" class="d-${k} ${x.st === k ? 'on' : ''}" data-nst="${k}" ${ro}><i></i>${a}<small>${en}</small></button>`).join('')}</div>
        <label class="fi-pv ${D.num(x.val) == null ? 'pdf-e' : ''}"><span class="lb">تقييم التكلفة <small>Cost</small></span><input class="fi-in" data-f="${p}.val" value="${esc(x.val || '')}" inputmode="decimal" dir="ltr" placeholder="القيمة" ${ro}><small>ر.س</small></label></div>`; }).join('')}
    ${readOnly ? '' : `<button type="button" class="fi-nadd no-pdf" data-nadd="${ai}">+ ملاحظة في ${esc(A.name)}</button>`}</div>`).join('') : '<p class="fi-h">ضيف المكان (المستودع، الصالة…) وبعدين ملاحظاته — كل ملاحظة بتترقّم لوحدها «ملحوظة رقم (1)» ومعاها صورة.</p>')
    + (readOnly ? '' : `<div class="fi-chips no-pdf fi-arc">${D.AREAS.map(([ic, n]) => `<button type="button" data-arn="${esc(n)}">+ ${ic} ${esc(n)}</button>`).join('')}<button type="button" data-arn="">+ مكان تاني…</button></div>
    <p class="fi-h no-pdf">الحالة: دوس على الدايرة — <b style="color:#c81e1e">معيب</b> (خساير) · <b style="color:#15803d">تم التنفيذ</b> · <b style="color:#b7791f">لم يُنفذ</b> — وتقييم التكلفة اختياري وبيتجمع في التقييم المالي.</p>`);
  $$('textarea', b).forEach(fit);
}
function paintFv() {
  const b = $('#fvB'); if (!b) return; const C = D.fvCalc(R.fv, visAreas()), M = D.money, ro = readOnly ? 'disabled' : '';
  const nos = L => L.length ? `الملاحظات (${L.join('، ')})` : '', ph = v => v == null ? '' : M(v);
  const fi = (k, ar, en, auto) => fld(ar, en, `<input class="fi-in" data-f="fv.${k}" value="${esc(R.fv[k] || '')}" inputmode="decimal" dir="ltr" placeholder="${auto != null ? 'تلقائي: ' + ph(auto) : '0'}" ${ro}>`);
  const pc = v => C.base ? Math.max(0, Math.round(v / C.base * 1000) / 10) : 0;
  const sound = C.net != null ? pc(C.net) : 0, bad = C.def ? pc(C.def) : 0, rest = C.contract && C.exec != null ? pc(C.contract - C.exec) : 0;
  const vat = R.fv.vat === 'in' ? 'الأسعار شاملة ضريبة القيمة المضافة 15%' : 'الأسعار غير شاملة ضريبة القيمة المضافة';
  if ($('#fvS', b)) { [['exec', C.execAuto ? C.exec : null], ['def', C.defAuto ? C.def : null], ['un', C.unAuto ? C.un : null]].forEach(([k, v]) => { const i = $(`[data-f="fv.${k}"]`, b); if (i) i.placeholder = v != null ? 'تلقائي: ' + ph(v) : '0'; }); }
  else b.innerHTML = `<div class="no-pdf"><div class="fi-r2">${fi('contract', 'قيمة التشطيب الكامل (العقد)', 'Contract value')}${fi('exec', 'قيمة الأعمال المنفّذة بالموقع', 'Executed', C.execAuto ? C.exec : null)}</div>
    <div class="fi-r2">${fi('def', 'قيمة الأعمال المعيبة (الخساير)', 'Defective', C.defAuto ? C.def : null)}${fi('un', 'قيمة الأعمال اللي لم تُنفذ', 'Not executed', C.unAuto ? C.un : null)}</div>
    <p class="fi-h">سيب الخانة فاضية وهي تتحسب لوحدها من قيم الملاحظات — أو اكتب الرقم بإيدك.</p></div><div id="fvS"></div>`;
  // v19.34: نفس صياغة التقرير الفني — جملة تمهيد + بنود مترقّمة وأرقام الملاحظات جوه البند
  const R$ = v => v != null ? M(v) + ' ريال' : '—', inN = L => L.length ? ` (${L.join('، ')})` : '';
  $('#fvS', b).innerHTML = `<p class="fi-intro">وبعد ذكر الملاحظات وحصر ما تم تنفيذه بالموقع تبيّن الآتي:-</p><table class="fi-ft2"><tr class="tot"><td>قيمة التشطيب الكامل (العقد)</td><td>${R$(C.contract)}</td></tr>
    <tr><td><em class="fi-vn">1</em>قيمة الأعمال التي تم تنفيذها بالموقع${C.pct != null ? `<small>نسبة الإنجاز ${Math.round(C.pct * 10) / 10}%</small>` : ''}</td><td>${R$(C.exec)}</td></tr>
    <tr class="ls"><td><em class="fi-vn">2</em>قيمة الأعمال المعيبة في الملاحظات${inN(C.defNos)}</td><td>${R$(C.def)}</td></tr>
    <tr class="un"><td><em class="fi-vn">3</em>قيمة الأعمال التي لم يتم تنفيذها في الملاحظات${inN(C.unNos)}</td><td>${R$(C.un)}</td></tr>
    <tr class="ok"><td>صافي قيمة الأعمال السليمة<small>المنفّذ − المعيب</small></td><td>${R$(C.net)}</td></tr></table>
    ${C.base ? `<div class="fi-bar"><b style="width:${sound}%"></b><i style="width:${bad}%"></i><u style="width:${rest}%"></u></div><div class="fi-leg"><span style="--c:#1a9a52">سليم ${sound}%</span><span style="--c:#d62424">معيب ${bad}%</span>${rest ? `<span style="--c:#e8a200">لم يُنفذ / متبقّي ${rest}%</span>` : ''}</div>` : ''}
    <div class="fi-vat no-pdf"><button type="button" data-vat="ex" class="${R.fv.vat !== 'in' ? 'on' : ''}" ${ro}>الأسعار غير شاملة الضريبة</button><button type="button" data-vat="in" class="${R.fv.vat === 'in' ? 'on' : ''}" ${ro}>شاملة ضريبة 15%</button></div>
    <p class="fi-vt">${vat}</p>`;
}
function paintFacade() { const b = $('#facB'); if (!b) return; const P = MEDIA.filter(m => m.item === 'facade');
  b.className = 'fi-fac' + (P.length ? '' : ' pdf-e'); b.innerHTML = `<label class="fi-lb">📷 صورة العقار من بره (الواجهة) <small>/ Facade</small>${readOnly ? '' : ' <em class="fi-req no-pdf">الموقع إجباري معاها</em>'}</label>${P.length ? `<div class="fi-ph fi-fph">${P.map(phHtml).join('')}</div>` : ''}${readOnly ? '' : `<button type="button" class="fi-btn gh no-pdf" data-cam="facade">${P.length ? '+ صورة تانية للواجهة' : '+ صورة الواجهة'}</button>`}`; }
const repaintFor = it => !it ? paintPhotos() : it === 'facade' ? paintFacade() : it.startsWith('n:') ? paintAreas() : paintChecks();
function toggleType(t) {
  const i = R.types.indexOf(t);
  if (i >= 0) { const used = typeItems(t).filter(k => R.items[k] && (R.items[k].v || R.items[k].note)).length; if (used && !confirm(`«${D.TMAP[t].t}» فيه ${used} بند متقيّم — تشيله من التقرير؟ (التقييمات بتتحفظ لو رجّعته)`)) return; R.types.splice(i, 1); }
  else R.types.push(t);
  afterTypes();
}
function afterTypes() { R.types.sort((a, b) => D.TYPES.findIndex(x => x.k === a) - D.TYPES.findIndex(x => x.k === b)); R.title = ttl(); if (FV() && (R.types.length ? !$('#chk').closest('.fi-blk') : $('#chk').closest('.fi-blk'))) { paintPage(); touch(); return; } $('#fiTitle').textContent = R.title; paintTypes(); paintChecks(); paintRes(); touch(); }
function paintTypes() {
  $$('#tyC [data-ty]').forEach(b => { const on = R.types.includes(b.dataset.ty), t = D.TMAP[b.dataset.ty]; b.className = on ? 'on' : ''; b.textContent = `${on ? '✓ ' : ''}${t.ic} ${t.t}`; });
  const n = keys().length; $('#tySum').innerHTML = R.types.length ? `✓ <b>${R.types.length} فحص متعلّم:</b> ${esc(R.types.map(t => D.TMAP[t].t).join(' · '))} — ${n} بند` : FV() ? '<span>✓ تقرير التشطيب بس — ولو عايز تضيف فحص علّمه من فوق</span>' : '<span class="fi-w">⚠️ لسه مفيش فحص متعلّم</span>';
  $('#tyPdf').innerHTML = R.types.length ? `<div class="fi-scope"><b>نطاق الفحص <small>Scope</small></b>${R.types.map((t, i) => `<span><i>${String(i + 1).padStart(2, '0')}</i>${esc(D.TMAP[t].t)}</span>`).join('')}</div>` : ''; // v19.91: شكل هندسي (من غير إيموجي)
}
function paintChecks() {
  const ph = k => MEDIA.filter(m => m.item === k);
  $('#chk').innerHTML = R.types.length ? `<table class="fi-tbl"><thead><tr><th>البند / Item</th><th>سليم</th><th>ملاحظة</th><th>خطر</th></tr></thead><tbody>${R.types.map(t => { const T = D.TMAP[t], K = typeItems(t), s = D.scoreOf(R.items, K.filter(k => !isHid(k)));
    return `<tr class="cat"><td colspan="4">${T.ic} ${esc(T.t)}${s != null ? `<b class="sc ${s >= 85 ? 'g' : s >= 50 ? 'y' : 'r'}">درجة ${s}</b>` : ''}</td></tr>` + K.map(k => { const it = R.items[k] || {}, P = ph(k);
      if (isHid(k)) return readOnly ? '' : `<tr data-it="${k}" class="fi-hidr pdf-hide"><td><button type="button" class="fi-eye on" data-hid="${k}" title="إظهار البند" aria-label="إظهار البند">${EYE_OFF}</button> ${esc(itemName(k))}</td><td colspan="3" class="c"><small>مخفي — مش هيظهر في التقرير</small></td></tr>`;
      return `<tr data-it="${k}" class="${it.v ? '' : 'pdf-hide'}"><td>${readOnly ? '' : `<button type="button" class="fi-eye no-pdf" data-hid="${k}" title="إخفاء البند (مش محتاجه)" aria-label="إخفاء البند">${EYE}</button> `}${esc(itemName(k))}${readOnly ? '' : ` <button type="button" class="fi-cam no-pdf" data-cam="${k}" title="صورة للبند">📷${P.length ? ' ' + P.length : ''}</button>`}</td>${['g', 'y', 'r'].map(v => `<td class="c"><button type="button" class="fi-o ${it.v === v ? v : ''}" data-v="${v}" aria-label="${D.VALS[v][0]}"></button></td>`).join('')}</tr>`
        + (it.v === 'y' || it.v === 'r' || it.note ? `<tr class="nt ${it.v || ''}" data-it="${k}"><td colspan="4"><input class="fi-in" data-f="items.${k}.note" value="${esc(it.note || '')}" placeholder="${it.v === 'r' ? 'إيه الخطر؟ والمطلوب؟' : 'اكتب الملاحظة'}"></td></tr>` : '')
        + (P.length ? `<tr class="ph" data-it="${k}"><td colspan="4"><div class="fi-ph sm">${P.map(phHtml).join('')}</div></td></tr>` : ''); }).join('')
      + (readOnly ? '' : `<tr class="no-pdf add"><td colspan="4"><button type="button" data-add="${t}">+ بند في ${esc(T.t)}</button></td></tr>`); }).join('')}</tbody></table>` : '<p class="fi-h">علّم الفحوصات المطلوبة فوق علشان بنودها تظهر هنا.</p>';
}
function paintRes() {
  const K = keys(), s = D.scoreOf(R.items, K), c = D.counts(R.items, K); R.score = s;
  $('#res').innerHTML = `<div class="fi-score"><div class="fi-gauge ${s == null ? '' : s >= 85 ? 'g' : s >= 50 ? 'y' : 'r'}"><b>${s ?? '—'}</b><small>/100</small></div><div><b>${esc(D.grade(s) || 'لسه مفيش بنود متقيّمة')}</b><div class="cn"><span class="g">${c.g} سليم</span><span class="y">${c.y} ملاحظة</span><span class="r">${c.r} خطر</span></div>
    <div class="per">${R.types.map(t => { const x = D.scoreOf(R.items, typeItems(t)); return x == null ? '' : `<span>${D.TMAP[t].ic} ${esc(D.TMAP[t].t)} <b>${x}</b></span>`; }).join('')}</div></div></div>`;
  $$('#chk tr.cat').forEach((tr, i) => { const t = R.types[i]; if (!t) return; const x = D.scoreOf(R.items, typeItems(t)); let b = tr.querySelector('.sc'); if (x == null) { if (b) b.remove(); return; } if (!b) { b = document.createElement('b'); tr.firstElementChild.appendChild(b); } b.className = 'sc ' + (x >= 85 ? 'g' : x >= 50 ? 'y' : 'r'); b.textContent = 'درجة ' + x; });
}
const phHtml = m => `<figure><img src="${m.src}" alt="">${m.cap ? `<figcaption>${esc(m.cap)}</figcaption>` : ''}${readOnly ? '' : `<button type="button" class="no-pdf" data-phx="${m.id}" aria-label="شيل الصورة">✕</button>`}</figure>`;
function paintPhotos() { const G = MEDIA.filter(m => !m.item); $('#phG').innerHTML = G.length ? G.map(phHtml).join('') : '<p class="fi-h pdf-hide">لسه مفيش صور — صور البنود بتظهر تحت كل بند.</p>'; }
function pickSrc() {
  if (!PS.isTouch()) return Promise.resolve('g');
  return new Promise(res => { const ov = document.createElement('div'); ov.className = 'fi-src';
    ov.innerHTML = `<div class="fi-srcb"><button type="button" data-s="c">📷 صوّر بالكاميرا</button><button type="button" data-s="g">🖼 اختار من المعرض</button><button type="button" data-s="">إلغاء</button></div>`;
    ov.onclick = e => { const b = e.target.closest('[data-s]'); if (!b && e.target !== ov) return; ov.remove(); res(b ? b.dataset.s : ''); };
    document.body.appendChild(ov); });
}
async function addPhoto(item) {
  if (item === 'facade' && !R.loc) { toast('📍 حدد موقع العقار الأول — إجباري مع صورة الواجهة'); await pinLoc(); if (!R.loc) { toast('لازم تحدد موقع العقار عشان تضيف صورة الواجهة', 1); const b = $('#locB'); if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.classList.add('fi-need'); setTimeout(() => b.classList.remove('fi-need'), 2400); } return; } }
  const src0 = await pickSrc(); if (!src0) return;
  const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*'; if (src0 === 'c') fi.setAttribute('capture', 'environment'); fi.multiple = src0 !== 'c' && (!item || item.startsWith('n:')); fi.onchange = async () => { const L = [...fi.files]; if (!L.length) return;
    try { await save({ quiet: true }); if (!RID) return; for (const f of L) { const src = await F.compressImage(f, 1400, .72); const cap = item ? itemName(item) : ''; const id = RID + '_' + PS.tok(8); const d = { rid: RID, item: item || '', src, cap, by: me.uid, t: Date.now() };
      await F.setDoc(F.doc(db, 'fmedia', id), d); MEDIA.push({ id, ...d }); } repaintFor(item); toast(`اتضاف ${L.length} صورة ✓`); } catch (e) { toast(F.authMsg(e), 1); } };
  fi.click();
}
async function delPhoto(id) { if (!confirm('تشيل الصورة دي؟')) return; try { await F.deleteDoc(F.doc(db, 'fmedia', id)); const m = MEDIA.find(x => x.id === id); MEDIA = MEDIA.filter(x => x.id !== id); repaintFor(m && m.item); } catch (e) { toast(F.authMsg(e), 1); } }
function paintLoc() {
  const L = R.loc, b = $('#locB'); b.innerHTML = L ? `<div class="fi-loc ok">📍 <b>موقع العقار اتحفظ</b> · <span dir="ltr">${(+L.lat).toFixed(5)}, ${(+L.lng).toFixed(5)}</span>${L.acc ? ` · دقة ${Math.round(L.acc)} م` : ''} <a href="https://maps.google.com/?q=${L.lat},${L.lng}" target="_blank" rel="noopener">فتح الخريطة ↗</a>${readOnly ? '' : ' <button type="button" class="no-pdf" data-loc="1">✏️ تغيير</button>'}</div>`
    : readOnly ? '' : `<button type="button" class="fi-loc wait no-pdf" data-loc="1">📍 حفظ موقع العقار <small>(GPS أو من الخريطة / لينك)</small></button>`;
}
async function pinLoc() { const r = await LP.askLoc({ current: R.loc, title: '📍 موقع العقار', cancelLabel: '✕ إلغاء' }); if (!r) return; R.loc = { lat: +r.lat, lng: +r.lng, acc: +r.acc || 0, src: r.src || 'gps' }; paintLoc(); touch(); toast('📍 الموقع اتحفظ'); }

/* ---------- الحفظ: يدوي · تلقائي (أول ما تنزل لتحت + بعد كل تعديل) · قبل الإرسال والتنزيل ---------- */
let tmr = null;
function touch() { dirty = true; stState(); if (!RID || readOnly) return; clearTimeout(tmr); tmr = setTimeout(() => save({ auto: true }), 1800); }
function stState(t) { const s = $('#svSt'), a = $('#autoB'); if (!s) return;
  s.className = 'fi-st ' + (t || (saving ? 'ing' : RID && !dirty ? 'ok' : dirty ? 'dirty' : ''));
  s.textContent = t === 'err' ? '⚠️ ماتحفظش' : saving ? '⏳ بيتحفظ…' : RID && !dirty ? `✓ اتحفظ ${savedAt ? hm(savedAt) : ''}` : dirty && RID ? '● تعديلات' : '';
  if (a) a.innerHTML = RID ? `✓ <b>${R.draft ? 'اتحفظ تلقائي في الأرشيف (مسودة)' : 'محفوظ في الأرشيف'}</b>${savedAt ? ' · ' + hm(savedAt) : ''}<br><small>وكل تعديل بعد كده بيتحفظ لوحده</small>` : '<small>💡 أول ما تنزل لآخر التقرير بيتحفظ لوحده في الأرشيف كمسودة — أو دوس «حفظ في الأرشيف».</small>'; }
async function newNo() {
  const y = (R.visit.date || dk(Date.now())).slice(0, 4);
  const n = await F.runTransaction(db, async tx => { const ref = F.doc(db, 'fmeta', 'counters'); const s = await tx.get(ref); const v = ((s.exists() && s.data()['y' + y]) || 0) + 1; tx.set(ref, { ['y' + y]: v }, { merge: true }); return v; });
  return { no: `FI-${y}/${String(n).padStart(3, '0')}`, seq: n, year: +y };
}
async function save({ auto, manual, quiet } = {}) {
  if (readOnly) return; if (saving) { await saving; if (!dirty && RID) return; }
  clearTimeout(tmr);
  saving = (async () => { stState();
    const data = JSON.parse(JSON.stringify({ ...R, title: ttl(), score: D.scoreOf(R.items, keys()), counts: D.counts(R.items, keys()), fvSum: FV() ? D.fvCalc(R.fv, visAreas()) : null }));
    if (manual) data.draft = false;
    data.upd = F.serverTimestamp(); data.updBy = me.uid;
    if (!RID) { const N = await newNo(); Object.assign(data, N, { by: me.uid, byName: myName(), at: F.serverTimestamp() }); Object.assign(R, N); const ref = F.doc(F.collection(db, 'freports')); RID = ref.id; await F.setDoc(ref, data); history.replaceState(null, '', '#r/' + RID); }
    else await F.setDoc(F.doc(db, 'freports', RID), data, { merge: true });
    if (manual) R.draft = false; dirty = false; savedAt = Date.now(); const a = $('#tbNo'), b = $('#pgNo'); if (a) a.textContent = R.no; if (b) b.textContent = R.no; })();
  try { await saving; saving = null; stState(); if (manual) toast('اتحفظ في الأرشيف ✓'); else if (auto && !quiet && !save._told) { save._told = 1; toast('✓ اتحفظ تلقائي في الأرشيف'); } }
  catch (e) { saving = null; console.error(e); stState('err'); toast('ماتحفظش: ' + F.authMsg(e), 1); throw e; }
}

/* ---------- PDF · واتساب · تنزيل · طباعة (وكلهم بيحفظوا في الأرشيف الأول) ---------- */
const secBody = h => { const L = []; for (let e = h.nextElementSibling; e && !e.classList.contains('fi-sec') && !e.querySelector('.fi-sec') && !e.classList.contains('fi-auto') && !e.classList.contains('fi-save') && !e.classList.contains('fi-ft'); e = e.nextElementSibling) L.push(e); return L; };
function paintSecHid() { const pg = $('#pg'); if (!pg) return;
  $$('.fi-sec[data-sk]', pg).forEach(h => { const on = isHidS(h.dataset.sk), b = h.querySelector('[data-hs]'); h.classList.toggle('fi-shid', on); secBody(h).forEach(e => e.classList.toggle('fi-shb', on));
    if (b) { b.innerHTML = on ? EYE_OFF : EYE; b.title = on ? 'إظهار القسم في التقرير' : 'إخفاء القسم من التقرير'; } }); }
// v19.79: مقاس صور الملاحظة في الـ PDF — z = 0 العادي · أقل = أصغر (أعمدة أكتر) · أكبر = أكبر (أعمدة أقل)
const NP_ON = localStorage.getItem('fi.np') !== '0'; // v19.95: «كل ملاحظة في صفحة لوحدها» شغالة
// v19.94: رجّع الملاحظات لشكلها العادي بعد الـ PDF
const NPK = ['flex', 'flex-wrap', 'align-content', 'grid-column', 'grid-template-columns', 'gap', 'justify-content', 'height', 'width', 'aspect-ratio', 'object-fit', 'margin', 'display', 'margin-top'];
function unNP() { $$('.fi-npl').forEach(e => { e.classList.remove('fi-npl'); e.style.removeProperty('margin-top'); }); $$('[data-nps]').forEach(e => delete e.dataset.nps); $$('.fi-np').forEach(n => { n.classList.remove('fi-np'); [n, ...n.querySelectorAll('.fi-ph, .fi-ph figure, .fi-ph img')].forEach(e => NPK.forEach(k => e.style.removeProperty(k))); }); $$('.fi-npm').forEach(e => e.classList.remove('fi-npm')); }
function phZ(g, z) { const im = [...g.querySelectorAll('img')];
  if (z == null) { g.style.removeProperty('grid-template-columns'); g.style.removeProperty('justify-content'); delete g.dataset.z; im.forEach(i => i.style.removeProperty('aspect-ratio')); return; }
  const n = +g.dataset.n || 1, base = n === 1 ? 1 : n === 2 || n === 4 ? 2 : 3; g.dataset.z = z;
  if (n === 1) { g.style.setProperty('grid-template-columns', `minmax(0,${[30, 40, 50, 60, 70][z + 2]}%)`, 'important'); g.style.setProperty('justify-content', 'center', 'important'); }
  else { const c = Math.max(1, Math.min(4, base - (z < 0 ? z : Math.max(0, z - 1)))); g.style.setProperty('grid-template-columns', `repeat(${c},1fr)`, 'important'); g.style.removeProperty('justify-content'); }
  const ar = z < 0 ? '4/3' : z === 1 ? (n >= 3 && n !== 4 ? '4/4.6' : '4/4.2') : z > 1 ? '4/3.6' : (n >= 3 && n !== 4 ? '1/1' : '4/3.3'); im.forEach(i => i.style.setProperty('aspect-ratio', ar, 'important')); }
// v20.85: بنود الفحص في الـ PDF — كل بند ليه صور بيبقى صفحة لوحده (اسمه وتقييمه وملاحظته فوق والصور تحته على طول)، والبنود اللي من غير صور بتفضل جدول صغير
function chkPdf(on) { const o = $('#chkP'); if (o) o.remove(); const b = $('#chk'), tb = b && b.querySelector('.fi-tbl'); if (tb) tb.classList.remove('fi-tbx'); if (!on || !tb || !NP_ON) return;
  const ph = k => MEDIA.filter(m => m.item === k), VL = { g: 'سليم', y: 'ملاحظة', r: 'خطر' };
  const row = (k, it) => `<tr><td>${esc(itemName(k))}</td>${['g', 'y', 'r'].map(v => `<td class="c"><span class="fi-o ${it.v === v ? v : ''}"></span></td>`).join('')}</tr>${it.note ? `<tr class="nt ${it.v || ''}"><td colspan="4"><div class="fi-ipn">${esc(it.note)}</div></td></tr>` : ''}`;
  const head = '<thead><tr><th>البند / Item</th><th>سليم</th><th>ملاحظة</th><th>خطر</th></tr></thead>';
  let h = ''; R.types.forEach(t => { const T = D.TMAP[t]; if (!T) return; const K = typeItems(t).filter(k => !isHid(k)), s = D.scoreOf(R.items, K); let rows = '', body = '';
    const flush = () => { if (rows) body += `<table class="fi-tbl fi-ipt">${head}<tbody>${rows}</tbody></table>`; rows = ''; };
    K.forEach(k => { const it = R.items[k] || {}, P = ph(k); if (!P.length) { if (it.v || it.note) rows += row(k, it); return; } flush();
      body += `<div class="fi-ip" data-it="${k}"><div class="fi-iph"><span class="fi-ipk">${T.ic} ${esc(T.t)}</span><b>${esc(itemName(k))}</b>${it.v ? `<span class="fi-ipv ${it.v}">${VL[it.v]}</span>` : ''}</div>${it.note ? `<div class="fi-ipn ${it.v || ''}">${esc(it.note)}</div>` : ''}<div class="fi-ph">${P.map(m => `<figure><img src="${m.src}" alt=""></figure>`).join('')}</div></div>`; });
    flush(); if (body) h += `<div class="fi-ipc">${T.ic} ${esc(T.t)}${s != null ? `<b class="sc ${s >= 85 ? 'g' : s >= 50 ? 'y' : 'r'}">درجة ${s}</b>` : ''}</div>` + body; });
  if (!h.includes('class="fi-ip"')) return;
  const w = document.createElement('div'); w.id = 'chkP'; w.className = 'fi-ipw'; w.innerHTML = h; b.appendChild(w); tb.classList.add('fi-tbx'); }
function prepPdf(on) { const pg = $('#pg'); if (!pg) return; document.body.classList.toggle('fi-pdf', on); chkPdf(on);
  // v19.79: الصور في الـ PDF على قد عددها — صورة واحدة في النص · 2 و4 جنب بعض · 3 وأكتر تلاتة في الصف (الصفحات بتتملي من غير فراغات كبيرة)
  $$('.fi-ph:not(.fi-fph)', pg).forEach(g => { if (!on) { delete g.dataset.n; phZ(g, null); return; } g.dataset.n = [...g.children].filter(f => f.tagName === 'FIGURE' && f.querySelector('img')).length; phZ(g, 0); });
  $$('.pdf-e', pg).forEach(e => e.classList.remove('pdf-e')); $$('.fi-sec i[data-n0]', pg).forEach(i => { i.textContent = i.dataset.n0; i.removeAttribute('data-n0'); }); { const t = $('#rsH b'); if (t && t.dataset.t0) { t.textContent = t.dataset.t0; delete t.dataset.t0; } } if (!on) return;
  if (isHidS('Inspection Checklist')) { const t = $('#rsH b'); if (t) { t.dataset.t0 = t.textContent; t.textContent = 'التوصيات'; } }
  // v19.58: مفيش بنود متقيّمة (البنود اتقفلت / اتخفت) ⇒ دايرة النتيجة مش بتظهر · ولو كمان مفيش توصيات ولا ملخص ⇒ القسم كله يختفي
  const noSc = !R.types.length || D.scoreOf(R.items, keys()) == null || isHidS('Inspection Checklist');
  if (noSc && !R.decision && !String(R.recs || '').trim() && !String(R.summary || '').trim()) { const h = $('#rsH'); if (h) { h.classList.add('pdf-e'); h.nextElementSibling.classList.add('pdf-e'); } }
  else if (noSc) { const r = $('#res'); if (r) r.classList.add('pdf-e'); }
  $$('.fi-fld', pg).forEach(f => { const i = f.querySelector('.fi-in'); if (i && !String(i.value || '').trim()) f.classList.add('pdf-e'); });
  const rd = $('[data-opt="read"]', pg); if (rd && !D.READINGS.some(([k]) => get(R, 'read.' + k))) rd.classList.add('pdf-e');
  const ph = $('[data-opt="ph"]', pg); if (ph && !MEDIA.some(m => !m.item)) ph.classList.add('pdf-e');
  $$('.fi-pad', pg).forEach(p => { if (!p.querySelector('img') && !R.sig[p.dataset.sig]) p.classList.add('pdf-e'); });
  $$('.fi-nl', pg).forEach(n => { const t = n.querySelector('textarea'), v = n.querySelector('.fi-pv input'); if (!String(t && t.value || '').trim() && !String(v && v.value || '').trim()) n.classList.add('pdf-e'); else n.classList.remove('pdf-hide'); if (v && !String(v.value).trim()) v.closest('.fi-pv').classList.add('pdf-e'); else if (v) v.closest('.fi-pv').classList.remove('pdf-e'); });
  $$('textarea', $('#arB') || pg).forEach(fit); const fb = $('#facB'); if (fb && !MEDIA.some(m => m.item === 'facade')) fb.classList.add('pdf-e');
  if (!R.types.length) { const h = $('#scH'); if (h) h.classList.add('pdf-e'); }
  $$('.fi-nl[data-nt]', pg).forEach(n => { if (isHid('n:' + n.dataset.nt)) n.classList.add('pdf-e'); });
  $$('.fi-ar', pg).forEach(a => { if (!$$('.fi-nl', a).some(n => !n.classList.contains('pdf-e'))) a.classList.add('pdf-e'); });
  $$('.fi-sec[data-sk]', pg).forEach(h => { if (isHidS(h.dataset.sk)) { h.classList.add('pdf-e'); secBody(h).forEach(e => e.classList.add('pdf-e')); } });
  // v19.58: قسم كله فاضي (عنوانه بس) ⇒ مايظهرش — كان بيسيب فراغ وعنوان لوحده آخر الصفحة
  $$('.fi-sec', pg).forEach(h => { const b = h.nextElementSibling; if (!b || !b.classList.contains('fi-blk') || b.classList.contains('pdf-e') || h.classList.contains('pdf-e')) return;
    const vis = [...b.querySelectorAll('.fi-fld,img,table,.fi-loc,.fi-ar,.fi-nl,.fi-sg,.fi-pad,p,.fi-fac')].some(e => !e.closest('.pdf-e,.pdf-hide,.no-pdf') && (e.tagName !== 'IMG' || e.offsetParent !== null));
    if (!vis) { h.classList.add('pdf-e'); b.classList.add('pdf-e'); } });
  let k = 0; $$('.fi-sec', pg).forEach(h => { const i = h.querySelector('i'); if (!i || i.textContent === '★' || h.closest('.pdf-e') || h.offsetParent === null) return; i.dataset.n0 = i.textContent; i.textContent = ++k; }); }
let LASTP = null; // v19.86: صور صفحات آخر PDF — الطباعة بتطبعها هي (نفس شكل الـ PDF بالظبط)
async function buildPdf() {
  const rz = PS.noZoom(); prepPdf(true); const el = $('#pg'); const PHs = $$('[placeholder]', el).map(e => [e, e.getAttribute('placeholder')]); PHs.forEach(([e]) => e.removeAttribute('placeholder'));
  let unfz = () => { }; try { await new Promise(r => setTimeout(r, 200)); unfz = PS.freezeForms(el); $$('textarea', el).forEach(t => { const d = t.previousElementSibling; if (d && d.classList.contains('pdf-fz')) { d.style.minHeight = '0'; d.style.height = 'auto'; } }); /* v20.92: مربع الكلام في الـ PDF على قد الكلام اللي فيه (الآيفون كان بيقيسه أطول ⇒ مربع فاضي بيتقسم بين صفحتين) */ await new Promise(r => setTimeout(r, 60)); const top0 = el.getBoundingClientRect().top, W = el.offsetWidth, H = el.scrollHeight, PH = Math.floor(W * 297 / 210);
    // v19.79: الملاحظة متتقسمش من عنوانها: (عنوان المكان +) رقم الملاحظة + نصها + أول صف صور = حتة واحدة
    const Y = e => { const q = e.getBoundingClientRect(), t = el.getBoundingClientRect().top; return [Math.round(q.top - t), Math.round(q.bottom - t)]; };
    const hEnd = n => Math.max(...[...n.children].filter(c => !c.classList.contains('fi-ph') && c.offsetParent).map(c => Y(c)[1]), Y(n)[0]); // آخر نص الملاحظة (قبل الصور)
    const RLX = new Set(); // ملاحظات مسموح صورها تنزل الصفحة اللي بعدها (لو الصفحة كانت هتفضل فاضية)
    const cutsNow = () => { const keep = []; const H2 = el.scrollHeight;
      $$('.fi-nl', el).filter(n => n.offsetParent).forEach(n => { const f = [...n.querySelectorAll('.fi-ph > figure')].find(x => x.offsetParent); const yy = Y(n); keep.push(yy[1] - yy[0] < PH * .8 ? [yy[0], yy[1]] : [yy[0], f ? Y(f)[1] : hEnd(n)]); }); // v19.93: الملاحظة كلها في صفحة واحدة
      $$('.fi-scope', el).filter(x => x.offsetParent).forEach(x => keep.push(Y(x))); // v19.97: «نطاق الفحص» مايتقسمش بين صفحتين
      // التقييم المالي + التوقيعات = حتة واحدة في آخر التقرير
      { const S = $$('.fi-sec', el).filter(h => h.offsetParent); if (S.length >= 2) { 
        // v19.87: التوقيعات بتنزل مع آخر حتة من القسم اللي قبلها بس (مش القسم كله) — مفيش قسم بيتنقل كله ويسيب فراغ
        { const bk = S[S.length - 2].nextElementSibling, L = bk ? [...bk.children].filter(e => e.offsetParent) : []; const lt = L.length ? Y(L[L.length - 1])[0] : Y(S[S.length - 1])[0]; if (H2 - lt < PH * .8) keep.push([lt, H2 - 2]); } } }
      $$('.fi-ar', el).filter(x => x.offsetParent).forEach(x => { const n = [...x.querySelectorAll('.fi-nl')].find(m => m.offsetParent); if (n) keep.push([Y(x)[0], hEnd(n)]); });
      const kp = keep.filter(([a, b]) => b - a < PH * .8), pc = PS.pageCuts(el, PH, { keep: kp }); return { cuts: npCuts(pc, H2, kp), H2 }; };
    // v20.85: الصفحات اللي لوحدها (بنود الفحص بصورها + الملاحظات) ممكن تيجي على كذا مجموعة — بين كل مجموعة والتانية قطع عادي
    const npCuts = (C, H2, kp = []) => { const NP = $$('.fi-np', el).filter(n => n.offsetParent); if (!NP.length) return C;
      // v20.86: اللي بين/بعد الصفحات اللي لوحدها بيتقطع بنفس القطع الذكي (مابيقصش صورة ولا صف صور في النص)
      const fill = (out, y, end) => { if (end - y <= PH) return; PS.pageCuts(el, PH, { keep: kp, from: y, to: end }).slice(1, -1).forEach(c => out.push(c)); };
      const f0 = Y(NP[0]), out = C.filter(c => c < f0[0] - 4); if (f0[1] - out[out.length - 1] > PH + 2) out.push(f0[0] - 4);
      let y = 0; NP.forEach((n, j) => { if (!j) return; const a = Y(n)[0] - 4;
        if (!n.dataset.nps) { out.push(a); return; }
        y = Y(NP[j - 1])[1] + 4; out.push(y); fill(out, y, a); const f = Y(n); if (f[1] - out[out.length - 1] > PH + 2) out.push(a); });
      y = Y(NP[NP.length - 1])[1] + 4; if (H2 - y < 10) { out.push(H2); return out; } out.push(y);
      fill(out, y, H2); out.push(H2); return out; };
    // v19.79: الصفحة متفضلش فاضية — لو فيه فراغ: الملاحظة اللي اتنقلت للصفحة اللي بعدها صورها تصغر شوية علشان تطلع، وإلا صور الصفحة نفسها تكبر لحد ما تتملي
    const UN = () => $$('.fi-nl, .fi-ar, .fi-ph > figure, .fi-blk > *, .fi-sec', el).concat([...el.children]).filter(e => e.offsetParent);
    const firstAfter = c => UN().find(e => Y(e)[0] >= c - 2) || null; // أول حاجة بتبدأ الصفحة اللي بعدها
    // v19.92: صورة الواجهة بتكبر لحد آخر صفحة «بيانات المبنى» (مابتنزلش لوحدها في صفحة تانية)
    { const fi = $('.fi-fph img', el), blk = fi && fi.closest('.fi-blk'), hd = blk && blk.previousElementSibling;
      if (fi && hd && fi.naturalWidth) { const W0 = fi.parentNode.clientWidth, ar = fi.naturalHeight / fi.naturalWidth, hMax = Math.min(Math.round(W0 * ar), PH);
        const fac = fi.closest('.fi-fac') || fi.closest('figure'); let an = fac.previousElementSibling; while (an && !an.offsetParent) an = an.previousElementSibling; an = an || hd; // اللي قبل الصورة على طول — الصورة لازم تفضل معاه في نفس الصفحة
        const fits = () => { const C = cutsNow().cuts, t = Y(an)[0]; let i = 0; while (i < C.length - 1 && C[i + 1] <= t) i++; let e = blk.nextElementSibling, b2 = Y(blk)[1]; while (e && !(e.classList.contains('fi-sec') && e.offsetParent)) { if (e.offsetParent) b2 = Math.max(b2, Y(e)[1]); e = e.nextElementSibling; } return b2 + 8 <= (C[i + 1] ?? 1e9); }; // v19.97: الصورة + «نطاق الفحص» اللي تحتها لازم يكفّوا في نفس الصفحة
        const setH = h => { fi.style.setProperty('height', h + 'px', 'important'); fi.style.setProperty('width', Math.min(W0, Math.round(h / ar)) + 'px', 'important'); fi.style.setProperty('max-height', 'none', 'important'); fi.style.setProperty('margin', '0 auto', 'important'); };
        let ok = 0; for (let h = hMax; h >= 220; h -= 16) { setH(h); if (fits()) { ok = h; break; } }
        if (!ok) ['height', 'width', 'max-height', 'margin'].forEach(k => fi.style.removeProperty(k)); } }
    // v19.94: كل ملاحظة في صفحة لوحدها ومالياها — اسم المكان فوق، الصور أكبر ما يمكن (أحسن ترتيب على حسب عددها)، وتحتها النص والحالة والتكلفة
    // v19.96: كل ملاحظة في صفحة لوحدها — القطع بيتحدد بإيدينا عند أول كل ملاحظة (مش بالتخمين)، والملاحظة طولها صفحة بالظبط ومستحيل تعدّي
    if (NP_ON) { const NL = $$('.fi-ip, .fi-nl', el).filter(n => n.offsetParent); el.classList.toggle('fi-npm', NL.length > 0);
      // v20.85: أول صفحة في كل مجموعة (أول بند بصور / أول ملاحظة) — ممكن تشارك الصفحة مع اللي قبلها، والعنوان اللي فوقها على طول بينزل معاها لو اتنقلت
      NL.forEach((n, k) => { if (k && Y(n)[0] - Y(NL[k - 1])[1] > 24) n.dataset.nps = '1'; });
      const prevVis = e => { for (;;) { let p = e.previousElementSibling; while (p && !p.offsetParent) p = p.previousElementSibling; if (p) return p; e = e.parentElement; if (!e || e === el) return null; } };
      const leadOf = n => { let L = n; for (let g = 0; g < 4; g++) { const p = prevVis(L); if (p && (p.classList.contains('fi-ipc') || p.classList.contains('fi-sec'))) L = p; else break; } return L; };
      const pageOf = (C, t) => { let i = 0; while (i < C.length - 1 && C[i + 1] <= t) i++; return i; };
      const layout = (n, Hn) => { const g = n.querySelector(':scope > .fi-ph'), F_ = g ? [...g.children].filter(f => f.tagName === 'FIGURE' && f.querySelector('img')) : [];
        n.style.setProperty('height', 'auto', 'important'); if (g) g.style.setProperty('display', 'none', 'important');
        const h0 = n.offsetHeight; if (!g || !F_.length) { n.style.setProperty('height', Hn + 'px', 'important'); return; }
        g.style.setProperty('display', 'flex', 'important'); g.style.setProperty('flex-wrap', 'wrap', 'important'); g.style.setProperty('justify-content', 'center', 'important'); g.style.setProperty('align-content', 'center', 'important');
        const gap = 10, W0 = n.clientWidth - 30, cap = n.classList.contains('fi-ip') ? 0 : 22, av = Math.max(140, Hn - h0 - 16), m = F_.length;
        const ar = F_.map(f => { const im = f.querySelector('img'); return im.naturalWidth ? im.naturalHeight / im.naturalWidth : .75; });
        let best = null; for (let c = 1; c <= Math.min(m, 4); c++) { const lone = m > 1 && m % c === 1 ? m - 1 : -1, rows = lone >= 0 ? Math.ceil((m - 1) / c) + 1 : Math.ceil(m / c);
          const cw = (W0 - (c - 1) * gap) / c, ch = (av - (rows - 1) * gap) / rows - cap; if (ch < 50) continue;
          const fit = (a, W) => { const r = Math.min(a * 1.35, Math.max(a / 1.35, ch / W)), w = Math.min(W, ch / r); return [w, w * r]; }, S = ar.map((a, j) => fit(a, j === lone ? W0 : cw)), sc = S.reduce((x, [w, h]) => x + w * h, 0);
          if (!best || sc > best.sc) best = { c, S, sc, cw, lone }; }
        if (!best) best = { c: Math.min(m, 4), cw: W0 / 4, lone: -1, S: ar.map(a => [W0 / 4 - gap, (W0 / 4 - gap) * a]) };
        const put = k => F_.forEach((f, j) => { const im = f.querySelector('img'), [w, h] = best.S[j];
          f.style.setProperty('width', Math.floor(m === 1 || j === best.lone ? W0 : w * k) + 'px', 'important'); f.style.setProperty('flex', 'none', 'important'); f.style.setProperty('margin', '0', 'important');
          im.style.setProperty('aspect-ratio', 'auto', 'important'); im.style.setProperty('width', Math.floor(w * k) + 'px', 'important'); im.style.setProperty('height', Math.floor(h * k) + 'px', 'important'); im.style.setProperty('object-fit', 'cover', 'important'); });
        g.style.setProperty('gap', gap + 'px', 'important'); g.style.setProperty('flex', '1', 'important');
        // الصف اللي مش كامل بيتوسّط · والصورة اللي لوحدها في الآخر بتاخد العرض كله
        let k = 1; put(k); n.style.setProperty('height', Hn + 'px', 'important');
        const over = () => { n.style.setProperty('height', 'auto', 'important'); g.style.setProperty('flex', 'none', 'important'); const o = n.offsetHeight > Hn; g.style.setProperty('flex', '1', 'important'); n.style.setProperty('height', Hn + 'px', 'important'); return o; };
        for (let t = 0; t < 12 && over(); t++) { k *= .92; put(k); } }; // لو أي حاجة هتعدّي الصفحة ⇒ الصور تصغر لحد ما الكل يكفي
      NL.forEach((n, k) => { n.classList.add('fi-np'); const first = k === 0 || n.dataset.nps; let C = cutsNow().cuts, t = Y(n)[0], i = pageOf(C, first ? t - 6 : t), st = first ? C[i] : t - 4; // أول المجموعة: الصفحة اللي قبلها على طول (مش القطع اللي عند أولها)
        if (first && st + PH - t < PH * .62) { const L = leadOf(n), lt = Y(L)[0]; if (L !== n && st + PH - lt < PH * .62 && lt > st + 4) { L.classList.add('fi-npl'); L.style.setProperty('margin-top', (st + PH - lt + 4) + 'px', 'important'); C = cutsNow().cuts; t = Y(n)[0]; i = pageOf(C, Y(L)[0] - 2); st = C[i]; }
          else { n.style.setProperty('margin-top', (st + PH - t + 4) + 'px', 'important'); t = Y(n)[0]; st = t - 4; } }
        layout(n, st + PH - 10 - t); }); }
    const G = $$('.fi-ph', el).filter(g => g.offsetParent && g.dataset.n && !g.closest('.fi-np')), used = (C, i) => C[i + 1] - C[i];
    for (let i = 0, guard = 0; guard < 60; guard++) { let C = cutsNow().cuts; if (i >= C.length - 2) break; const a = C[i], b = C[i + 1];
      const free = () => PH - (b - a); if (free() < PH * .1) { i++; continue; }
      // 1) صغّر الملاحظة اللي بعد الصفحة
      const nx = G.filter(g => { const [t] = Y(g); return t >= b - 2 && t < b + PH; })[0], ok = (C2) => C2[i] === a;
      let done = false;
      if (nx) { const z0 = +nx.dataset.z; for (const z of [z0 - 1, z0 - 2].filter(z => z >= -2)) { phZ(nx, z); const C2 = cutsNow().cuts; if (ok(C2) && C2[i + 1] > b + 20) { done = true; break; } } if (!done) phZ(nx, z0); }
      if (done) continue;
      // 1ب) اللي بعد الصفحة مالوش صور (التقييم المالي / التوقيعات) ⇒ صغّر صور الصفحة دي شوية علشان يطلع معاها
      if (!nx || Y(nx)[0] > b + PH * .6) { const inP0 = G.filter(g => { const [t, u] = Y(g); return t >= a - 1 && u <= b + 1; }), z0s = inP0.map(g => +g.dataset.z);
        for (const d of [1, 2]) { inP0.forEach((g, k) => phZ(g, Math.max(-2, z0s[k] - d))); const C2 = cutsNow().cuts; if (ok(C2) && C2[i + 1] > b + PH * .15) { done = true; break; } }
        if (!done) inP0.forEach((g, k) => phZ(g, z0s[k])); }
      if (done) continue;
      // 1ج) لسه فاضية كتير ⇒ نص الملاحظة اللي بعدها يطلع في الصفحة دي وصورها تكمّل في اللي بعدها
      if (false && nx && free() > PH * .2) { const nl = nx.closest('.fi-nl'); if (nl && !RLX.has(nl)) { RLX.add(nl); const C2 = cutsNow().cuts; if (ok(C2) && C2[i + 1] > b + PH * .1) continue; RLX.delete(nl); } }
      // 2) كبّر صور الصفحة دي (من غير ما حاجة تتزق للصفحة اللي بعدها)
      const inP = G.filter(g => { const [t, u] = Y(g); return t >= a - 1 && u <= b + 1; }); let grew = false; const nx0 = firstAfter(b);
      for (let step = 0; step < 4 && inP.length; step++) { let any = false;
        for (const g of inP) { const z0 = +g.dataset.z, mx = 2; if (z0 >= mx) continue; phZ(g, z0 + 1); const C2 = cutsNow().cuts;
          if (ok(C2) && firstAfter(C2[i + 1]) === nx0) { any = grew = true; } else phZ(g, z0); }
        if (!any) break; }
      i++; }
    // v19.94: آخر صفحة ماتفضلش لوحدها — لو قصيرة، اللي بعد الملاحظات (التقييم · التوصيات · الملخص · التوقيعات) يصغر شوية لحد ما يطلع في الصفحة اللي قبلها
    { const ar = $('#arB', el), tail = ar ? (() => { const L = []; let e = ar.nextElementSibling; while (e) { if (e.offsetParent) L.push(e); e = e.nextElementSibling; } return L; })() : [];
      let C0 = cutsNow().cuts; const n0 = C0.length;
      if (tail.length && n0 > 2 && C0[n0 - 1] - C0[n0 - 2] < PH * .7) { let ok = false;
        for (const z of [.94, .88, .82, .76, .7]) { tail.forEach(e => { e.style.setProperty('zoom', z); e.classList.add('fi-tl'); }); if (cutsNow().cuts.length < n0) { ok = true; break; } }
        if (!ok) tail.forEach(e => { e.style.removeProperty('zoom'); e.classList.remove('fi-tl'); }); }
      // v19.95: ولو آخر صفحة لسه فيها فراغ تحت ⇒ اللي فيها يكبر شوية لحد ما يملاها (من غير صفحة زيادة)
      if (tail.length) { const C1 = cutsNow().cuts, n1 = C1.length, t0 = Y(tail[0])[0];
        if (t0 >= C1[n1 - 2] - 2 && C1[n1 - 1] - C1[n1 - 2] < PH * .85) { let zz = 1;
          for (const z of [1.06, 1.12, 1.18, 1.24]) { tail.forEach(e => { e.style.setProperty('zoom', z); e.classList.add('fi-tl'); }); const C2 = cutsNow().cuts; if (C2.length > n1) break; zz = z; }
          tail.forEach(e => { if (zz === 1) { e.style.removeProperty('zoom'); e.classList.remove('fi-tl'); } else e.style.setProperty('zoom', zz); }); } } }
    const cuts = cutsNow().cuts;
    // v19.64: كل صفحة بترسم لوحدها (الصور بتفضل في مكانها بالظبط — الرسمة الطويلة كانت بتزحلق الصور لتحت على الآيفون)
    // وعشان تبقى سريعة: وقت رسم الصفحة، أي جزء بره الصفحة بيتشال مؤقتاً (فالرسمة صغيرة)
    const r = PS.isIOS() ? 1.8 : 2, t0 = el.getBoundingClientRect().top;
    const C = [...new Set([...el.children, ...$$('.fi-blk > *, .fi-ar, .fi-nl, .fi-ph > figure, .fi-tbl tbody > tr', el)])].filter(e => e.offsetParent !== null || e.tagName === 'TR')
      .map(e => { const q = e.getBoundingClientRect(); return { e, a: q.top - t0, b: q.bottom - t0 }; }).filter(x => x.b > x.a);
    const wr = document.createElement('div'); wr.className = 'fi-slice'; wr.style.cssText = `width:${W}px;overflow:hidden;position:relative;background:#fff;margin:0 auto`; el.parentNode.insertBefore(wr, el); wr.appendChild(el);
    const pages = [], off = [];
    try { for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], h = b - a; if (h < 8) continue;
        // شيل اللي فوق الصفحة واللي تحتها (العنصر اللي جواه حاجة من الصفحة بيفضل)
        const hide = C.filter(x => x.b <= a + 1 || x.a >= b - 1); hide.forEach(x => { if (!x.e.closest('[data-pz]')) { x.e.dataset.pz = '1'; x.e.style.setProperty('display', 'none', 'important'); off.push(x.e); } });
        // مرجع: أول عنصر باين جوه الصفحة — نعرف اتحرك قد إيه ونظبط
        el.style.marginTop = '0px'; const ref = C.find(x => !x.e.closest('[data-pz]') && x.a >= a - 1 && x.a < b);
        let shift = 0; if (ref) { const t1 = el.getBoundingClientRect().top; shift = ref.a - (ref.e.getBoundingClientRect().top - t1); }
        wr.style.height = h + 'px'; el.style.marginTop = -(a - shift) + 'px';
        await new Promise(res => requestAnimationFrame(() => setTimeout(res, 30)));
        pages.push(await PS.pageImage(wr, { ratio: r, quality: .88 }));
        off.splice(0).forEach(e => { e.style.removeProperty('display'); delete e.dataset.pz; }); } }
    finally { off.forEach(e => { e.style.removeProperty('display'); delete e.dataset.pz; }); el.style.marginTop = ''; wr.parentNode.insertBefore(el, wr); wr.remove(); }
    LASTP = pages.slice(); return await PS.pdfFromPages(pages);
  } finally { unfz(); PHs.forEach(([e, v]) => e.setAttribute('placeholder', v)); $$('.fi-fph img').forEach(i => ['height', 'width', 'max-height', 'margin'].forEach(k => i.style.removeProperty(k))); unNP(); $$('.fi-tl').forEach(e => { e.style.removeProperty('zoom'); e.style.removeProperty('width'); e.classList.remove('fi-tl'); }); prepPdf(false); rz(); }
}
// v20.85: اسم الملف = نوع التقرير + رقمه + اسم العميل (لأي شركة) — والحروف بتتظبط (NFC) ومن غير علامات اتجاه مخفية
const pdfName = () => `${FV() ? 'تقرير فني تشطيب' : 'تقرير فحص'} ${R.no || ''} ${String(R.client.name || '').trim() || String(R.prop.contractor || '').trim()}`.normalize('NFC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u0640]/g, '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf';
const asciiPre = () => { const w = R.co ? String(R.co.en || '').match(/[A-Za-z0-9]+/g) : null; return R.co ? (w ? w.slice(0, 2).join('-') : 'Report') : 'Shamrani'; };
const fvMsg = () => { if (!FV()) return ''; const C = D.fvCalc(R.fv, visAreas()), M = D.money; return [C.contract != null && `قيمة التشطيب الكامل: *${M(C.contract)} ر.س*`, C.exec != null && `قيمة الأعمال المنفّذة: *${M(C.exec)} ر.س*`, C.def != null && `قيمة الأعمال المعيبة: *${M(C.def)} ر.س*`, C.un != null && `قيمة الأعمال اللي لم تُنفذ: *${M(C.un)} ر.س*`].filter(Boolean).map(x => '\n' + x).join(''); };
const waMsg = () => `السلام عليكم ورحمة الله${R.client.name ? '\n' + GR.greet(R.client.name) : ''}\n\nمرفق لكم ${ttl()}:\nرقم التقرير: *${R.no}*${R.prop.type ? `\nالعقار: *${R.prop.type}${R.prop.district ? ' — ' + R.prop.district : ''}*` : ''}${R.score != null && !isHidS('Inspection Checklist') ? `\nالتقييم العام: *${R.score}/100 — ${D.grade(R.score)}*` : ''}${R.visit.date ? `\nتاريخ الزيارة: *${R.visit.date}*` : ''}${fvMsg()}\n\nلأي استفسار يسعدنا تواصلكم.\n\n*${R.co ? R.co.ar || R.co.en : 'شركة سعد الشمراني للاستشارات الهندسية'}*`;
async function ensureSaved(b) { if (readOnly) return true; if (!hasData()) { toast('اكتب بيانات التقرير الأول', 1); return false; } if (!R.types.length && !FV()) { toast('علّم فحص واحد على الأقل', 1); return false; } const t = b && b.textContent; if (b) { b.disabled = true; b.textContent = '☁️ بيتحفظ في الأرشيف…'; } try { await save({ manual: true }); return true; } catch (e) { return false; } finally { if (b) { b.disabled = false; b.textContent = t; } } }
function shareUI() {
  const ov = document.createElement('div'); ov.className = 'sh-ov'; const touchD = PS.isTouch(); // v20.85: الكمبيوتر بينزّل الملف باسمه العربي ويفتح واتساب (شاشة المشاركة في ويندوز كانت بتلخبط الاسم العربي في واتساب)
  ov.innerHTML = `<div class="sh-box"><button type="button" class="sh-cx" data-a="x" aria-label="إغلاق" title="إغلاق">✕</button><h3>⬇ حفظ / 📤 إرسال التقرير</h3><p class="sh-h">PDF بنفس شكل الطباعة — مقسوم صفحات A4. <b>أي اختيار بيحفظ التقرير في الأرشيف الأول.</b></p>
    <label>📱 رقم واتساب العميل</label><input id="shP" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(R.client.phone || '')}">
    <label>🗨 الرسالة — عدّل فيها زي ما تحب</label><textarea id="shM"></textarea>
    <button type="button" class="sh-b sh-wa" data-a="wa">📤 إرسال PDF واتساب</button><p class="sh-h">${touchD ? 'هتفتح شاشة المشاركة والملف متشال فيها — اختار واتساب وبعدين العميل.' : 'على الكمبيوتر: الملف هينزل وواتساب ويب هيفتح على رقم العميل — اسحب الملف جوه المحادثة.'}</p>
    <button type="button" class="sh-b sh-sv" data-a="save">💾 تنزيل على الجهاز</button><button type="button" class="sh-b sh-pr" data-a="print">🖨 طباعة</button><button type="button" class="sh-b sh-x" data-a="x">إغلاق</button></div>`;
  document.body.appendChild(ov); ov.querySelector('#shM').value = waMsg(); let blob = null;
  // v19.62: الـ PDF بيتجهز في الخلفية أول ما الشاشة تفتح — لما تدوس «إرسال» بيفتح شاشة المشاركة على طول وتختار العميل
  const st = document.createElement('p'); st.className = 'sh-h fi-prep'; st.textContent = '⏳ بيجهز ملف الـ PDF…'; ov.querySelector('[data-a="wa"]').before(st);
  let building = (async () => { await new Promise(r => setTimeout(r, 350)); try { if (!readOnly && (dirty || !RID)) { st.textContent = '☁️ بيتحفظ في الأرشيف…'; if (!await ensureSaved()) throw new Error('save'); st.textContent = '⏳ بيجهز ملف الـ PDF…'; } blob = await buildPdf(); st.textContent = '✅ الملف جاهز — دوس «إرسال» واختار العميل'; st.classList.add('ok'); } catch (x) { console.error(x); st.textContent = '⚠️ الملف ماتجهزش — هيتعمل لما تدوس إرسال'; } finally { building = null; } })();
  ov.addEventListener('click', async e => { if (e.target === ov) return ov.remove(); const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'x') return ov.remove();
    // الآيفون بيرفض المشاركة لو استنينا بعد الضغطة ⇒ لو استنينا: الزرار يقول «الملف جاهز — دوس هنا» وضغطة تانية تفتح المشاركة
    let waited = false; if (building) { waited = true; const t0 = b.textContent; b.disabled = true; b.textContent = '⏳ لحظة — الملف بيجهز…'; try { await building; } finally { b.disabled = false; b.textContent = t0; } }
    if ((dirty || !RID)) { waited = true; if (!await ensureSaved(b)) return; }
    if (a === 'print') { ov.remove(); return doPrint(true, !waited && blob ? LASTP : null); }
    const t = b.dataset.t0 || (b.dataset.t0 = b.textContent), fresh = !blob || waited; let rdy = false; b.disabled = true; b.textContent = '⏳ جارٍ تجهيز الـ PDF…';
    try { blob = blob || await buildPdf(); const name = pdfName();
      if (a === 'save') { PS.download(blob, name); toast('اتنزّل ✓ — ومحفوظ في الأرشيف'); return; }
      const p = F.toEn(ov.querySelector('#shP').value).replace(/\D/g, ''), txt = ov.querySelector('#shM').value.trim();
      if (p && p.length < 9) { ov.querySelector('#shP').focus(); return alert('رقم الواتساب ناقص'); }
      if (p && p !== F.toEn(R.client.phone || '').replace(/\D/g, '')) { R.client.phone = p; save({ quiet: true }).catch(() => { }); }
      if (touchD && fresh && PS.isIOS()) { rdy = true; return; }
      if (touchD) { const r = await PS.shareFile(blob, name, txt, { pre: asciiPre() }); if (r === 'cancel') return; if (r === 'downloaded' && p) PS.waOpen(p, txt); }
      else { PS.download(blob, name); window.open(p ? `https://wa.me/${PS.waNo(p)}?text=${encodeURIComponent(txt)}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, 'shamrani_wa'); }
      try { await F.updateDoc(F.doc(db, 'freports', RID), { sentAt: F.serverTimestamp(), sentBy: myName() }); } catch (x) { }
    } catch (x) { console.error(x); alert('تعذّر عمل الـ PDF: ' + (x && x.message || x) + '\nجرّب زرار الطباعة.'); } finally { b.disabled = false; b.textContent = rdy ? PS.READY : t; b.classList.toggle('rdy', rdy); } });
}
// v19.86: الطباعة = صفحات الـ PDF نفسها (من غير لينك الصفحة والتاريخ اللي المتصفح بيحطهم، ومن غير فراغات)
async function doPrint(saved, pages) { if (!saved && !await ensureSaved()) return;
  let P = pages; if (!P || !P.length) { toast('⏳ بيجهز الطباعة…'); try { await buildPdf(); P = LASTP; } catch (e) { P = null; } }
  if (!P || !P.length) { prepPdf(true); const off = () => { prepPdf(false); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); setTimeout(() => window.print(), 120); return; }
  document.getElementById('fiPrint')?.remove(); const box = document.createElement('div'); box.id = 'fiPrint'; box.innerHTML = P.map(u => `<div class="fp-pg"><img src="${u}" alt=""></div>`).join('');
  document.body.appendChild(box); document.body.classList.add('fi-printimg');
  // v19.89: اسم الملف من بره = اسم الشركة + التقرير + العميل (مش «قسم الفحص»)
  const T0 = document.title; document.title = pdfName().replace(/\.pdf$/, ''); // v20.85: نفس اسم الـ PDF (اسم العميل) — ومن غير اسم الشمراني في تقارير الشركات التانية
  const off = () => { document.body.classList.remove('fi-printimg'); box.remove(); document.title = T0; removeEventListener('afterprint', off); }; addEventListener('afterprint', off);
  await Promise.all([...box.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : null)); setTimeout(() => window.print(), 80); }
addEventListener('beforeunload', e => { if (dirty && RID) { save({ auto: true, quiet: true }).catch(() => { }); } if (dirty && !RID && hasData()) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- router ---------- */
function route() {
  if (!me) return; const h = location.hash.slice(1);
  if (h === 'new') return vForm(null);
  if (h === 'map') { frame('<p class="empty">جارٍ التحميل…</p>'); const host = $('main.shell'); return import('./fi-map.js?v=20.92').then(M => M.vMap(host, { F, db, toast, isOwner, SM, ownerGuard })).catch(e => { host.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }); }
  if (h.startsWith('r/')) { if (RID === h.slice(2) && $('#pg')) return; return vForm(h.slice(2)); }
  vHome();
}
addEventListener('hashchange', () => { if (dirty && RID) save({ auto: true, quiet: true }).catch(() => { }); route(); scrollTo(0, 0); });
F.onAuthStateChanged(auth, async u => {
  if (!u) { location.replace('portal.html'); return; }
  me = u; isOwner = await F.ownerOf(u.uid); const VAx = await VA.resolve(u, isOwner); if (VAx) { me = VAx.me; emp = VAx.emp; isOwner = false; VA.banner(); }
  if (!isOwner && !VAx) { try { const s = await F.getDoc(F.doc(db, 'employees', u.uid)); emp = s.exists() ? s.data() : null; } catch (e) { emp = null; } }
  if (!can('inspect')) { frame(`${back('portal.html', 'البوابة')}<div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p style="color:var(--mut);margin-top:8px">قسم الفحص محتاج صلاحية «قسم الفحص» من المالك.</p></div>`); return; }
  route();
  import('./sv-note.js?v=20.92').then(N => N.mountNote({ F, db, me, myName, toast, cfg: N.CFG_FI })).catch(e => console.error(e)); // v19.93: نوتة الفحص
});
