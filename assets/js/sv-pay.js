// v19.47: قسم المساحة — «💰 دفعات العملاء» (كان «شيت الدفعات»)
// كل مهندس ليه شيت عملاء · نوعين سداد: 💵 دفع حر (دفع كذا وباقي كذا — كل دفعة بتتسجل) أو 📅 دفعات مجدولة بتواريخ استحقاق (المتأخرة بالأحمر)
// مطالبة رسالة (واتساب / SMS / نسخ) أو خطاب PDF رسمي (لوجو · QR · توقيعات · ختم) ممكن تجمع كذا مشروع لنفس العميل
// سند قبض بالختم · كشف حساب · مصروفات بصور الإيصالات · ⚙ الهوية الرسمية (بيانات الشركة والبنك والموقّعين والنصوص) · كل نص يتعدّل قبل الطباعة
// إكسل (تنزيل / تحميل بالباسورد) · الحذف بباسورد الموظف · مدير القسم يحدد مين يضيف معاه
import * as PS from './pdfshare.js?v=20.83';
import * as ACC from './acc-send.js?v=20.83';
import * as SM from './selmode.js?v=20.83';
import * as GR from './greet.js?v=20.83';
import { pasteZone } from './paste.js?v=20.83';
import { xlsx } from './xlsx-lite.js?v=20.83';
import { readBook } from './sup-xl.js?v=20.83';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nrm = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
export const num = v => { const x = parseFloat(String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; };
export const money = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('en-US');
// v19.75: ضريبة القيمة المضافة ١٥٪ — شامل (المبلغ فيه الضريبة) · غير شامل (الضريبة فوق المبلغ) · بدون ضريبة
export const VAT_R = .15;
const r2 = v => Math.round((+v || 0) * 100) / 100;
export const money2 = v => (+v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function vatCalc(a, mode) { a = r2(a); if (mode === 'inc') { const b = r2(a / (1 + VAT_R)); return { mode, base: b, vat: r2(a - b), total: a }; }
  if (mode === 'ex') { const v = r2(a * VAT_R); return { mode, base: a, vat: v, total: r2(a + v) }; } return { mode: 'none', base: a, vat: 0, total: a }; }
const VAT_L = { none: 'بدون ضريبة', inc: 'شامل الضريبة', ex: 'غير شامل الضريبة (+15%)' };
const dKey = t => new Date((+t || Date.now()) + 3 * 36e5).toISOString().slice(0, 10);
const dAr = t => { const [y, m, d] = dKey(t).split('-'); return `${d}/${m}/${y}`; };
const kAr = k => { if (!/^\d{4}-\d\d-\d\d$/.test(k || '')) return '—'; const [y, m, d] = k.split('-'); return `${d}/${m}/${y}`; };
const kTs = k => /^\d{4}-\d\d-\d\d$/.test(k || '') ? Date.parse(k + 'T12:00:00+03:00') : Date.now();
const addM = (k, n) => { const d = new Date(kTs(k)); d.setUTCMonth(d.getUTCMonth() + n); return dKey(d.getTime()); };
const dDiff = (a, b) => Math.round((kTs(b) - kTs(a)) / 864e5);
const hijri = t => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(+t || Date.now())).replace(/\s*هـ$/, '') + 'هـ'; } catch (e) { return ''; } };
const MGR_DEPT = 'المساحة';
export const TX_TYPES = ['رفع مساحي', 'تحديد أركان', 'تجزئة', 'دمج', 'فرز', 'تحديث صك', 'تعديل حدود وأطوال', 'مطابقة صك', 'شهادة إطلاق', 'قرار مساحي', 'تخطيط', 'أخرى'];
const TX_IC = { 'رفع مساحي': '🏗', 'تحديد أركان': '📐', 'تجزئة': '🧩', 'دمج': '🔗', 'فرز': '✂️', 'تحديث صك': '📜', 'مطابقة صك': '🔍', 'شهادة إطلاق': '📄', 'تخطيط': '🗺', 'قرار مساحي': '📋' };
const METHODS = ['تحويل بنكي', 'كاش', 'شبكة (مدى)', 'شيك', 'أخرى'];
const EXP_TYPES = [['مواصلات', '🚗'], ['رسوم حكومية', '🏛'], ['طباعة وتصوير', '🖨'], ['أجور مساح / عمالة', '👷'], ['معدات وأدوات', '🧰'], ['أخرى', '📦']];
const OFFICE = { cr: '1010786222', mob: '0570086833' };
const ORD = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة'];
const ordName = i => 'الدفعة ' + (ORD[i] || (i + 1));

/* ================= الحسابات ================= */
const isSched = c => c.mode === 'sched';
export const paidOf = c => (c.pays || []).filter(p => p.st === 'paid').reduce((s, p) => s + num(p.amt), 0);
export const restOf = c => Math.max(0, num(c.total) - paidOf(c));
export const expOf = c => (c.exps || []).reduce((s, x) => s + num(x.amt), 0);
// الدفعات المجدولة: المدفوع بيتوزع على الدفعات بالترتيب (الأولى فالتانية…) ⇒ الدفع الجزئي والزيادة بيتحسبوا لوحدهم
export function instState(c) { let pool = paidOf(c); const T = dKey();
  return (c.inst || []).map((x, i) => { const a = num(x.amt), p = Math.min(a, Math.max(0, pool)); pool -= p; const left = Math.max(0, a - p);
    const st = left <= 0.009 ? 'paid' : x.due && x.due < T ? 'late' : x.due && dDiff(T, x.due) <= 7 ? 'due' : p > 0 ? 'part' : 'up';
    return { ...x, i, t: x.t || ordName(i), paid: p, left, st, late: x.due && x.due < T && left > 0 ? dDiff(x.due, T) : 0 }; }); }
export const reqOf = c => (c.pays || []).filter(p => p.st === 'req').reduce((s, p) => s + num(p.amt), 0) + (isSched(c) ? instState(c).filter(x => x.sent && x.st !== 'paid').reduce((s, x) => s + x.left, 0) : 0);
export function stOf(c) { const t = num(c.total);
  if (t > 0 && restOf(c) <= 0) return 'done';
  if (isSched(c) ? instState(c).some(x => x.st === 'late') : (c.due && c.due < dKey() && restOf(c) > 0)) return 'late';
  return 'run'; }
const ST_TAG = { done: ['t-ok', 'مكتملة'], late: ['t-r', 'متأخرة'], run: ['t-b', 'جارية'] };
export function sums(L) { const o = { n: L.length, total: 0, paid: 0, rest: 0, req: 0, exp: 0, late: 0 }; L.forEach(c => { o.total += num(c.total); o.paid += paidOf(c); o.rest += restOf(c); o.req += reqOf(c); o.exp += expOf(c); if (stOf(c) === 'late') o.late++; }); o.net = o.paid - o.exp; o.pct = o.total ? Math.round(o.paid / o.total * 100) : 0; return o; }
// v19.67: صياغة سليمة — «أعمال الرفع المساحي (معاملة رقم 4471 – حي العوالي)» بدل «رفع مساحي — معاملة رقم 4471 — حي العوالي»
const WORK = { 'رفع مساحي': 'أعمال الرفع المساحي', 'تحديد أركان': 'أعمال تحديد الأركان', 'تجزئة': 'أعمال التجزئة', 'دمج': 'أعمال الدمج', 'فرز': 'أعمال الفرز', 'تحديث صك': 'أعمال تحديث الصك', 'تعديل حدود وأطوال': 'أعمال تعديل الحدود والأطوال', 'مطابقة صك': 'أعمال مطابقة الصك', 'شهادة إطلاق': 'إصدار شهادة الإطلاق', 'قرار مساحي': 'إصدار القرار المساحي', 'تخطيط': 'أعمال التخطيط' };
const workOf = t => { t = String(t || '').trim(); if (!t || t === 'أخرى') return 'الأعمال المساحية'; return WORK[t] || (/^(أعمال|اعمال|ال|إصدار)/.test(t) ? t : 'أعمال ' + t); };
const projLabel = c => { const x = [c.txNo && 'معاملة رقم ' + c.txNo, c.district && 'حي ' + c.district].filter(Boolean).join(' – '); return workOf(c.txType) + (x ? ` (${x})` : ''); };

// تفقيط (المبلغ بالحروف)
const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const HUN = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
const u999 = n => { const h = Math.floor(n / 100), r = n % 100, P = []; if (h) P.push(HUN[h]); if (r) P.push(r < 20 ? ONES[r] : (r % 10 ? ONES[r % 10] + ' و' : '') + TENS[Math.floor(r / 10)]); return P.join(' و'); };
const scale = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? u999(n) + ' ' + few : u999(n) + ' ' + many;
export function tafqit(v) { let n = Math.floor(+v || 0); const hl = Math.round(((+v || 0) - n) * 100); if (!n && !hl) return 'صفر ريال'; const P = [];
  const m = Math.floor(n / 1e6); n %= 1e6; const t = Math.floor(n / 1000); n %= 1000;
  if (m) P.push(scale(m, 'مليون', 'مليونان', 'ملايين', 'مليون')); if (t) P.push(scale(t, 'ألف', 'ألفان', 'آلاف', 'ألف')); if (n) P.push(u999(n));
  return 'فقط ' + (P.length ? P.join(' و') + ' ريال سعودي' : '') + (hl ? (P.length ? ' و' : '') + u999(hl) + ' هللة' : '') + ' لا غير'; } // v19.75: بالهللات لو فيه كسور

/* ================= نوافذ + تأكيد بباسورد الحساب ================= */
function modal(html, cls = '') { const ov = document.createElement('div'); ov.className = 'xl-ov pp-ov'; ov.innerHTML = `<div class="xl-box card bk-box ${cls}">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); return { ov, close, $: s => ov.querySelector(s), $$: s => [...ov.querySelectorAll(s)] }; }
const dismiss = M => M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) M.close(); });
export function pwGuard(ctx, what, go = '🗑 حذف') {
  const { F } = ctx, u = F.auth && F.auth.currentUser; if (!u) return Promise.resolve(false);
  const pwd = (u.providerData || []).some(p => p.providerId === 'password'), goog = (u.providerData || []).some(p => p.providerId === 'google.com');
  // v19.69: كل واحد بيأكد بباسورد الحساب اللي داخل بيه هو (مش باسورد المالك) — والنافذة بتقول الحساب ده مين
  const who = acctOf(ctx, u);
  return new Promise(res => { const M = modal(`<h3>🔒 تأكيد بالباسورد</h3><p class="hint">${esc(what)}</p><p class="pg-who">👤 داخل بحساب: <b>${esc(who)}</b><br><small>اكتب باسورد الحساب ده نفسه — مش باسورد حد تاني.</small></p>${pwd ? `<div class="fld"><label>باسورد حسابك (${esc(who)})</label><input class="in" type="password" id="pgP" autocomplete="current-password" dir="ltr"></div>` : ''}<p class="err" id="pgE"></p>
    <div class="xl-acts">${pwd ? `<button class="btn btn-red" id="pgGo">${go}</button>` : ''}${goog ? '<button class="btn btn-ghost" id="pgG">تأكيد بحساب Google</button>' : ''}<button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    let done = false; const fin = v => { if (done) return; done = true; M.close(); res(v); }; M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) fin(false); });
    const bad = e => { const c = String(e && e.code || ''); M.$('#pgE').textContent = /wrong-password|invalid-credential|invalid-login/.test(c) ? `الباسورد غلط — اكتب باسورد حساب «${who}» اللي داخل بيه دلوقتي`
      : /too-many-requests/.test(c) ? 'الباسورد اتكتب غلط كذا مرة ورا بعض، فالتأكيد اتقفل مؤقتاً للأمان. استنى شوية دقايق وجرّب تاني بباسورد الحساب اللي داخل بيه.' : (F.authMsg ? F.authMsg(e) : String(e)); };
    const b = M.$('#pgGo'); if (b) { const P = M.$('#pgP'); setTimeout(() => P.focus(), 50); P.onkeydown = e => { if (e.key === 'Enter') b.click(); };
      b.onclick = async () => { if (!P.value) return P.focus(); b.disabled = true; try { await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, P.value)); fin(true); } catch (e) { bad(e); b.disabled = false; } }; }
    const g = M.$('#pgG'); if (g) g.onclick = async () => { try { await F.reauthenticateWithPopup(u, new F.GoogleAuthProvider()); fin(true); } catch (e) { bad(e); } };
  });
}

// اسم الحساب اللي داخل: المالك / اسم الموظف + اسم المستخدم (من غير الدومين الداخلي)
function acctOf(ctx, u) { const dom = '@' + (ctx.F.EMAIL_DOMAIN || ''), em = String(u.email || '');
  const user = em.endsWith(dom) ? (em.startsWith('u.') ? '' : em.slice(0, -dom.length)) : em;
  const name = ctx.viewAs ? 'المالك' : ctx.isOwner ? 'المالك' : (ctx.emp && ctx.emp.name) || u.displayName || '';
  return [name, user].filter(Boolean).join(' · ') || 'حسابك'; }

/* ================= سجل الحذف (v19.69) ================= */
// كل حذف في دفعات العملاء بيتسجل في «📜 سجل النشاط»: مين حذف إيه وإمتى — المالك بس اللي بيشوفه، ومحدش يقدر يعدّله أو يمسحه
const LOG_URL = 'survey.html#pay';
async function logDel(txt, sub, url) { const { F, db } = C, u = F.auth && F.auth.currentUser; if (!u || C.viewAs) return;
  try { await F.addDoc(F.collection(db, 'actlog'), { by: u.uid, byName: String(C.isOwner ? 'المالك' : myName() || u.email || '').slice(0, 80), act: 'del',
    txt: String(txt).slice(0, 200), sub: String(sub || '').slice(0, 200), url: String(url || LOG_URL).slice(0, 200), at: F.serverTimestamp() }); } catch (e) { } }
const cSub = c => [c.name && 'العميل: ' + c.name, c.txNo && 'معاملة ' + c.txNo, c.sheet && SHEETS[c.sheet] && 'شيت ' + SHEETS[c.sheet].name].filter(Boolean).join(' · ');
async function vDelLog() { const { F, db } = C; const M = modal('<h3>🗂 سجل الحذف — دفعات العملاء</h3><p class="hint">مين حذف إيه وإمتى في قسم المساحة. إنت بس اللي بتشوفه، ومحدش يقدر يعدّله أو يمسحه.</p><div class="pg-log"><p class="empty">جارٍ التحميل…</p></div><div class="xl-acts"><a class="btn btn-ghost" href="admin.html">📜 سجل النشاط كامل</a><button class="btn btn-ghost" data-close>إغلاق</button></div>', 'pg-logbox'); dismiss(M);
  const box = M.$('.pg-log'), ms = x => (x && x.toMillis ? x.toMillis() : +x || Date.now());
  try { const s = await F.getDocs(F.query(F.collection(db, 'actlog'), F.orderBy('at', 'desc'), F.limit(1500)));
    const L = s.docs.map(d => d.data()).filter(x => x.act === 'del' && String(x.url || '').startsWith(LOG_URL));
    box.innerHTML = L.length ? L.map(x => { const t = ms(x.at); return `<div class="pg-li"><b>${esc(x.byName || '')}</b><span>🗑 ${esc(x.txt || '')}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}<time>${dAr(t)} · ${esc(new Date(t).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }))}</time></div>`; }).join('') : '<p class="empty">مفيش حذف اتسجل لسه.</p>';
  } catch (e) { box.innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; } }

/* ================= الصور ================= */
// PNG بيحافظ على الشفافية (الختم والتوقيع واللوجو)
function imgData(file, max) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('الصورة مش مقروءة'));
  im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    let d = cv.toDataURL('image/png'); if (d.length > 300000) d = cv.toDataURL('image/webp', .9); res(d); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }
// صورة إيصال (تحويل / فاتورة مصروف) ⇒ JPEG أقل من 700KB
function photoData(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('الصورة مش مقروءة'));
  im.onload = () => { let mx = 1600, d = ''; for (let i = 0; i < 6; i++) { const k = Math.min(1, mx / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); d = cv.toDataURL('image/jpeg', .74); if (d.length < 700000) break; mx = Math.round(mx * .78); } res(d); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }
async function putMedia(sheet, cid, img, kind) { const { F, db } = C; const ref = F.doc(F.collection(db, 'svpmedia')); await F.setDoc(ref, { sheet, cid, img, kind, by: C.me.uid, at: Date.now() }); return ref.id; }
async function showMedia(id) { const M = modal('<p class="empty">جارٍ تحميل الصورة…</p>', 'pp-img'); dismiss(M);
  try { const d = await C.F.getDoc(C.F.doc(C.db, 'svpmedia', id)); if (!d.exists()) throw new Error('الصورة اتمسحت'); const img = d.data().img;
    M.ov.querySelector('.xl-box').innerHTML = `<img src="${img}" alt="الإيصال"><div class="xl-acts"><button class="btn btn-ghost" id="miD">⬇ تنزيل</button><button class="btn btn-ghost" data-close>إغلاق</button></div>`;
    M.$('#miD').onclick = async () => PS.download(await (await fetch(img)).blob(), 'إيصال.jpg'); } catch (e) { M.ov.querySelector('.xl-box').innerHTML = `<p class="empty">${esc(e.message || C.F.authMsg(e))}</p><button class="btn btn-ghost" data-close>إغلاق</button>`; } }
const dropMedia = id => { if (id) C.F.deleteDoc(C.F.doc(C.db, 'svpmedia', id)).catch(() => { }); };

/* ================= الحالة والإعدادات ================= */
let C = null; // ctx
const isMgr = () => C.isOwner || (C.emp && C.emp.mgr === MGR_DEPT);
const myName = () => C.isOwner ? 'المالك' : (C.emp && C.emp.name) || '';
let SHEETS = {}; // uid → sheet doc
const DOC_T = {
  req: { t1: 'مطالبة مالية', t2: 'PAYMENT CLAIM', to: 'المكرم / {العميل}   المحترم', hi: 'السلام عليكم ورحمة الله وبركاته، تحية طيبة وبعد،',
    intro: 'إشارةً إلى الاتفاق القائم بيننا بخصوص {المشروع}، وبناءً على جدول الدفعات المتفق عليه، نأمل منكم التكرم بسداد المبلغ المستحق والموضح أدناه:',
    outro: 'وعند إتمام السداد، نأمل التكرم بموافاتنا بإيصال التحويل؛ ليتسنى لنا توثيق الدفعة وإصدار سند القبض الخاص بكم.\nشاكرين لكم حسن تعاونكم، وتفضلوا بقبول فائق الاحترام والتقدير،،' },
  rc: { t1: 'سند قبض', t2: 'PAYMENT RECEIPT', to: '', hi: '',
    intro: 'استلمنا من المكرم / {العميل} مبلغاً وقدره {المبلغ} ريال سعودي ({بالحروف}) وذلك عن {المشروع}.', outro: 'وهذا سند منا بذلك، وشاكرين لكم حسن تعاونكم.' },
  st: { t1: 'كشف حساب عميل', t2: 'STATEMENT OF ACCOUNT', to: 'المكرم / {العميل}   المحترم', hi: 'السلام عليكم ورحمة الله وبركاته،',
    intro: 'نرفق لكم كشف حسابكم عن {المشروع} حتى تاريخه:', outro: 'نأمل مراجعة الكشف وإفادتنا بأي ملاحظات.\nوتفضلوا بقبول فائق الاحترام والتقدير،،' } };
const MSG_T = {
  req: 'السلام عليكم ورحمة الله\n{التحية}\nنفيدكم بأن المبلغ المستحق حالياً *{المبلغ} ر.س*{الضريبة}\nعن: *{المشروع}*\nالإجمالي المتفق عليه: *{الإجمالي} ر.س* — المدفوع: *{المدفوع} ر.س*{البنك}\n\nوعند إتمام السداد، نأمل التكرم بإرسال إيصال التحويل هنا؛ ليتم توثيق الدفعة وإرسال سند القبض لكم مباشرة.\nشاكرين لكم حسن تعاونكم 🌷\n*{الشركة}*',
  rc: 'السلام عليكم ورحمة الله\n{التحية}\nنشكركم على السداد ✓\nمرفق سند قبض بمبلغ *{المبلغ} ر.س*\nرقم السند: *{رقم}*\nعن: *{المشروع}*\n{الباقي}\n\n*{الشركة}*',
  st: 'السلام عليكم ورحمة الله\n{التحية}\nمرفق كشف حسابكم عن *{المشروع}*:\nالإجمالي: *{الإجمالي} ر.س*\nالمدفوع: *{المدفوع} ر.س*\nالباقي: *{الباقي_رقم} ر.س*\n\n*{الشركة}*' };
const DEF_SGN = { req: ['eng', 'mgr'], rc: ['eng', 'mgr'], st: ['mgr'] };
// v19.54: قوايم «نوع المعاملة» و«تابع مين» — اللي يتضاف بيتحفظ للقسم كله (مهندس أو حد من بره)
async function loadLists() { if (C.LS) return C.LS; let d = {}; try { const s = await C.F.getDoc(C.F.doc(C.db, 'svSettings', 'lists')); if (s.exists()) d = s.data(); } catch (e) { } C.LS = { tx: d.tx || [], fol: d.fol || [] }; return C.LS; }
async function addList(k, v) { const L = await loadLists(); if (L[k].includes(v)) return true; try { await C.F.setDoc(C.F.doc(C.db, 'svSettings', 'lists'), { [k]: C.F.arrayUnion(v) }, { merge: true }); L[k].push(v); return true; } catch (e) { C.toast(C.F.authMsg(e), 1); return false; } }
async function loadP() { if (C.P) return C.P; let d = {}; try { const s = await C.F.getDoc(C.F.doc(C.db, 'svSettings', 'pay')); if (s.exists()) d = s.data(); } catch (e) { } C.P = d; return d; }
// بيانات الشركة (اللي في «⚙ الهوية الرسمية» وإلا رأس تقارير المساحة)
// v19.66: حساب الشركة في مصرف الإنماء (من بطاقة الحساب) — بيظهر في المطالبة: رقم الحساب + الآيبان + الباركود
// لو اتغيّر من الإعدادات بعد كده، اللي في الإعدادات هو اللي بيظهر
const BANK0 = { name: 'مصرف الإنماء', ben: 'شركة سعد مفرح الشمراني للاستشارات الهندسية', acc: '68203950411000', iban: 'SA8905000068203950411000' }, BANK_AT = Date.UTC(2026, 11, 22, 14);
const bankOf = P => { const b = P.bank || {}; return b.iban && (+P.at || 0) > BANK_AT ? { bank: b, qr: P.qr || (ibanN(b.iban) === BANK0.iban ? 'assets/img/bank-qr.png' : '') } : { bank: BANK0, qr: 'assets/img/bank-qr.png' }; };
function ID() { const S = C.S || {}, H = S.hdr || {}, P = C.P || {}, o = P.co || {};
  return { ar: o.ar || H.ar || 'شركة سعد مفرح الشمراني للاستشارات الهندسية', en: o.en || H.en || 'Saad Al-Shamrani Engineering Consultants', cr: o.cr || H.cr || OFFICE.cr, lic: o.lic || H.lic || '', tax: o.tax || H.tax || '314897754700003', // v20.83: الرقم الضريبي للشمراني
    addr: o.addr || H.addr || 'حي العارض - الرياض', phone: o.phone || OFFICE.mob, email: o.email || H.email || '', logo: P.logo || S.logo || 'assets/img/mark.png', stamp: S.stamp || '', qr: bankOf(P).qr, bank: bankOf(P).bank }; }
function signers() { const S = C.S || {}, P = C.P || {}; const sv = (S.surveyors || [])[0] || {};
  const L = P.signers && P.signers.length ? P.signers : [{ id: 'eng', title: 'المهندس المسؤول', name: '' }, { id: 'mgr', title: 'المدير العام', stamp: true }, { id: 'sv', title: 'المساح العام', name: sv.name || '', sig: sv.sig || '' }];
  return L.map(x => x.id === 'mgr' ? { ...x, name: S.mgr || x.name || 'م/ سعد مفرح الشمراني', sig: S.mgrSig || '' } : { ...x }); }
const OLD_T = { 'نرجو التكرم بالسداد {الميعاد}، وإرسال إشعار التحويل بعد السداد.\nوتفضلوا بقبول فائق الاحترام والتقدير،،': 1, 'إشارةً إلى الاتفاق المبرم معكم بخصوص {المشروع}، وبناءً على جدول الدفعات المتفق عليه، نأمل منكم التكرم بسداد المبلغ المستحق والموضح أدناه:': 1, 'إشارةً إلى الاتفاق المبرم معكم بخصوص {المشروع}، وبناءً على الدفعات المتفق عليها، نأمل منكم التكرم بسداد المبلغ المستحق الموضح أدناه:': 1 };
const docT = kind => { const T = Object.assign({}, DOC_T[kind], ((C.P || {}).tpl || {})[kind] || {}); Object.keys(T).forEach(k => { if (OLD_T[T[k]]) T[k] = DOC_T[kind][k]; }); return T; }; // النص القديم المتحفظ ⇒ الصياغة الجديدة
const OLD_M = { 'السلام عليكم ورحمة الله\n{التحية}\nنفيدكم بأن المبلغ المستحق حالياً *{المبلغ} ر.س*\nعن: *{المشروع}*\nالإجمالي المتفق عليه: *{الإجمالي} ر.س* — المدفوع: *{المدفوع} ر.س*{البنك}\n\nوعند إتمام السداد، نأمل التكرم بإرسال إيصال التحويل هنا؛ ليتم توثيق الدفعة وإرسال سند القبض لكم مباشرة.\nشاكرين لكم حسن تعاونكم 🌷\n*{الشركة}*': 1, 'السلام عليكم ورحمة الله\n{التحية}\nنفيدكم بأن المبلغ المستحق حالياً *{المبلغ} ر.س*\nعن: *{المشروع}*\nالإجمالي المتفق عليه: *{الإجمالي} ر.س* — المدفوع: *{المدفوع} ر.س*\n\nنرجو التكرم بالسداد {الميعاد}{البنك}\n\nبعد السداد نرسل لكم سند القبض مباشرة.\n*{الشركة}*': 1 };
const msgT = kind => { const m = ((C.P || {}).msg || {})[kind]; return m && !OLD_M[m] ? m : MSG_T[kind]; }; // الرسالة القديمة المتحفظة ⇒ الصياغة الجديدة
const sgnOf = kind => (((C.P || {}).sgn || {})[kind]) || DEF_SGN[kind];
const dueTxt = () => (C.P || {}).dueTxt || 'خلال سبعة أيام من تاريخه';
const fill = (s, V) => String(s || '').replace(/\{([^{}]+)\}/g, (m, k) => V[k] !== undefined ? V[k] : m);
const ibanN = v => String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, '').toUpperCase();
const ibanOk = v => /^SA\d{22}$/.test(ibanN(v));
const ibanF = v => ibanN(v).replace(/(.{4})/g, '$1 ').trim();

async function loadSheets() { const { F, db } = C; SHEETS = {};
  try { const s = await F.getDocs(F.collection(db, 'svpsheets')); s.docs.forEach(d => SHEETS[d.id] = { id: d.id, ...d.data() }); } catch (e) { }
  const u = C.me.uid; if (!SHEETS[u] && !C.isOwner && !C.viewAs) { const d = { uid: u, name: myName(), members: [], names: { [u]: myName() }, at: Date.now() }; try { await F.setDoc(F.doc(db, 'svpsheets', u), d); SHEETS[u] = { id: u, ...d }; } catch (e) { } }
  else if (SHEETS[u] && SHEETS[u].name !== myName() && myName() && !C.isOwner) { try { await F.updateDoc(F.doc(db, 'svpsheets', u), { name: myName(), ['names.' + u]: myName() }); SHEETS[u].name = myName(); } catch (e) { } } }
const canSheet = s => isMgr() || s === C.me.uid || ((SHEETS[s] || {}).members || []).includes(C.me.uid);
const sheetName = s => (SHEETS[s] || {}).name || 'شيت';
async function loadClients(s) { const { F, db } = C; const q = s ? F.query(F.collection(db, 'svpay'), F.where('sheet', '==', s)) : F.collection(db, 'svpay');
  const r = await F.getDocs(q); return r.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.at || 0) - (a.at || 0)); }
async function nextNo(key, pre) { const { F, db } = C, y = new Date().getFullYear();
  const n = await F.runTransaction(db, async tx => { const ref = F.doc(db, 'svpmeta', 'counters'); const d = await tx.get(ref); const v = ((d.exists() && d.data()[key + y]) || 0) + 1; tx.set(ref, { [key + y]: v }, { merge: true }); return v; });
  return pre(y, String(n).padStart(4, '0')); }

export async function route(h, ctx) {
  C = Object.assign(C && C.P && ctx.S === C.S ? { P: C.P } : {}, ctx); const p = h.split('/'); // pay · pay/set · pay/<s> · pay/<s>/c/<id>
  await Promise.all([loadSheets(), loadP()]);
  if (p.length === 1) return vSheets();
  if (p[1] === 'set') return vSettings();
  const s = p[1]; if (!canSheet(s)) { C.frame(`${C.back('#pay', 'دفعات العملاء')}<div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p class="hint">الشيت ده مش بتاعك — مدير القسم هو اللي يضيفك فيه.</p></div>`); return; }
  if (p[2] === 'c') return vClient(s, p[3]);
  return vSheet(s);
}

/* ================= الشيتات (مدير القسم) ================= */
// v19.54: لوحة أرقام بموشن — العدّاد بيعدّ لحد الرقم، والحلقة بتتملي بنسبة التحصيل
const mon0 = () => { const d = new Date(Date.now() + 3 * 36e5); return Date.parse(`${d.toISOString().slice(0, 7)}-01T00:00:00+03:00`); };
const kpis = (S, V) => { const m0 = mon0(), mo = V.reduce((a, c) => a + (c.pays || []).filter(p => p.st === 'paid' && (p.paidAt || p.at || 0) >= m0).reduce((x, p) => x + num(p.amt), 0), 0);
  const owe = V.filter(c => restOf(c) > 0).length, LT = V.filter(c => stOf(c) === 'late'), ltA = LT.reduce((a, c) => a + restOf(c), 0), done = V.filter(c => stOf(c) === 'done').length;
  const k = (i, cl, ic, l, v, sub, bar) => `<div class="py-k ${cl}" style="--i:${i}"><span class="py-ki">${ic}</span><small>${l}</small><b data-cu="${v}">${money(v)}</b>${bar != null ? `<span class="py-kb"><i style="--w:${bar}%"></i></span>` : ''}<em>${sub}</em></div>`;
  return `<div class="py-ks">${k(0, '', '🤝', 'المتفق عليه', S.total, `${S.n} عميل · ${done} خالصين`)}${k(1, 'g', '✅', 'المحصّل', S.paid, `${S.pct}% من المتفق · الشهر ده ${money(mo)}`, S.pct)}
    ${k(2, 'r', '⏳', 'المتبقي عند العملاء', S.rest, owe ? `عند ${owe} عميل` : 'مفيش فلوس برّه ✓', S.total ? Math.round(S.rest / S.total * 100) : 0)}${k(3, 'w', '⚠️', 'متأخرة السداد', ltA, LT.length ? `${LT.length} مشروع عدّى ميعاده` : 'مفيش متأخرات ✓')}
    ${k(4, 'b', '✉', 'مطالبات مستنية', S.req, 'اتبعتت ولسه مادفعوش')}${k(5, 'p', '📈', 'صافي الربح', S.net, `بعد مصروفات ${money(S.exp)}`)}</div>`; };
function countUp(root) { const red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('[data-cu]', root).forEach(e => { const to = +e.dataset.cu || 0, fr = +(e.dataset.fr || 0); if (red || fr === to) { e.textContent = money(to); return; } const t0 = performance.now(), d = 900;
    const st = t => { const k = Math.min(1, (t - t0) / d), z = 1 - Math.pow(1 - k, 3); e.textContent = money(Math.round(fr + (to - fr) * z)); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }); }
const ring = S => `<div class="py-ring" style="--p:${S.pct}"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" pathLength="100"/></svg><div><b data-cu="${S.pct}">${S.pct}</b><small>% اتحصّل</small></div></div>`;
async function ensureMine() { const u = C.me.uid; if (SHEETS[u]) return u; if (C.viewAs) { C.toast('وضع العرض — مينفعش', 1); return null; }
  const d = { uid: u, name: myName(), members: [], names: { [u]: myName() }, at: Date.now() }; try { await C.F.setDoc(C.F.doc(C.db, 'svpsheets', u), d); SHEETS[u] = { id: u, ...d }; return u; } catch (e) { C.toast(C.F.authMsg(e), 1); return null; } }
// v19.54: أول ما تفتح «دفعات العملاء» بتشوف العملاء نفسهم على طول (مش قايمة شيتات)
const vSheets = () => vSheet(null);

/* ================= شيت مهندس: كروت المشاريع ================= */
let F_ = { st: 'all', kind: '', done: '', fol: '', sh: '', q: '', sort: 'new' };
async function vSheet(s) {
  const ALL = !s, mine = Object.values(SHEETS).filter(x => canSheet(x.id)), sh = ALL ? { name: '' } : SHEETS[s] || { id: s, name: 'شيت' };
  C.frame(`${C.back(ALL ? '#' : '#pay', ALL ? 'قسم المساحة' : 'دفعات العملاء')}
    <section class="py-hero"><div class="py-ht"><span class="py-ey">قسم المساحة · التحصيل</span><h1>💰 دفعات العملاء${sh.name ? ` <small>— ${esc(sh.name)}</small>` : ''}</h1><p>كل عميل: اتفقنا على كام، دفع كام، وباقي عليه كام — والمتأخر بيبان لوحده.</p>
      <div class="py-act"><button class="py-b add" id="spAdd" type="button"><span>＋</span>إضافة عميل</button><button class="py-b" id="spX" type="button">⬇ تنزيل إكسل</button><button class="py-b" id="spI" type="button">⬆ تحميل شيت</button><button class="py-b" id="spT" type="button">📄 نموذج فاضي</button>${!ALL && isMgr() ? '<button class="py-b" id="spM" type="button">👥 مين يضيف</button>' : ''}${C.isOwner ? '<button class="py-b" id="spDL" type="button">🗂 سجل الحذف</button>' : ''}</div></div><div id="spR"></div></section>
    <div id="spK"></div>
    ${isMgr() ? '<a class="py-gear" href="#pay/set" title="⚙ الهوية الرسمية — بيانات الشركة والبنك والتوقيعات والختم"><span class="g">⚙</span><span class="t">الهوية الرسمية</span></a>' : ''}
    <div class="sp-f" id="spF1">${[['all', 'الكل'], ['run', 'جارية'], ['late', 'متأخرة'], ['done', 'مكتملة']].map(([k, l]) => `<button type="button" data-st="${k}" class="${k === 'late' ? 'ltb' : ''}">${l} <i data-n="${k}"></i></button>`).join('')}</div>
    <div class="sp-f" id="spF2">${[['', 'كل التصنيفات'], ['new', '🆕 جديد'], ['old', '📁 قديم']].map(([k, l]) => `<button type="button" data-kind="${k}">${l}</button>`).join('')}<span class="sp-sep"></span>${[['', 'كل الأعمال'], ['w', '🔨 شغالة'], ['d', '✅ خلصت']].map(([k, l]) => `<button type="button" data-done="${k}">${l}</button>`).join('')}<select class="in sp-fol" id="spFol"><option value="">كل الموظفين (تابع مين)</option></select>${ALL && mine.length > 1 ? `<select class="in sp-fol" id="spSh"><option value="">كل الشيتات</option>${mine.map(x => `<option value="${esc(x.id)}" ${F_.sh === x.id ? 'selected' : ''}>${esc(x.name || 'شيت')}</option>`).join('')}</select>` : ''}<select class="in sp-fol" id="spSo"><option value="new">الأحدث أولاً</option><option value="old">الأقدم أولاً</option><option value="rest">الأكثر باقي</option></select></div>
    <input class="in" id="spQ" placeholder="🔍 بحث بالاسم أو الجوال أو الحي أو رقم المعاملة" value="${esc(F_.q)}">
    <h3 class="sec-t" id="spH">العملاء</h3><div class="list pp-list" id="spL"><p class="empty">جارٍ التحميل…</p></div>`);
  let L = []; try { L = ALL ? (isMgr() ? await loadClients(null) : (await Promise.all(mine.map(x => loadClients(x.id)))).flat().sort((a, b) => (b.at || 0) - (a.at || 0))) : await loadClients(s); } catch (e) { $('#spL').innerHTML = `<p class="empty">${esc(C.F.authMsg(e))}</p>`; return; }
  const fols = [...new Set(L.map(c => c.follow).filter(Boolean))]; $('#spFol').innerHTML += fols.map(f => `<option ${F_.fol === f ? 'selected' : ''}>${esc(f)}</option>`).join(''); $('#spSo').value = F_.sort;
  const T = { all: () => true, run: c => stOf(c) === 'run', late: c => stOf(c) === 'late', done: c => stOf(c) === 'done' };
  const SO = { new: (a, b) => (b.at || 0) - (a.at || 0), old: (a, b) => (a.at || 0) - (b.at || 0), rest: (a, b) => restOf(b) - restOf(a) };
  const view = () => { const q = nrm(F_.q).trim(); return L.filter(T[F_.st]).filter(c => (!F_.kind || (c.kind || 'new') === F_.kind) && (!F_.done || (c.done ? 'd' : 'w') === F_.done) && (!F_.fol || c.follow === F_.fol) && (!ALL || !F_.sh || c.sheet === F_.sh) && (!q || q.split(/\s+/).every(w => nrm([c.name, c.phone, c.txNo, c.txType, c.follow, c.district].join(' ')).includes(w)))).sort(SO[F_.sort] || SO.new); };
  const card = c => { const pd = paidOf(c), t = num(c.total), r = restOf(c), pc = t ? Math.min(100, Math.round(pd / t * 100)) : 0, st = stOf(c), [tc, tl] = ST_TAG[st];
    const nx = isSched(c) ? instState(c).find(x => x.st !== 'paid') : null, late = isSched(c) ? instState(c).filter(x => x.st === 'late') : [];
    return `<a class="li sp-c pp-c ${st === 'late' ? 'late' : ''}" data-sid="${esc(c.id)}" href="#pay/${esc(c.sheet || s)}/c/${esc(c.id)}"><span class="pp-ic">${TX_IC[c.txType] || '📋'}</span><div class="main">
      <div class="pp-h"><b>${esc(c.name || 'بدون اسم')}</b><span class="tag ${tc}">${tl}</span></div>
      <span class="pp-s">${esc([c.txType, c.district, c.txNo && 'معاملة ' + c.txNo, c.follow && 'تابع: ' + c.follow].filter(Boolean).join(' · '))}${c.kind === 'old' ? ' <em class="sp-t o">قديم</em>' : ''}${c.done ? ' <em class="sp-t d">✅ خلصت</em>' : ''}${isSched(c) ? ' <em class="sp-t n">📅 مجدولة</em>' : ''}${ALL && mine.length > 1 ? ` <em class="sp-t">📂 ${esc(sheetName(c.sheet))}</em>` : ''}</span>
      <div class="sp-bar"><i style="width:${pc}%"></i></div><span class="sp-m"><span>المدفوع <b>${money(pd)}</b> من <b>${money(t)}</b> ر.س</span>${r > 0 ? `<span class="r">باقي <b>${money(r)}</b></span>` : t ? '<span class="g">خالص ✓</span>' : ''}</span>
      ${r > 0 ? `<button type="button" class="pp-cq" data-cq="${esc(c.id)}" title="ابعت للعميل مطالبة بالباقي">✉ مطالبة بالباقي <b>${money(r)}</b> ر.س</button>` : ''}
      ${late.length ? `<span class="pp-n r">⚠ ${late.length === 1 ? esc(late[0].t) + ' متأخرة ' + late[0].late + ' يوم' : late.length + ' دفعات متأخرة'} — ${money(late.reduce((a, x) => a + x.left, 0))} ر.س</span>` : nx ? `<span class="pp-n">الجاية: ${esc(nx.t)} · ${money(nx.left)} ر.س · ${kAr(nx.due)}</span>` : !isSched(c) && c.due && r > 0 ? `<span class="pp-n ${st === 'late' ? 'r' : ''}">موعد السداد المتوقع: ${kAr(c.due)}</span>` : ''}</div></a>`; };
  const paint = () => {
    $$('#spF1 [data-st]').forEach(b => { b.classList.toggle('on', b.dataset.st === F_.st); b.querySelector('i').textContent = L.filter(T[b.dataset.st]).length; });
    $$('#spF2 [data-kind]').forEach(b => b.classList.toggle('on', b.dataset.kind === F_.kind)); $$('#spF2 [data-done]').forEach(b => b.classList.toggle('on', b.dataset.done === F_.done));
    const V = view(), S = sums(V), old = {}; $$('#spK [data-cu],#spR [data-cu]').forEach((e, i) => old[i] = e.dataset.cu); $('#spK').innerHTML = kpis(S, V); $('#spR').innerHTML = ring(S);
    $$('#spK [data-cu],#spR [data-cu]').forEach((e, i) => { if (old[i] != null) e.dataset.fr = old[i]; }); countUp(document); if (old[0] != null) $$('.py-k,.py-ring').forEach(e => e.classList.add('st'));
    $('#spL').innerHTML = V.length ? V.map(card).join('') : `<p class="empty">${L.length ? 'مفيش عملاء بالفلتر ده' : 'لسه مفيش عملاء — دوس «＋ إضافة عميل» أو «⬆ تحميل شيت».'}</p>`;
  };
  // v19.70: زرار «مطالبة» بينوّر على كارت أي عميل عليه فلوس — بيفتح المطالبة على طول من غير ما تدخل على العميل
  $('#spL').addEventListener('click', e => { const q = e.target.closest('[data-cq]'); if (!q) return; e.preventDefault(); e.stopPropagation(); const c = L.find(x => x.id === q.dataset.cq); if (c) claimUI(c, null, () => paint()); }, true);
  $('#spF1').onclick = e => { const b = e.target.closest('[data-st]'); if (b) { F_.st = b.dataset.st; paint(); } };
  $('#spF2').onclick = e => { const k = e.target.closest('[data-kind]'), t = e.target.closest('[data-done]'); if (k) F_.kind = k.dataset.kind; if (t) F_.done = t.dataset.done; if (k || t) paint(); };
  $('#spFol').onchange = e => { F_.fol = e.target.value; paint(); }; if ($('#spSh')) $('#spSh').onchange = e => { F_.sh = e.target.value; paint(); }; $('#spSo').onchange = e => { F_.sort = e.target.value; paint(); }; $('#spQ').oninput = e => { F_.q = e.target.value; paint(); };
  $('#spX').onclick = () => exportXl(view(), sh.name || (ALL ? (isMgr() ? 'القسم كله' : myName()) : ''));
  $('#spI').onclick = async () => { const t = s || await ensureMine(); if (t) importXl(t, () => vSheet(s)); };
  $('#spAdd').onclick = async () => { const t = s || await ensureMine(); if (t) location.hash = `#pay/${t}/c/new`; };
  if ($('#spM')) $('#spM').onclick = () => membersUI(s);
  if ($('#spDL')) $('#spDL').onclick = vDelLog;
  $('#spT').onclick = () => PS.download(xlsx([{ name: 'العملاء', rows: [['اسم العميل', 'رقم العميل', 'نوع المعاملة', 'رقم المعاملة', 'الحي', 'تابع مين', 'الحالة (شغالة / خلصت)', 'جديد / قديم', 'المتفق عليه', 'المدفوع', 'ملاحظات'], ['مثال: محمد عبدالله', '0501234567', 'رفع مساحي', '4471236', 'العارض', 'م/ أحمد', 'شغالة', 'قديم', 5000, 2000, '']] }]), 'نموذج دفعات العملاء.xlsx');
  paint();
  SM.attach({ list: $('#spL'), btnHost: $('#spH'), noun: 'عميل متعلّم', actions: [
    { l: '✅ خلصت', run: async ids => bulkUpd(ids, { done: true }, L, paint) }, { l: '📁 قديم', run: async ids => bulkUpd(ids, { kind: 'old' }, L, paint) }, { l: '🆕 جديد', run: async ids => bulkUpd(ids, { kind: 'new' }, L, paint) },
    { l: '🗑 حذف', cls: 'd', run: async ids => { const X = L.filter(c => ids.includes(c.id)); if (!await pwGuard(C, `حذف ${X.length} عميل من الشيت بدفعاتهم: ${X.slice(0, 6).map(c => c.name).join('، ')}`)) return false;
      try { const wb = C.F.writeBatch(C.db); ids.forEach(id => wb.delete(C.F.doc(C.db, 'svpay', id))); await wb.commit(); X.forEach(c => [...(c.pays || []), ...(c.exps || [])].forEach(x => dropMedia(x.img))); X.forEach(c => logDel(`حذف العميل «${c.name}» بكل دفعاته (متفق ${money(num(c.total))} ر.س)`, cSub(c))); for (let i = L.length - 1; i >= 0; i--) if (ids.includes(L[i].id)) L.splice(i, 1); paint(); C.toast(`اتحذف ${ids.length} عميل ✓`); return true; } catch (e) { C.toast(C.F.authMsg(e), 1); return false; } } }] });
}
async function bulkUpd(ids, ch, L, paint) { try { const wb = C.F.writeBatch(C.db); ids.forEach(id => wb.update(C.F.doc(C.db, 'svpay', id), { ...ch, upd: Date.now() })); await wb.commit(); L.forEach(c => { if (ids.includes(c.id)) Object.assign(c, ch); }); paint(); C.toast(`اتعدّل ${ids.length} عميل ✓`); return true; } catch (e) { C.toast(C.F.authMsg(e), 1); return false; } }

/* ---------- مدير القسم: مين يضيف معاه في الشيت ---------- */
async function membersUI(s) {
  const { F, db } = C, sh = SHEETS[s] || { members: [] }; let E = [];
  try { const q = C.isOwner ? F.collection(db, 'employees') : F.query(F.collection(db, 'employees'), F.where('dept', '==', MGR_DEPT)); E = (await F.getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() })).filter(e => e.active !== false && e.id !== s && (e.dept === MGR_DEPT || (e.mods || []).includes('survey'))); } catch (e) { C.toast(F.authMsg(e), 1); return; }
  const on = new Set(sh.members || []);
  const M = modal(`<h3>👥 مين يضيف ويشوف شيت «${esc(sh.name || '')}»</h3><p class="hint">صاحب الشيت ومدير القسم والمالك بيشوفوه دايماً. اللي تعلّمه هنا يقدر يضيف عملاء ودفعات ويشوف الشيت.</p>
    <div class="sp-mem">${E.length ? E.map(e => `<label><input type="checkbox" value="${esc(e.id)}" ${on.has(e.id) ? 'checked' : ''}><b>${esc(e.name || '')}</b><small>${esc(e.dept || '')}</small></label>`).join('') : '<p class="empty">مفيش موظفين تانيين في القسم</p>'}</div>
    <div class="xl-acts"><button class="btn btn-red" id="mmS">حفظ</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`); dismiss(M);
  M.$('#mmS').onclick = async () => { const ids = M.$$('.sp-mem input:checked').map(i => i.value), names = { ...(sh.names || {}) }; ids.forEach(id => { const e = E.find(x => x.id === id); if (e) names[id] = e.name || ''; });
    try { await F.setDoc(F.doc(db, 'svpsheets', s), { members: ids, names, membersBy: myName(), membersAt: Date.now() }, { merge: true }); sh.members = ids; sh.names = names; M.close(); C.toast('اتحفظ ✓'); } catch (e) { C.toast(F.authMsg(e), 1); } };
}

/* ================= صفحة العميل ================= */
const blank = s => ({ sheet: s, txType: '', name: '', phone: '', follow: '', txNo: '', district: '', loc: '', done: false, kind: 'new', total: '', mode: 'free', due: '', inst: [], note: '', notes: [], pays: [], exps: [], claims: [] });
let TAB = 'pay', TAB_C = '';
async function vClient(s, id) {
  const { F, db } = C; let c = blank(s), isNew = id === 'new';
  if (!isNew) { try { const d = await F.getDoc(F.doc(db, 'svpay', id)); if (!d.exists()) { C.frame(`${C.back('#pay/' + s, 'دفعات العملاء')}<p class="empty">العميل ده مش موجود أو اتمسح.</p>`); return; } c = Object.assign(blank(s), d.data(), { id }); } catch (e) { C.frame(`${C.back('#pay/' + s, 'دفعات العملاء')}<p class="empty">${esc(F.authMsg(e))}</p>`); return; } }
  if (TAB_C !== id) { TAB = 'pay'; TAB_C = id; }
  const sh = SHEETS[s] || {}, LS = await loadLists(), uq = a => [...new Set(a.map(x => String(x || '').trim()).filter(Boolean))];
  const txO = uq([...TX_TYPES, ...LS.tx, c.txType]), folO = uq([sh.name, ...Object.values(sh.names || {}), ...LS.fol, c.follow]);
  const pick = (k, O, ph, add) => `<select class="in" data-k="${k}" data-add="${add}"><option value="">${ph}</option>${O.map(t => `<option ${c[k] === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}<option value="__add">＋ ${add}…</option></select>`;
  const seg = (k, O, v) => `<div class="pp-seg" data-seg="${k}"><input type="hidden" data-k="${k}" value="${esc(v)}">${O.map(([x, l, cl]) => `<button type="button" data-v="${x}" data-c="${cl}" class="${v === x ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const fld = (l, html, cls = '') => `<div class="fld ${cls}"><label>${l}</label>${html}</div>`;
  const inp = (k, ph = '', o = '') => `<input class="in" data-k="${k}" value="${esc(c[k] ?? '')}" placeholder="${esc(ph)}" ${o}>`;
  C.frame(`${C.back('#pay/' + s, 'دفعات العملاء')}
    <div id="cHd"></div>
    <details class="card pp-ed" id="cEd" ${isNew ? 'open' : ''}><summary>${isNew ? '＋ عميل جديد — البيانات' : '✎ بيانات العميل والمشروع وطريقة السداد'}</summary>
      <div class="sv-grid">${fld('نوع المعاملة', pick('txType', txO, '— اختار نوع المعاملة —', 'إضافة نوع جديد'))}
      ${fld('اسم العميل', inp('name', 'اسم العميل'))}${fld('رقم العميل (الجوال)', inp('phone', '05xxxxxxxx', 'dir="ltr" inputmode="tel"'))}
      ${fld('تابع مين <small class="hint">(اكتب أي اسم — مهندس أو حد من بره)</small>', `<input class="in" data-k="follow" list="folDL" value="${esc(c.follow || '')}" placeholder="اكتب الاسم أو اختار من القايمة" autocomplete="off"><datalist id="folDL">${folO.map(t => `<option value="${esc(t)}">`).join('')}</datalist>`)}
      ${fld('رقم المعاملة', inp('txNo', '', 'dir="ltr"'))}${fld('الحي', inp('district', 'مثال: العارض'))}${fld('رابط الموقع (اختياري)', inp('loc', 'https://maps…', 'dir="ltr"'))}
      ${fld('حالة الشغل', seg('done', [['', '<i></i>جاري التنفيذ', 'run'], ['1', '<i></i>تم التسليم', 'ok']], c.done ? '1' : ''))}
      ${fld('التصنيف', seg('kind', [['new', 'عميل جديد', 'nw'], ['old', 'عميل قديم', 'od']], c.kind === 'old' ? 'old' : 'new'))}
      ${fld('💰 القيمة المتفق عليها (ر.س)', inp('total', '0', 'dir="ltr" inputmode="decimal"'))}</div>
      <div class="pp-mode" id="cMode"><label class="${!isSched(c) ? 'on' : ''}"><input type="radio" name="pm" value="free" ${!isSched(c) ? 'checked' : ''}><b>💵 دفع حر</b><small>من غير جدول — دفع كذا وباقي كذا، وكل ما يدفع تسجّلها</small></label><label class="${isSched(c) ? 'on' : ''}"><input type="radio" name="pm" value="sched" ${isSched(c) ? 'checked' : ''}><b>📅 دفعات مجدولة</b><small>دفعات بمبالغ وتواريخ استحقاق — المتأخرة بتتعلّم بالأحمر</small></label></div>
      <div id="cModeB"></div>
      ${isNew ? `<div class="pp-init"><div class="pp-h"><b>💵 دفع حاجة دلوقتي؟</b><small class="hint">لو العميل دفع مقدّم وانت بتسجّله — بتتسجل دفعة ويطلع لها سند قبض</small></div>
        <div class="sv-grid">${fld('المبلغ اللي دفعه (ر.س)', '<input class="in" id="iA" dir="ltr" inputmode="decimal" placeholder="0 — سيبه فاضي لو مدفعش">')}${fld('طريقة الدفع', `<select class="in" id="iM">${METHODS.map(m => `<option>${m}</option>`).join('')}</select>`)}
        ${fld('تاريخ الدفع', `<input class="in" type="date" id="iD" value="${dKey()}">`)}${fld('رقم الحوالة / الشيك (اختياري)', '<input class="in" id="iR" dir="ltr">')}</div><p class="pp-irest" id="iRest"></p></div>` : ''}
      ${isNew ? '<button class="btn btn-red" id="cSave">حفظ العميل</button>' : '<p class="hint" id="cSt">✓ أي تعديل بيتحفظ لوحده</p>'}</details>
    <div id="cBody"></div>`);
  const read = () => { $$('#cEd [data-k]').forEach(e => { const k = e.dataset.k; if (e.value === '__add') return; c[k] = k === 'done' ? !!e.value : e.value; }); c.total = num(c.total) || ''; const m = $('#cMode input:checked'); c.mode = m ? m.value : 'free';
    $$('#cModeB [data-ik]').forEach(e => { const r = c.inst[+e.dataset.ii]; if (r) r[e.dataset.ik] = e.dataset.ik === 'amt' ? num(e.value) : e.value; }); const dd = $('#cDue'); if (dd) c.due = dd.value; };
  let tmr = null;
  const save = async () => { read(); const data = JSON.parse(JSON.stringify({ ...c, total: num(c.total), upd: Date.now(), updBy: myName() })); delete data.id;
    if (isNew) { if (!c.name.trim()) { C.toast('اكتب اسم العميل', 1); return false; } Object.assign(data, { by: C.me.uid, byName: myName(), at: Date.now() }); const ref = F.doc(F.collection(db, 'svpay')); await F.setDoc(ref, data); id = ref.id; isNew = false; c.id = id; history.replaceState(null, '', `#pay/${s}/c/${id}`); }
    else await F.setDoc(F.doc(db, 'svpay', id), data, { merge: true });
    const st = $('#cSt'); if (st) st.textContent = '✓ اتحفظ ' + new Date().toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }); return true; };
  const safe = async () => { try { return await save(); } catch (e) { C.toast('ماتحفظش: ' + F.authMsg(e), 1); return false; } };
  const later = () => { if (isNew) return; clearTimeout(tmr); tmr = setTimeout(async () => { if (await safe()) { paintHd(); paintBody(); } }, 1100); const st = $('#cSt'); if (st) st.textContent = '● تعديلات…'; };
  const ed = $('#cEd');
  const paintInit = () => { const b = $('#iRest'); if (!b) return; const a = num($('#iA').value), t = num(c.total);
    b.innerHTML = a > 0 ? (t ? (a >= t ? `<b class="g">✓ كده خالص</b> — دفع ${money(a)} من ${money(t)} ر.س` : `دفع <b class="g">${money(a)}</b> · الباقي عليه <b class="r">${money(t - a)}</b> ر.س`) : `دفع <b class="g">${money(a)}</b> ر.س`) : ''; };
  ed.addEventListener('input', e => { if (e.target.id === 'iA') { paintInit(); return; } if (!e.target.closest('[data-k],[data-ik],#cDue')) return; if (e.target.dataset.k === 'total') paintInit(); read(); if (e.target.closest('[data-ik]') || e.target.dataset.k === 'total') paintSum(); later(); });
  ed.addEventListener('click', e => { const b = e.target.closest('[data-seg] button'); if (!b) return; const g = b.parentNode; g.querySelector('input').value = b.dataset.v; $$('button', g).forEach(x => x.classList.toggle('on', x === b)); read(); if (!isNew) { clearTimeout(tmr); safe().then(ok => { if (ok) { paintHd(); paintBody(); } }); } });
  ed.addEventListener('change', e => { const sl = e.target;
    // v19.72: «تابع مين» بقت خانة كتابة — أي اسم جديد بيتحفظ لوحده في القايمة للمرة الجاية
    if (sl.dataset.k === 'follow') { const v = sl.value.trim().slice(0, 60); sl.value = v; if (v && !folO.includes(v)) { folO.push(v); addList('fol', v); } }
    if (sl.value === '__add') { const k = sl.dataset.k, v = (prompt(sl.dataset.add + ':') || '').trim().slice(0, 60);
      if (!v) { sl.value = c[k] || ''; return; }
      addList(k === 'txType' ? 'tx' : 'fol', v).then(ok => { if (!ok) { sl.value = c[k] || ''; return; } if (![...sl.options].some(o => o.value === v)) { const o = new Option(v, v); sl.insertBefore(o, sl.lastElementChild); } sl.value = v; c[k] = v; C.toast(`اتضاف «${v}» واتحفظ ✓`); if (!isNew) { clearTimeout(tmr); safe().then(ok2 => { if (ok2) paintHd(); }); } }); return; }
    if (e.target.name === 'pm') { read(); $$('#cMode label').forEach(l => l.classList.toggle('on', l.querySelector('input').checked)); if (isSched(c) && !(c.inst || []).length) seedInst(); paintMode(); later(); return; } if (e.target.closest('[data-k],[data-ik],#cDue') && !isNew) { clearTimeout(tmr); safe().then(ok => { if (ok) { paintHd(); paintBody(); } }); } });
  const sb = $('#cSave'); if (sb) sb.onclick = async () => { read(); if (!c.name.trim()) return C.toast('اكتب اسم العميل', 1); sb.disabled = true;
    const a = num($('#iA') && $('#iA').value); let p = null;
    if (a > 0) { const d = $('#iD').value || dKey(); p = { id: PS.tok(6), at: Date.now(), by: myName(), amt: a, d, paidAt: kTs(d), method: $('#iM').value, ref: $('#iR').value.trim().slice(0, 40), note: 'دفعة مقدّمة عند التسجيل', inst: '', img: '', st: 'paid', rcBy: myName() };
      try { p.rc = await nextNo('r', (y, n) => `SV-R-${y}/${n}`); } catch (e) { sb.disabled = false; return C.toast(C.F.authMsg(e), 1); } (c.pays = c.pays || []).push(p); }
    if (await safe()) { if (p) ACC.applyPay(C.F, C.db, c.id, a, { via: p.method, d: p.d, ref: p.ref, rno: p.rc, byName: myName() }); C.toast(p ? `اتحفظ العميل ✓ واتسجلت دفعة ${money(a)} ر.س (سند ${p.rc})` : 'اتحفظ العميل ✓'); vClient(s, id); }
    else { if (p) c.pays.pop(); sb.disabled = false; } };

  // --- طريقة السداد: دفع حر (موعد متوقع) أو جدول دفعات ---
  function seedInst() { const t = num(c.total); c.inst = t ? [{ id: PS.tok(5), t: 'الدفعة الأولى — عند التعاقد', amt: Math.round(t / 2), due: dKey() }, { id: PS.tok(5), t: 'الدفعة الثانية — عند التسليم', amt: t - Math.round(t / 2), due: addM(dKey(), 1) }] : [{ id: PS.tok(5), t: 'الدفعة الأولى — عند التعاقد', amt: 0, due: dKey() }]; }
  function paintSum() { const b = $('#cInSum'); if (!b) return; const a = (c.inst || []).reduce((s, x) => s + num(x.amt), 0), t = num(c.total), d = Math.round((t - a) * 100) / 100;
    b.className = 'pp-isum ' + (Math.abs(d) < .01 ? 'ok' : 'bad'); b.innerHTML = `مجموع الدفعات <b>${money(a)}</b> من <b>${money(t)}</b> ر.س ${Math.abs(d) < .01 ? '✓' : d > 0 ? `— ناقص ${money(d)}` : `— زيادة ${money(-d)}`}`; }
  function paintMode() { const b = $('#cModeB');
    if (!isSched(c)) { b.innerHTML = `<div class="sv-grid">${fld('📆 موعد السداد المتوقع (اختياري)', `<input class="in" type="date" id="cDue" value="${esc(c.due || '')}">`)}</div><p class="hint">لو الموعد عدّى والعميل لسه عليه فلوس، المشروع بيدخل فلتر «متأخرة».</p>`; return; }
    b.innerHTML = `<div class="pp-ins">${(c.inst || []).map((x, i) => `<div class="pp-ir"><span class="n">${i + 1}</span><input class="in" data-ii="${i}" data-ik="t" value="${esc(x.t || '')}" placeholder="${ordName(i)} — البيان"><input class="in a" data-ii="${i}" data-ik="amt" value="${esc(x.amt || '')}" dir="ltr" inputmode="decimal" placeholder="المبلغ"><input class="in d" type="date" data-ii="${i}" data-ik="due" value="${esc(x.due || '')}" title="تاريخ الاستحقاق"><button type="button" class="btn btn-ghost sm" data-ix="${i}" aria-label="شيل الدفعة">×</button></div>`).join('')}</div>
      <div class="sp-row"><button type="button" class="btn btn-ghost sm" id="cInA">＋ دفعة</button><button type="button" class="btn btn-ghost sm" id="cInE">⚖ قسّم بالتساوي</button><span id="cInSum"></span></div>`;
    paintSum();
    $('#cInA').onclick = () => { read(); const L = c.inst || (c.inst = []), last = L[L.length - 1]; L.push({ id: PS.tok(5), t: ordName(L.length), amt: Math.max(0, num(c.total) - L.reduce((a, x) => a + num(x.amt), 0)), due: addM(last && last.due || dKey(), 1) }); paintMode(); later(); };
    $('#cInE').onclick = () => { read(); const n = parseInt(prompt('عدد الدفعات؟ (بتتقسم بالتساوي وكل دفعة بعد شهر من اللي قبلها)', String((c.inst || []).length || 3))); if (!(n > 0 && n <= 24)) return; const t = num(c.total), a = Math.floor(t / n), st = (c.inst[0] && c.inst[0].due) || dKey();
      c.inst = Array.from({ length: n }, (_, i) => ({ id: (c.inst[i] && c.inst[i].id) || PS.tok(5), t: (c.inst[i] && c.inst[i].t) || ordName(i), amt: i === n - 1 ? t - a * (n - 1) : a, due: addM(st, i) })); paintMode(); later(); };
    $$('[data-ix]', b).forEach(x => x.onclick = () => { read(); const r = c.inst[+x.dataset.ix]; if ((r.amt || r.t) && !confirm(`تشيل «${r.t || ordName(+x.dataset.ix)}»؟`)) return; c.inst.splice(+x.dataset.ix, 1); paintMode(); later(); }); }
  paintMode();

  // --- الرأس: المبلغ والتقدم والأزرار ---
  function paintHd() { const b = $('#cHd'); if (isNew) { b.innerHTML = '<h1 class="sv-h">＋ عميل جديد</h1>'; return; }
    const pd = paidOf(c), t = num(c.total), r = restOf(c), pc = t ? Math.min(100, Math.round(pd / t * 100)) : 0, st = stOf(c), [tc, tl] = ST_TAG[st], ex = expOf(c);
    const late = isSched(c) ? instState(c).filter(x => x.st === 'late') : [];
    b.innerHTML = `<h1 class="sv-h">${TX_IC[c.txType] || '📋'} ${esc(c.name || 'العميل')}</h1>
      <section class="card pp-hd"><div class="pp-h"><div><small class="hint">${esc([c.txType, c.district && 'حي ' + c.district, c.txNo && 'معاملة ' + c.txNo, c.follow && 'تابع: ' + c.follow].filter(Boolean).join(' · ') || '—')}</small><b class="pp-big">${money(t)} <small>ر.س</small></b></div><span class="tag ${tc}">${st === 'late' && late.length ? 'دفعة متأخرة' : tl}</span></div>
        <div class="sp-bar big"><i style="width:${pc}%"></i></div><div class="sp-m"><span class="g">مدفوع ${money(pd)}</span><span>${pc}%</span><span class="r">${r > 0 ? 'باقي ' + money(r) : t ? 'خالص ✓' : ''}</span></div>
        ${ex ? `<p class="hint pp-ex">المصروفات ${money(ex)} · صافي الربح <b>${money(pd - ex)}</b> ر.س</p>` : ''}
        ${r > 0 ? `<div class="pp-ask"><div><b>باقي على العميل ${money(r)} <small>ر.س</small></b><small>${late.length ? `⚠️ فيه ${late.length} دفعة متأخرة — ` : ''}ابعتله مطالبة بالباقي (رسالة واتساب أو PDF رسمي)</small></div><button type="button" class="pp-askb" id="hReq">✉ اطلب الباقي</button></div>` : ''}
        <div class="sp-row"><button class="btn btn-ok sm" id="hPay">➕ سجّل دفعة</button><button class="btn btn-ghost sm" id="hSt">📄 كشف حساب</button>${c.phone ? `<a class="btn btn-ghost sm" href="tel:${esc(String(c.phone).replace(/[^\d+]/g, ''))}">📞 اتصال</a>` : ''}${/^https?:\/\//.test(c.loc || '') ? `<a class="btn btn-ghost sm" href="${esc(c.loc)}" target="_blank" rel="noopener">🗺 الموقع</a>` : ''}${isMgr() ? '<a class="btn btn-ghost sm" href="#pay/set" title="الهوية الرسمية">⚙</a>' : ''}</div></section>`;
    const q = $('#hReq'); if (q) q.onclick = () => claimUI(c, null, refresh); $('#hPay').onclick = () => payUI(c, null, null, refresh); $('#hSt').onclick = () => docSheet('st', c, {}, refresh); }
  // --- التبويبات ---
  function paintBody() { const b = $('#cBody'); if (isNew) { b.innerHTML = '<p class="hint" style="text-align:center">احفظ العميل الأول وبعدين سجّل الدفعات والمصروفات.</p>'; return; }
    b.innerHTML = `<div class="pp-tabs" id="cTabs">${[['pay', 'الدفعات'], ['exp', 'المصروفات'], ['note', 'ملاحظات']].map(([k, l]) => `<button type="button" data-tab="${k}" class="${TAB === k ? 'on' : ''}">${l}${k === 'exp' && (c.exps || []).length ? ` <i>${c.exps.length}</i>` : k === 'note' && (c.notes || []).length ? ` <i>${c.notes.length}</i>` : ''}</button>`).join('')}</div><div id="cTab"></div>
      <div class="sp-row" style="margin-top:14px"><button class="btn btn-ghost sm" id="cDel" style="color:#c8102e;margin-inline-start:auto">🗑 حذف العميل</button></div>`;
    $('#cTabs').onclick = e => { const x = e.target.closest('[data-tab]'); if (x) { TAB = x.dataset.tab; paintBody(); } };
    $('#cDel').onclick = async () => { if (!await pwGuard(C, `حذف العميل «${c.name}» بكل دفعاته ومصروفاته من الشيت`)) return; try { await F.deleteDoc(F.doc(db, 'svpay', id)); [...(c.pays || []), ...(c.exps || [])].forEach(x => dropMedia(x.img)); logDel(`حذف العميل «${c.name}» بكل دفعاته ومصروفاته`, cSub(c)); C.toast('اتحذف ✓'); location.hash = '#pay/' + s; } catch (e) { C.toast(F.authMsg(e), 1); } };
    (TAB === 'exp' ? tabExp : TAB === 'note' ? tabNote : tabPay)($('#cTab')); }
  const refresh = async () => { if (await safe()) { paintHd(); paintBody(); return true; } return false; };

  function tabPay(b) {
    const P = (c.pays || []).map((p, i) => ({ ...p, i })), paid = P.filter(p => p.st === 'paid').sort((a, b) => (b.paidAt || b.at || 0) - (a.paidAt || a.at || 0)), reqs = P.filter(p => p.st === 'req');
    const IS = isSched(c) ? instState(c) : [];
    const tagI = x => x.st === 'paid' ? '<span class="tag t-ok">✓ مدفوعة</span>' : x.st === 'late' ? `<span class="tag t-r">متأخرة ${x.late} يوم</span>` : x.st === 'due' ? '<span class="tag t-w">مستحقة قريب</span>' : x.st === 'part' ? '<span class="tag t-b">مدفوعة جزئياً</span>' : '<span class="tag t-g">قادمة</span>';
    b.innerHTML = `${isSched(c) ? `<h3 class="sec-t">📅 جدول الدفعات</h3>${IS.length ? IS.map(x => `<div class="pp-ins1 ${x.st === 'late' ? 'late' : ''} ${x.st === 'paid' ? 'paid' : ''}"><div class="pp-h"><b>${esc(x.t)}</b>${tagI(x)}</div>
        <small class="hint">${money(x.amt)} ر.س · الاستحقاق ${kAr(x.due)}${x.paid > 0 && x.st !== 'paid' ? ` · اتدفع ${money(x.paid)} وباقي <b>${money(x.left)}</b>` : ''}${x.sent ? ` · ✉ اتبعتت مطالبة ${dAr(x.sent)}` : ''}</small>
        ${x.st !== 'paid' ? `<div class="sp-row"><button class="btn ${x.st === 'late' ? 'btn-red' : 'btn-ghost'} sm" data-iq="${x.i}">✉ مطالبة</button><button class="btn btn-ok sm" data-ip="${x.i}">✓ تم الدفع</button></div>` : ''}</div>`).join('') : '<p class="hint">لسه مفيش دفعات في الجدول — افتح «✎ بيانات العميل» فوق وضيفها.</p>'}` :
      `<div class="sp-sum"><span>المتفق عليه <b>${money(num(c.total))}</b></span><span class="g">المدفوع <b>${money(paidOf(c))}</b></span><span class="r">الباقي <b>${money(restOf(c))}</b></span>${c.due && restOf(c) > 0 ? `<span class="${c.due < dKey() ? 'r' : ''}">📆 موعد السداد <b>${kAr(c.due)}</b></span>` : ''}</div>`}
      ${reqs.length ? `<h3 class="sec-t">⏳ مطالبات قديمة مستنية</h3>${reqs.map(p => `<div class="pp-pay w"><div class="pp-h"><b>${money(p.amt)} ر.س</b><span class="tag t-w">مطالبة${p.sent ? ' اتبعتت' : ''}</span></div><small class="hint">${dAr(p.at)}${p.note ? ' · ' + esc(p.note) : ''}</small><div class="sp-row"><button class="btn btn-ok sm" data-rok="${p.i}">✓ تم الدفع</button><button class="btn btn-ghost sm" data-px="${p.i}">🗑</button></div></div>`).join('')}` : ''}
      <div class="pp-ph"><h3 class="sec-t">🧾 سجل المدفوعات <small class="hint">${paid.length} دفعة</small></h3><button class="btn btn-ok sm" id="pAdd">➕ سجّل دفعة</button></div>
      ${paid.length ? paid.map(p => `<div class="pp-pay"><div class="pp-h"><b>${money(p.amt)} ر.س</b><span class="hint">${dAr(p.paidAt || p.at)}</span></div>
        <small class="hint">${esc([p.method, p.ref && 'مرجع ' + p.ref, p.inst && (c.inst || []).find(x => x.id === p.inst) ? (c.inst.find(x => x.id === p.inst).t || '') : '', p.note, p.rc && 'سند ' + p.rc].filter(Boolean).join(' · '))}</small>
        <div class="sp-row"><button class="btn btn-ghost sm" data-rc="${p.i}">🧾 السند</button>${p.img ? `<button class="btn btn-ghost sm" data-im="${esc(p.img)}">📎 الإيصال</button>` : ''}<button class="btn btn-ghost sm" data-pe="${p.i}">✎</button><button class="btn btn-ghost sm" data-px="${p.i}" aria-label="حذف الدفعة">🗑</button></div></div>`).join('') : '<p class="hint">لسه مفيش مدفوعات — دوس «➕ سجّل دفعة» كل ما العميل يدفع.</p>'}
      ${(c.claims || []).length ? `<details class="pp-cl"><summary>✉ المطالبات اللي اتبعتت (${c.claims.length})</summary>${c.claims.slice().reverse().map(x => `<div><b dir="ltr">${esc(x.no || '')}</b> · ${dAr(x.at)} · ${money(x.amt)} ر.س${x.via ? ' · ' + esc(x.via) : ''}${x.by ? ' · ' + esc(x.by) : ''}</div>`).join('')}</details>` : ''}`;
    $('#pAdd').onclick = () => payUI(c, null, null, refresh);
    $$('[data-iq]', b).forEach(x => x.onclick = () => claimUI(c, [(c.inst[+x.dataset.iq] || {}).id], refresh));
    $$('[data-ip]', b).forEach(x => x.onclick = () => payUI(c, null, IS.find(y => y.i === +x.dataset.ip), refresh));
    $$('[data-rc]', b).forEach(x => x.onclick = () => docSheet('rc', c, { p: c.pays[+x.dataset.rc] }, refresh));
    $$('[data-im]', b).forEach(x => x.onclick = () => showMedia(x.dataset.im));
    $$('[data-pe]', b).forEach(x => x.onclick = () => payUI(c, +x.dataset.pe, null, refresh));
    $$('[data-rok]', b).forEach(x => x.onclick = () => payUI(c, +x.dataset.rok, null, refresh));
    $$('[data-px]', b).forEach(x => x.onclick = async () => { const p = c.pays[+x.dataset.px]; if (!await pwGuard(C, `حذف دفعة ${money(p.amt)} ر.س${p.rc ? ' (سند ' + p.rc + ')' : ''} من «${c.name}»`)) return; c.pays.splice(+x.dataset.px, 1); if (await refresh()) { dropMedia(p.img); logDel(`حذف دفعة ${money(p.amt)} ر.س${p.rc ? ' (سند ' + p.rc + ')' : ''} من «${c.name}»`, cSub(c), `${LOG_URL}/${s}/c/${id}`); C.toast('اتحذفت الدفعة ✓'); } });
  }
  function tabExp(b) { const E = (c.exps || []).map((x, i) => ({ ...x, i })).sort((a, b) => String(b.d).localeCompare(String(a.d))), ex = expOf(c), pd = paidOf(c);
    const byT = {}; E.forEach(x => byT[x.type || 'أخرى'] = (byT[x.type || 'أخرى'] || 0) + num(x.amt));
    b.innerHTML = `<div class="sp-sum"><span class="r">إجمالي المصروفات <b>${money(ex)}</b></span><span class="g">المحصّل <b>${money(pd)}</b></span><span>صافي الربح <b>${money(pd - ex)}</b></span></div>
      ${Object.keys(byT).length > 1 ? `<div class="pp-bt">${Object.entries(byT).map(([k, v]) => `<span>${(EXP_TYPES.find(t => t[0] === k) || [0, '📦'])[1]} ${esc(k)} <b>${money(v)}</b></span>`).join('')}</div>` : ''}
      <div class="pp-ph"><h3 class="sec-t">المصروفات</h3><button class="btn btn-red sm" id="eAdd">＋ مصروف</button></div>
      ${E.length ? E.map(x => `<div class="pp-pay"><div class="pp-h"><b>${(EXP_TYPES.find(t => t[0] === x.type) || [0, '📦'])[1]} ${esc(x.type || 'أخرى')} — ${money(x.amt)} ر.س</b><span class="hint">${kAr(x.d)}</span></div>${x.note ? `<small class="hint">${esc(x.note)}</small>` : ''}
        <div class="sp-row">${x.img ? `<button class="btn btn-ghost sm" data-im="${esc(x.img)}">📎 الإيصال</button>` : ''}<button class="btn btn-ghost sm" data-ee="${x.i}">✎</button><button class="btn btn-ghost sm" data-ex="${x.i}">🗑</button></div></div>`).join('') : '<p class="hint">مفيش مصروفات متسجلة على المشروع ده — المصروفات بتتطرح من المحصّل عشان يطلع صافي الربح.</p>'}`;
    $('#eAdd').onclick = () => expUI(c, null, refresh);
    $$('[data-ee]', b).forEach(x => x.onclick = () => expUI(c, +x.dataset.ee, refresh));
    $$('[data-im]', b).forEach(x => x.onclick = () => showMedia(x.dataset.im));
    $$('[data-ex]', b).forEach(x => x.onclick = async () => { const e = c.exps[+x.dataset.ex]; if (!await pwGuard(C, `حذف مصروف «${e.type}» ${money(e.amt)} ر.س`)) return; c.exps.splice(+x.dataset.ex, 1); if (await refresh()) { dropMedia(e.img); logDel(`حذف مصروف «${e.type}» ${money(e.amt)} ر.س من «${c.name}»`, cSub(c), `${LOG_URL}/${s}/c/${id}`); C.toast('اتحذف ✓'); } }); }
  function tabNote(b) { const N = (c.notes || []).slice().reverse();
    b.innerHTML = `<section class="card"><div class="fld"><label>ملاحظة ثابتة على العميل</label><textarea class="in" id="nMain" rows="3" placeholder="أي حاجة تحب تفتكرها عن العميل أو الاتفاق">${esc(c.note || '')}</textarea></div>
      <div class="fld"><label>＋ ملاحظة جديدة (بتتسجل بالتاريخ والاسم)</label><div class="pp-nadd"><input class="in" id="nNew" placeholder="مثال: اتصلت بيه ووعد يحوّل الخميس"><button class="btn btn-red sm" id="nAdd">إضافة</button></div></div>
      ${N.length ? `<div class="pp-notes">${N.map(x => `<div><p>${esc(x.t)}</p><small class="hint">${dAr(x.at)} · ${esc(x.by || '')}</small><button type="button" class="btn btn-ghost sm" data-nx="${esc(x.id)}" aria-label="حذف">×</button></div>`).join('')}</div>` : ''}</section>`;
    let t2 = null; $('#nMain').oninput = e => { c.note = e.target.value; clearTimeout(t2); t2 = setTimeout(safe, 1000); };
    const add = async () => { const v = $('#nNew').value.trim(); if (!v) return; (c.notes = c.notes || []).push({ id: PS.tok(5), t: v.slice(0, 600), at: Date.now(), by: myName() }); if (await refresh()) C.toast('اتسجلت ✓'); };
    $('#nAdd').onclick = add; $('#nNew').onkeydown = e => { if (e.key === 'Enter') add(); };
    $$('[data-nx]', b).forEach(x => x.onclick = async () => { if (!confirm('تمسح الملاحظة دي؟')) return; c.notes = c.notes.filter(n => n.id !== x.dataset.nx); refresh(); }); }
  paintHd(); paintBody();
}

/* ---------- تسجيل دفعة (جديدة / تعديل / تأكيد مطالبة قديمة) ---------- */
function payUI(c, idx, inst, done) {
  const old = idx != null ? c.pays[idx] : null, IS = isSched(c) ? instState(c) : [], nx = inst || IS.find(x => x.st !== 'paid');
  const def = old ? num(old.amt) : nx ? nx.left : restOf(c) || '';
  const M = modal(`<h3>${old && old.st === 'paid' ? '✎ تعديل دفعة' : '➕ تسجيل دفعة'} — ${esc(c.name)}</h3>
    <p class="hint">المتفق ${money(num(c.total))} · المدفوع ${money(paidOf(c))} · <b>الباقي ${money(restOf(c))}</b> ر.س</p>
    <div class="sv-grid"><div class="fld"><label>المبلغ اللي اتدفع (ر.س)</label><input class="in sp-big" id="paA" dir="ltr" inputmode="decimal" value="${esc(def)}" placeholder="0"></div>
    <div class="fld"><label>تاريخ الدفع</label><input class="in" type="date" id="paD" value="${esc((old && (old.d || (old.paidAt && dKey(old.paidAt)))) || dKey())}"></div>
    <div class="fld"><label>طريقة الدفع</label><select class="in" id="paM">${METHODS.map(m => `<option ${(old && old.method || 'تحويل بنكي') === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
    <div class="fld"><label>رقم الحوالة / الشيك (اختياري)</label><input class="in" id="paR" dir="ltr" value="${esc(old && old.ref || '')}"></div>
    ${IS.length ? `<div class="fld"><label>عن دفعة</label><select class="in" id="paI"><option value="">— توزيع تلقائي —</option>${IS.map(x => `<option value="${esc(x.id || '')}" ${(old ? old.inst : nx && nx.id) === x.id ? 'selected' : ''}>${esc(x.t)} (باقي ${money(x.left)})</option>`).join('')}</select></div>` : ''}
    <div class="fld ${IS.length ? '' : 'wide'}"><label>البيان (اختياري)</label><input class="in" id="paN" value="${esc(old && old.note || (nx ? nx.t : ''))}" placeholder="مثال: دفعة تحت الحساب"></div></div>
    <div class="fld"><label>📎 صورة الإيصال / التحويل (اختياري)</label><div class="pp-nadd"><input type="file" accept="image/*" id="paF" class="in"></div>${old && old.img ? '<small class="hint">فيه صورة متسجلة — اختار صورة جديدة لو عايز تغيّرها</small>' : ''}</div>
    <p class="err" id="paE"></p>
    <div class="xl-acts"><button class="btn btn-ok" id="paS">${old && old.st === 'paid' ? '💾 حفظ التعديل' : '✓ حفظ وإصدار سند قبض'}</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`); dismiss(M);
  const I = M.$('#paI'); if (I) I.onchange = () => { const x = IS.find(y => y.id === I.value); if (x && !old) { M.$('#paA').value = x.left; M.$('#paN').value = x.t; } };
  pasteZone(M.$('#paF')); setTimeout(() => M.$('#paA').focus(), 50);
  M.$('#paS').onclick = async () => { const a = num(M.$('#paA').value); if (!(a > 0)) { M.$('#paE').textContent = 'اكتب المبلغ'; return; }
    const b = M.$('#paS'); b.disabled = true; b.textContent = '⏳ جارٍ الحفظ…';
    try { const d = M.$('#paD').value || dKey(), f = M.$('#paF').files[0];
      let img = old && old.img || ''; if (f) { const nw = await putMedia(c.sheet, c.id, await photoData(f), 'pay'); if (img) dropMedia(img); img = nw; }
      const p = old || { id: PS.tok(6), at: Date.now(), by: myName() };
      Object.assign(p, { amt: a, d, paidAt: kTs(d), method: M.$('#paM').value, ref: M.$('#paR').value.trim().slice(0, 40), note: M.$('#paN').value.trim().slice(0, 140), inst: I ? I.value : '', img });
      const fresh = p.st !== 'paid'; if (fresh) { p.st = 'paid'; p.rc = await nextNo('r', (y, n) => `SV-R-${y}/${n}`); p.rcBy = myName(); }
      if (!old) (c.pays = c.pays || []).push(p);
      M.close(); if (await done()) { if (fresh) ACC.applyPay(C.F, C.db, c.id, a, { via: p.method, d, ref: p.ref, rno: p.rc, byName: myName() }); C.toast(fresh ? '✓ اتسجلت الدفعة — سند القبض جاهز' : 'اتحفظ التعديل ✓'); if (fresh) docSheet('rc', c, { p }, done); }
    } catch (e) { M.$('#paE').textContent = C.F.authMsg ? C.F.authMsg(e) : String(e.message || e); b.disabled = false; b.textContent = 'حاول تاني'; } };
}
/* ---------- مصروف ---------- */
function expUI(c, idx, done) {
  const old = idx != null ? c.exps[idx] : null;
  const M = modal(`<h3>${old ? '✎ تعديل مصروف' : '＋ مصروف'} — ${esc(c.name)}</h3>
    <div class="pp-et">${EXP_TYPES.map(([t, ic]) => `<label><input type="radio" name="et" value="${t}" ${(old ? old.type : 'مواصلات') === t ? 'checked' : ''}><span>${ic} ${t}</span></label>`).join('')}</div>
    <div class="sv-grid"><div class="fld"><label>المبلغ (ر.س)</label><input class="in sp-big" id="exA" dir="ltr" inputmode="decimal" value="${esc(old ? old.amt : '')}"></div><div class="fld"><label>التاريخ</label><input class="in" type="date" id="exD" value="${esc(old ? old.d : dKey())}"></div>
    <div class="fld wide"><label>البيان (اختياري)</label><input class="in" id="exN" value="${esc(old ? old.note : '')}" placeholder="مثال: رسوم بلدي"></div></div>
    <div class="fld"><label>📎 صورة الإيصال / الفاتورة (اختياري)</label><input type="file" accept="image/*" id="exF" class="in"></div><p class="err" id="exE"></p>
    <div class="xl-acts"><button class="btn btn-red" id="exS">💾 حفظ</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`); dismiss(M);
  pasteZone(M.$('#exF')); setTimeout(() => M.$('#exA').focus(), 50);
  M.$('#exS').onclick = async () => { const a = num(M.$('#exA').value); if (!(a > 0)) { M.$('#exE').textContent = 'اكتب المبلغ'; return; } const b = M.$('#exS'); b.disabled = true;
    try { const f = M.$('#exF').files[0]; let img = old && old.img || ''; if (f) { const nw = await putMedia(c.sheet, c.id, await photoData(f), 'exp'); if (img) dropMedia(img); img = nw; }
      const x = old || { id: PS.tok(6), at: Date.now(), by: myName() }; Object.assign(x, { type: (M.$('[name=et]:checked') || {}).value || 'أخرى', amt: a, d: M.$('#exD').value || dKey(), note: M.$('#exN').value.trim().slice(0, 140), img });
      if (!old) (c.exps = c.exps || []).push(x); M.close(); if (await done()) C.toast('اتسجل المصروف ✓'); } catch (e) { M.$('#exE').textContent = C.F.authMsg(e); b.disabled = false; } };
}

/* ================= المطالبة: اختيار الدفعات + مشاريع تانية لنفس العميل ================= */
async function claimUI(c, instIds, done) {
  let others = []; try { const ph = String(c.phone || '').replace(/\D/g, '').slice(-9), nm = nrm(c.name).replace(/\s+/g, ' ').trim();
    others = (await loadClients(c.sheet)).filter(x => x.id !== c.id && restOf(x) > 0 && ((ph.length >= 9 && String(x.phone || '').replace(/\D/g, '').slice(-9) === ph) || (nm && nrm(x.name).replace(/\s+/g, ' ').trim() === nm))); } catch (e) { }
  docSheet('req', c, { instIds, others }, done);
}
// بنود المطالبة لمشروع: مجدولة ⇒ الدفعات المختارة (الباقي منها) · حر ⇒ مبلغ
function claimRows(c, sel) { if (isSched(c)) { const IS = instState(c); const ids = sel && sel.ids;
  const pick = IS.filter(x => x.st !== 'paid' && (ids ? ids.includes(x.id) : (x.st === 'late' || x.st === 'due'))); const P = pick.length ? pick : IS.filter(x => x.st !== 'paid').slice(0, 1);
  return { amt: P.reduce((a, x) => a + x.left, 0), ids: P.map(x => x.id), rows: IS.map(x => ({ t: x.t, due: x.due, amt: x.amt, left: x.left, st: x.st, on: P.some(y => y.id === x.id) })) }; }
  const a = sel && sel.amt != null ? sel.amt : restOf(c); return { amt: a, ids: [], free: true, note: sel && sel.note || '', rows: [] }; }

/* ================= مستند (مطالبة / سند / كشف) — رسالة أو PDF ================= */
function docSheet(kind, c, o, done) {
  const ov = document.createElement('div'); ov.className = 'sh-ov'; const touch = PS.isTouch() || PS.canShareFiles(), B = ID();
  const st = { T: docT(kind), sg: sgnOf(kind).slice(), sgE: {}, due: dueTxt(), no: '', sel: { [c.id]: { ids: o.instIds || null } }, inc: {}, tab: 'pdf', msgDirty: false, logged: false, vat: (() => { try { return localStorage.getItem('pp.vat') || 'none'; } catch (e) { return 'none'; } })(), cvat: c.vatNo || '' };
  const projs = () => [c, ...(o.others || []).filter(x => st.inc[x.id])];
  const claimAmt = () => projs().reduce((a, x) => a + claimRows(x, st.sel[x.id]).amt, 0);
  const VC = () => vatCalc(claimAmt(), kind === 'req' ? st.vat : 'none');
  const amtOf = () => kind === 'rc' ? num(o.p.amt) : kind === 'req' ? VC().total : restOf(c);
  const vars = () => { const pj = projs().map(projLabel).join('، و'), a = amtOf(), bk = B.bank || {};
    const V = VC(); return { 'العميل': c.name || '', 'المشروع': pj, 'المبلغ': kind === 'req' && V.mode !== 'none' ? money2(a) : money(a), 'الضريبة': kind === 'req' && V.mode !== 'none' ? `\n(شامل ضريبة القيمة المضافة 15%: ${money2(V.vat)} ر.س — قبل الضريبة ${money2(V.base)} ر.س)` : '', 'بالحروف': tafqit(a), 'الميعاد': st.due, 'الإجمالي': money(projs().reduce((s, x) => s + num(x.total), 0)), 'المدفوع': money(projs().reduce((s, x) => s + paidOf(x), 0)),
      'الباقي_رقم': money(restOf(c)), 'الباقي': restOf(c) > 0 ? `الباقي: *${money(restOf(c))} ر.س*` : 'تم سداد كامل المبلغ ✓', 'رقم': kind === 'rc' ? o.p.rc : st.no, 'الشركة': B.ar, 'التحية': c.name ? GR.greet(c.name) : '',
      'البنك': bk.iban ? `\n\n🏦 بيانات السداد:\n${bk.name || ''}${bk.ben ? '\nالمستفيد: ' + bk.ben : ''}\nالآيبان: ${ibanF(bk.iban)}` : '' }; };
  const selUI = () => { if (kind !== 'req') return '';
    const one = x => { const R = claimRows(x, st.sel[x.id]);
      if (isSched(x)) { const IS = instState(x).filter(y => y.st !== 'paid'); return IS.map(y => `<label class="pp-ck ${y.st === 'late' ? 'late' : ''}"><input type="checkbox" data-pi="${esc(x.id)}" value="${esc(y.id)}" ${R.ids.includes(y.id) ? 'checked' : ''}><span><b>${esc(y.t)}</b> · ${money(y.left)} ر.س · ${kAr(y.due)}${y.st === 'late' ? ` · <em>متأخرة ${y.late} يوم</em>` : ''}</span></label>`).join('') || '<p class="hint">كل الدفعات مدفوعة</p>'; }
      return `<div class="pp-fa"><label>المبلغ المطلوب (ر.س)</label><input data-pa="${esc(x.id)}" dir="ltr" inputmode="decimal" value="${esc(R.amt)}"><small class="hint">الباقي ${money(restOf(x))} — تقدر تكتب مبلغ أقل</small></div>`; };
    return `<div class="pp-sel"><label>${isSched(c) ? 'الدفعات المطلوبة' : 'المطالبة'}</label>${one(c)}
      ${(o.others || []).length ? `<label>مشاريع تانية لنفس العميل (اختار تضيفها للمطالبة)</label>${o.others.map(x => `<label class="pp-ck"><input type="checkbox" data-inc="${esc(x.id)}" ${st.inc[x.id] ? 'checked' : ''}><span><b>${esc(projLabel(x))}</b> · باقي ${money(restOf(x))} ر.س</span></label>${st.inc[x.id] ? `<div class="pp-sub">${one(x)}</div>` : ''}`).join('')}` : ''}
      ${[st.T.intro, st.T.outro, msgT('req')].some(x => String(x || '').includes('{الميعاد}')) ? `<label>ميعاد السداد</label><input id="sdDue" value="${esc(st.due)}">` : ''}
      ${B.bank && B.bank.iban ? `<div class="pp-bank"><b>🏦 بيانات السداد</b><div>${esc(B.bank.name || '')}${B.bank.ben ? ' · ' + esc(B.bank.ben) : ''}<br><span dir="ltr" class="mono">${esc(ibanF(B.bank.iban))}</span></div><div class="sp-row"><button type="button" class="btn btn-ghost sm" data-a="iban">نسخ الآيبان</button>${B.qr ? '<button type="button" class="btn btn-ghost sm" data-a="qr">▦ إرسال الباركود</button>' : ''}</div></div>` : (isMgr() ? '<p class="hint">💡 ضيف بيانات البنك والآيبان من «⚙ الهوية الرسمية» عشان تطلع في المطالبة.</p>' : '')}
      <label>🧾 ضريبة القيمة المضافة</label><div class="pp-vat">${Object.entries(VAT_L).map(([k, l]) => `<button type="button" data-vat="${k}" class="${st.vat === k ? 'on' : ''}">${st.vat === k ? '◉' : '○'} ${l}</button>`).join('')}</div>
      <label>الرقم الضريبي للعميل <small class="hint">(اختياري — لو شركة، بيظهر في المطالبة)</small></label><input id="sdCv" dir="ltr" inputmode="numeric" value="${esc(st.cvat)}" placeholder="3xxxxxxxxxxxxx3">
      <div class="pp-tot">${totHtml()}</div></div>`; };
  const totHtml = () => { const V = VC(); return V.mode === 'none' ? `المطلوب: <b>${money(V.total)} ر.س</b> <small class="hint">— ${tafqit(V.total)}</small>`
    : `<div class="pp-vt"><span>قبل الضريبة <b>${money2(V.base)}</b></span><span>الضريبة 15% <b>${money2(V.vat)}</b></span><span class="t">الإجمالي <b>${money2(V.total)}</b> ر.س</span></div><small class="hint">${tafqit(V.total)}</small>`; };
  const title = { req: '✉ مطالبة', rc: '🧾 سند قبض', st: '📄 كشف حساب' }[kind];
  const paint = () => { const y = ov.querySelector('.sh-box') ? ov.querySelector('.sh-box').scrollTop : 0, ph = ov.querySelector('#sdP') ? ov.querySelector('#sdP').value : (c.phone || ''), msg = ov.querySelector('#sdM') && st.msgDirty ? ov.querySelector('#sdM').value : fill(msgT(kind), vars());
    ov.innerHTML = `<div class="sh-box pp-sh"><button type="button" class="sh-cx" data-a="x" aria-label="إغلاق" title="إغلاق">✕</button><h3>${title} — ${esc(c.name || '')}</h3>
      ${selUI()}
      <div class="pp-tabs sm"><button type="button" data-tb="pdf" class="${st.tab === 'pdf' ? 'on' : ''}">📄 ${kind === 'req' ? 'خطاب' : 'ملف'} PDF</button><button type="button" data-tb="msg" class="${st.tab === 'msg' ? 'on' : ''}">💬 رسالة نصية</button></div>
      <label>📱 رقم جوال العميل</label><input id="sdP" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(ph)}">
      ${st.tab === 'msg' ? `<label>🗨 الرسالة <small class="hint">(تقدر تعدّلها)</small></label><textarea id="sdM"></textarea>
        <button type="button" class="sh-b sh-wa" data-a="wam">💬 إرسال واتساب</button><div class="pp-2"><button type="button" class="sh-b sh-pr" data-a="sms">✉ SMS</button><button type="button" class="sh-b sh-pr" data-a="cp">📋 نسخ</button></div>`
      : `<p class="sh-h">${B.stamp && signers().find(x => x.id === 'mgr' && x.sig) ? 'PDF رسمي بلوجو وختم وتوقيع الشركة ✓' : '⚠️ الختم أو توقيع المدير لسه مش مرفوعين — من «⚙ الهوية الرسمية».'}</p>
        <button type="button" class="sh-b sh-pr" data-a="ed">✏️ عدّل قبل الطباعة</button><label>🗨 رسالة مع الملف</label><textarea id="sdM" class="sm"></textarea>
        <button type="button" class="sh-b sh-wa" data-a="wa">📤 إرسال PDF للعميل (واتساب)</button><div class="pp-2"><button type="button" class="sh-b sh-sv" data-a="dl">⬇ تنزيل PDF</button><button type="button" class="sh-b sh-pr" data-a="pv">👁 معاينة / طباعة</button></div>`}
      <button type="button" class="sh-b sh-x" data-a="x">إغلاق</button></div>`;
    ov.querySelector('#sdM').value = msg; ov.querySelector('.sh-box').scrollTop = y; blob = null; };
  let blob = null;
  document.body.appendChild(ov); paint();
  ov.addEventListener('input', e => { if (e.target.id === 'sdM') st.msgDirty = true; else if (e.target.id === 'sdDue') { st.due = e.target.value; blob = null; } else if (e.target.dataset.pa) { st.sel[e.target.dataset.pa] = { amt: num(e.target.value) }; blob = null; const t = ov.querySelector('.pp-tot'); if (t) t.innerHTML = totHtml(); if (0) t.innerHTML = `المطلوب: <b>${money(claimAmt())} ر.س</b> <small class="hint">— ${tafqit(claimAmt())}</small>`; if (!st.msgDirty) ov.querySelector('#sdM').value = fill(msgT(kind), vars()); } });
  ov.addEventListener('change', e => { const t = e.target;
    if (t.dataset.pi) { const id = t.dataset.pi; st.sel[id] = { ids: [...ov.querySelectorAll(`[data-pi="${id}"]:checked`)].map(i => i.value) }; paint(); }
    else if (t.dataset.inc) { st.inc[t.dataset.inc] = t.checked; paint(); }
    else if (t.id === 'sdDue') paint(); });
  const ensureNo = async () => { if (kind === 'req' && !st.no) st.no = await nextNo('c', (y, n) => `CL-${y}-${n}`); };
  const docO = () => ({ kind, c, p: o.p, T: st.T, sg: st.sg, sgE: st.sgE, due: st.due, no: kind === 'req' ? st.no : kind === 'rc' ? o.p.rc : `ST-${dKey().replace(/-/g, '')}`, projs: projs().map(x => ({ c: x, ...claimRows(x, st.sel[x.id]) })), amt: amtOf(), vat: kind === 'req' ? VC() : null, cvat: st.cvat });
  const logIt = async via => { if (kind !== 'req' || st.logged) return; st.logged = true; const at = Date.now();
    for (const x of projs()) { const R = claimRows(x, st.sel[x.id]); (x.claims = x.claims || []).push({ no: st.no || '', at, amt: R.amt, via, by: myName(), with: projs().length > 1 ? projs().map(y => y.id) : undefined });
      (x.inst || []).forEach(y => { if (R.ids.includes(y.id)) y.sent = at; });
      if (x !== c) { try { await C.F.setDoc(C.F.doc(C.db, 'svpay', x.id), { claims: JSON.parse(JSON.stringify(x.claims)), inst: x.inst || [], upd: at }, { merge: true }); } catch (e) { } }
      // v19.51: المطالبة بتوصل لقسم المحاسبة
      if (st.no && R.amt > 0) ACC.upsert(C.F, C.db, ('svp_' + x.id + '_' + st.no).replace(/[\/]/g, '-'), { dept: 'sv', src: 'svpay', srcId: x.id, client: x.name || '', phone: x.phone || '', title: [x.txType || 'معاملة مساحية', x.txNo ? 'معاملة ' + x.txNo : '', x.district].filter(Boolean).join(' · '), ...(V => ({ amount: V.total, ...(V.mode !== 'none' ? { vatMode: V.mode, base: V.base, vat: V.vat } : {}) }))(vatCalc(R.amt, st.vat)), claimNo: st.no, sentAt: at, // v19.81: المحاسبة بتاخد المبلغ بالضريبة
       sentVia: via, by: C.me.uid, byName: myName() }).catch(e => console.warn('acc', e)); }
    if (done) done(); };
  ov.addEventListener('input', e => { if (e.target.id === 'sdCv') { st.cvat = String(e.target.value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 15); blob = null; } });
  ov.addEventListener('click', async e => { const vb = e.target.closest('[data-vat]'); if (vb) { st.vat = vb.dataset.vat; try { localStorage.setItem('pp.vat', st.vat); } catch (x) { } st.msgDirty = false; paint(); return; }
    if (e.target === ov) return ov.remove(); const tb = e.target.closest('[data-tb]'); if (tb) { st.tab = tb.dataset.tb; st.msgDirty = false; paint(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'x') return ov.remove();
    const ph = String(ov.querySelector('#sdP').value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); let txt = ov.querySelector('#sdM').value.trim();
    if (a === 'iban') { if (await PS.copyText(ibanN(B.bank.iban))) C.toast('اتنسخ الآيبان ✓'); return; }
    if (a === 'qr') { try { const bl = await (await fetch(B.qr)).blob(); const f = 'باركود السداد.png'; if (touch) await PS.shareFile(bl, f, 'باركود التحويل — ' + B.ar); else PS.download(bl, f); } catch (x) { alert(x.message || x); } return; }
    if (a === 'ed') return editDoc(kind, st, () => { blob = null; });
    if (a === 'wam' || a === 'sms' || a === 'cp') { if (ph && ph.length < 9) return alert('رقم الجوال ناقص');
      if (kind === 'req' && !st.no) { try { await ensureNo(); if (!st.msgDirty) { ov.querySelector('#sdM').value = fill(msgT(kind), vars()); txt = ov.querySelector('#sdM').value.trim(); } } catch (x) { } }
      if (a === 'cp') { if (await PS.copyText(txt)) C.toast('اتنسخت الرسالة ✓'); }
      else if (a === 'sms') { const u = `sms:${ph ? '+' + PS.waNo(ph) : ''}${/iP(hone|ad)/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(txt.replace(/\*/g, ''))}`; location.href = u; }
      else { if (ph) PS.waOpen(ph, txt); else window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, 'shamrani_wa'); }
      return logIt({ wam: 'واتساب', sms: 'SMS', cp: 'نسخ' }[a]); }
    const t0 = b.dataset.t0 || (b.dataset.t0 = b.textContent), fresh = !blob; let rdy = false; b.disabled = true; b.textContent = '⏳ جارٍ تجهيز الـ PDF…';
    try { await ensureNo(); const D = docO(); blob = blob || await buildPdf(D); const name = docName(D);
      if (a === 'dl') { PS.download(blob, name); return logIt('PDF'); } if (a === 'pv') { PS.openPdf(blob, name); return; }
      if (ph && ph.length < 9) return alert('رقم الواتساب ناقص');
      if (touch && fresh && PS.isIOS()) { rdy = true; return; }
      if (touch) { const r = await PS.shareFile(blob, name, txt); if (r === 'cancel') return; if (r === 'downloaded' && ph) PS.waOpen(ph, txt); }
      else { PS.download(blob, name); window.open(ph ? `https://wa.me/${PS.waNo(ph)}?text=${encodeURIComponent(txt)}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, 'shamrani_wa'); }
      logIt('PDF واتساب');
    } catch (x) { console.error(x); alert('تعذّر عمل الـ PDF: ' + (x && x.message || x)); } finally { b.disabled = false; b.textContent = rdy ? PS.READY : t0; b.classList.toggle('rdy', rdy); } });
}

/* ---------- ✏️ عدّل قبل الطباعة: كل النصوص والموقّعين — للمستند ده بس أو كافتراضي ---------- */
function editDoc(kind, st, changed) {
  const SG = signers(); const T = st.T;
  const f = (k, l, rows = 1) => `<div class="fld"><label>${l}</label>${rows > 1 ? `<textarea class="in" data-t="${k}" rows="${rows}">${esc(T[k] || '')}</textarea>` : `<input class="in" data-t="${k}" value="${esc(T[k] || '')}">`}</div>`;
  const M = modal(`<h3>✏️ عدّل ${{ req: 'المطالبة', rc: 'السند', st: 'كشف الحساب' }[kind]} قبل الطباعة</h3>
    <p class="hint">تقدر تكتب: {العميل} · {المشروع} · {المبلغ} · {بالحروف} · {الميعاد} — بيتبدلوا لوحدهم.</p>
    <div class="sv-grid">${f('t1', 'العنوان')}${f('t2', 'العنوان بالإنجليزي')}</div>${f('to', 'الموجّه إليه')}${f('hi', 'التحية')}${f('intro', 'نص الخطاب', 3)}${kind === 'req' ? `<div class="fld"><label>ميعاد السداد</label><input class="in" id="edDue" value="${esc(st.due)}"></div>` : ''}${f('outro', 'الختام', 3)}
    <h4 style="margin:6px 0 0">✍️ التوقيعات</h4><p class="hint">علّم مين يظهر — وتقدر تغيّر الاسم والمسمّى. «المهندس المسؤول» لو اسمه فاضي بياخد اسم «تابع مين».</p>
    <div class="pp-sgl">${SG.map(x => { const e = st.sgE[x.id] || {}; return `<div class="pp-sgr"><input type="checkbox" data-sg="${esc(x.id)}" ${st.sg.includes(x.id) ? 'checked' : ''}><input class="in" data-sgt="${esc(x.id)}" value="${esc(e.title ?? x.title)}" placeholder="المسمّى"><input class="in" data-sgn="${esc(x.id)}" value="${esc(e.name ?? x.name ?? '')}" placeholder="${x.id === 'eng' ? 'اسم «تابع مين»' : 'الاسم'}"></div>`; }).join('')}</div>
    <div class="xl-acts"><button class="btn btn-red" id="edOne">✓ للمستند ده بس</button>${isMgr() ? '<button class="btn btn-ghost" id="edDef">💾 احفظ كافتراضي</button>' : ''}<button class="btn btn-ghost" id="edRs">↺ النص الأصلي</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`, 'pp-edm');
  M.ov.style.zIndex = 99995; dismiss(M);
  const collect = () => { M.$$('[data-t]').forEach(e => T[e.dataset.t] = e.value); const d = M.$('#edDue'); if (d) st.due = d.value; st.sg = SG.filter(x => M.$(`[data-sg="${x.id}"]`).checked).map(x => x.id);
    st.sgE = {}; SG.forEach(x => { const t = M.$(`[data-sgt="${x.id}"]`).value.trim(), n = M.$(`[data-sgn="${x.id}"]`).value.trim(); if (t !== x.title || n !== (x.name || '')) st.sgE[x.id] = { title: t, name: n }; }); };
  M.$('#edOne').onclick = () => { collect(); changed(); M.close(); C.toast('اتعدّل للمستند ده ✓'); };
  M.$('#edRs').onclick = () => { Object.assign(T, DOC_T[kind]); M.$$('[data-t]').forEach(e => e.value = T[e.dataset.t] || ''); };
  const dd = M.$('#edDef'); if (dd) dd.onclick = async () => { collect(); const P = C.P = C.P || {}; const tpl = { ...(P.tpl || {}), [kind]: { ...T } }, sgn = { ...(P.sgn || {}), [kind]: st.sg };
    const L = signers().map(x => { const e = st.sgE[x.id]; const o = { id: x.id, title: e ? e.title : x.title, name: x.id === 'mgr' ? '' : (e ? e.name : x.name || ''), sig: x.id === 'mgr' ? '' : x.sig || '', stamp: !!x.stamp }; return o; });
    const ch = { tpl, sgn, signers: L, dueTxt: kind === 'req' ? st.due : P.dueTxt || dueTxt(), by: myName(), at: Date.now() };
    try { await C.F.setDoc(C.F.doc(C.db, 'svSettings', 'pay'), ch, { merge: true }); Object.assign(P, ch);
      const mg = st.sgE.mgr; if (mg && mg.name) { await C.F.setDoc(C.F.doc(C.db, 'svSettings', 'main'), { mgr: mg.name }, { merge: true }); C.S.mgr = mg.name; }
      st.sgE = {}; changed(); M.close(); C.toast('اتحفظ كافتراضي لكل المستندات الجاية ✓'); } catch (e) { C.toast(C.F.authMsg(e), 1); } };
}

/* ================= PDF رسمي ================= */
const ST_AR = { paid: 'مدفوعة', late: 'متأخرة', due: 'مستحقة', part: 'مدفوعة جزئياً', up: 'قادمة' };
// v19.61: التوقيع — المدير العام على اليمين (الاسم + الإمضاء) · ختم الشركة على الشمال ومكتوب فوقه «ختم الشركة» · من غير أسماء موظفين
function sigBlock(D) { const B = ID(), m = signers().find(x => x.id === 'mgr') || {}, e = (D.sgE || {}).mgr || {};
  return `<div class="pd2-sg"><div class="gm"><small>${esc(e.title || m.title || 'المدير العام')}</small><span class="ss">${B.stamp ? `<img class="stp" src="${B.stamp}" alt="">` : ''}${m.sig ? `<img class="sig" src="${m.sig}" alt="">` : '<i class="ln"></i>'}</span><b>${esc(e.name || m.name || '')}</b></div>
  </div>`; } // v19.75: الختم فوق الإمضاء (متداخلين) عشان محدش يقصّهم
function letterhead(B, tx) { return `<div class="pd2-hd"><span class="lgw"><img class="lg" src="${esc(B.logo)}" alt=""></span><div class="co"><b>${esc(B.ar)}</b><small dir="ltr">${esc(B.en)}</small></div>
  <div class="ids">${B.phone && !tx ? `<span>📞 جوال: <b dir="ltr">${esc(B.phone)}</b></span>` : ''}${B.addr ? `<span>📍 ${esc(B.addr)}</span>` : ''}${B.cr ? `<span>س.ت: <b dir="ltr">${esc(B.cr)}</b>${B.lic ? ` · ترخيص: <b dir="ltr">${esc(B.lic)}</b>` : ''}</span>` : ''}${B.tax ? `<span>الرقم الضريبي: <b dir="ltr">${esc(B.tax)}</b></span>` : ''}</div></div>`; }
const footer = (B, i, n, tx) => `<div class="pd2-ft"><span>${esc(B.ar)}</span><span>${esc([tx ? B.tax && 'الرقم الضريبي ' + B.tax : B.phone && 'جوال ' + B.phone, B.email].filter(Boolean).join(' · '))}</span><span>صفحة ${i} من ${n}</span></div>`;
export function docPages(D) {
  const B = ID(), c = D.c, T = D.T, kind = D.kind, date = kind === 'rc' ? (D.p.paidAt || D.p.at) : Date.now();
  const V = { 'العميل': c.name || '', 'المشروع': D.projs.map(x => projLabel(x.c)).join('، و'), 'المبلغ': money(D.amt), 'بالحروف': tafqit(D.amt), 'الميعاد': D.due };
  const para = s => s ? `<p>${esc(fill(s, V)).replace(/\n/g, '<br>')}</p>` : '';
  const toLine = (kind === 'req' || (D.vat && D.vat.mode !== 'none') ? `<div class="pd2-pt"><div><small>من</small><b>${esc(B.ar)}</b><span>الرقم الضريبي: <b dir="ltr">${esc(B.tax || '—')}</b></span></div><div><small>إلى</small><b>${esc(c.name || '')}</b>${D.cvat || (D.vat && D.vat.mode !== 'none') ? `<span>الرقم الضريبي: <b dir="ltr">${esc(D.cvat || '—')}</b></span>` : ''}</div></div>` : '')
    + (T.to ? `<p class="to">${esc(fill(T.to, V)).replace(/\s{2,}/g, '&nbsp;&nbsp;&nbsp;')}</p>` : '');
  // صفوف الجدول
  let head = [], rows = [];
  if (kind === 'req') { const multi = D.projs.length > 1;
    D.projs.forEach(x => { if (multi) rows.push(`<tr class="grp"><td colspan="5">${esc(projLabel(x.c))}</td></tr>`);
      if (x.free) { rows.push(`<tr><td colspan="3">قيمة الأعمال المتفق عليها</td><td>${money(num(x.c.total))}</td><td>—</td></tr>`, `<tr class="hl"><td colspan="3">${esc(x.note || 'المبلغ المستحق حالياً')}</td><td>${money(x.amt)}</td><td>مطلوب</td></tr>`); }
      else x.rows.forEach((r, i) => rows.push(`<tr class="${r.on ? 'hl' : ''}"><td>${esc(ORD[i] || i + 1)}</td><td>${esc(String(r.t).replace(/^الدفعة\s+\S+\s*[—-]?\s*/, '') || '—')}</td><td>${kAr(r.due)}</td><td>${money(r.on ? r.left : r.amt)}</td><td>${r.on ? (r.st === 'late' ? 'مطلوبة — متأخرة' : 'مطلوبة') : ST_AR[r.st] || ''}</td></tr>`)); });
    head = ['الدفعة', 'البيان', 'الاستحقاق', 'المبلغ (ر.س)', 'الحالة'];
    // v19.75: الضريبة شغالة → جدول بنود: م · البند · الكمية · السعر · الضريبة 15% · الإجمالي
    if (D.vat && D.vat.mode !== 'none') { const it = []; D.projs.forEach(x => { if (x.free) it.push({ t: (x.note && x.note !== 'المبلغ المستحق حالياً' ? x.note + ' — ' : 'دفعة مستحقة — ') + workOf(x.c.txType), a: x.amt });
        else x.rows.filter(r => r.on).forEach(r => it.push({ t: D.projs.length > 1 ? `${r.t} — ${projLabel(x.c)}` : r.t, a: r.left })); });
      let sb = 0, sv = 0; const L = it.filter(y => y.a > 0).map((y, i, A) => { const last = i === A.length - 1, v = vatCalc(y.a, D.vat.mode);
        const b = last ? Math.round((D.vat.base - sb) * 100) / 100 : v.base, t = last ? Math.round((D.vat.vat - sv) * 100) / 100 : v.vat; sb += b; sv += t;
        return `<tr><td>${i + 1}</td><td class="it">${esc(y.t)}</td><td>1</td><td>${money2(b)}</td><td>${money2(t)}</td><td><b>${money2(b + t)}</b></td></tr>`; });
      head = ['م', 'البند', 'الكمية', 'السعر', 'ضريبة 15%', 'الإجمالي'];
      rows = [...L, `<tr class="sub"><td colspan="3">الإجمالي (ر.س)</td><td>${money2(D.vat.base)}</td><td>${money2(D.vat.vat)}</td><td>${money2(D.vat.total)}</td></tr>`]; } }
  else if (kind === 'st') { const P = (c.pays || []).filter(p => p.st === 'paid').sort((a, b) => (a.paidAt || a.at || 0) - (b.paidAt || b.at || 0));
    head = ['#', 'التاريخ', 'البيان', 'طريقة الدفع', 'رقم السند', 'المبلغ (ر.س)'];
    rows = P.map((p, i) => `<tr><td>${i + 1}</td><td>${dAr(p.paidAt || p.at)}</td><td>${esc(p.note || 'دفعة')}</td><td>${esc(p.method || '—')}</td><td dir="ltr">${esc(p.rc || '')}</td><td>${money(p.amt)}</td></tr>`);
    if (!rows.length) rows.push('<tr><td colspan="6">لا توجد مدفوعات مسجلة حتى تاريخه</td></tr>'); }
  const CH = 15, chunks = []; for (let i = 0; i < Math.max(1, rows.length); i += (i ? 26 : CH)) chunks.push(rows.slice(i, i + (i ? 26 : CH)));
  const table = R => R.length ? `<table class="pd2-tb${kind === 'req' && D.vat && D.vat.mode !== 'none' ? ' inv' : ''}"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${R.join('')}</table>` : '';
  const ref = `<div class="pd2-ref"><span>الرقم المرجعي: <b dir="ltr">${esc(D.no || '')}</b></span><span>التاريخ: <b>${dAr(date)}م</b> الموافق <b>${hijri(date)}</b></span></div>`;
  const ttl = `<div class="pd2-tt"><h1>${esc(fill(T.t1, V))}</h1><small dir="ltr">${esc(T.t2 || '')}</small></div>`; // v19.61: العنوان بلون الشركة
  const bk = B.bank || {}, payBox = kind === 'req' && (bk.iban || B.qr) ? `<div class="pd2-pay"><div><b>بيانات السداد</b>${bk.name ? `<span>البنك: ${esc(bk.name)}</span>` : ''}${bk.ben ? `<span>اسم المستفيد: ${esc(bk.ben)}</span>` : ''}${bk.acc ? `<span>رقم الحساب: <b dir="ltr">${esc(bk.acc)}</b></span>` : ''}${bk.iban ? `<span>رقم الآيبان: <b dir="ltr">${esc(ibanF(bk.iban))}</b></span>` : ''}</div>${B.qr ? `<figure class="qr"><img src="${B.qr}" alt=""><figcaption>امسح للسداد</figcaption></figure>` : ''}</div>` : '';
  const VT = D.vat && D.vat.mode !== 'none' ? D.vat : null, M$ = VT ? money2 : money;
  // v19.75: الضريبة — قبل الضريبة · ضريبة القيمة المضافة 15% · الإجمالي شامل الضريبة
  const vatTb = VT ? `<table class="pd2-kv pd2-vat"><tr><th>الإجمالي قبل الضريبة</th><td>${money2(VT.base)} ر.س</td></tr><tr><th>ضريبة القيمة المضافة (15%)</th><td>${money2(VT.vat)} ر.س</td></tr><tr class="t"><th>الإجمالي شامل الضريبة</th><td>${money2(VT.total)} ر.س</td></tr></table>` : '';
  const amtBox = cls => `<div class="pd2-amt ${cls}"><div><b>${kind === 'rc' ? 'المبلغ المستلم' : kind === 'st' ? 'الرصيد المتبقي' : VT ? 'المبلغ المطلوب سداده (شامل الضريبة)' : 'المبلغ المطلوب سداده'}</b><small>${tafqit(D.amt)}</small></div><strong>${M$(D.amt)} <small>ر.س</small></strong></div>`;
  const sumTb = X => `<table class="pd2-kv">${X.map(([a, b, cl]) => `<tr class="${cl || ''}"><th>${a}</th><td>${b}</td></tr>`).join('')}</table>`;
  const body = [];
  if (kind === 'rc') { const p = D.p;
    body.push(toLine, para(T.hi), para(T.intro), sumTb([['المبلغ', `<b>${money(p.amt)} ر.س</b>`], ['طريقة الدفع', esc(p.method || '—') + (p.ref ? ` · مرجع <span dir="ltr">${esc(p.ref)}</span>` : '')], ['تاريخ السداد', dAr(p.paidAt || p.at)], ['البيان', esc(p.note || projLabel(c))],
      ['الإجمالي المتفق عليه', money(num(c.total)) + ' ر.س'], ['إجمالي المدفوع', money(paidOf(c)) + ' ر.س', 'g'], ['الباقي', money(restOf(c)) + ' ر.س', 'r']]), amtBox('g'), para(T.outro)); }
  const pages = chunks.map((R, i) => { const first = i === 0, last = i === chunks.length - 1;
    const inner = kind === 'rc' ? body.join('') : `${first ? toLine + para(T.hi) + para(T.intro) : '<p class="hint">تابع الجدول…</p>'}${table(R)}${last ? (kind === 'st' ? sumTb([['الإجمالي المتفق عليه', money(num(c.total)) + ' ر.س'], ['إجمالي المدفوع', money(paidOf(c)) + ' ر.س', 'g'], ['الباقي', money(restOf(c)) + ' ر.س', 'r']]) + (isSched(c) ? `<table class="pd2-tb sm"><tr><th>الدفعة</th><th>الاستحقاق</th><th>المبلغ</th><th>المدفوع</th><th>الحالة</th></tr>${instState(c).map(x => `<tr><td>${esc(x.t)}</td><td>${kAr(x.due)}</td><td>${money(x.amt)}</td><td>${money(x.paid)}</td><td>${ST_AR[x.st]}</td></tr>`).join('')}</table>` : '') : (VT ? `<p class="pd2-tf">المبلغ المطلوب سداده شامل الضريبة: <b>${money2(VT.total)} ر.س</b> — ${tafqit(VT.total)}</p>` : amtBox('')) + payBox) + para(T.outro) : ''}`;
    return `<div class="pd2"><img class="wm" src="${esc(B.logo)}" alt="">${letterhead(B, kind === 'req')}${first ? ttl + ref : ''}<div class="pd2-bd">${inner}</div>${last ? sigBlock(D) : ''}${footer(B, i + 1, chunks.length, kind === 'req')}</div>`; });
  return kind === 'rc' ? [pages[0]] : pages;
}
// العلامة المائية: نسخة باهتة من اللوجو مرسومة جاهزة (رسم الصور في الـ PDF مابيحترمش الشفافية)
const FADE = {};
async function faded(src) { if (FADE[src]) return FADE[src]; const im = new Image(); await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = src; });
  const k = Math.min(1, 600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const g = cv.getContext('2d'); g.globalAlpha = .035; g.drawImage(im, 0, 0, cv.width, cv.height); return FADE[src] = cv.toDataURL('image/png'); }
async function buildPdf(D) {
  const box = document.createElement('div'); box.className = 'pd-box'; box.innerHTML = docPages(D).join(''); document.body.appendChild(box);
  try { const wm = $$('.wm', box); if (wm.length) { try { const f = await faded(wm[0].getAttribute('src')); wm.forEach(i => i.src = f); } catch (e) { wm.forEach(i => i.remove()); } }
    await Promise.all($$('img', box).map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); try { await document.fonts.ready; } catch (e) { } await new Promise(r => setTimeout(r, 120));
    const urls = []; for (const pg of $$('.pd2', box)) urls.push(await PS.pageImage(pg, { ratio: 2, quality: .9 })); return await PS.pdfFromPages(urls); } finally { box.remove(); }
}
// v19.61: اسم الملف بالإنجليزي (واتساب كان بيبوّظ الاسم العربي ويطلّعه Ø³Ù†Ø¯…) — اسم الشركة + نوع المستند + رقمه
const docName = D => `${String(ID().en || 'Saad Al-Shamrani Engineering').replace(/[^\x20-\x7E]/g, '').trim()} - ${{ req: 'Payment Claim', rc: 'Payment Receipt', st: 'Statement of Account' }[D.kind]} ${String(D.no || '').replace(/\//g, '-')}`.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf';

/* ================= ⚙ الهوية الرسمية ================= */
async function vSettings() {
  if (!isMgr()) { C.frame(`${C.back('#pay', 'دفعات العملاء')}<div class="card" style="text-align:center;padding:40px"><h2>الهوية الرسمية</h2><p class="hint">مدير قسم المساحة أو المالك بس اللي يعدّلها.</p></div>`); return; }
  const S = C.S || {}, P = C.P || {}, B = ID();
  const cur = { logo: P.logo || '', stamp: S.stamp || '', mgrSig: S.mgrSig || '', qr: P.qr || (/^assets\//.test(B.qr) ? '' : B.qr) };
  const co = { ar: B.ar, en: B.en, cr: B.cr, lic: B.lic, tax: B.tax, addr: B.addr, phone: B.phone, email: B.email }, bank = Object.assign({ name: '', ben: B.ar, acc: '', iban: '' }, B.bank || {});
  let SG = signers().map(x => ({ ...x })); const sgn = { req: sgnOf('req').slice(), rc: sgnOf('rc').slice(), st: sgnOf('st').slice() };
  const tpl = { req: docT('req'), rc: docT('rc'), st: docT('st') }, msg = { req: msgT('req'), rc: msgT('rc'), st: msgT('st') };
  const box = (k, l, h) => `<div class="sp-br"><b>${l}</b><div class="pv" data-pv="${k}"></div><small class="hint">${h}</small><input type="file" accept="image/*" data-f="${k}" hidden><div class="sp-row"><button type="button" class="btn btn-red sm" data-up="${k}">⬆ ارفع</button><button type="button" class="btn btn-ghost sm" data-rm="${k}">شيل</button></div></div>`;
  const inp = (o, k, l, ltr) => `<div class="fld"><label>${l}</label><input class="in" data-o="${o}" data-k="${k}" value="${esc((o === 'co' ? co : bank)[k] || '')}" ${ltr ? 'dir="ltr"' : ''}></div>`;
  const KN = { req: 'المطالبة', rc: 'سند القبض', st: 'كشف الحساب' };
  C.frame(`${C.back('#pay', 'دفعات العملاء')}<h1 class="sv-h">⚙ الهوية الرسمية للمطالبات</h1><p class="desc">بتتحط ثابتة على كل مطالبة وسند قبض وكشف حساب. الأفضل صور PNG من غير خلفية.</p>
    <section class="card"><h3>🖼 الصور</h3><div class="sp-brs four">${box('logo', '🏢 لوجو الشركة', 'فوق في رأس الخطاب وعلامة مائية')}${box('stamp', '🔵 ختم الشركة', 'بيتحط فوق توقيع المدير')}${box('mgrSig', '✍️ توقيع المدير العام', 'تحت اسم المدير')}${box('qr', '▦ باركود / QR التحويل', 'بيظهر في بيانات السداد')}</div><p class="err" id="stE"></p></section>
    <section class="card"><h3>🏢 بيانات الشركة</h3><div class="sv-grid">${inp('co', 'ar', 'الاسم بالعربي')}${inp('co', 'en', 'الاسم بالإنجليزي', 1)}${inp('co', 'cr', 'السجل التجاري', 1)}${inp('co', 'lic', 'رقم الترخيص', 1)}${inp('co', 'tax', 'الرقم الضريبي (اختياري)', 1)}${inp('co', 'phone', 'الجوال', 1)}${inp('co', 'email', 'البريد', 1)}${inp('co', 'addr', 'العنوان')}</div></section>
    <section class="card"><h3>🏦 بيانات السداد</h3><div class="sv-grid">${inp('bank', 'name', 'البنك')}${inp('bank', 'ben', 'اسم المستفيد')}${inp('bank', 'acc', 'رقم الحساب', 1)}<div class="fld"><label>رقم الآيبان</label><input class="in" data-o="bank" data-k="iban" id="stIb" dir="ltr" value="${esc(bank.iban ? ibanF(bank.iban) : '')}" placeholder="SA00 0000 0000 0000 0000 0000"><small id="stIbM" class="hint"></small></div></div>
      <div class="fld"><label>ميعاد السداد الافتراضي في المطالبة</label><input class="in" id="stDue" value="${esc(dueTxt())}"></div></section>
    <section class="card"><h3>✍️ الموقّعين</h3><p class="hint">تقدر تغيّر اسم المدير العام والمساح وأي موقّع، وتضيف موقّعين. «المهندس المسؤول» لو اسمه فاضي بياخد اسم «تابع مين» في كل عميل. ● = الختم بيتحط على توقيعه.</p><div id="stSg"></div><button type="button" class="btn btn-ghost sm" id="stSgA">＋ موقّع</button>
      <h4>مين يوقّع على كل مستند</h4><div id="stSgn"></div></section>
    <section class="card"><h3>📄 نصوص المستندات (الافتراضية)</h3><p class="hint">{العميل} · {المشروع} · {المبلغ} · {بالحروف} · {الميعاد} بيتبدلوا لوحدهم. وتقدر تعدّل أي مستند لوحده قبل الطباعة.</p>
      ${['req', 'rc', 'st'].map(k => `<details class="pp-tp"><summary>${KN[k]}</summary><div class="sv-grid">${[['t1', 'العنوان'], ['t2', 'العنوان بالإنجليزي']].map(([f, l]) => `<div class="fld"><label>${l}</label><input class="in" data-tp="${k}" data-f="${f}" value="${esc(tpl[k][f] || '')}"></div>`).join('')}</div>${[['to', 'الموجّه إليه', 1], ['hi', 'التحية', 1], ['intro', 'نص الخطاب', 3], ['outro', 'الختام', 3]].map(([f, l, r]) => `<div class="fld"><label>${l}</label><textarea class="in" rows="${r}" data-tp="${k}" data-f="${f}">${esc(tpl[k][f] || '')}</textarea></div>`).join('')}<button type="button" class="btn btn-ghost sm" data-tpr="${k}">↺ رجّع النص الأصلي</button></details>`).join('')}</section>
    <section class="card"><h3>💬 رسائل الواتساب</h3><p class="hint">{التحية} · {العميل} · {المبلغ} · {المشروع} · {الإجمالي} · {المدفوع} · {الباقي} · {الميعاد} · {البنك} · {رقم} · {الشركة}</p>
      ${['req', 'rc', 'st'].map(k => `<div class="fld"><label>رسالة ${KN[k]}</label><textarea class="in" rows="6" data-msg="${k}">${esc(msg[k])}</textarea></div>`).join('')}</section>
    <section class="card"><h3>👁 معاينة</h3><div class="sp-row"><button type="button" class="btn btn-ghost sm" data-pvk="req">مطالبة تجريبية</button><button type="button" class="btn btn-ghost sm" data-pvk="rc">سند تجريبي</button></div></section>
    <div class="sv-act sticky"><button class="btn btn-red" id="stS">💾 حفظ الهوية الرسمية</button></div>`);
  const pv = () => ['logo', 'stamp', 'mgrSig', 'qr'].forEach(k => { $(`[data-pv="${k}"]`).innerHTML = cur[k] ? `<img src="${cur[k]}" alt="">` : k === 'logo' ? `<img src="${esc(S.logo || 'assets/img/mark.png')}" alt="" style="opacity:.45"><small>اللوجو الافتراضي</small>` : '<small>لسه ما اترفعش</small>'; });
  $$('[data-up]').forEach(b => b.onclick = () => $(`[data-f="${b.dataset.up}"][type=file]`).click());
  $$('[data-rm]').forEach(b => b.onclick = () => { cur[b.dataset.rm] = ''; pv(); });
  $$('input[type=file][data-f]').forEach(i => i.onchange = async () => { const f = i.files[0]; if (!f) return; try { cur[i.dataset.f] = await imgData(f, { stamp: 520, logo: 420, qr: 420, mgrSig: 460 }[i.dataset.f]); pv(); } catch (e) { $('#stE').textContent = e.message; } i.value = ''; });
  const ibM = () => { const v = $('#stIb').value, m = $('#stIbM'); m.textContent = !v.trim() ? '' : ibanOk(v) ? '✓ آيبان سعودي صحيح' : '⚠ الآيبان السعودي SA وبعده 22 رقم'; m.style.color = ibanOk(v) ? '#15803d' : '#c01818'; };
  $('#stIb').oninput = ibM; $('#stIb').onblur = () => { if (ibanOk($('#stIb').value)) $('#stIb').value = ibanF($('#stIb').value); }; ibM();
  const paintSg = () => { $('#stSg').innerHTML = SG.map((x, i) => `<div class="pp-sgr set"><label class="st" title="الختم على توقيعه"><input type="radio" name="sgst" value="${i}" ${x.stamp ? 'checked' : ''}>●</label><input class="in" data-si="${i}" data-sf="title" value="${esc(x.title || '')}" placeholder="المسمّى (مثال: المساح العام)"><input class="in" data-si="${i}" data-sf="name" value="${esc(x.id === 'mgr' ? x.name : x.name || '')}" placeholder="${x.id === 'eng' ? 'فاضي = اسم «تابع مين»' : 'الاسم'}">
      <span class="sig">${x.id === 'mgr' ? (cur.mgrSig ? `<img src="${cur.mgrSig}" alt="">` : '<small>التوقيع من فوق</small>') : x.sig ? `<img src="${x.sig}" alt="">` : '<small>بدون توقيع</small>'}</span>${x.id === 'mgr' ? '' : `<input type="file" accept="image/*" data-ss="${i}" hidden><button type="button" class="btn btn-ghost sm" data-su="${i}">توقيع</button>${x.sig ? `<button type="button" class="btn btn-ghost sm" data-sr="${i}">شيل</button>` : ''}`}${['mgr', 'eng'].includes(x.id) ? '' : `<button type="button" class="btn btn-ghost sm" data-sd="${i}" style="color:#c01818">×</button>`}</div>`).join('');
    $$('[data-si]').forEach(e => e.oninput = () => { SG[+e.dataset.si][e.dataset.sf] = e.value; paintSgn(); });
    $$('[name=sgst]').forEach(e => e.onchange = () => SG.forEach((x, i) => x.stamp = i === +e.value));
    $$('[data-su]').forEach(b => b.onclick = () => $(`[data-ss="${b.dataset.su}"]`).click());
    $$('[data-ss]').forEach(e => e.onchange = async () => { if (!e.files[0]) return; SG[+e.dataset.ss].sig = await imgData(e.files[0], 420); paintSg(); });
    $$('[data-sr]').forEach(b => b.onclick = () => { SG[+b.dataset.sr].sig = ''; paintSg(); });
    $$('[data-sd]').forEach(b => b.onclick = () => { const x = SG[+b.dataset.sd]; if (!confirm(`تشيل «${x.title || x.name}»؟`)) return; SG.splice(+b.dataset.sd, 1); ['req', 'rc', 'st'].forEach(k => sgn[k] = sgn[k].filter(i => i !== x.id)); paintSg(); paintSgn(); }); };
  const paintSgn = () => { $('#stSgn').innerHTML = ['req', 'rc', 'st'].map(k => `<div class="pp-sgn"><b>${KN[k]}</b>${SG.map(x => `<label><input type="checkbox" data-sk="${k}" value="${esc(x.id)}" ${sgn[k].includes(x.id) ? 'checked' : ''}> ${esc(x.title || x.name || '—')}</label>`).join('')}</div>`).join('');
    $$('[data-sk]').forEach(e => e.onchange = () => { const k = e.dataset.sk; sgn[k] = SG.map(x => x.id).filter(id => $(`[data-sk="${k}"][value="${id}"]`).checked); }); };
  $('#stSgA').onclick = () => { SG.push({ id: PS.tok(5), title: '', name: '', sig: '' }); paintSg(); paintSgn(); };
  $$('[data-tpr]').forEach(b => b.onclick = () => { const k = b.dataset.tpr; $$(`[data-tp="${k}"]`).forEach(e => e.value = DOC_T[k][e.dataset.f] || ''); });
  const collect = () => { $$('[data-o]').forEach(e => (e.dataset.o === 'co' ? co : bank)[e.dataset.k] = e.value.trim()); bank.iban = ibanN(bank.iban);
    ['req', 'rc', 'st'].forEach(k => { $$(`[data-tp="${k}"]`).forEach(e => tpl[k][e.dataset.f] = e.value); msg[k] = $(`[data-msg="${k}"]`).value; }); };
  const apply = () => { const mg = SG.find(x => x.id === 'mgr') || {};
    const pay = { logo: cur.logo, qr: cur.qr, co, bank, dueTxt: $('#stDue').value.trim() || dueTxt(), signers: SG.map(x => ({ id: x.id, title: x.title || '', name: x.id === 'mgr' ? '' : x.name || '', sig: x.id === 'mgr' ? '' : x.sig || '', stamp: !!x.stamp })), sgn, tpl, msg, by: myName(), at: Date.now() };
    const main = { stamp: cur.stamp, mgrSig: cur.mgrSig, mgr: mg.name || S.mgr, hdr: { ...(S.hdr || {}), ar: co.ar, en: co.en, cr: co.cr, lic: co.lic, addr: co.addr, email: co.email }, brandBy: myName(), brandAt: Date.now() };
    return { pay, main }; };
  $$('[data-pvk]').forEach(b => b.onclick = async () => { collect(); const { pay, main } = apply(); const P0 = C.P, S0 = { mgr: S.mgr, mgrSig: S.mgrSig, stamp: S.stamp, hdr: S.hdr }; C.P = { ...P0, ...pay }; Object.assign(S, main);
    const k = b.dataset.pvk, demo = { name: 'عميل تجريبي', txType: 'رفع مساحي', district: 'العارض', follow: myName(), total: 10000, mode: 'sched', inst: [{ id: 'a', t: 'الدفعة الأولى — عند التعاقد', amt: 4000, due: addM(dKey(), -1) }, { id: 'b', t: 'الدفعة الثانية — بعد الرفع', amt: 3000, due: dKey() }, { id: 'c', t: 'الدفعة الثالثة — عند التسليم', amt: 3000, due: addM(dKey(), 1) }], pays: [{ amt: 4000, st: 'paid', paidAt: Date.now(), method: 'تحويل بنكي', rc: 'SV-R-0000/0000', note: 'الدفعة الأولى' }] };
    const D = { kind: k, c: demo, p: demo.pays[0], T: { ...tpl[k] }, sg: sgn[k], sgE: {}, due: pay.dueTxt, no: k === 'req' ? 'CL-0000-0000' : 'SV-R-0000/0000', projs: [{ c: demo, ...claimRows(demo, { ids: ['b'] }) }], amt: k === 'req' ? 3000 : 4000 };
    b.disabled = true; try { PS.openPdf(await buildPdf(D), 'معاينة.pdf'); } catch (e) { alert(e.message || e); } finally { b.disabled = false; C.P = P0; Object.assign(S, S0); } });
  $('#stS').onclick = async () => { collect(); if (bank.iban && !ibanOk(bank.iban)) { if (!confirm('الآيبان مش بالشكل السعودي (SA + 22 رقم). تحفظ برضه؟')) return; }
    const { pay, main } = apply(), sz = JSON.stringify(pay).length; if (sz > 950000) return C.toast('الصور كبيرة أوي — صغّر اللوجو أو التوقيعات وحاول تاني', 1);
    const b = $('#stS'); b.disabled = true;
    try { await C.F.setDoc(C.F.doc(C.db, 'svSettings', 'pay'), pay, { merge: true }); await C.F.setDoc(C.F.doc(C.db, 'svSettings', 'main'), main, { merge: true }); C.P = Object.assign(C.P || {}, pay); Object.assign(S, main); C.toast('اتحفظت الهوية الرسمية ✓ — ثابتة على كل المستندات'); }
    catch (e) { C.toast(C.F.authMsg(e), 1); } b.disabled = false; };
  pv(); paintSg(); paintSgn();
}

/* ================= إكسل: تنزيل مقسم + تحميل شيت (بالباسورد) ================= */
const HEAD = ['اسم العميل', 'رقم العميل', 'نوع المعاملة', 'رقم المعاملة', 'الحي', 'تابع مين', 'حالة الشغل', 'جديد / قديم', 'طريقة السداد', 'حالة السداد', 'المتفق عليه', 'المدفوع', 'الباقي', 'مطالبات مستنية', 'المصروفات', 'صافي الربح', 'عدد الدفعات', 'موعد السداد / الدفعة الجاية', 'الشيت', 'ملاحظات'];
const nextDue = c => { if (isSched(c)) { const x = instState(c).find(y => y.st !== 'paid'); return x ? kAr(x.due) : ''; } return c.due ? kAr(c.due) : ''; };
const cRow = c => [c.name || '', c.phone || '', c.txType || '', c.txNo || '', c.district || '', c.follow || '', c.done ? 'خلصت' : 'شغالة', c.kind === 'old' ? 'قديم' : 'جديد', isSched(c) ? 'دفعات مجدولة' : 'دفع حر', ST_TAG[stOf(c)][1], num(c.total), paidOf(c), restOf(c), reqOf(c), expOf(c), paidOf(c) - expOf(c), (c.pays || []).filter(p => p.st === 'paid').length, nextDue(c), sheetName(c.sheet), c.note || ''];
const totRow = (L, label = 'الإجمالي') => { const S = sums(L); return [label, '', '', '', '', '', '', '', '', `${S.late} متأخرة`, S.total, S.paid, S.rest, S.req, S.exp, S.net, '', '', `${S.n} عميل`, '']; };
// v19.54: إكسل منسّق — عنوان كبير · هيدر غامق · صفوف مخططة · أرقام بفواصل · المدفوع أخضر والباقي أحمر · الحالات بألوان
const XS = { T: { b: 1, sz: 18, c: 'FFFFFF', bg: 'B91C1C', al: 'center' }, ST: { i: 1, sz: 10, c: '7F1D1D', bg: 'FDECEC', al: 'center' }, H: { b: 1, c: 'FFFFFF', bg: '1F2937', al: 'center', bd: 1, wrap: 1 },
  SEC: { b: 1, sz: 12, c: '991B1B', bg: 'FEE2E2', bd: 1 }, KL: { sz: 10, c: '6B7280', bg: 'F3F4F6', al: 'center', bd: 1 } };
const TAGC = [[/مكتمل|مدفوع|خلص|خالص|تم/, '166534', 'DCFCE7'], [/متأخر/, '991B1B', 'FEE2E2'], [/مستحق|مطالبة|جزئي/, '92400E', 'FEF3C7'], [/جاري|شغال|قادمة/, '1E40AF', 'DBEAFE']];
const XL_CO = 'شركة سعد (مفرح) الشمراني للاستشارات الهندسية — قسم المساحة';
function xSheet(name, title, head, body, T = [], tot = null, pre = []) {
  const n = head.length, L = String.fromCharCode(64 + Math.min(26, n)), z = (r, v, st) => [{ v, s: st }, ...Array(n - 1).fill(0).map(() => ({ v: '', s: st }))];
  const cell = (v, t, zb, tt) => { const bg = tt ? 'FEF3C7' : zb ? 'F9FAFB' : 'FFFFFF', base = { bd: tt ? 2 : 1, bg, b: tt ? 1 : 0 };
    if (t === 'p' && typeof v === 'number') return { v, s: { ...base, fmt: 'pct', al: 'center', b: 1, c: v >= 1 ? '15803D' : '1F2937' } };
    if (t === 'n' || t === 'g' || t === 'r') return { v, s: { ...base, fmt: 'num', al: 'center', c: t === 'g' && v ? '15803D' : t === 'r' && v > 0 ? 'C8102E' : '1F2937', b: tt || (t !== 'n' && v) ? 1 : 0 } };
    if (t === 'tag' && v && !tt) { const m = TAGC.find(([re]) => re.test(v)); if (m) return { v, s: { ...base, b: 1, c: m[1], bg: m[2], al: 'center' } }; }
    return { v, s: { ...base, al: t === 'c' || t === 'tag' ? 'center' : 'right' } }; };
  const rows = [z(0, title, XS.T), z(1, `${XL_CO} · تاريخ التقرير ${dAr()}`, XS.ST), Array(n).fill(''), ...pre, head.map(h => ({ v: h, s: XS.H })),
    ...body.map((r, ri) => r.map((v, ci) => cell(v, T[ci], ri % 2, 0)))];
  if (tot) rows.push(tot.map((v, ci) => cell(v, T[ci], 0, 1)));
  if (!body.length) rows.push(z(0, 'مفيش بيانات', { i: 1, c: '9CA3AF', al: 'center', bd: 1 }));
  const hr = 3 + pre.length, merges = [`A1:${L}1`, `A2:${L}2`]; if (!body.length) merges.push(`A${rows.length}:${L}${rows.length}`);
  pre.forEach((r, k) => (r._m || []).forEach(m => merges.push(m.replace(/#/g, 4 + k))));
  const widths = head.map((h, c) => Math.min(42, Math.max(11, String(h).length + 4, ...body.slice(0, 200).map(r => String(typeof r[c] === 'number' ? money(r[c]) : r[c] ?? '').length + 4))));
  return { name, rows, styled: 1, merges, widths, freeze: hr + 1, heights: { 0: 40, 1: 22, 2: 8, [hr]: 32 } };
}
const CT = ['t', 't', 'c', 'c', 'c', 't', 'tag', 'c', 'c', 'tag', 'n', 'g', 'r', 'n', 'n', 'n', 'c', 'c', 'c', 't'];
export function exportXl(L, title) {
  const N = L.filter(c => c.kind !== 'old'), O = L.filter(c => c.kind === 'old'), U = L.filter(c => restOf(c) > 0).sort((a, b) => restOf(b) - restOf(a)), LT = L.filter(c => stOf(c) === 'late');
  const sRow = (l, X) => { const S = sums(X); return [l, S.n, S.total, S.paid, S.rest, S.req, S.exp, S.net, S.total ? S.paid / S.total : 0]; };
  const SH = ['البند', 'عدد العملاء', 'إجمالي المتفق عليه', 'المدفوع', 'الباقي', 'مطالبات مستنية', 'المصروفات', 'صافي الربح', 'نسبة التحصيل'], ST = ['t', 'c', 'n', 'g', 'r', 'n', 'n', 'n', 'p'];
  const A = sums(L), kv = [['عدد العملاء', A.n, '1F2937'], ['المتفق عليه', A.total, '1F2937'], ['المحصّل', A.paid, '15803D'], ['الباقي عند العملاء', A.rest, 'C8102E']];
  const kl = [], kvv = []; kv.forEach(([l, v, c]) => { kl.push({ v: l, s: XS.KL }, { v: '', s: XS.KL }); kvv.push({ v, s: { b: 1, sz: 18, c, al: 'center', bd: 1, fmt: 'num' } }, { v: '', s: { bd: 1 } }); });
  kl.push({ v: 'نسبة التحصيل', s: XS.KL }); kvv.push({ v: A.total ? A.paid / A.total : 0, s: { b: 1, sz: 18, c: 'B91C1C', al: 'center', bd: 1, fmt: 'pct' } });
  kl._m = kvv._m = ['A#:B#', 'C#:D#', 'E#:F#', 'G#:H#']; const sp = Array(9).fill('');
  const sec = t => Object.assign([{ v: t, s: XS.SEC }, ...Array(8).fill(0).map(() => ({ v: '', s: XS.SEC }))], { _m: ['A#:I#'] });
  const sum = xSheet('الملخص', `💰 ملخص دفعات العملاء — ${title}`, SH,
    [sRow('🆕 العملاء الجدد', N), sRow('📁 العملاء القدام', O), sRow('— جارية', L.filter(c => stOf(c) === 'run')), sRow('— متأخرة', LT), sRow('— مكتملة', L.filter(c => stOf(c) === 'done')), sRow('— لسه عليهم فلوس', U)],
    ST, sRow('الإجمالي (كل المشاريع)', L), [kl, kvv, sp, sec('📊 التفاصيل حسب النوع والحالة')]);
  sum.heights[4] = 34;
  sum.widths = [24, 13, 18, 15, 15, 15, 14, 14, 14];
  const list = (nm, X, t) => xSheet(nm, t, HEAD, X.map(cRow), CT, totRow(X));
  const pays = []; L.forEach(c => (c.pays || []).forEach(p => pays.push([dAr(p.paidAt || p.at), c.name || '', c.txType || '', c.txNo || '', num(p.amt), p.st === 'paid' ? 'مدفوع' : 'مطالبة', p.method || '', p.ref || '', p.rc || '', p.note || '', p.rcBy || p.by || '', sheetName(c.sheet)])));
  const ins = []; L.filter(isSched).forEach(c => instState(c).forEach(x => ins.push([c.name || '', projLabel(c), x.t, kAr(x.due), num(x.amt), x.paid, x.left, ST_AR[x.st], x.late || '', x.sent ? dAr(x.sent) : '', sheetName(c.sheet)])));
  const exps = []; L.forEach(c => (c.exps || []).forEach(x => exps.push([kAr(x.d), c.name || '', projLabel(c), x.type || '', num(x.amt), x.note || '', x.by || '', sheetName(c.sheet)])));
  const tsum = (R, k, lbl, n) => { const t = Array(n).fill(''); t[0] = lbl; t[k] = R.reduce((a, r) => a + (+r[k] || 0), 0); return t; };
  const sh = [sum, list('العملاء الجدد', N, '🆕 العملاء الجدد'), list('العملاء القدام', O, '📁 العملاء القدام'), list('المتأخرة', LT, '⚠️ المشاريع المتأخرة'), list('لسه مدفعوش', U, '⏳ عملاء لسه عليهم فلوس'),
    xSheet('كل الدفعات', '🧾 سجل كل الدفعات', ['التاريخ', 'العميل', 'نوع المعاملة', 'رقم المعاملة', 'المبلغ', 'الحالة', 'طريقة الدفع', 'المرجع', 'رقم السند', 'البيان', 'سجّلها', 'الشيت'], pays, ['c', 't', 'c', 'c', 'g', 'tag', 'c', 'c', 'c', 't', 't', 'c'], tsum(pays.filter(r => r[5] === 'مدفوع'), 4, 'إجمالي المدفوع', 12)),
    xSheet('جدول الدفعات', '📅 جدول الدفعات المجدولة', ['العميل', 'المشروع', 'الدفعة', 'الاستحقاق', 'المبلغ', 'المدفوع منها', 'الباقي منها', 'الحالة', 'أيام التأخير', 'آخر مطالبة', 'الشيت'], ins, ['t', 't', 't', 'c', 'n', 'g', 'r', 'tag', 'c', 'c', 'c']),
    xSheet('المصروفات', '🧰 المصروفات', ['التاريخ', 'العميل', 'المشروع', 'النوع', 'المبلغ', 'البيان', 'سجّلها', 'الشيت'], exps, ['c', 't', 't', 'c', 'r', 't', 't', 'c'], tsum(exps, 4, 'إجمالي المصروفات', 8))];
  const by = {}; L.forEach(c => (by[c.sheet] = by[c.sheet] || []).push(c));
  if (Object.keys(by).length > 1) { const m = xSheet('حسب المهندس', '👷 حسب المهندس', ['المهندس', ...SH.slice(1)], Object.entries(by).map(([k, X]) => sRow(sheetName(k), X)), ST, sRow('الإجمالي', L)); sh.push(m); }
  PS.download(xlsx(sh), `دفعات العملاء - ${title} - ${dKey()}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'));
}
const COLS = { name: /اسم/, phone: /رقم العميل|جوال|هاتف|موبايل/, txType: /نوع/, txNo: /رقم المعامل|المعامله/, district: /الحي/, follow: /تابع|المسؤول|المهندس/, done: /الحال|خلص/, kind: /قديم|جديد/, total: /المتفق|القيم|الاجمالي|الإجمالي|المبلغ/, paid: /المدفوع|مدفوع/, note: /ملاحظ/ };
export async function parseSheetFile(file) {
  const B = await readBook(file), out = [];
  for (const S of B) { const R = S.rows, rn = Object.keys(R).map(Number).sort((a, b) => a - b); let hr = null, map = {};
    for (const r of rn.slice(0, 12)) { const m = {}; Object.entries(R[r]).forEach(([c, v]) => { const t = String(v); for (const [k, re] of Object.entries(COLS)) if (!m[k] && re.test(t) && !(k === 'name' && /المعامل/.test(t)) && !(k === 'total' && /الباقي/.test(t)) && !(k === 'done' && /السداد/.test(t))) { m[k] = +c; break; } }); if (m.name && (m.total || m.phone || m.txNo)) { hr = r; map = m; break; } }
    if (!hr) continue;
    for (const r of rn.filter(x => x > hr)) { const g = k => map[k] ? R[r][map[k]] : ''; const name = String(g('name') || '').trim(); if (!name || /^(الاجمالي|الإجمالي|المجموع|total|مثال)/i.test(name)) continue;
      out.push({ name, phone: String(g('phone') || '').trim(), txType: String(g('txType') || '').trim(), txNo: String(g('txNo') || '').trim(), district: String(g('district') || '').trim(), follow: String(g('follow') || '').trim(), done: /خلص|منته|تم/.test(String(g('done') || '')), kind: /جديد/.test(String(g('kind') || '')) ? 'new' : 'old', total: num(g('total')), paid: num(g('paid')), note: String(g('note') || '').trim() }); } }
  return out;
}
function importXl(s, done) {
  const fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.xlsx'; fi.onchange = async () => { const f = fi.files[0]; if (!f) return; let L = [];
    try { L = await parseSheetFile(f); } catch (e) { alert('تعذّر قراية الملف: ' + (e.message || e)); return; }
    if (!L.length) { alert('مالقيتش جدول فيه عمود «اسم العميل». نزّل «نموذج فاضي» واملاه.'); return; }
    const T = L.reduce((a, c) => a + c.total, 0), P = L.reduce((a, c) => a + Math.min(c.paid, c.total || c.paid), 0);
    const M = modal(`<h3>⬆ تحميل شيت على «${esc(sheetName(s))}»</h3><p class="hint">لقيت <b>${L.length}</b> عميل · متفق <b>${money(T)}</b> · مدفوع <b>${money(P)}</b> · باقي <b>${money(Math.max(0, T - P))}</b>.<br>العملاء بيتضافوا <b>قدام</b> (إلا اللي مكتوب قدامه جديد) بطريقة «دفع حر»، والمدفوع بيتسجّل دفعة «رصيد سابق من الإكسل».</p>
      <div class="sp-pv">${L.slice(0, 8).map(c => `<div>${esc(c.name)} — ${money(c.total)} / ${money(c.paid)}</div>`).join('')}${L.length > 8 ? `<div>… و${L.length - 8} كمان</div>` : ''}</div>
      <div class="xl-acts"><button class="btn btn-red" id="imGo">🔒 تحميل بالباسورد</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`); dismiss(M);
    M.$('#imGo').onclick = async () => { M.close(); if (!await pwGuard(C, `تحميل ${L.length} عميل من «${f.name}» على الشيت`, '⬆ تحميل')) return;
      const { F, db } = C; try { for (let i = 0; i < L.length; i += 400) { const wb = F.writeBatch(db); L.slice(i, i + 400).forEach(x => { const paid = x.paid > 0 ? [{ id: PS.tok(6), amt: x.paid, note: 'رصيد سابق من الإكسل', st: 'paid', at: Date.now(), paidAt: Date.now(), d: dKey(), by: myName(), rcBy: myName() }] : [];
          wb.set(F.doc(F.collection(db, 'svpay')), { sheet: s, txType: x.txType, name: x.name.slice(0, 80), phone: x.phone, follow: x.follow, txNo: x.txNo, district: x.district, done: x.done, kind: x.kind, total: x.total, mode: 'free', note: x.note, pays: paid, by: C.me.uid, byName: myName(), at: Date.now(), upd: Date.now(), imported: f.name.slice(0, 80) }); }); await wb.commit(); }
        C.toast(`اتحمّل ${L.length} عميل ✓`); done(); } catch (e) { C.toast(F.authMsg(e), 1); } };
  }; fi.click();
}
