// قسم المساحة: تقرير مساحي جديد (من الصك + الخريطة) ← مراجعة إجبارية ← PDF، وكل التقارير، وغرفة التحكم
import './click.js?v=20.89';
import * as F from './fb.js?v=20.89';
import * as GR from './greet.js?v=20.89';
import * as VA from './viewas.js?v=20.89';
import { toUTM, fromUTM, areaUTM, sides, hijri, greg, mapImage } from './geo.js?v=20.89';
import { readDoc, aiReady, ownerKind, ownerLabel } from './docread.js?v=20.89';
import { importGIS } from './gisimport.js?v=20.89';
import * as DECO from './deco.js?v=20.89';
try { DECO.applyLite(); } catch (e) { }
const AMANAH = 'https://maps.alriyadh.gov.sa/geoportal/geomap';
import { initAI, aiBox, wireAiBox, pdfBar, autoPrint } from './deptcommon.js?v=20.89';
import './uizoom.js?v=20.89';
import * as PS from './pdfshare.js?v=20.89';
import * as PAY from './sv-pay.js?v=20.89';
const { auth, db } = F;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#root');
function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(e._t); e._t = setTimeout(() => e.className = 'toast', 3000); }
const N = s => F.toEn(String(s ?? '').normalize('NFKC')).replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim();
const nk = s => N(s).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const num = v => { const x = parseFloat(F.toEn(String(v ?? '')).replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : NaN; };
const f2 = v => isFinite(v) ? (+v).toFixed(2) : '';
const DIRS = { N: 'الشمال', S: 'الجنوب', E: 'الشرق', W: 'الغرب' };

let me = null, emp = null, isOwner = false, S = null; // S = إعدادات غرفة التحكم
const can = m => isOwner || (emp && emp.active !== false && Array.isArray(emp.mods) && emp.mods.includes(m));
const DEF_S = {
  hdr: { ar: 'شركة سعد مفرح مبارك الشمراني للإستشارات الهندسية', en: 'Saad AL SHomrani For Engineering Consultants', addr: 'حي العارض - الرياض - المملكة العربية السعودية', street: 'شارع ريحانه بنت زيد', lic: '5110104772', cr: '1010786222', email: 's3adalshomrani2022@gmail.com' },
  prefix: 'RYD-GN', next: 2160, pad: 7, mgr: 'م/ سعد مفرح الشمراني', mgrSig: '', stamp: '', logo: 'assets/img/mark.png',
  surveyors: [{ name: 'م/محمد جهاد محمود', phone: '0596884797', sig: '' }],
  sectors: ['قطاع جنوب مدينة الرياض', 'قطاع شمال مدينة الرياض', 'قطاع شرق مدينة الرياض', 'قطاع غرب مدينة الرياض', 'قطاع وسط مدينة الرياض'],
  dmap: { 'المناخ': 'قطاع جنوب مدينة الرياض' }, note: '',
  opts: { elev: true, nature: true, sat: true, sketch: true, tol: 0.5 }
};
async function loadS() { try { const s = await F.getDoc(F.doc(db, 'svSettings', 'main')); S = Object.assign(structuredClone(DEF_S), s.exists() ? s.data() : {}); shareSig(S); S.hdr = Object.assign({}, DEF_S.hdr, S.hdr || {}); S.opts = Object.assign({}, DEF_S.opts, S.opts || {}); const B = DECO.cached().brand || {}; if (B.name) S.hdr.ar = B.name; if (B.en) S.hdr.en = B.en; if (B.logo) S.logo = B.logo; } catch (e) { S = structuredClone(DEF_S); toast('تعذّر تحميل إعدادات غرفة التحكم: ' + F.authMsg(e), 1); } return S; }
// v20.83: الختم وتوقيع المدير بيتنسخوا لإعدادات المحاسبة لو مش موجودين هناك — علشان المحاسب يطلّعهم في المطالبة (المحاسب مايقدرش يقرا إعدادات المساحة)
async function shareSig(X) { try { if (!X || (!X.stamp && !X.mgrSig)) return; const a = await F.getDoc(F.doc(db, 'accSettings', 'main')), x = a.exists() ? a.data() : {}, up = {};
  if (X.stamp && !x.stamp) up.stamp = X.stamp; if (X.mgrSig && !x.mgrSig) up.mgrSig = X.mgrSig; if (Object.keys(up).length) await F.setDoc(F.doc(db, 'accSettings', 'main'), up, { merge: true }); } catch (e) { } }
const noStr = n => `${S.prefix} : ${String(n || '').padStart(S.pad || 7, '0')}`;

// v19.2: أول اسم + صورة صاحب الحساب (لو ليه صورة) بدل الحرف
const AVN = (nm, e, noName) => { const n = String(nm || '').trim().split(/\s+/)[0] || 'حسابي'; let ph = (e && (e.photoSm || e.photo)) || ''; try { ph = ph || (F.auth.currentUser && F.auth.currentUser.photoURL) || ''; } catch (x) { } ph = /^(https:|data:image\/)/.test(ph) ? ph : ''; return `<span class="av av-n${noName ? ' av-p' : ''}" title="${esc(String(nm || ''))}">${ph ? `<img src="${esc(ph)}" alt="">` : '<i>👤</i>'}${noName ? '' : `<b>${esc(n)}</b>`}</span>`; };

const top = () => `<header class="top"><div class="top-in"><a class="brand" href="portal.html"><img src="assets/img/mark.png" data-brand="logo" alt="">قسم المساحة</a><div class="who">${AVN(isOwner ? 'المالك' : (emp && emp.name), emp)}<button class="btn btn-ghost sm" id="lo">خروج</button></div></div></header>`;
const back = (href, label = 'رجوع') => `<a class="glass-back" href="${href}" data-back>→ ${label}</a>`;
// v19.17: الرجوع بيرجّع للصفحة اللي كنت فاتحها قبل كده (مش للّينك الثابت) — لو مفيش صفحة قبلها بيروح للّينك
// v19.35: الرجوع بيروح للمكتوب على الزرار — ولو هو نفس الصفحة اللي قبلها بيرجع بالـ history (بنفس مكان الصفحة)
const NH = []; let navCur = location.hash || '#'; addEventListener('hashchange', () => { const h = location.hash || '#'; if (NH.length && NH[NH.length - 1] === h) NH.pop(); else NH.push(navCur); navCur = h; });
document.addEventListener('click', e => { const a = e.target.closest('a[data-back]'); if (!a || e.ctrlKey || e.metaKey) return; const href = a.getAttribute('href') || ''; if (!href.startsWith('#')) return;
  if (NH.length && NH[NH.length - 1] === (href || '#')) { e.preventDefault(); history.back(); } });
function frame(html) { root.innerHTML = top() + `<main class="shell sv">${html}</main>`; $('#lo').onclick = () => F.signOut(auth); }

/* ---------- الرئيسية ---------- */
function vHome() {
  frame(`${back('portal.html', 'البوابة')}<h1 class="sv-h">قسم المساحة</h1><p class="desc">تقارير الرفع المساحي وكروكي القطعة — من الصك للـ PDF.</p>
  <div class="tiles">
    <a class="tile" href="#new"><span class="ic">＋</span><h3>تقرير مساحي جديد</h3><p>ارفع الصك وحدد الأركان على الخريطة</p></a>
    <a class="tile" href="#list"><span class="ic">▤</span><h3>كل التقارير</h3><p>بحث، طباعة، وتعديل</p></a>
    <a class="tile" href="#pay"><span class="ic">💰</span><h3>دفعات العملاء</h3><p>المدفوع والباقي · دفعات مجدولة أو دفع حر · مطالبات رسمية وسندات قبض</p></a>
    <a class="tile" href="#ctl"><span class="ic">⚙</span><h3>غرفة التحكم</h3><p>الترقيم، المساحين، التوقيع والختم، القطاعات</p></a>
  </div>`);
}

/* ---------- التقرير (إنشاء / تعديل) ---------- */
let R = null, map = null, layer = null, pts = []; // pts = [{lat,lng}]
const blank = () => ({ owner: '', ownerId: '', ownerKind: '', owners: [], plot: '', plan: '', deedNo: '', deedDate: '', district: '', city: 'الرياض', sector: '', deedArea: '', surveyor: 0, note: '', elev: Array(10).fill(''), dd: {}, dl: {}, nd: {}, st: {}, pts: [], img: { sk: {}, sat: {} } });
async function vEdit(id, keep) {
  await loadS(); if (map) { try { map.remove(); } catch (e) { } map = null; }
  if (!keep) { R = blank(); pts = []; }
  if (id && !keep) { try { const s = await F.getDoc(F.doc(db, 'surveys', id)); if (!s.exists()) return toast('التقرير مش موجود', 1); R = Object.assign(blank(), s.data(), { id }); R.img = Object.assign({ sk: {}, sat: {} }, R.img || {}); pts = (R.pts || []).map((p, i) => Object.assign({ lat: p.lat, lng: p.lng }, p.u ? { u: p.u } : {})); } catch (e) { return toast(F.authMsg(e), 1); } }
  const fld = (k, label, ph = '', wide) => `<div class="fld ${wide ? 'wide' : ''}"><label>${label}</label><input data-k="${k}" class="${R.st[k] ? 'st-' + R.st[k] : ''}" value="${esc(R[k] || '')}" placeholder="${esc(ph)}">${R.st[k] === 'check' ? '<small class="rv">⚠ راجعها</small>' : ''}</div>`;
  const secs = [...new Set([...(S.sectors || []), R.sector].filter(Boolean))];
  frame(`${back('#', 'قسم المساحة')}<h1 class="sv-h">${id ? 'تعديل تقرير ' + esc(noStr(R.no)) : 'تقرير مساحي جديد'}</h1>
  <section class="card sv-drop" id="drop"><div class="dz-ic">📄</div><b>اسحب الصك أو الرخصة هنا (PDF أو صورة)</b><small>الخانات اللي اتقرت بثقة بتظهر <span class="st-auto lg">خضرا</span>، واللي محتاجة مراجعة <span class="st-check lg">صفرا</span>.</small><input type="file" id="docIn" accept="application/pdf,image/*" hidden><button class="btn btn-ink sm" id="pick">اختار ملف</button><p id="dzMsg" class="hint"></p></section>
  <section class="card"><h3>بيانات القطعة والمالك</h3><div class="sv-grid">
    ${fld('owner', (R.ownerKind === 'co' ? 'الشركة/المؤسسة' : 'المالك') + ' / مقدم الطلب', '', 1)}${fld('ownerId', R.ownerKind === 'co' ? 'الرقم الموحد / السجل' : 'رقم الهوية')}<div class="fld"><label>نوع المالك</label><select data-k="ownerKind"><option value="ind" ${R.ownerKind !== 'co' ? 'selected' : ''}>فرد («المالك»)</option><option value="co" ${R.ownerKind === 'co' ? 'selected' : ''}>منشأة («الشركة/المؤسسة»)</option></select><small class="hint">بيتحدد لوحده من الاسم ورقم الهوية</small></div>${fld('plot', 'رقم القطعة')}${fld('plan', 'رقم المخطط')}${fld('deedNo', 'رقم الوثيقة / الصك')}${fld('deedDate', 'تاريخ الوثيقة', 'هجري أو ميلادي')}${fld('district', 'الحي')}${fld('city', 'المدينة')}${fld('deedArea', 'المساحة حسب الصك (م²)')}
    <div class="fld"><label>القطاع (سعادة رئيس…)</label><select data-k="sector" class="${R.st.sector ? 'st-' + R.st.sector : ''}"><option value="">— اختار —</option>${secs.map(s => `<option ${s === R.sector ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select><small class="hint" id="secHint"></small></div>
    <div class="fld"><label>المساح</label><select data-k="surveyor">${(S.surveyors || []).map((s, i) => `<option value="${i}" ${+R.surveyor === i ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
  </div>
  <div class="sv-owners"><b>الملاك ونسبهم</b> <small class="hint">لو الصك فيه أكتر من مالك</small><div id="ownT"></div><button class="btn btn-ghost sm" id="addO">＋ مالك</button></div></section>
  <section class="card"><h3>أركان القطعة على الخريطة</h3><p class="hint">اضغط على الخريطة عند كل ركن بالترتيب (مع عقارب الساعة أو عكسها). تقدر تسحب أي نقطة، أو تكتب الإحداثيات بإيدك في الجدول. UTM منطقة 38N.</p>
    <div class="sv-mapbar"><input id="q" class="in" placeholder="ابحث عن مكان أو الصق إحداثيات (24.6, 46.7)"><button class="btn btn-ghost sm" id="qb">بحث</button><button class="btn btn-ghost sm" id="undo">↶ تراجع</button><button class="btn btn-ghost sm" id="clr" style="color:var(--red)">مسح النقاط</button></div>
    <div class="sv-mapbar"><button type="button" class="btn btn-ink sm" id="amP">🗺 بوابة الأمانة هنا</button><button type="button" class="btn btn-ghost sm" id="amW">↗ البوابة في نافذة جانبية</button><label class="btn btn-ghost sm" style="cursor:pointer">📥 ملف من البوابة (Shapefile/KML)<input type="file" id="gisIn" accept=".zip,.shp,.kml,.kmz,.geojson,.json" hidden></label><button type="button" class="btn btn-ghost sm" id="pasteXY">📋 لصق إحداثيات</button></div>
    <div class="sv-pc"><button type="button" class="btn btn-red sm" id="addParcel">➕ إضافة القطعة</button>
      <span class="pc-g" title="تدوير القطعة كلها"><b>تدوير</b><button type="button" data-rot="-5">⟲5°</button><button type="button" data-rot="-1">⟲1°</button><input id="rotV" type="number" step="0.1" dir="ltr" inputmode="decimal"><button type="button" data-rot="1">⟳1°</button><button type="button" data-rot="5">⟳5°</button></span>
      <span class="pc-g" title="تحريك القطعة كلها"><b>تحريك</b><button type="button" data-mv="0,1">↑</button><button type="button" data-mv="0,-1">↓</button><button type="button" data-mv="1,0">→</button><button type="button" data-mv="-1,0">←</button><select id="mvStep" dir="ltr"><option value="0.1">0.1 م</option><option value="0.5" selected>0.5 م</option><option value="1">1 م</option><option value="5">5 م</option></select></span>
      <small class="hint">«إضافة القطعة» بتحط مستطيل في نص الخريطة على قد التكبير الحالي، أو بأطوال الصك لو مكتوبة. اسحب ✥ للتحريك، و⟳ للتدوير، والأركان لتعديل الشكل.</small></div>
    <div id="map" class="sv-map"></div>
    <div class="sv-calc" id="calc"></div>
    <h4 class="sv-sub">الأضلاع والزوايا <small class="hint">اكتب الطول أو الزاوية والقطعة بتتعدل على الخريطة</small></h4><div class="sv-tw"><table class="sv-t" id="sdT"></table></div>
    <h4 class="sv-sub">إحداثيات الأركان</h4><div class="sv-tw"><table class="sv-t" id="ptT"></table></div><button class="btn btn-ghost sm" id="addP">＋ إضافة ركن بالإحداثيات</button>
  </section>
  <section class="card"><h3>صور التقرير</h3><p class="hint">بتطلع لوحدها من الخريطة. كبّر وصغّر وحرّك لحد ما تظبط، أو حط صورتك انت: «رفع صورة» أو انسخ صورة واضغط <b dir="ltr">Ctrl+V</b> وانت على الكارت.</p>
    <div class="sv-imgs">${[['sk', 'كروكي القطعة'], ['sat', 'الموقع العام']].map(([k, l]) => `<div class="sv-im" data-slot="${k}" tabindex="0"><div class="sv-im-h"><b>${l}</b><span class="chip" data-src></span></div><div class="sv-im-v"><img alt="" data-pv><i class="sv-spin" hidden>⏳</i></div>
      <div class="sv-im-c"><button type="button" data-z="0.5" title="تكبير">＋</button><button type="button" data-z="-0.5" title="تصغير">－</button><button type="button" data-p="0,-1" title="فوق">↑</button><button type="button" data-p="0,1" title="تحت">↓</button><button type="button" data-p="1,0" title="يمين">→</button><button type="button" data-p="-1,0" title="شمال">←</button><button type="button" data-rs title="رجوع للأصل">↺</button><span class="sv-zr" title="🔍 تكبير وتصغير (العجلة · صباعين · سحب للتحريك)">🔍<input type="range" data-zr min="-4" max="4" step="0.25" value="0"></span>
      <label class="btn btn-ghost sm">📤 رفع صورة<input type="file" accept="image/*" hidden data-up></label><button type="button" class="btn btn-ghost sm" data-paste title="خد سكرين شوت من البوابة المكانية والصقها هنا">${k === 'sk' ? '📋 لصق من البوابة المكانية' : '📋 لصق'}</button><button type="button" class="btn btn-ghost sm" data-auto hidden>✕ رجوع للتلقائي</button></div></div>`).join('')}</div>
  </section>
  <section class="card"><h3>الحدود والأطوال</h3><div class="sv-tw"><table class="sv-t" id="bT"></table></div></section>
  ${S.opts.elev ? `<section class="card"><h3>مناسيب الأرض (اختياري)</h3><div class="sv-elev">${R.elev.map((e, i) => `<label>${i + 1}<input data-el="${i}" value="${esc(e)}" inputmode="decimal"></label>`).join('')}</div></section>` : ''}
  <section class="card"><div class="fld"><label>ملاحظة</label><textarea data-k="note" placeholder="${esc(S.note || '')}">${esc(R.note || '')}</textarea></div></section>
  <div class="sv-act"><button class="btn btn-red" id="rev">مراجعة البيانات ←</button></div>${pdfBar('📄 مراجعة وطباعة PDF')}`);
  // الحقول
  $$('[data-k]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { const k = el.dataset.k; R[k] = k === 'surveyor' ? +el.value : el.value; if (R.st[k]) { delete R.st[k]; el.className = ''; const n = el.nextElementSibling; if (n && n.classList.contains('rv')) n.remove(); } if (k === 'district') autoSector(); if ((k === 'owner' || k === 'ownerId') && !R._kindManual) { const nk2 = ownerKind(R.owner, R.ownerId); if (nk2 && nk2 !== R.ownerKind) { R.ownerKind = nk2; const sel = $('select[data-k=ownerKind]'); if (sel) sel.value = nk2; } } if (k === 'ownerKind') R._kindManual = 1; }));
  paintOwners(); $('#addO').onclick = () => { R.owners.push({ name: '', id: '', share: '' }); paintOwners(); };
  $('#gisIn').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const g = await importGIS(f); pts = g.pts.map(p => g.utm ? Object.assign(fromUTM(p.x, p.y, g.zone), { u: { e: p.x, n: p.y } }) : { lat: p.y, lng: p.x }); paintPts(); if (map && pts.length) map.fitBounds(pts.map(p => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 19 }); toast(`اترسمت ${pts.length} أركان من الملف ✓`); } catch (x) { toast(x.message || 'الملف مش مفهوم', 1); } };
  $$('[data-el]').forEach(el => el.oninput = () => { R.elev[+el.dataset.el] = el.value; });
  // الملف
  const din = $('#docIn'); $('#pick').onclick = () => din.click(); din.onchange = () => din.files[0] && takeDoc(din.files[0]);
  const dz = $('#drop'); ['dragover', 'dragenter'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('ov'); })); ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, () => dz.classList.remove('ov'))); dz.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) takeDoc(f); });
  $('#addP').onclick = () => { const c = map ? map.getCenter() : (pts.length ? fromUTM(U()[pts.length - 1].e + 10, U()[pts.length - 1].n) : { lat: 24.7136, lng: 46.6753 }); pts.push({ lat: c.lat, lng: c.lng }); paintPts(); };
  initMap(); paintPts(); paintBounds(); autoSector(true); wireParcel(); wireImgs();
  $('#rev').onclick = vReview; $('#pdfGo').onclick = vReview;
}
function paintOwners() {
  const t = $('#ownT'); if (!t) return;
  t.innerHTML = R.owners.length ? `<table class="sv-t"><tr><th>الاسم</th><th>رقم الهوية / الموحد</th><th>النسبة %</th><th></th></tr>${R.owners.map((o, i) => `<tr><td><input data-on="${i}" value="${esc(o.name)}"></td><td><input data-oi="${i}" value="${esc(o.id)}" dir="ltr"></td><td><input data-os="${i}" value="${esc(o.share)}" dir="ltr" inputmode="decimal" style="max-width:80px"></td><td><button class="x" data-ox="${i}">×</button></td></tr>`).join('')}</table>` : '<small class="hint">مالك واحد (من الخانة فوق)</small>';
  const sync = () => { if (R.owners.length) { R.owner = R.owners.map(o => o.name).filter(Boolean).join(' و '); const el = $('input[data-k=owner]'); if (el) el.value = R.owner; } };
  $$('[data-on]', t).forEach(e => e.oninput = () => { R.owners[+e.dataset.on].name = e.value; sync(); });
  $$('[data-oi]', t).forEach(e => e.oninput = () => { R.owners[+e.dataset.oi].id = e.value; });
  $$('[data-os]', t).forEach(e => e.oninput = () => { R.owners[+e.dataset.os].share = e.value; });
  $$('[data-ox]', t).forEach(b => b.onclick = () => { R.owners.splice(+b.dataset.ox, 1); paintOwners(); sync(); });
}
function autoSector(quiet) {
  const d = nk(R.district || ''), h = $('#secHint'); if (!h) return; if (!d) { h.textContent = ''; return; }
  const hit = Object.entries(S.dmap || {}).find(([k]) => nk(k) === d || nk(k).replace(/^حي /, '') === d.replace(/^حي /, ''));
  if (hit && !R.sector) { R.sector = hit[1]; const s = $('select[data-k=sector]'); if (s) s.value = hit[1]; h.textContent = '✓ اتحدد من جدول الأحياء'; }
  else if (!hit) h.textContent = 'الحي مش في الجدول — اختار القطاع وهيتحفظ للمرة الجاية';
}
async function takeDoc(file) {
  const m = $('#dzMsg'); m.textContent = 'جارٍ القراءة…';
  try { const r = await readDoc(file, toast); Object.entries(r.v).forEach(([k, val]) => { if (k === '_owners') { R.owners = val.length > 1 ? val.map(o => ({ name: o.name, id: o.id, share: o.share })) : []; return; } if (k === '_kind') { R.ownerKind = val; return; } if (k.startsWith('_') || k.startsWith('ds_')) return; if (k.startsWith('dd_')) R.dd[k.slice(3)] = val; else if (k.startsWith('dl_')) R.dl[k.slice(3)] = val; else R[k] = val; }); Object.assign(R.st, r.st);
    if (r.v._utm && r.v._utm.length > 2 && !pts.length) setU(r.v._utm); // v17: أركان القطعة من خريطة الصك
    if (r.v._sketch && !(R.img.sk || {}).data) { R.img.sk = { data: r.v._sketch, src: 'deed' }; try { paintImgs('sk'); } catch (e) { } } // v17.1: الكروكي من خريطة الصك
    if (r.v._lat && !pts.length) R._center = [r.v._lat, r.v._lng];
    if (r.v.sector && !(S.sectors || []).includes(r.v.sector)) S.sectors = [...(S.sectors || []), r.v.sector];
    m.textContent = r.found ? `اتقرا ${r.found} خانة${r.ocr ? ' (بالـ OCR — راجعها كلها)' : ''}. راجع الصفرا قبل ما تكمّل.` : 'مقدرتش أقرا بيانات من الملف — اكتبها بإيدك.';
    const msg = m.textContent + (r.ai ? ' (قراها الـ AI)' : ''); await vEdit(R.id || null, true); $('#dzMsg').textContent = msg; } catch (e) { m.textContent = 'تعذّرت القراءة: ' + ((e && (e.message || e)) || 'خطأ غير معروف') + ' — اكتب البيانات بإيدك'; }
}
/* الخريطة */
function initMap() {
  if (!window.L) { $('#map').innerHTML = '<p class="empty">الخريطة محتاجة إنترنت</p>'; return; }
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19, attribution: '© Esri, Maxar' });
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 19, attribution: '© OpenStreetMap' });
  map = L.map('map', { layers: [sat], zoomControl: true }).setView(pts[0] ? [pts[0].lat, pts[0].lng] : R._center || [24.7136, 46.6753], pts[0] || R._center ? 18 : 11);
  L.control.layers({ 'قمر صناعي': sat, 'شوارع': osm }).addTo(map); layer = L.layerGroup().addTo(map);
  if (pts.length > 1) map.fitBounds(pts.map(p => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 19 });
  else if (!pts.length && !R._center && R.district) fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=sa&q=' + encodeURIComponent(String(R.district).replace(/^حي\s*/, 'حي ') + '، ' + (R.city || 'الرياض'))).then(r => r.json()).then(r => { if (r[0] && map) map.setView([+r[0].lat, +r[0].lon], 16); }).catch(() => { });
  // طبقة رسمية اختيارية من غرفة التحكم (WMS أو ArcGIS)
  try { const o = S.ovl || {}; if (o.url) { const ly = o.type === 'wms' ? L.tileLayer.wms(o.url, { layers: o.layers || '0', format: 'image/png', transparent: true, opacity: .7 }) : L.tileLayer(o.type === 'arcgis' ? o.url.replace(/\/$/, '') + '/tile/{z}/{y}/{x}' : o.url, { opacity: .7, maxZoom: 20 }); ly.addTo(map); L.control.layers({}, { [o.name || 'طبقة الأمانة']: ly }).addTo(map); } } catch (e) { }
  map.on('click', e => { pts.push({ lat: e.latlng.lat, lng: e.latlng.lng }); paintPts(); });
  $('#undo').onclick = () => { pts.pop(); paintPts(); }; $('#clr').onclick = () => { if (confirm('تمسح كل النقاط؟')) { pts = []; paintPts(); } };
  const go = async () => { const q = F.toEn($('#q').value.trim()); const m = q.match(/(-?\d+\.\d+)\s*[, ]\s*(-?\d+\.\d+)/); if (m) { map.setView([+m[1], +m[2]], 18); return; }
    try { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=sa&q=' + encodeURIComponent(q)).then(r => r.json()); if (r[0]) map.setView([+r[0].lat, +r[0].lon], 17); else toast('مش لاقي المكان', 1); } catch (e) { toast('البحث مش متاح', 1); } };
  $('#qb').onclick = go; $('#q').onkeydown = e => { if (e.key === 'Enter') go(); };
}
const U = () => pts.map(p => p.u ? { e: p.u.e, n: p.u.n } : toUTM(p.lat, p.lng)); // الإحداثيات المكتوبة باليد بتتحفظ زي ما هي بالظبط
function paintPts() {
  if (layer) { layer.clearLayers(); if (pts.length > 2) L.polygon(pts.map(p => [p.lat, p.lng]), { color: '#E1262B', weight: 2, fillOpacity: .18 }).addTo(layer); else if (pts.length === 2) L.polyline(pts.map(p => [p.lat, p.lng]), { color: '#E1262B' }).addTo(layer);
    pts.forEach((p, i) => { const mk = L.marker([p.lat, p.lng], { draggable: true, icon: L.divIcon({ className: 'sv-pin', html: `<b>${i + 1}</b>`, iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(layer); mk.on('dragend', e => { const l = e.target.getLatLng(); pts[i] = { lat: l.lat, lng: l.lng }; paintPts(); }); }); handles(); }
  const u = U(), t = $('#ptT'); if (t) { t.innerHTML = `<tr><th>P.NO</th><th>X (EASTING)</th><th>Y (NORTHING)</th><th>LATITUDE</th><th>LONGITUDE</th><th></th></tr>` + u.map((p, i) => `<tr><td>${i + 1}</td><td><input data-pe="${i}" value="${p.e.toFixed(4)}" dir="ltr" inputmode="decimal"></td><td><input data-pn="${i}" value="${p.n.toFixed(4)}" dir="ltr" inputmode="decimal"></td><td class="ll" dir="ltr">${pts[i].lat.toFixed(7)}</td><td class="ll" dir="ltr">${pts[i].lng.toFixed(7)}</td><td><button class="x" data-del="${i}" title="مسح">×</button></td></tr>`).join('');
    $$('[data-pe],[data-pn]', t).forEach(el => el.onchange = () => setTimeout(() => { const i = +(el.dataset.pe ?? el.dataset.pn), q = U()[i], e = num($(`[data-pe="${i}"]`, t).value), n = num($(`[data-pn="${i}"]`, t).value); if (!isFinite(e) || !isFinite(n)) return toast('رقم مش صحيح', 1); pts[i] = Object.assign(fromUTM(e, n), { u: { e, n } }); paintPts(); if (map && i === 0) map.setView([pts[0].lat, pts[0].lng], 18); }));
    $$('[data-del]', t).forEach(b => b.onclick = () => { pts.splice(+b.dataset.del, 1); paintPts(); }); }
  const c = $('#calc'); if (c) { const ar = u.length > 2 ? areaUTM(u) : 0, da = num(R.deedArea); c.innerHTML = u.length > 2 ? `<span>المساحة على الطبيعة: <b>${f2(ar)} م²</b></span>${isFinite(da) ? `<span>حسب الصك: <b>${f2(da)} م²</b></span><span class="${Math.abs(ar - da) / da > .01 ? 'bad' : 'ok'}">الفرق: ${f2(ar - da)} م² (${(Math.abs(ar - da) / da * 100).toFixed(2)}%)</span>` : ''}` : '<span>حدد 3 أركان على الأقل</span>'; }
  paintBounds(); paintSides(); imgSoon();
}

/* ---------- v16.1: أدوات القطعة (إضافة مستطيل، تحريك، تدوير، أطوال وزوايا، لصق إحداثيات) ---------- */
const setU = arr => { pts = arr.map(p => Object.assign(fromUTM(p.e, p.n), { u: { e: +p.e.toFixed(4), n: +p.n.toFixed(4) } })); };
const cen = u => ({ e: u.reduce((a, p) => a + p.e, 0) / u.length, n: u.reduce((a, p) => a + p.n, 0) / u.length });
const brg = (a, b) => (Math.atan2(b.e - a.e, b.n - a.n) * 180 / Math.PI + 360) % 360; // اتجاه بوصلة
function rotate(deg, c) { const u = U(); if (u.length < 2) return; c = c || cen(u); const t = deg * Math.PI / 180, co = Math.cos(t), si = Math.sin(t); setU(u.map(p => { const x = p.e - c.e, y = p.n - c.n; return { e: c.e + x * co + y * si, n: c.n - x * si + y * co }; })); paintPts(); }
function moveBy(de, dn) { const u = U(); if (!u.length) return; setU(u.map(p => ({ e: p.e + de, n: p.n + dn }))); paintPts(); }
const rotNow = () => { const u = U(); if (u.length < 2) return 0; let r = brg(u[0], u[1]) - 90; while (r > 180) r -= 360; while (r <= -180) r += 360; return r; };
function addParcel() {
  if (!map) return toast('الخريطة مش جاهزة', 1);
  if (pts.length && !confirm('فيه أركان مرسومة — تستبدلها بمستطيل جديد؟')) return;
  const c = toUTM(map.getCenter().lat, map.getCenter().lng), b = map.getBounds(), sw = toUTM(b.getSouth(), b.getWest()), ne = toUTM(b.getNorth(), b.getEast());
  const avg = (a, b2) => { const x = num(a), y = num(b2); return isFinite(x) && isFinite(y) ? (x + y) / 2 : isFinite(x) ? x : isFinite(y) ? y : NaN; };
  let W = avg(R.dl.N, R.dl.S), H = avg(R.dl.E, R.dl.W), src = 'أطوال الصك';
  if (!isFinite(W) || !isFinite(H)) { W = Math.max(5, Math.round(Math.abs(ne.e - sw.e) * .28)); H = Math.max(5, Math.round(Math.abs(ne.n - sw.n) * .28)); src = 'التكبير الحالي للخريطة'; }
  setU([{ e: c.e - W / 2, n: c.n + H / 2 }, { e: c.e + W / 2, n: c.n + H / 2 }, { e: c.e + W / 2, n: c.n - H / 2 }, { e: c.e - W / 2, n: c.n - H / 2 }]);
  paintPts(); toast(`اتحطت القطعة ${f2(W)} × ${f2(H)} م (${src}) — حرّكها ودوّرها على مكانها`);
}
// مقبض التحريك ✥ في النص ومقبض التدوير ⟳ فوق القطعة
function handles() {
  if (!layer || pts.length < 3) return; const u = U(), c = cen(u), r = Math.max(...u.map(p => Math.hypot(p.e - c.e, p.n - c.n))) * 1.25 + 2;
  const cl = fromUTM(c.e, c.n), rl = fromUTM(c.e, c.n + r);
  const mh = L.marker([cl.lat, cl.lng], { draggable: true, zIndexOffset: 900, icon: L.divIcon({ className: 'sv-h-mv', html: '✥', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(layer);
  const rh = L.marker([rl.lat, rl.lng], { draggable: true, zIndexOffset: 900, icon: L.divIcon({ className: 'sv-h-rt', html: '⟳', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(layer);
  const ln = L.polyline([[cl.lat, cl.lng], [rl.lat, rl.lng]], { color: '#fff', weight: 1.5, dashArray: '4 4', interactive: false }).addTo(layer);
  const poly = layer.getLayers().find(l => l instanceof L.Polygon); const base = u.slice();
  const live = arr => { if (poly) poly.setLatLngs(arr.map(p => { const g = fromUTM(p.e, p.n); return [g.lat, g.lng]; })); };
  mh.on('drag', e => { const q = toUTM(e.latlng.lat, e.latlng.lng); live(base.map(p => ({ e: p.e + q.e - c.e, n: p.n + q.n - c.n }))); });
  mh.on('dragend', e => { const q = toUTM(e.target.getLatLng().lat, e.target.getLatLng().lng); setU(base.map(p => ({ e: p.e + q.e - c.e, n: p.n + q.n - c.n }))); paintPts(); });
  const ang = q => brg(c, q);
  rh.on('drag', e => { const q = toUTM(e.latlng.lat, e.latlng.lng), t = (ang(q)) * Math.PI / 180, co = Math.cos(t), si = Math.sin(t); live(base.map(p => { const x = p.e - c.e, y = p.n - c.n; return { e: c.e + x * co + y * si, n: c.n - x * si + y * co }; })); ln.setLatLngs([[cl.lat, cl.lng], [e.latlng.lat, e.latlng.lng]]); const rv = $('#rotV'); if (rv) rv.value = (((rotNow() + ang(q)) + 540) % 360 - 180).toFixed(1); });
  rh.on('dragend', e => { const q = toUTM(e.target.getLatLng().lat, e.target.getLatLng().lng); setU(base); rotate(ang(q), c); });
}
const interior = (u, i) => { const n = u.length, a = u[(i - 1 + n) % n], p = u[i], b = u[(i + 1) % n]; const v1 = { e: a.e - p.e, n: a.n - p.n }, v2 = { e: b.e - p.e, n: b.n - p.n }; return Math.acos(Math.max(-1, Math.min(1, (v1.e * v2.e + v1.n * v2.n) / (Math.hypot(v1.e, v1.n) * Math.hypot(v2.e, v2.n) || 1)))) * 180 / Math.PI; };
function paintSides() {
  const t = $('#sdT'); if (!t) return; const u = U(), n = u.length; const rv = $('#rotV'); if (rv && document.activeElement !== rv) rv.value = n > 1 ? rotNow().toFixed(1) : '';
  if (n < 2) { t.innerHTML = '<tr><td class="hint">حط القطعة الأول</td></tr>'; return; }
  const S2 = sides(u); let sum = 0;
  t.innerHTML = `<tr><th>الضلع</th><th>الطول (م)</th><th>الاتجاه</th><th>الزاوية عند الركن</th></tr>` + u.slice(0, n > 2 ? n : 1).map((p, i) => { const q = u[(i + 1) % n], L2 = Math.hypot(q.e - p.e, q.n - p.n), an = n > 2 ? interior(u, (i + 1) % n) : 0; sum += an; return `<tr><td dir="ltr">P${i + 1} → P${(i + 1) % n + 1}</td><td><input data-sl="${i}" value="${L2.toFixed(2)}" dir="ltr" inputmode="decimal"></td><td>${DIRS[(S2[i] || {}).dir] || '—'} <small dir="ltr">${brg(p, q).toFixed(1)}°</small></td><td>${n > 2 ? `<input data-sa="${(i + 1) % n}" value="${an.toFixed(2)}" dir="ltr" inputmode="decimal"> <small>عند P${(i + 1) % n + 1}</small>` : '—'}</td></tr>`; }).join('') + (n > 2 ? `<tr><td colspan="3" class="hint">مجموع الزوايا</td><td dir="ltr"><b>${sum.toFixed(2)}°</b> <small>(المفروض ${(n - 2) * 180}°)</small></td></tr>` : '');
  $$('[data-sl]', t).forEach(el => el.onchange = () => setTimeout(() => { const i = +el.dataset.sl, v = num(el.value), u2 = U(), m = u2.length, p = u2[i], q = u2[(i + 1) % m], L2 = Math.hypot(q.e - p.e, q.n - p.n); if (!(v > 0) || !L2) return toast('طول مش صحيح', 1);
    const de = (q.e - p.e) / L2 * (v - L2), dn = (q.n - p.n) / L2 * (v - L2), mv = m === 4 ? [(i + 1) % m, (i + 2) % m] : [(i + 1) % m]; mv.forEach(k => { u2[k] = { e: u2[k].e + de, n: u2[k].n + dn }; }); setU(u2); paintPts(); }));
  $$('[data-sa]', t).forEach(el => el.onchange = () => setTimeout(() => { const i = +el.dataset.sa, v = num(el.value), u0 = U(), m = u0.length; if (!(v > 0 && v < 180)) return toast('الزاوية لازم بين 0 و 180', 1);
    const p = u0[i], j = (i + 1) % m, mv = m === 4 ? [j, (j + 1) % m] : [j], d0 = (v - interior(u0, i)) * Math.PI / 180;
    const tryD = d => { const co = Math.cos(d), si = Math.sin(d); return u0.map((q, k) => { if (!mv.includes(k)) return q; const x = q.e - p.e, y = q.n - p.n; return { e: p.e + x * co + y * si, n: p.n - x * si + y * co }; }); };
    const A = tryD(d0), B = tryD(-d0); setU(Math.abs(interior(A, i) - v) <= Math.abs(interior(B, i) - v) ? A : B); paintPts(); }));
}
// لصق إحداثيات (من البوابة أو الإكسل أو الواتساب): كل سطر نقطة — E N أو lat, lng
function parseXY(txt) {
  const out = []; F.toEn(String(txt || '')).split(/\n|;|\|/).forEach(line => { const ns = (line.match(/-?\d+(?:\.\d+)?/g) || []).map(Number); if (ns.length < 2) return;
    let a = ns, big = a.filter(x => Math.abs(x) > 1000); if (big.length >= 2) { const e = big.find(x => x > 100000 && x < 900000), nn = big.find(x => x > 1000000); if (e && nn) out.push({ utm: 1, e, n: nn }); return; }
    const dec = a.filter(x => Math.abs(x) <= 180 && String(x).includes('.')); if (dec.length >= 2) { let [la, lo] = dec; if (la > 34 && lo < 34) [la, lo] = [lo, la]; out.push({ lat: la, lng: lo }); } });
  return out;
}
function pasteBox() {
  const ov = document.createElement('div'); ov.className = 'modal-back'; ov.innerHTML = `<div class="rs-card sv-paste"><h2>📋 لصق إحداثيات الأركان</h2><p class="hint">الصق من بوابة الأمانة أو إكسل أو رسالة. كل سطر ركن: <b dir="ltr">X Y</b> (UTM 38N) أو <b dir="ltr">lat, lng</b>. رقم النقطة في أول السطر بيتشال لوحده.</p><textarea id="pxT" dir="ltr" rows="8" placeholder="1  672345.12  2732210.55\n2  672365.10  2732210.40\n…\nأو\n24.71361, 46.67531"></textarea><p class="hint" id="pxN"></p><div class="sv-act"><button class="btn btn-ghost" id="pxX">إلغاء</button><button class="btn btn-red" id="pxOk" disabled>ارسم القطعة</button></div></div>`;
  document.body.appendChild(ov); const ta = $('#pxT', ov), ok = $('#pxOk', ov); ta.focus();
  ta.oninput = () => { const r = parseXY(ta.value); $('#pxN', ov).textContent = r.length ? `لقيت ${r.length} أركان (${r[0].utm ? 'UTM' : 'خط طول/عرض'})` : 'لسه مفيش نقاط مفهومة'; ok.disabled = r.length < 3; };
  $('#pxX', ov).onclick = () => ov.remove();
  ok.onclick = () => { const r = parseXY(ta.value); pts = r.map(p => p.utm ? Object.assign(fromUTM(p.e, p.n), { u: { e: p.e, n: p.n } }) : { lat: p.lat, lng: p.lng }); ov.remove(); paintPts(); if (map) map.fitBounds(pts.map(p => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 19 }); toast(`اترسمت ${pts.length} أركان ✓`); };
}
// بوابة الأمانة جوه الصفحة (لوحة جانبية) أو نافذة جانبية — البوابة مش بتسمح لأي موقع يقرا القطعة المختارة، فالنقل بيبقى بملف التصدير أو بلصق الإحداثيات
function amanahPanel() {
  let pn = $('#amPanel'); if (pn) { pn.classList.toggle('on'); document.body.classList.toggle('am-open', pn.classList.contains('on')); setTimeout(() => map && map.invalidateSize(), 350); return; }
  pn = document.createElement('aside'); pn.id = 'amPanel'; pn.className = 'am-panel on';
  pn.innerHTML = `<header><b>🗺 بوابة أمانة الرياض</b><button type="button" class="btn btn-ghost sm" id="amPw">↗ نافذة جانبية</button><button type="button" class="btn btn-ghost sm" id="amPr">↻</button><button type="button" class="x" id="amPx" aria-label="إغلاق">✕</button></header>
  <iframe src="${AMANAH}" title="بوابة الأمانة" referrerpolicy="no-referrer-when-downgrade" allow="geolocation; clipboard-write"></iframe>
  <footer><b>تنقل القطعة إزاي؟</b> حدد القطعة في البوابة ← <b>تصدير Shapefile/KML</b> وارفعه بزرار «📥 ملف من البوابة»، أو انسخ الإحداثيات واضغط «📋 لصق إحداثيات»، أو قرّب على نفس المكان هنا واضغط «➕ إضافة القطعة». <span class="hint">لو البوابة مظهرتش في اللوحة (بعض المواقع بتمنع العرض جوه مواقع تانية) استخدم «نافذة جانبية».</span></footer>`;
  document.body.appendChild(pn); document.body.classList.add('am-open'); setTimeout(() => map && map.invalidateSize(), 350);
  $('#amPx', pn).onclick = () => { pn.classList.remove('on'); document.body.classList.remove('am-open'); setTimeout(() => map && map.invalidateSize(), 350); };
  $('#amPr', pn).onclick = () => { const f = $('iframe', pn); f.src = AMANAH; };
  $('#amPw', pn).onclick = amanahWin;
}
function amanahWin() { const W = screen.availWidth || 1400, H = screen.availHeight || 900, w = Math.round(W * .5); const win = window.open(AMANAH, 'amanah', `popup=yes,width=${w},height=${H},left=${W - w},top=0`); if (!win) location.assign(AMANAH); else { try { window.moveTo(0, 0); window.resizeTo(W - w, H); } catch (e) { } } }
function wireParcel() {
  const g = id => $('#' + id); if (!g('addParcel')) return;
  g('addParcel').onclick = addParcel; g('pasteXY').onclick = pasteBox; g('amP').onclick = amanahPanel; g('amW').onclick = amanahWin;
  $$('[data-rot]').forEach(b => b.onclick = () => rotate(+b.dataset.rot));
  $$('[data-mv]').forEach(b => b.onclick = () => { const [x, y] = b.dataset.mv.split(',').map(Number), st = +g('mvStep').value || .5; moveBy(x * st, y * st); });
  g('rotV').onchange = () => setTimeout(() => { const v = num(g('rotV').value); if (isFinite(v) && pts.length > 1) rotate(v - rotNow()); });
}
/* ---------- v16.1: صور التقرير (كروكي القطعة + الموقع العام): تلقائي مع تكبير/تحريك، أو صورة مرفوعة/ملصوقة ---------- */
const IMGO = { sk: { kind: 'map', w: 1100, h: 760, fill: 'rgba(255,255,255,0)', stroke: '#1d6b2a', dash: true, zoomOut: 0 }, sat: { kind: 'sat', w: 1100, h: 700, fill: 'rgba(46,160,67,.45)', stroke: '#2ea043', zoomOut: .15 } };
const imgOpts = (k, o = {}, scale = 1) => Object.assign({}, IMGO[k], { w: Math.round(IMGO[k].w * scale), h: Math.round(IMGO[k].h * scale), zoom: +o.z || 0, dx: +o.dx || 0, dy: +o.dy || 0 });
let imgT = null, actSlot = 'sk';
function imgSoon() { clearTimeout(imgT); imgT = setTimeout(paintImgs, 900); }
// v17.2: عدسة للصور (كروكي من الصك/متلزق): تكبير وتحريك، واللي يبان في المربع هو اللي يطلع في التقرير
const viewCss = (im, o) => { const v = o.v || { s: 1, x: 0, y: 0 }; im.style.transformOrigin = '50% 50%'; im.style.transform = `translate(${v.x * 100}%, ${v.y * 100}%) scale(${v.s})`; };
const cropTimers = {};
function makeCrop(k) { clearTimeout(cropTimers[k]); cropTimers[k] = setTimeout(() => { const o = R.img[k]; if (!o || !o.data) return; const v = o.v || { s: 1, x: 0, y: 0 }; if (v.s === 1 && !v.x && !v.y) { delete o.crop; return; }
  const i = new Image(); i.onload = () => { const W = 1100, H = k === 'sat' ? 700 : 760, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const f = Math.min(W / i.width, H / i.height), w = i.width * f, h = i.height * f; g.translate(W / 2 + v.x * W, H / 2 + v.y * H); g.scale(v.s, v.s); g.drawImage(i, -w / 2, -h / 2, w, h); o.crop = c.toDataURL('image/jpeg', .9); }; i.src = o.data; }, 350); }
function setView(k, f) { const o = R.img[k]; if (!o || !o.data) return; const v = o.v = Object.assign({ s: 1, x: 0, y: 0 }, o.v || {}); f(v); v.s = Math.min(8, Math.max(.5, v.s)); const lim = (v.s + 1) / 2; v.x = Math.max(-lim, Math.min(lim, v.x)); v.y = Math.max(-lim, Math.min(lim, v.y));
  const box = $(`.sv-im[data-slot="${k}"]`); if (box) { viewCss($('[data-pv]', box), o); const zr = $('[data-zr]', box); if (zr) zr.value = Math.log(v.s) / Math.log(1.25); } makeCrop(k); }
async function paintImgs(only) {
  for (const k of only ? [only] : ['sk', 'sat']) { const box = $(`.sv-im[data-slot="${k}"]`); if (!box) continue; const o = R.img[k] || (R.img[k] = {}), im = $('[data-pv]', box), sp = $('.sv-spin', box);
    $('[data-auto]', box).hidden = !o.data; const zr = $('[data-zr]', box); if (zr) zr.value = o.data ? Math.log((o.v || {}).s || 1) / Math.log(1.25) : (+o.z || 0);
    $('[data-src]', box).textContent = o.data ? (o.src === 'deed' ? '📄 من خريطة الصك' : '📌 صورة انت حاطّها') : `تلقائي${o.z ? ` · تكبير ${o.z > 0 ? '+' : ''}${o.z}` : ''}`;
    $('.sv-im-v', box).classList.toggle('has-img', !!o.data); if (o.data) { if (im.getAttribute('src') !== o.data) im.src = o.data; viewCss(im, o); continue; } im.style.transform = ''; if (pts.length < 3) { im.removeAttribute('src'); $('[data-src]', box).textContent = 'حط القطعة الأول'; continue; }
    sp.hidden = false; const d = await mapImage(pts, imgOpts(k, o, .5)); sp.hidden = true; if (d) im.src = d; }
}
const shrink = (file, max = 1400) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const i = new Image(); i.onload = () => { const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .82)); }; i.onerror = rej; i.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); });
async function setImg(k, file) { try { R.img[k] = { data: await shrink(file) }; paintImgs(k); toast('اتحطت الصورة ✓'); } catch (e) { toast('الصورة مش مفهومة', 1); } }
function wireImgs() {
  $$('.sv-im').forEach(box => { const k = box.dataset.slot, o = () => R.img[k] || (R.img[k] = {});
    box.addEventListener('pointerdown', () => { actSlot = k; $$('.sv-im').forEach(b => b.classList.toggle('act', b === box)); });
    $$('[data-z]', box).forEach(b => b.onclick = () => { if (o().data) return setView(k, v => { v.s *= +b.dataset.z > 0 ? 1.25 : 1 / 1.25; }); o().z = Math.max(-4, Math.min(4, (+o().z || 0) + +b.dataset.z)); paintImgs(k); });
    $$('[data-p]', box).forEach(b => b.onclick = () => { const [x, y] = b.dataset.p.split(',').map(Number); if (o().data) return setView(k, v => { v.x -= x * .08; v.y -= y * .08; }); o().dx = (+o().dx || 0) - x * .08; o().dy = (+o().dy || 0) + y * .08; paintImgs(k); });
    $('[data-rs]', box).onclick = () => { if (o().data) { delete o().v; delete o().crop; return paintImgs(k); } R.img[k] = {}; paintImgs(k); };
    const zr = $('[data-zr]', box); if (zr) zr.oninput = () => { if (o().data) return setView(k, v => { v.s = Math.pow(1.25, +zr.value); }); clearTimeout(zr._t); zr._t = setTimeout(() => { o().z = Math.round(+zr.value * 2) / 2; paintImgs(k); }, 250); };
    const vw = $('.sv-im-v', box); let drag = null, pin = null;
    vw.addEventListener('wheel', e => { e.preventDefault(); if (o().data) return setView(k, v => { v.s *= e.deltaY < 0 ? 1.12 : 1 / 1.12; }); clearTimeout(vw._t); o().z = Math.max(-4, Math.min(4, (+o().z || 0) + (e.deltaY < 0 ? .5 : -.5))); vw._t = setTimeout(() => paintImgs(k), 250); }, { passive: false });
    vw.addEventListener('pointerdown', e => { if (!o().data || e.pointerType === 'touch') return; drag = { x: e.clientX, y: e.clientY }; vw.setPointerCapture(e.pointerId); });
    vw.addEventListener('pointermove', e => { if (!drag) return; const r = vw.getBoundingClientRect(), dx = (e.clientX - drag.x) / r.width, dy = (e.clientY - drag.y) / r.height; drag = { x: e.clientX, y: e.clientY }; setView(k, v => { v.x += dx; v.y += dy; }); });
    vw.addEventListener('pointerup', () => drag = null); vw.addEventListener('pointercancel', () => drag = null);
    vw.addEventListener('touchstart', e => { if (!o().data) return; const t = e.touches; if (t.length === 2) pin = { d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), s: (o().v || {}).s || 1 }; else if (t.length === 1) drag = { x: t[0].clientX, y: t[0].clientY, t: 1 }; }, { passive: true });
    vw.addEventListener('touchmove', e => { if (!o().data) return; const t = e.touches; e.preventDefault(); if (t.length === 2 && pin) { const d = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); setView(k, v => { v.s = pin.s * d / pin.d; }); }
      else if (t.length === 1 && drag) { const r = vw.getBoundingClientRect(), dx = (t[0].clientX - drag.x) / r.width, dy = (t[0].clientY - drag.y) / r.height; drag = { x: t[0].clientX, y: t[0].clientY, t: 1 }; setView(k, v => { v.x += dx; v.y += dy; }); } }, { passive: false });
    vw.addEventListener('touchend', e => { if (e.touches.length < 2) pin = null; if (!e.touches.length) drag = null; }, { passive: true });
    $('[data-auto]', box).onclick = () => { R.img[k] = {}; paintImgs(k); };
    $('[data-up]', box).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) setImg(k, f); };
    $('[data-paste]', box).onclick = async () => { actSlot = k; try { const items = await navigator.clipboard.read(); for (const it of items) { const t = it.types.find(x => x.startsWith('image/')); if (t) return setImg(k, await it.getType(t)); } toast('مفيش صورة في الحافظة — انسخ صورة الأول', 1); } catch (e) { toast('اضغط على الكارت وبعدين Ctrl+V', 1); box.focus(); } };
  });
  if (!window._svPaste) { window._svPaste = 1; addEventListener('paste', e => { if (!$('.sv-im') || e.target.closest && e.target.closest('input,textarea')) return; const f = [...(e.clipboardData || {}).files || []].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); setImg(actSlot, f); } }); }
  paintImgs();
}
function natSides() { const s = sides(U()), o = {}; s.forEach(x => { o[x.dir] = (o[x.dir] || 0) + x.len; }); return o; }
function paintBounds() {
  const t = $('#bT'); if (!t) return; const ns = natSides();
  t.innerHTML = `<tr><th>الاتجاه</th><th>حسب الصك</th><th>الطول (م)</th><th>حسب الطبيعة</th><th>الطول (م)</th></tr>` + Object.entries(DIRS).map(([k, l]) => `<tr><td><b>${l}</b></td><td><textarea data-dd="${k}" rows="${String(R.dd[k] || '').length > 12 ? 2 : 1}" class="bd-ta ${R.st['dd_' + k] ? 'st-' + R.st['dd_' + k] : ''}" placeholder="شارع عرض 20 م">${esc(R.dd[k] || '')}</textarea></td><td><input data-dl="${k}" value="${esc(R.dl[k] || '')}" class="${R.st['dl_' + k] ? 'st-' + R.st['dl_' + k] : ''}" dir="ltr" inputmode="decimal"></td><td><textarea data-nd="${k}" rows="${String(R.nd[k] ?? R.dd[k] ?? '').length > 12 ? 2 : 1}" class="bd-ta" placeholder="نفس الصك لو مفيش اختلاف">${esc(R.nd[k] ?? R.dd[k] ?? '')}</textarea></td><td class="nl" dir="ltr">${ns[k] ? f2(ns[k]) : '—'}</td></tr>`).join('');
  $$('[data-dd],[data-dl],[data-nd]', t).forEach(el => el.oninput = () => { const k = el.dataset.dd || el.dataset.dl || el.dataset.nd, w = el.dataset.dd ? 'dd' : el.dataset.dl ? 'dl' : 'nd'; R[w][k] = el.value; delete R.st[w + '_' + k]; el.classList.remove('st-check', 'st-auto'); if (el.tagName === 'TEXTAREA') el.rows = el.value.length > 12 ? 2 : 1; });
}

/* ---------- المراجعة الإجبارية ---------- */
function warnings() {
  const W = [], u = U(), tol = +S.opts.tol || .5;
  if (!R.owner) W.push(['bad', 'اسم المالك فاضي']); if (!R.plot) W.push(['bad', 'رقم القطعة فاضي']); if (!R.plan) W.push(['warn', 'رقم المخطط فاضي']); if (!R.district) W.push(['warn', 'الحي فاضي']); if (!R.sector) W.push(['bad', 'القطاع (سعادة رئيس…) مش محدد']);
  if (u.length < 3) W.push(['bad', 'لازم 3 أركان على الأقل']);
  const ar = u.length > 2 ? areaUTM(u) : 0, da = num(R.deedArea); if (u.length > 2 && isFinite(da) && Math.abs(ar - da) / da > .01) W.push(['warn', `المساحة على الطبيعة (${f2(ar)}) مختلفة عن الصك (${f2(da)}) بـ ${(Math.abs(ar - da) / da * 100).toFixed(2)}%`]);
  const ns = natSides(); Object.keys(DIRS).forEach(k => { const dl = num(R.dl[k]); if (isFinite(dl) && ns[k] && Math.abs(dl - ns[k]) > tol) W.push(['warn', `طول ${DIRS[k]}: الصك ${f2(dl)} م والطبيعة ${f2(ns[k])} م (فرق ${f2(ns[k] - dl)} م)`]); if (!R.dd[k]) W.push(['warn', `حد ${DIRS[k]} حسب الصك فاضي`]); });
  const yl = Object.keys(R.st).filter(k => R.st[k] === 'check'); if (yl.length) W.push(['warn', `فيه ${yl.length} خانة صفرا لسه ما اتراجعتش`]);
  return W;
}
function vReview() {
  const W = warnings(), u = U(), sv = (S.surveyors || [])[R.surveyor] || {}, bad = W.some(w => w[0] === 'bad');
  const row = (l, v) => `<tr><th>${l}</th><td>${esc(v || '—')}</td></tr>`;
  const ov = document.createElement('div'); ov.className = 'modal-back'; ov.innerHTML = `<div class="rs-card sv-rev"><h2>مراجعة قبل الحفظ والطباعة</h2>
    ${W.length ? `<ul class="sv-w">${W.map(([t, m]) => `<li class="${t}">${t === 'bad' ? '⛔' : '⚠'} ${esc(m)}</li>`).join('')}</ul>` : '<p class="sv-ok">✓ مفيش ملاحظات على البيانات</p>'}
    <table class="sv-rt">${row('المالك', R.owner)}${row('القطعة / المخطط', `${R.plot} / ${R.plan}`)}${row('الوثيقة', `${R.deedNo} — ${R.deedDate}`)}${row('الحي', R.district)}${row('القطاع', R.sector)}${row('المساح', sv.name)}${row('المساحة', u.length > 2 ? f2(areaUTM(u)) + ' م²' : '')}${row('عدد الأركان', u.length)}</table>
    <label class="sv-ack"><input type="checkbox" id="ack" ${bad ? 'disabled' : ''}> راجعت البيانات وأتحمل صحتها على مسؤوليتي</label>
    ${bad ? '<p class="hint" style="color:var(--red)">صلّح الأخطاء الحمرا الأول.</p>' : ''}
    <div class="sv-act"><button class="btn btn-ghost" id="rvX">رجوع للتعديل</button><button class="btn btn-red" id="rvOk" disabled>حفظ وطباعة PDF</button></div></div>`;
  document.body.appendChild(ov); $('#rvX', ov).onclick = () => ov.remove(); const ack = $('#ack', ov), ok = $('#rvOk', ov); ack.onchange = () => ok.disabled = !ack.checked;
  ok.onclick = async () => { ok.disabled = true; ok.textContent = 'جارٍ الحفظ…'; try { const id = await save(); ov.remove(); location.hash = 'p/' + id + '?print=1'; } catch (e) { toast(F.authMsg(e), 1); ok.disabled = false; ok.textContent = 'حفظ وطباعة PDF'; } };
}
async function save() {
  const u = U(), ns = natSides(), data = { owner: R.owner, ownerId: R.ownerId || '', ownerKind: R.ownerKind || ownerKind(R.owner, R.ownerId), owners: (R.owners || []).filter(o => o.name), plot: R.plot, plan: R.plan, deedNo: R.deedNo, deedDate: R.deedDate, district: R.district, city: R.city, sector: R.sector, deedArea: R.deedArea, surveyor: +R.surveyor || 0, surveyorName: ((S.surveyors || [])[R.surveyor] || {}).name || '', note: R.note || '', elev: R.elev, dd: R.dd, dl: R.dl, nd: R.nd, st: {}, img: R.img || {}, pts: pts.map(p => Object.assign({ lat: p.lat, lng: p.lng }, p.u ? { u: p.u } : {})), utm: u.map(p => ({ e: +p.e.toFixed(4), n: +p.n.toFixed(4) })), area: +areaUTM(u).toFixed(2), nl: ns, ack: { by: me.uid, name: isOwner ? 'المالك' : (emp && emp.name) || '', at: new Date().toISOString() }, upd: F.serverTimestamp() };
  // تذكّر الحي ← القطاع
  const dmapNew = R.district && R.sector && (S.dmap || {})[R.district] !== R.sector;
  if (R.id) { await F.updateDoc(F.doc(db, 'surveys', R.id), data); if (dmapNew) await F.setDoc(F.doc(db, 'svSettings', 'main'), { dmap: { [R.district]: R.sector }, sectors: S.sectors }, { merge: true }); return R.id; }
  const ref = F.doc(F.collection(db, 'surveys'));
  await F.runTransaction(db, async tx => { const sref = F.doc(db, 'svSettings', 'main'), s = await tx.get(sref), n = s.exists() && s.data().next ? s.data().next : S.next; const now = new Date();
    tx.set(sref, Object.assign({ next: n + 1 }, dmapNew ? { dmap: { [R.district]: R.sector }, sectors: S.sectors } : {}), { merge: true });
    tx.set(ref, Object.assign(data, { no: n, hDate: hijri(now), gDate: greg(now), by: me.uid, byName: data.ack.name, at: F.serverTimestamp() })); });
  return ref.id;
}

/* ---------- الطباعة (A4 بالعرض) ---------- */
async function vPrint(id) {
  await loadS(); let r; try { const s = await F.getDoc(F.doc(db, 'surveys', id)); if (!s.exists()) return toast('مش موجود', 1); r = s.data(); } catch (e) { return toast(F.authMsg(e), 1); }
  root.innerHTML = `<div class="sv-pbar">${back('#list', 'كل التقارير')}<span id="pst">جارٍ تجهيز الخرائط…</span><button class="btn btn-ghost sm" onclick="location.hash='e/${id}'">تعديل</button><button class="btn btn-red" id="prt" disabled>🖨 طباعة / حفظ PDF</button><button class="btn btn-ok" id="waB" disabled>💬 إرسال PDF واتساب</button></div><div id="sheet"></div>`;
  const RI = r.img || {}, pic = k => (RI[k] || {}).data ? (RI[k].crop || RI[k].data) : mapImage(r.pts, imgOpts(k, RI[k]));
  const [sk, sat] = await Promise.all([S.opts.sketch ? pic('sk') : '', S.opts.sat ? pic('sat') : '']);
  const sv = (S.surveyors || [])[r.surveyor] || { name: r.surveyorName }, H = S.hdr, el = r.elev || [];
  const btab = (title, src, lenSrc) => `<table class="ps-t"><tr><th class="hd" style="width:16%">الاتجاه</th><th class="hd" colspan="4">${title}</th></tr>${Object.entries(DIRS).map(([k, l]) => `<tr><td>${l}</td><td class="dsc">${esc(src[k] ?? r.dd[k] ?? '')}</td><td class="bl">بطول</td><td class="ln">${f2(lenSrc[k] != null && lenSrc[k] !== '' ? num(lenSrc[k]) : NaN)}</td><td class="mt">متراً</td></tr>`).join('')}<tr><td>المساحة</td><td colspan="4" class="ar">${f2(title.includes('الصك') ? num(r.deedArea) : r.area)} m<sup>2</sup></td></tr></table>`;
  $('#sheet').innerHTML = `<div class="ps-page"><div class="ps-in">
   <div class="ps-r">
     <div class="ps-hd"><img src="${esc(S.logo || 'assets/img/mark.png')}" class="ps-logo" alt=""><div class="ps-co"><b>${esc(H.ar)}</b><span class="en">${esc(H.en)}</span><span>${esc(H.addr)}</span><span>${esc(H.street)}</span><span>الترخيص <b dir="ltr">${esc(H.lic)}</b> &nbsp; السجل التجاري <b dir="ltr">${esc(H.cr)}</b></span><span>البريد الالكتروني <b dir="ltr">${esc(H.email)}</b></span></div></div>
     <div class="ps-to"><b>سعادة رئيس ${esc(String(r.sector || '').replace(/^رئيس\s*/, ''))}</b><span>الحي / <b>${esc(r.district)}</b></span></div>
     <table class="ps-t ps-own"><tr><td class="lb">تقدم للمكتب</td><td colspan="3" class="v">${(r.owners || []).length > 1 ? r.owners.map(o => `${esc(o.name)}${o.share ? ` <small>(${esc(o.share)}%)</small>` : ''}`).join(' و ') : esc(r.owner)}</td><td class="lb">${(r.owners || []).length > 1 ? 'ملاك القطعة رقم' : (r.ownerKind === 'co' ? 'الشركة/المؤسسة مالكة القطعة رقم' : 'مالك القطعة رقم')}</td><td class="v">${esc(r.plot)}</td></tr><tr><td class="lb">مخطط رقم</td><td class="v">${esc(r.plan)}</td><td class="lb">بموجب الوثيقة رقم</td><td class="v" dir="ltr">${esc(r.deedNo)}</td><td class="lb">بتاريخ</td><td class="v" dir="ltr">${esc(r.deedDate)}</td></tr></table>
     <div class="ps-two">
       <div><h4>إحداثيات أركان العقار</h4><table class="ps-t ps-xy"><tr><th>P.NO</th><th>EASTING</th><th>NORTHING</th></tr>${(r.utm || []).map((p, i) => `<tr><td>${i + 1}</td><td class="red">${p.e.toFixed(4)}</td><td class="red">${p.n.toFixed(4)}</td></tr>`).join('')}${Array(Math.max(0, 5 - (r.utm || []).length)).fill(0).map((_, i) => `<tr><td>${(r.utm || []).length + i + 1}</td><td></td><td></td></tr>`).join('')}</table></div>
       ${S.opts.elev ? `<div><h4>مناسيب الأرض</h4><table class="ps-t ps-xy"><tr><th>P.NO</th><th>ELEVATION</th><th>P.NO</th><th>ELEVATION</th></tr>${[0, 1, 2, 3, 4].map(i => `<tr><td>${i + 1}</td><td>${esc(el[i] || '')}</td><td>${i + 6}</td><td>${esc(el[i + 5] || '')}</td></tr>`).join('')}</table></div>` : ''}
     </div>
     ${btab('الحدود والأطوال حسب الصك', r.dd || {}, r.dl || {})}
     ${S.opts.nature ? btab('الحدود والأطوال حسب الطبيعة', Object.fromEntries(Object.keys(DIRS).map(k => [k, (r.nd || {})[k] || (r.dd || {})[k] || ''])), r.nl || {}) : ''}
     <div class="ps-note"><b>ملاحظة :-</b> ${esc(r.note || S.note || '')}<i></i><i></i></div>
   </div>
   <div class="ps-l">
     ${sk ? `<h3>كروكي القطعة</h3><div class="ps-img"><img src="${sk}" alt=""></div>` : ''}
     ${sat ? `<h3>الموقع العام</h3><div class="ps-img"><img src="${sat}" alt=""></div>` : ''}
     <table class="ps-t ps-sig"><tr><th>المساح العام</th><th>التوقيع</th><th>رقم التواصل</th><th>مدير الشركة</th><th>التوقيع</th></tr><tr><td>${esc(sv.name || '')}</td><td>${sv.sig ? `<img src="${sv.sig}" alt="">` : ''}</td><td dir="ltr">${esc(sv.phone || '')}</td><td>${esc(S.mgr)}</td><td>${S.mgrSig ? `<img src="${S.mgrSig}" alt="">` : ''}</td></tr></table>
     <div class="ps-stamp"><span>الختـــم الرسمـــي</span>${S.stamp ? `<img src="${S.stamp}" alt="">` : ''}</div>
     <div class="ps-no"><span>الرقم: <b dir="ltr">${esc(noStr(r.no))}</b></span><span>وتاريخ <b dir="ltr">${esc(r.hDate || '')}</b></span><span>الموافق: <b dir="ltr">${esc(r.gDate || '')}</b></span></div>
   </div></div></div>`;
  document.title = `تقرير مساحي ${noStr(r.no)} — ${r.owner || ''}`;
  await Promise.all($$('#sheet img').map(i => i.decode ? i.decode().catch(() => { }) : 0));
  $('#pst').textContent = sk || sat ? 'جاهز ✓' : 'جاهز (الخرائط محتاجة إنترنت)'; fitSheet(); addEventListener('resize', fitSheet);
  const pg = () => $('#sheet .ps-page'), fname = () => `تقرير-مساحي-${String(r.no || '').padStart(S.pad || 7, '0')}${r.owner ? '-' + String(r.owner).split(' ')[0] : ''}.pdf`;
  const busy = (b, t) => { b.disabled = !!t; if (t) { b.dataset.t = b.dataset.t || b.textContent; b.textContent = t; } else if (b.dataset.t) b.textContent = b.dataset.t; };
  const msg = url => `السلام عليكم ورحمة الله\n${GR.greet(r.owner || '')}\n\nمرفق *تقرير الرفع المساحي*\nرقم التقرير: *${noStr(r.no)}*\nالقطعة: *${r.plot || ''}* — مخطط *${r.plan || ''}*\nالحي: *${r.district || ''}*${url ? `\n\n${url}` : ''}\n\n*${S.hdr.ar}*`;
  const b = $('#prt'); b.disabled = false;
  // الكمبيوتر: طباعة عادية · الموبايل والتطبيق: ملف PDF جاهز بمقاس A4 (نفس الشكل بالظبط)
  b.onclick = async () => { if (!PS.isTouch()) return window.print(); busy(b, '⏳ بيتعمل PDF…'); try { PS.openPdf(await getPdf(), fname()); } catch (e) { toast(e.message || 'تعذّر عمل الـ PDF', 1); } busy(b); };
  const askPhone = async () => { let ph = r.phone || ''; if (ph) return ph; ph = prompt('رقم واتساب العميل (هيتحفظ في التقرير)', '05'); ph = F.toEn(ph || '').replace(/\D/g, ''); if (ph.length < 9) { if (ph) toast('الرقم ناقص', 1); return ''; } r.phone = ph; try { await F.updateDoc(F.doc(db, 'surveys', id), { phone: ph }); } catch (e) { } return ph; };
  // v17.2: «💬 واتساب» = ملف PDF نفسه — الموبايل: قايمة المشاركة ← واتساب ← العميل · الكمبيوتر: الملف بينزل + شات العميل بيتفتح
  let pdfP = null; const getPdf = () => pdfP || (pdfP = PS.makePdf(pg()).catch(e => { pdfP = null; throw e; }));
  if (PS.isTouch()) setTimeout(() => { getPdf().catch(() => { }); }, 1500); // بيتجهّز من بدري علشان المشاركة تفتح على طول
  const wa = $('#waB'); wa.disabled = false;
  const shareNow = async blob => { const f = new File([blob], fname(), { type: 'application/pdf' }); await navigator.share({ files: [f], text: msg(''), title: fname() }); };
  wa.onclick = async () => {
    const touch = PS.isTouch(), canFiles = !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'a.pdf', { type: 'application/pdf' })] }));
    if (touch && canFiles) { busy(wa, '⏳ بيتجهّز الملف…'); try { const blob = await getPdf(); busy(wa);
        try { await shareNow(blob); } catch (e) { if (e && e.name === 'AbortError') return; // المتصفح محتاج ضغطة تانية بعد التجهيز
          const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card" style="max-width:380px;text-align:center"><h3>📄 الملف جاهز</h3><p class="hint">${esc(fname())}</p><div class="xl-acts" style="justify-content:center"><button class="btn btn-ok" id="shGo">💬 إرسال على واتساب</button><button class="btn btn-ghost" data-x>إلغاء</button></div></div>`; document.body.appendChild(ov);
          ov.onclick = ev => { if (ev.target === ov || ev.target.closest('[data-x]')) ov.remove(); }; ov.querySelector('#shGo').onclick = async () => { try { await shareNow(blob); } catch (x) { if (!x || x.name !== 'AbortError') { PS.download(blob, fname()); toast('اتنزّل الملف — ابعته من واتساب', 1); } } ov.remove(); }; }
      } catch (e) { busy(wa); toast(e.message || 'تعذّر عمل الـ PDF', 1); } return; }
    // الكمبيوتر (أو موبايل مايدعمش مشاركة الملفات): الملف بينزل + شات العميل بيتفتح والرسالة جاهزة
    // v19.17: رقم العميل أو جروب / محادثة تانية
    const how = await new Promise(res => { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card" style="max-width:400px;text-align:center"><h3>💬 تبعت لمين؟</h3><div class="xl-acts" style="justify-content:center;flex-direction:column"><button class="btn btn-ok" data-h="p">📱 رقم العميل${r.phone ? ` <span dir="ltr">${esc(r.phone)}</span>` : ''}</button><button class="btn btn-ghost" data-h="g">👥 جروب / محادثة تانية</button><button class="btn btn-ghost sm" data-h="">إلغاء</button></div></div>`; document.body.appendChild(ov);
      ov.onclick = ev => { const x = ev.target.closest('[data-h]'); if (ev.target !== ov && !x) return; ov.remove(); res(x ? x.dataset.h : ''); }; });
    if (!how) return; const ph = how === 'p' ? await askPhone() : ''; if (how === 'p' && !ph) return; const w = window.open('', 'shamrani_wa'); busy(wa, '⏳ بيتجهّز الملف…');
    try { const blob = await getPdf(); PS.download(blob, fname()); { const u = ph ? `https://wa.me/${PS.waNo(ph)}?text=${encodeURIComponent(msg(''))}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg(''))}`; if (w) w.location.href = u; else location.href = u; }
      toast('اتنزّل الملف — اسحبه من التنزيلات جوه شات العميل وابعته', 1); } catch (e) { if (w) w.close(); toast(e.message || 'تعذّر عمل الـ PDF', 1); } busy(wa); };
  autoPrint();
}

// v17.1: الصفحة بتصغر على قد عرض الشاشة (الموبايل) وتفضل بنفس شكل الورقة
function fitSheet() { const sh = $('#sheet'), p = sh && sh.querySelector('.ps-page'); if (!p) return; p.style.transform = ''; let fw = sh.querySelector('.ps-fit'); if (!fw) { fw = document.createElement('div'); fw.className = 'ps-fit'; p.parentNode.insertBefore(fw, p); fw.appendChild(p); }
  const W = p.offsetWidth, H = p.offsetHeight, avail = sh.clientWidth - 12, k = Math.min(1, avail / W);
  p.style.transform = k < 1 ? `scale(${k})` : ''; fw.style.width = W * k + 'px'; fw.style.height = H * k + 'px'; }

/* ---------- كل التقارير ---------- */
async function vList() {
  await loadS(); frame(`${back('#', 'قسم المساحة')}<h1 class="sv-h">كل التقارير</h1><div class="sv-mapbar"><input id="fq" class="in" placeholder="بحث بالرقم أو المالك أو القطعة أو الحي"><a class="btn btn-red sm" href="#new">＋ تقرير جديد</a></div><div id="lst"><div class="ld-box"><div class="spinner"></div><b>جاري تحميل التقارير…</b></div></div>`);
  let L = []; try { L = (await F.getDocs(F.query(F.collection(db, 'surveys'), F.orderBy('no', 'desc'), F.limit(500)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { $('#lst').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const paint = () => { const q = nk($('#fq').value); const X = L.filter(r => !q || nk([r.no, r.owner, r.plot, r.plan, r.district, r.deedNo, r.surveyorName].join(' ')).includes(q));
    $('#lst').innerHTML = X.length ? `<div class="sv-tw"><table class="sv-t sv-lt"><tr><th>الرقم</th><th>المالك</th><th>القطعة / المخطط</th><th>الحي</th><th>المساحة</th><th>التاريخ</th><th>المساح</th><th></th></tr>${X.map(r => `<tr><td dir="ltr"><b>${esc(noStr(r.no))}</b></td><td>${esc(r.owner)}</td><td>${esc(r.plot)} / ${esc(r.plan)}</td><td>${esc(r.district)}</td><td dir="ltr">${f2(r.area)}</td><td dir="ltr">${esc(r.hDate || '')}<br><small>${esc(r.gDate || '')}</small></td><td>${esc(r.surveyorName || '')}</td><td class="ac"><a class="btn btn-ghost sm" href="#p/${r.id}">PDF</a><a class="btn btn-ghost sm" href="#e/${r.id}">تعديل</a></td></tr>`).join('')}</table></div>` : '<p class="empty">مفيش تقارير</p>'; };
  $('#fq').oninput = paint; paint();
}

/* ---------- غرفة التحكم ---------- */
const imgToData = (file, max = 520) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); }; im.onerror = rej; im.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); });
async function vCtl(keep) {
  if (!keep) await loadS(); const s = S;
  const inp = (k, l, v, ltr) => `<div class="fld"><label>${l}</label><input data-h="${k}" value="${esc(v)}" ${ltr ? 'dir="ltr"' : ''}></div>`;
  const imgBox = (k, l) => `<div class="sv-img"><b>${l}</b><div class="pv">${s[k] ? `<img src="${s[k]}" alt="">` : '<small>لسه ما اترفعش</small>'}</div><input type="file" accept="image/*" data-img="${k}" hidden><div style="display:flex;gap:6px"><button class="btn btn-ghost sm" data-up="${k}">رفع صورة</button>${s[k] ? `<button class="btn btn-ghost sm" data-rm="${k}" style="color:var(--red)">مسح</button>` : ''}</div><small class="hint">PNG بخلفية شفافة أفضل</small></div>`;
  frame(`${back('#', 'قسم المساحة')}<h1 class="sv-h">غرفة التحكم — المساحة</h1>
  <section class="card"><h3>الترقيم</h3><div class="sv-grid"><div class="fld"><label>البادئة</label><input id="pf" value="${esc(s.prefix)}" dir="ltr"></div><div class="fld"><label>الرقم الجاي</label><input id="nx" type="number" value="${esc(s.next)}" dir="ltr"></div><div class="fld"><label>عدد الخانات</label><input id="pd" type="number" value="${esc(s.pad)}" dir="ltr"></div><div class="fld"><label>شكل الرقم</label><input disabled value="${esc(noStr(s.next))}" dir="ltr"></div></div></section>
  <section class="card"><h3>رأس التقرير</h3><div class="sv-grid">${inp('ar', 'اسم الشركة', s.hdr.ar)}${inp('en', 'الاسم بالإنجليزي', s.hdr.en, 1)}${inp('addr', 'العنوان', s.hdr.addr)}${inp('street', 'الشارع', s.hdr.street)}${inp('lic', 'الترخيص', s.hdr.lic, 1)}${inp('cr', 'السجل التجاري', s.hdr.cr, 1)}${inp('email', 'البريد', s.hdr.email, 1)}<div class="fld"><label>اسم مدير الشركة</label><input id="mgr" value="${esc(s.mgr)}"></div></div></section>
  <section class="card"><h3>التوقيع والختم (ثابتين في كل تقرير)</h3><div class="sv-imgs">${imgBox('mgrSig', 'توقيع المدير')}${imgBox('stamp', 'الختم الرسمي')}</div></section>
  <section class="card"><h3>المساحين</h3><div id="svs"></div><button class="btn btn-ghost sm" id="addSv">＋ مساح جديد</button></section>
  <section class="card"><h3>القطاعات</h3><p class="hint">سطر لكل قطاع — بيظهر في «سعادة رئيس…».</p><textarea id="secs" rows="5" class="in">${esc((s.sectors || []).join('\n'))}</textarea></section>
  <section class="card"><h3>جدول الأحياء ← القطاع</h3><p class="hint">لما المهندس يختار قطاع لحي جديد بيتضاف هنا لوحده.</p><div id="dm"></div><button class="btn btn-ghost sm" id="addDm">＋ حي</button></section>
  <section class="card"><h3>طبقة الأمانة الرسمية على الخريطة (اختياري)</h3><p class="hint">مفيش API عام لبوابة الأمانة، فالربط بيكون باستيراد الملفات. لو عندكم رابط خدمة WMS أو ArcGIS رسمي حطه هنا ويظهر كطبقة فوق الخريطة.</p><div class="sv-grid"><div class="fld wide"><label>رابط الخدمة</label><input id="ovU" dir="ltr" value="${esc((s.ovl || {}).url || '')}" placeholder="https://…/MapServer أو …/wms"></div><div class="fld"><label>النوع</label><select id="ovT">${[['arcgis', 'ArcGIS MapServer (مكعبات)'], ['wms', 'WMS'], ['xyz', 'رابط مكعبات {z}/{x}/{y}']].map(([k, l]) => `<option value="${k}" ${(s.ovl || {}).type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div><div class="fld"><label>الطبقات (WMS)</label><input id="ovL" dir="ltr" value="${esc((s.ovl || {}).layers || '')}"></div><div class="fld"><label>اسم الطبقة</label><input id="ovN" value="${esc((s.ovl || {}).name || 'طبقة الأمانة')}"></div></div></section>
  ${aiBox(isOwner)}
  <section class="card"><h3>خيارات التقرير</h3><div style="display:grid;gap:10px">
    <label class="switch"><input type="checkbox" data-o="elev" ${s.opts.elev ? 'checked' : ''}><span></span> جدول مناسيب الأرض</label>
    <label class="switch"><input type="checkbox" data-o="nature" ${s.opts.nature ? 'checked' : ''}><span></span> جدول الحدود حسب الطبيعة</label>
    <label class="switch"><input type="checkbox" data-o="sketch" ${s.opts.sketch ? 'checked' : ''}><span></span> كروكي القطعة (خريطة الشوارع)</label>
    <label class="switch"><input type="checkbox" data-o="sat" ${s.opts.sat ? 'checked' : ''}><span></span> الموقع العام (قمر صناعي)</label>
    <div class="fld" style="max-width:260px"><label>فرق الأطوال المسموح قبل التحذير (م)</label><input id="tol" type="number" step="0.05" value="${esc(s.opts.tol)}" dir="ltr"></div>
    <div class="fld"><label>ملاحظة افتراضية</label><input id="nt" value="${esc(s.note || '')}"></div></div></section>
  <div class="sv-act sticky"><button class="btn btn-red" id="sv">حفظ الإعدادات</button></div>`);
  const paintSv = () => { $('#svs').innerHTML = (s.surveyors || []).map((v, i) => `<div class="sv-row"><input class="in" data-sn="${i}" value="${esc(v.name)}" placeholder="الاسم"><input class="in" data-sp="${i}" value="${esc(v.phone)}" placeholder="الجوال" dir="ltr"><span class="sig">${v.sig ? `<img src="${v.sig}" alt="">` : '<small>بدون توقيع</small>'}</span><input type="file" accept="image/*" data-ss="${i}" hidden><button class="btn btn-ghost sm" data-su="${i}">توقيع</button><button class="btn btn-ghost sm" data-sd="${i}" style="color:var(--red)">×</button></div>`).join('') || '<p class="empty">مفيش مساحين</p>';
    $$('[data-sn]').forEach(e => e.oninput = () => s.surveyors[+e.dataset.sn].name = e.value); $$('[data-sp]').forEach(e => e.oninput = () => s.surveyors[+e.dataset.sp].phone = e.value);
    $$('[data-su]').forEach(b => b.onclick = () => $(`[data-ss="${b.dataset.su}"]`).click()); $$('[data-ss]').forEach(e => e.onchange = async () => { if (!e.files[0]) return; s.surveyors[+e.dataset.ss].sig = await imgToData(e.files[0], 420); paintSv(); });
    $$('[data-sd]').forEach(b => b.onclick = () => { if (confirm('تمسح المساح ده؟')) { s.surveyors.splice(+b.dataset.sd, 1); paintSv(); } }); };
  const paintDm = () => { $('#dm').innerHTML = Object.entries(s.dmap || {}).map(([d, q]) => `<div class="sv-row"><input class="in" data-dk value="${esc(d)}" placeholder="الحي"><select class="in" data-dv>${[...new Set([...(s.sectors || []), q])].map(x => `<option ${x === q ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><button class="btn btn-ghost sm" data-dx style="color:var(--red)">×</button></div>`).join('') || '<p class="empty">الجدول فاضي</p>'; $$('[data-dx]').forEach(b => b.onclick = () => { b.parentElement.remove(); }); };
  const readDm = () => { const o = {}; $$('#dm .sv-row').forEach(r => { const k = $('[data-dk]', r).value.trim(); if (k) o[k] = $('[data-dv]', r).value; }); return o; };
  paintSv(); paintDm(); wireAiBox(toast);
  $('#addSv').onclick = () => { s.surveyors = s.surveyors || []; s.surveyors.push({ name: '', phone: '', sig: '' }); paintSv(); };
  $('#addDm').onclick = () => { s.dmap = readDm(); s.dmap[''] = (s.sectors || [])[0] || ''; paintDm(); };
  $$('[data-up]').forEach(b => b.onclick = () => $(`[data-img="${b.dataset.up}"]`).click());
  $$('[data-img]').forEach(e => e.onchange = async () => { if (!e.files[0]) return; s[e.dataset.img] = await imgToData(e.files[0], e.dataset.img === 'stamp' ? 520 : 420); const y = scrollY; collect(); vCtl2(); scrollTo(0, y); });
  $$('[data-rm]').forEach(b => b.onclick = () => { s[b.dataset.rm] = ''; collect(); const y = scrollY; vCtl2(); scrollTo(0, y); });
  function collect() { s.prefix = $('#pf').value.trim(); s.next = Math.max(1, parseInt(F.toEn($('#nx').value)) || s.next); s.pad = Math.min(10, Math.max(1, parseInt($('#pd').value) || 7)); $$('[data-h]').forEach(e => s.hdr[e.dataset.h] = e.value); s.mgr = $('#mgr').value; s.sectors = $('#secs').value.split('\n').map(x => x.trim()).filter(Boolean); s.dmap = readDm(); $$('[data-o]').forEach(e => s.opts[e.dataset.o] = e.checked); s.opts.tol = num($('#tol').value) || .5; s.note = $('#nt').value; s.ovl = { url: $('#ovU').value.trim(), type: $('#ovT').value, layers: $('#ovL').value.trim(), name: $('#ovN').value.trim() }; }
  const vCtl2 = () => vCtl(true);
  $('#sv').onclick = async () => { collect(); const b = $('#sv'); b.disabled = true; try { const o = JSON.parse(JSON.stringify(s)); delete o.dmap; await F.setDoc(F.doc(db, 'svSettings', 'main'), o, { merge: true }); await F.updateDoc(F.doc(db, 'svSettings', 'main'), { dmap: s.dmap }); toast('اتحفظ ✓'); } catch (e) { toast(F.authMsg(e), 1); } b.disabled = false; };
}

/* ---------- router ---------- */
function route() {
  if (!me) return; const h = location.hash.slice(1);
  if (h === 'new') return vEdit(null);
  if (h.startsWith('e/')) return vEdit(h.slice(2));
  if (h.startsWith('p/')) return vPrint(h.slice(2).split('?')[0]);
  if (h === 'list') return vList();
  if (h === 'ctl') return vCtl();
  if (h === 'pay' || h.startsWith('pay/')) return (async () => { if (!S) await loadS(); PAY.route(h, { F, db, me, emp, isOwner, viewAs: !!VA.active(), toast, frame, back, S }); })();
  vHome();
}
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
F.onAuthStateChanged(auth, async u => {
  if (!u) { location.replace('portal.html'); return; }
  me = u; isOwner = await F.ownerOf(u.uid); const VAx = await VA.resolve(u, isOwner); if (VAx) { me = VAx.me; emp = VAx.emp; isOwner = false; VA.banner(); } initAI();
  if (!isOwner && !VAx) { try { const s = await F.getDoc(F.doc(db, 'employees', u.uid)); emp = s.exists() ? s.data() : null; } catch (e) { emp = null; } }
  if (!can('survey')) { frame(`${back('portal.html', 'البوابة')}<div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p style="color:var(--mut);margin-top:8px">قسم المساحة محتاج صلاحية «قسم المساحة» من المالك.</p></div>`); return; }
  route(); if (isOwner || can('acct')) F.getDoc(F.doc(db, 'svSettings', 'main')).then(d => d.exists() && shareSig(d.data())).catch(() => { }); // v20.84: الختم والتوقيع للمحاسبة
  import('./sv-note.js?v=20.89').then(N => N.mountNote({ F, db, me, myName: () => isOwner ? 'المالك' : (emp && emp.name) || '', toast })).catch(e => console.error(e)); // v19.88: نوتة المساحة
});
