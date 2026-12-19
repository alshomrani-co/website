// v19.22: قسم الفحص — تقرير فحص بنفس فكرة تقرير الإشراف: حفظ في الأرشيف (وتلقائي) · موقع العقار · PDF واتساب / تنزيل / طباعة
import './click.js?v=19.22';
import * as F from './fb.js?v=19.22';
import * as VA from './viewas.js?v=19.22';
import * as PS from './pdfshare.js?v=19.22';
import * as LP from './locpick.js?v=19.22';
import * as GR from './greet.js?v=19.22';
import * as SM from './selmode.js?v=19.22';
import * as D from './fi-data.js?v=19.22';
import { ownerGuard } from './sup-task.js?v=19.22';
import './uizoom.js?v=19.22';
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
const back = (href, label = 'رجوع') => `<a class="glass-back" href="${href}">→ ${label}</a>`;
function frame(html) { document.body.classList.remove('fi-form'); root.innerHTML = top() + `<main class="shell">${html}</main>`; $('#lo').onclick = () => F.signOut(auth); }

/* ================= الرئيسية: الأرشيف ================= */
const DECL = D.DECS;
const row = r => { const s = r.score; return `<a class="li" data-sid="${esc(r.id)}" href="#r/${esc(r.id)}"><span class="cno ir">${esc(r.no || '—')}</span><div class="main"><b>${esc((r.client && r.client.name) || 'بدون اسم')}${r.draft ? ' <em class="fi-dr">مسودة</em>' : ''}</b><span>${esc(r.title || '')} — ${esc([(r.prop || {}).type, (r.prop || {}).district].filter(Boolean).join(' · '))} — ${esc(r.byName || '')} — ${dk(r.at)}</span></div>${s != null ? `<span class="chip ${s >= 85 ? 'ok' : s >= 50 ? 'warn' : 'red'}">${s}/100</span>` : ''}</a>`; };
async function vHome() {
  frame(`${back('portal.html', 'البوابة')}<div class="hello"><div><h1>🔎 قسم الفحص</h1><p>فحص العقارات · الإنشائي · التسربات · الكهرباء والسباكة · السلامة — اختار أكتر من فحص في نفس التقرير.</p></div></div>
  <div class="big2"><a class="bigbtn red" href="#new"><span>➕</span><b>تقرير فحص جديد</b><small>اختار الفحوصات وابدأ</small></a><a class="bigbtn" href="#" id="goQ"><span>🔍</span><b>بحث في الأرشيف</b><small>بالرقم أو اسم العميل أو الحي</small></a></div>
  <section><h3 class="sec-t" id="fiH">الأرشيف</h3><div class="fi-q"><input class="in" id="fiQ" placeholder="🔍 بحث (رقم التقرير، العميل، الجوال، الحي، نوع الفحص)"></div>
  <div class="rp-f"><div class="rp-b" id="rpF">${[['today', 'النهارده'], ['7', 'آخر ٧ أيام'], ['30', 'آخر ٣٠ يوم'], ['all', 'الكل']].map(([k, l]) => `<button type="button" data-k="${k}" class="${k === 'all' ? 'on' : ''}">${l} <i data-n="${k}">0</i></button>`).join('')}</div></div>
  <div class="list" id="rl"><p class="empty">جارٍ التحميل…</p></div></section>`);
  $('#goQ').onclick = e => { e.preventDefault(); $('#fiQ').focus(); };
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
const blank = () => ({ no: '', title: '', client: { name: '', phone: '', purpose: '' }, prop: { type: '', city: 'الرياض', district: '', area: '', age: '', floors: '', deed: '', plot: '', plan: '' }, loc: null, visit: { date: dk(Date.now()), time: '' },
  types: [], custom: {}, items: {}, read: {}, decision: '', recs: '', summary: '', insp: { name: myName(), title: 'مهندس فحص' }, sig: { x: '', c: '' }, draft: true });
let R = null, RID = null, MEDIA = [], dirty = false, saving = null, savedAt = 0, readOnly = false;
const get = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const set = (o, p, v) => { const k = p.split('.'), l = k.pop(); let a = o; k.forEach(x => { if (a[x] == null || typeof a[x] !== 'object') a[x] = {}; a = a[x]; }); a[l] = v; };
const inp = (p, ph = '', o = {}) => `<input class="fi-in" data-f="${p}" value="${esc(get(R, p) ?? '')}" placeholder="${esc(ph)}" ${o.dir ? `dir="${o.dir}"` : ''} ${o.type ? `type="${o.type}"` : ''} ${o.im ? `inputmode="${o.im}"` : ''}>`;
const sel = (p, L, ph = '— اختار —') => `<select class="fi-in" data-f="${p}"><option value="">${ph}</option>${L.map(x => `<option ${get(R, p) === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
const fld = (ar, en, html) => `<div class="fi-fld"><label>${ar} <small>/ ${en}</small></label>${html}</div>`;
const sec = (n, ar, en) => `<div class="fi-sec"><i>${n}</i><b>${ar}</b><small>${en}</small></div>`;
const keys = () => D.keysOf(R.types, R.custom);
const itemName = k => { const [t, i] = k.split('-'); if (String(i).startsWith('c')) return ((R.custom || {})[t] || [])[+i.slice(1)] || ''; return (D.TMAP[t] || { items: [] }).items[+i] || ''; };
const typeItems = t => [...(D.TMAP[t] ? D.TMAP[t].items.map((_, i) => D.itemKey(t, i)) : []), ...((R.custom || {})[t] || []).map((_, i) => D.itemKey(t, 'c' + i))];

async function vForm(id) {
  document.body.classList.add('fi-form'); RID = id || null; MEDIA = []; dirty = false; savedAt = 0; readOnly = false;
  root.innerHTML = `<p class="empty" style="padding:60px">جارٍ التحميل…</p>`;
  R = blank();
  if (RID) { try { const s = await F.getDoc(F.doc(db, 'freports', RID)); if (!s.exists()) { frame(`${back('#', 'قسم الفحص')}<p class="empty">التقرير ده مش موجود أو اتمسح.</p>`); return; } const d = s.data(); R = Object.assign(blank(), d); savedAt = ms(d.upd) || Date.now();
      const m = await F.getDocs(F.query(F.collection(db, 'fmedia'), F.where('rid', '==', RID))); MEDIA = m.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => (a.t || 0) - (b.t || 0));
      readOnly = !isOwner && d.by !== me.uid; } catch (e) { frame(`${back('#', 'قسم الفحص')}<p class="empty">${esc(F.authMsg(e))}</p>`); return; } }
  root.innerHTML = `<div class="fi-tb no-print"><a class="fi-bk" href="#">→ رجوع</a><span class="fi-tt">تقرير فحص <b id="tbNo">${esc(R.no)}</b></span><span id="svSt" class="fi-st"></span><span style="flex:1"></span>
    <button type="button" class="fi-ic" id="tbNew" title="تقرير جديد" aria-label="تقرير جديد">↻</button><button type="button" class="fi-ic" id="tbSh" title="حفظ / إرسال" aria-label="حفظ / إرسال">⬇</button><button type="button" class="fi-ic" id="tbPr" title="طباعة / PDF" aria-label="طباعة">🖨</button></div>
  <div class="fi-wrap"><div class="fi-page" id="pg"></div></div>`;
  paintPage(); stState();
  $('#tbNew').onclick = () => { if (location.hash === '#new') vForm(null); else location.hash = '#new'; };
  $('#tbSh').onclick = shareUI; $('#tbPr').onclick = doPrint;
}
function paintPage() {
  const pg = $('#pg'); const yr = R.visit.date || dk(Date.now());
  pg.innerHTML = `<div class="fi-hd fi-blk"><img src="assets/img/mark.png" alt=""><div class="co">شركة سعد مفرح الشمراني للاستشارات الهندسية</div><div class="en">Saad M. Al-Shamrani Engineering Consultancy</div>
    <h1 id="fiTitle">${esc(D.titleOf(R.types))}</h1><div class="sb">PROPERTY INSPECTION REPORT</div>
    <div class="fi-no"><span>رقم التقرير / Report No</span><b id="pgNo">${esc(R.no || 'FI-' + yr.slice(0, 4) + '/—')}</b><span>تاريخ الزيارة ${esc(R.visit.date || '')}${R.visit.time ? ' · ' + esc(R.visit.time) : ''}</span></div></div>
  ${sec(0, 'بيانات الطلب', 'Request')}
  <div class="fi-blk">${fld('اسم العميل', 'Client', inp('client.name', 'اسم العميل'))}<div class="fi-r2">${fld('الجوال', 'Mobile', inp('client.phone', '05xxxxxxxx', { dir: 'ltr', im: 'tel' }))}${fld('الغرض من الفحص', 'Purpose', sel('client.purpose', D.PURPOSES))}</div>
    <div class="fi-r2">${fld('تاريخ الزيارة', 'Visit date', inp('visit.date', '', { type: 'date' }))}${fld('وقت الزيارة', 'Visit time', inp('visit.time', '', { type: 'time' }))}</div></div>
  ${sec(1, 'بيانات العقار', 'Property')}
  <div class="fi-blk"><div class="fi-r2">${fld('نوع العقار', 'Type', sel('prop.type', D.PTYPES))}${fld('المدينة', 'City', inp('prop.city', 'الرياض'))}</div>
    <div class="fi-r2">${fld('الحي', 'District', inp('prop.district', 'الحي'))}${fld('المساحة م²', 'Area', inp('prop.area', '', { im: 'decimal', dir: 'ltr' }))}</div>
    <div class="fi-r3">${fld('عمر المبنى', 'Age', inp('prop.age', 'سنين'))}${fld('عدد الأدوار', 'Floors', inp('prop.floors', '', { im: 'numeric' }))}${fld('رقم الصك', 'Deed', inp('prop.deed', '', { dir: 'ltr' }))}</div>
    <div class="fi-r2">${fld('رقم القطعة', 'Plot', inp('prop.plot', '', { dir: 'ltr' }))}${fld('رقم المخطط', 'Plan', inp('prop.plan', '', { dir: 'ltr' }))}</div>
    <div id="locB"></div></div>
  ${sec(2, 'الفحوصات المطلوبة', 'Scope')}
  <div class="fi-blk no-pdf"><p class="fi-h">علّم فحص أو أكتر — البنود اللي تحت بتظهر للفحوصات اللي اخترتها بس. الباقة بتعلّم فحوصاتها كلها وتقدر تشيل أو تزوّد.</p>
    <div class="fi-chips fi-pk">${D.PACKS.map(p => `<button type="button" data-pack="${p.k}">${p.ic} ${esc(p.t)}</button>`).join('')}</div>
    <div class="fi-chips" id="tyC">${D.TYPES.map(t => `<button type="button" data-ty="${t.k}" class="${R.types.includes(t.k) ? 'on' : ''}">${R.types.includes(t.k) ? '✓ ' : ''}${t.ic} ${esc(t.t)}</button>`).join('')}</div><div id="tySum" class="fi-sum"></div></div>
  <div class="fi-blk pdf-only" id="tyPdf"></div>
  ${sec(3, 'بنود الفحص', 'Inspection Checklist')}<div class="fi-blk" id="chk"></div>
  <div data-opt="read">${sec(4, 'قراءات الأجهزة', 'Readings')}<div class="fi-blk"><div class="fi-rd">${D.READINGS.map(([k, l, u]) => `<label class="${get(R, 'read.' + k) ? '' : 'pdf-hide'}"><input class="fi-in" data-f="read.${k}" value="${esc(get(R, 'read.' + k) || '')}" inputmode="decimal" dir="ltr" placeholder="—"><span>${l} <small dir="ltr">${u}</small></span></label>`).join('')}</div></div></div>
  <div data-opt="ph">${sec(5, 'الصور والتوثيق', 'Photos')}<div class="fi-blk"><div class="fi-ph" id="phG"></div><button type="button" class="fi-btn red no-pdf" data-cam="" ${readOnly ? 'hidden' : ''}>+ إضافة صورة</button></div></div>
  ${sec(6, 'النتيجة والتوصيات', 'Result')}<div class="fi-blk"><div id="res"></div>
    <div class="fi-dec">${Object.entries(D.DECS).map(([k, [e, a, en]]) => `<button type="button" data-dec="${k}" class="${R.decision === k ? 'on ' + k : ''}"><span>${e}</span>${a}<small>${en}</small></button>`).join('')}</div>
    ${fld('التوصيات وتكلفة الإصلاح التقديرية', 'Recommendations', `<textarea class="fi-in" data-f="recs" rows="4" placeholder="• البند — الإصلاح المطلوب — التكلفة التقديرية">${esc(R.recs || '')}</textarea>`)}
    ${fld('ملخص للعميل', 'Summary', `<textarea class="fi-in" data-f="summary" rows="2" placeholder="ملخص قصير بحالة العقار">${esc(R.summary || '')}</textarea>`)}</div>
  ${sec(7, 'التوقيعات', 'Signatures')}<div class="fi-blk"><div class="fi-r2"><div class="fi-sg">${fld('المهندس الفاحص', 'Inspector', inp('insp.name', 'الاسم'))}${sigPad('x')}</div><div class="fi-sg">${fld('العميل', 'Client', `<input class="fi-in" value="${esc(R.client.name || '')}" disabled>`)}${sigPad('c')}</div></div></div>
  <div class="fi-auto no-pdf" id="autoB"></div>
  <button type="button" class="fi-save no-pdf" id="fiSave" ${readOnly ? 'hidden' : ''}><span>☁️</span><div><b>حفظ في الأرشيف</b><small>بيتحفظ في أرشيف قسم الفحص ويتشاف من أي جهاز</small></div></button>
  <div class="fi-ft fi-blk">شركة سعد مفرح الشمراني للاستشارات الهندسية · الرياض، حي العارض · واتساب 0570086833</div>`;
  if (readOnly) $$('.fi-in, [data-ty], [data-pack], [data-dec]', pg).forEach(x => x.disabled = true);
  paintTypes(); paintChecks(); paintRes(); paintPhotos(); paintLoc(); wireSig(); wire();
}
function sigPad(w) { return `<div class="fi-pad" data-sig="${w}"><canvas width="600" height="200"></canvas>${R.sig[w] ? `<img src="${R.sig[w]}" alt="">` : '<span>✍️ وقّع هنا</span>'}${readOnly ? '' : '<button type="button" class="no-pdf" data-sclr="' + w + '">مسح</button>'}</div>`; }
function wireSig() {
  if (readOnly) return;
  $$('.fi-pad').forEach(p => { const cv = p.querySelector('canvas'), g = cv.getContext('2d'), w = p.dataset.sig; let on = false, n = 0;
    const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
    cv.onpointerdown = e => { on = true; n = 0; cv.setPointerCapture(e.pointerId); const im = p.querySelector('img'); if (im) { g.clearRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); im.remove(); } const s = p.querySelector('span'); if (s) s.remove(); g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = '#0b1f4a'; g.beginPath(); g.moveTo(...pt(e)); };
    cv.onpointermove = e => { if (!on) return; g.lineTo(...pt(e)); g.stroke(); n++; };
    cv.onpointerup = () => { if (!on) return; on = false; if (n > 2) { R.sig[w] = cv.toDataURL('image/png'); touch(); } }; });
}
function wire() {
  const pg = $('#pg');
  pg.addEventListener('input', e => { const f = e.target.closest('[data-f]'); if (!f) return; set(R, f.dataset.f, f.value); if (f.dataset.f === 'client.name') { const c = $('.fi-sg:last-child input', pg); if (c) c.value = f.value; } if (f.dataset.f.startsWith('visit.')) $('.fi-no span:last-child').textContent = `تاريخ الزيارة ${R.visit.date || ''}${R.visit.time ? ' · ' + R.visit.time : ''}`; if (f.dataset.f.startsWith('items.')) paintRes(); touch(); });
  pg.addEventListener('change', e => { const f = e.target.closest('[data-f]'); if (f) { set(R, f.dataset.f, f.value); touch(); } });
  pg.addEventListener('click', async e => {
    if (readOnly) return;
    const ty = e.target.closest('[data-ty]'); if (ty) return toggleType(ty.dataset.ty);
    const pk = e.target.closest('[data-pack]'); if (pk) { const P = D.PACKS.find(x => x.k === pk.dataset.pack); P.types.forEach(t => { if (!R.types.includes(t)) R.types.push(t); }); R.pack = P.k; afterTypes(); return; }
    const v = e.target.closest('[data-v]'); if (v) { const k = v.closest('[data-it]').dataset.it; const it = R.items[k] = R.items[k] || {}; it.v = it.v === v.dataset.v ? '' : v.dataset.v; paintChecks(); paintRes(); touch(); return; }
    const dc = e.target.closest('[data-dec]'); if (dc) { R.decision = R.decision === dc.dataset.dec ? '' : dc.dataset.dec; $$('[data-dec]', pg).forEach(b => b.className = R.decision === b.dataset.dec ? 'on ' + b.dataset.dec : ''); touch(); return; }
    const ad = e.target.closest('[data-add]'); if (ad) { const n = (prompt('اسم البند الجديد:') || '').trim(); if (!n) return; (R.custom[ad.dataset.add] = R.custom[ad.dataset.add] || []).push(n.slice(0, 80)); paintChecks(); paintRes(); touch(); return; }
    const cm = e.target.closest('[data-cam]'); if (cm) return addPhoto(cm.dataset.cam);
    const px = e.target.closest('[data-phx]'); if (px) return delPhoto(px.dataset.phx);
    const sc = e.target.closest('[data-sclr]'); if (sc) { R.sig[sc.dataset.sclr] = ''; const p = sc.closest('.fi-pad'); p.querySelector('canvas').getContext('2d').clearRect(0, 0, 600, 200); const im = p.querySelector('img'); if (im) im.remove(); touch(); return; }
    const lc = e.target.closest('[data-loc]'); if (lc) return pinLoc();
  });
  $('#fiSave').onclick = () => save({ manual: true });
  // v19.22: أول ما تنزل لآخر التقرير بيتحفظ لوحده (مسودة) — حتى لو مادستش حفظ
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && !readOnly && (dirty || !RID) && hasData()) save({ auto: true }); }, { threshold: .4 }); io.observe($('#fiSave'));
}
const hasData = () => !!(R.client.name || R.client.phone || R.prop.district || R.types.length || Object.keys(R.items).length);
function toggleType(t) {
  const i = R.types.indexOf(t);
  if (i >= 0) { const used = typeItems(t).filter(k => R.items[k] && (R.items[k].v || R.items[k].note)).length; if (used && !confirm(`«${D.TMAP[t].t}» فيه ${used} بند متقيّم — تشيله من التقرير؟ (التقييمات بتتحفظ لو رجّعته)`)) return; R.types.splice(i, 1); }
  else R.types.push(t);
  afterTypes();
}
function afterTypes() { R.types.sort((a, b) => D.TYPES.findIndex(x => x.k === a) - D.TYPES.findIndex(x => x.k === b)); R.title = D.titleOf(R.types); $('#fiTitle').textContent = R.title; paintTypes(); paintChecks(); paintRes(); touch(); }
function paintTypes() {
  $$('#tyC [data-ty]').forEach(b => { const on = R.types.includes(b.dataset.ty), t = D.TMAP[b.dataset.ty]; b.className = on ? 'on' : ''; b.textContent = `${on ? '✓ ' : ''}${t.ic} ${t.t}`; });
  const n = keys().length; $('#tySum').innerHTML = R.types.length ? `✓ <b>${R.types.length} فحص متعلّم:</b> ${esc(R.types.map(t => D.TMAP[t].t).join(' · '))} — ${n} بند` : '<span class="fi-w">⚠️ لسه مفيش فحص متعلّم</span>';
  $('#tyPdf').innerHTML = `<div class="fi-chips">${R.types.map(t => `<span class="on">${D.TMAP[t].ic} ${esc(D.TMAP[t].t)}</span>`).join('')}</div>`;
}
function paintChecks() {
  const ph = k => MEDIA.filter(m => m.item === k);
  $('#chk').innerHTML = R.types.length ? `<table class="fi-tbl"><thead><tr><th>البند / Item</th><th>سليم</th><th>ملاحظة</th><th>خطر</th></tr></thead><tbody>${R.types.map(t => { const T = D.TMAP[t], K = typeItems(t), s = D.scoreOf(R.items, K);
    return `<tr class="cat"><td colspan="4">${T.ic} ${esc(T.t)}${s != null ? `<b class="sc ${s >= 85 ? 'g' : s >= 50 ? 'y' : 'r'}">درجة ${s}</b>` : ''}</td></tr>` + K.map(k => { const it = R.items[k] || {}, P = ph(k);
      return `<tr data-it="${k}" class="${it.v ? '' : 'pdf-hide'}"><td>${esc(itemName(k))}${readOnly ? '' : ` <button type="button" class="fi-cam no-pdf" data-cam="${k}" title="صورة للبند">📷${P.length ? ' ' + P.length : ''}</button>`}</td>${['g', 'y', 'r'].map(v => `<td class="c"><button type="button" class="fi-o ${it.v === v ? v : ''}" data-v="${v}" aria-label="${D.VALS[v][0]}"></button></td>`).join('')}</tr>`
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
async function addPhoto(item) {
  const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = !item; fi.onchange = async () => { const L = [...fi.files]; if (!L.length) return;
    try { await save({ quiet: true }); if (!RID) return; for (const f of L) { const src = await F.compressImage(f, 1400, .72); const cap = item ? itemName(item) : ''; const id = RID + '_' + PS.tok(8); const d = { rid: RID, item: item || '', src, cap, by: me.uid, t: Date.now() };
      await F.setDoc(F.doc(db, 'fmedia', id), d); MEDIA.push({ id, ...d }); } item ? paintChecks() : paintPhotos(); toast(`اتضاف ${L.length} صورة ✓`); } catch (e) { toast(F.authMsg(e), 1); } };
  fi.click();
}
async function delPhoto(id) { if (!confirm('تشيل الصورة دي؟')) return; try { await F.deleteDoc(F.doc(db, 'fmedia', id)); const m = MEDIA.find(x => x.id === id); MEDIA = MEDIA.filter(x => x.id !== id); m && m.item ? paintChecks() : paintPhotos(); } catch (e) { toast(F.authMsg(e), 1); } }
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
    const data = JSON.parse(JSON.stringify({ ...R, title: D.titleOf(R.types), score: D.scoreOf(R.items, keys()), counts: D.counts(R.items, keys()) }));
    if (manual) data.draft = false;
    data.upd = F.serverTimestamp(); data.updBy = me.uid;
    if (!RID) { const N = await newNo(); Object.assign(data, N, { by: me.uid, byName: myName(), at: F.serverTimestamp() }); Object.assign(R, N); const ref = F.doc(F.collection(db, 'freports')); RID = ref.id; await F.setDoc(ref, data); history.replaceState(null, '', '#r/' + RID); }
    else await F.setDoc(F.doc(db, 'freports', RID), data, { merge: true });
    if (manual) R.draft = false; dirty = false; savedAt = Date.now(); const a = $('#tbNo'), b = $('#pgNo'); if (a) a.textContent = R.no; if (b) b.textContent = R.no; })();
  try { await saving; saving = null; stState(); if (manual) toast('اتحفظ في الأرشيف ✓'); else if (auto && !quiet && !save._told) { save._told = 1; toast('✓ اتحفظ تلقائي في الأرشيف'); } }
  catch (e) { saving = null; console.error(e); stState('err'); toast('ماتحفظش: ' + F.authMsg(e), 1); throw e; }
}

/* ---------- PDF · واتساب · تنزيل · طباعة (وكلهم بيحفظوا في الأرشيف الأول) ---------- */
function prepPdf(on) { const pg = $('#pg'); if (!pg) return; document.body.classList.toggle('fi-pdf', on);
  $$('.pdf-e', pg).forEach(e => e.classList.remove('pdf-e')); if (!on) return;
  $$('.fi-fld', pg).forEach(f => { const i = f.querySelector('.fi-in'); if (i && !String(i.value || '').trim()) f.classList.add('pdf-e'); });
  const rd = $('[data-opt="read"]', pg); if (rd && !D.READINGS.some(([k]) => get(R, 'read.' + k))) rd.classList.add('pdf-e');
  const ph = $('[data-opt="ph"]', pg); if (ph && !MEDIA.some(m => !m.item)) ph.classList.add('pdf-e');
  $$('.fi-pad', pg).forEach(p => { if (!p.querySelector('img') && !R.sig[p.dataset.sig]) p.classList.add('pdf-e'); }); }
async function buildPdf() {
  prepPdf(true); const el = $('#pg'); const PHs = $$('[placeholder]', el).map(e => [e, e.getAttribute('placeholder')]); PHs.forEach(([e]) => e.removeAttribute('placeholder'));
  try { await new Promise(r => setTimeout(r, 200)); const top0 = el.getBoundingClientRect().top, W = el.offsetWidth, H = el.scrollHeight, PH = Math.floor(W * 297 / 210);
    const ys = $$('.fi-sec,.fi-blk,tr,.fi-fld,figure', el).filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().top - top0)).filter(y => y > 0).sort((a, b) => a - b);
    const cuts = [0]; let y = 0; while (H - y > PH) { let c = 0; for (const t of ys) if (t > y + PH * .45 && t <= y + PH) c = t; if (!c) c = y + PH; cuts.push(c); y = c; } cuts.push(H);
    const url = await PS.pageImage(el, { ratio: Math.max(1, Math.min(2, Math.sqrt(14e6 / (W * H)))), quality: .9 }); const im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; });
    const k = im.width / W, pages = [], cv = document.createElement('canvas'), g = cv.getContext('2d');
    for (let i = 0; i < cuts.length - 1; i++) { const a = Math.round(cuts[i] * k), h = Math.round((cuts[i + 1] - cuts[i]) * k); if (h < 8) continue; cv.width = im.width; cv.height = h; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, h); g.drawImage(im, 0, a, im.width, h, 0, 0, im.width, h); pages.push(cv.toDataURL('image/jpeg', .82)); }
    return await PS.pdfFromPages(pages);
  } finally { PHs.forEach(([e, v]) => e.setAttribute('placeholder', v)); prepPdf(false); }
}
const pdfName = () => `تقرير فحص ${R.no || ''} ${R.client.name || ''}`.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf';
const waMsg = () => `السلام عليكم ورحمة الله${R.client.name ? '\n' + GR.greet(R.client.name) : ''}\n\nمرفق لكم ${D.titleOf(R.types)}:\nرقم التقرير: *${R.no}*${R.prop.type ? `\nالعقار: *${R.prop.type}${R.prop.district ? ' — ' + R.prop.district : ''}*` : ''}${R.score != null ? `\nالتقييم العام: *${R.score}/100 — ${D.grade(R.score)}*` : ''}${R.visit.date ? `\nتاريخ الزيارة: *${R.visit.date}*` : ''}\n\nلأي استفسار يسعدنا تواصلكم.\n\n*شركة سعد الشمراني للاستشارات الهندسية*`;
async function ensureSaved(b) { if (readOnly) return true; if (!hasData()) { toast('اكتب بيانات التقرير الأول', 1); return false; } if (!R.types.length) { toast('علّم فحص واحد على الأقل', 1); return false; } const t = b && b.textContent; if (b) { b.disabled = true; b.textContent = '☁️ بيتحفظ في الأرشيف…'; } try { await save({ manual: true }); return true; } catch (e) { return false; } finally { if (b) { b.disabled = false; b.textContent = t; } } }
function shareUI() {
  const ov = document.createElement('div'); ov.className = 'sh-ov'; const touchD = PS.isTouch();
  ov.innerHTML = `<div class="sh-box"><h3>⬇ حفظ / 📤 إرسال التقرير</h3><p class="sh-h">PDF بنفس شكل الطباعة — مقسوم صفحات A4. <b>أي اختيار بيحفظ التقرير في الأرشيف الأول.</b></p>
    <label>📱 رقم واتساب العميل</label><input id="shP" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(R.client.phone || '')}">
    <label>🗨 الرسالة — عدّل فيها زي ما تحب</label><textarea id="shM"></textarea>
    <button type="button" class="sh-b sh-wa" data-a="wa">📤 إرسال PDF واتساب</button><p class="sh-h">${touchD ? 'هتفتح شاشة المشاركة والملف متشال فيها — اختار واتساب وبعدين العميل.' : 'على الكمبيوتر: الملف هينزل وواتساب ويب هيفتح على رقم العميل — اسحب الملف جوه المحادثة.'}</p>
    <button type="button" class="sh-b sh-sv" data-a="save">💾 تنزيل على الجهاز</button><button type="button" class="sh-b sh-pr" data-a="print">🖨 طباعة</button><button type="button" class="sh-b sh-x" data-a="x">إغلاق</button></div>`;
  document.body.appendChild(ov); ov.querySelector('#shM').value = waMsg(); let blob = null;
  ov.addEventListener('click', async e => { if (e.target === ov) return ov.remove(); const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'x') return ov.remove();
    if (!await ensureSaved(b)) return;
    if (a === 'print') { ov.remove(); return doPrint(true); }
    const t = b.textContent; b.disabled = true; b.textContent = '⏳ جارٍ تجهيز الـ PDF…';
    try { blob = blob || await buildPdf(); const name = pdfName();
      if (a === 'save') { PS.download(blob, name); toast('اتنزّل ✓ — ومحفوظ في الأرشيف'); return; }
      const p = F.toEn(ov.querySelector('#shP').value).replace(/\D/g, ''), txt = ov.querySelector('#shM').value.trim();
      if (p && p.length < 9) { ov.querySelector('#shP').focus(); return alert('رقم الواتساب ناقص'); }
      if (p && p !== F.toEn(R.client.phone || '').replace(/\D/g, '')) { R.client.phone = p; save({ quiet: true }).catch(() => { }); }
      if (touchD) { const r = await PS.shareFile(blob, name, txt); if (r === 'cancel') return; if (r === 'downloaded' && p) PS.waOpen(p, txt); }
      else { PS.download(blob, name); window.open(p ? `https://wa.me/${PS.waNo(p)}?text=${encodeURIComponent(txt)}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, 'shamrani_wa'); }
      try { await F.updateDoc(F.doc(db, 'freports', RID), { sentAt: F.serverTimestamp(), sentBy: myName() }); } catch (x) { }
    } catch (x) { console.error(x); alert('تعذّر عمل الـ PDF: ' + (x && x.message || x) + '\nجرّب زرار الطباعة.'); } finally { b.disabled = false; b.textContent = t; } });
}
async function doPrint(saved) { if (!saved && !await ensureSaved()) return; prepPdf(true); const off = () => { prepPdf(false); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); setTimeout(() => window.print(), 120); }
addEventListener('beforeunload', e => { if (dirty && RID) { save({ auto: true, quiet: true }).catch(() => { }); } if (dirty && !RID && hasData()) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- router ---------- */
function route() {
  if (!me) return; const h = location.hash.slice(1);
  if (h === 'new') return vForm(null);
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
});
