// v19.51: قسم المحاسبة — المطالبات المالية من كل الأقسام · مطالبة (PDF رسمي / PDF مكتوب / رسالة) · دفع وسند قبض · المدفوعة
import './click.js?v=20.94';
import * as F from './fb.js?v=20.94';
import * as VA from './viewas.js?v=20.94';
import * as PS from './pdfshare.js?v=20.94';
import * as A from './acc-send.js?v=20.94';
import { pasteZone } from './paste.js?v=20.94';
import './uizoom.js?v=20.94';
const { auth, db } = F, { DEPT, num, money, leftOf } = A;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#root');
function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(e._t); e._t = setTimeout(() => e.className = 'toast', 3000); }
const toEn = s => F.toEn(String(s ?? ''));
const dKey = (t = Date.now()) => new Date(t + 3 * 36e5).toISOString().slice(0, 10);
const dAr = t => new Date(+t || Date.now()).toLocaleDateString('en-GB');
const hijri = t => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(+t || Date.now())).replace(/\s*هـ$/, '') + ' هـ'; } catch (e) { return ''; } };
const ago = t => { const n = Math.floor((Date.now() - (+t || 0)) / 864e5); return n <= 0 ? 'النهارده' : n === 1 ? 'امبارح' : n < 30 ? `من ${n} يوم` : n < 365 ? `من ${Math.round(n / 30)} شهر` : `من ${Math.round(n / 365)} سنة`; };
const ageD = r => Math.floor((Date.now() - (+r.sentAt || +r.at || 0)) / 864e5);

let me = null, emp = null, isOwner = false, S = null, L = [], TAB = 'new', DF = '', BF = '', Q = '', MI = [], MT = 'new';
const can = m => isOwner || (emp && emp.active !== false && Array.isArray(emp.mods) && emp.mods.includes(m));
const myName = () => isOwner ? ((emp && emp.name) || 'المالك') : ((emp && emp.name) || '');
const TAX0 = '314897754700003'; // v20.83: الرقم الضريبي لشركة الشمراني — ديفولت موجود على طول
const DEF_S = { co: 'شركة سعد مفرح مبارك الشمراني للاستشارات الهندسية', coEn: 'Saad Al-Shamrani Engineering Consultants', cr: '', vatNo: TAX0, vat: false, vatRate: 15, addr: 'حي العارض — الرياض — المملكة العربية السعودية', phone: '0570086833', email: '',
  banks: [{ name: '', ben: '', iban: '' }], qr: '', logo: 'assets/img/mark.png', stamp: '', sig: '', acct: '', acctT: 'المحاسب', mgr: 'م/ سعد مفرح الشمراني', mgrSig: '', lateDays: 30, remDays: 3 };
const ALINMA = { name: 'مصرف الإنماء (alinma bank)', ben: 'مكتب سعد مفرح الشمراني للاستشارات الهندسية', acc: '68203950411000', iban: 'SA8905000068203950411000' }; // v20.68
const ibK = x => String(x || '').replace(/\s/g, '').toUpperCase();
// v20.70: الختم والإمضاء من غير خلفية بيضا — علشان الختم يقعد فوق الإمضاء والاتنين يبانوا
const clearBg = src => new Promise(res => { if (!src) return res(''); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 1], p[i + 2]); if (m > 238) p[i + 3] = 0; else if (m > 200) p[i + 3] = Math.round(p[i + 3] * (238 - m) / 38); } x.putImageData(d, 0, 0); res(c.toDataURL('image/png')); } catch (e) { res(src); } }; im.onerror = () => res(src); im.src = src; });
const IMT = {}; const imT = async k => { const v = S[k] || ''; if (!IMT[k] || IMT[k][0] !== v) IMT[k] = [v, await clearBg(v)]; return IMT[k][1]; };
const prepSig = async () => { await imT('stamp'); await imT('mgrSig'); }, imS = k => IMT[k] && IMT[k][0] === S[k] ? IMT[k][1] : S[k] || '';
async function loadS() {
  let d = {}; try { const s = await F.getDoc(F.doc(db, 'accSettings', 'main')); if (s.exists()) d = s.data(); } catch (e) { }
  S = Object.assign(structuredClone(DEF_S), d);
  if (!S.vatNo) S.vatNo = TAX0;
  // v20.83: الختم وتوقيع المدير لو مش مرفوعين في المحاسبة ⇒ من إعدادات المساحة (كانوا بيتجابوا أول مرة بس ⇒ المطالبة كانت بتطلع من غيرهم)
  if (d.at && (!S.stamp || !S.mgrSig)) { try { const m = await F.getDoc(F.doc(db, 'svSettings', 'main')); if (m.exists()) { const x = m.data(); S.stamp = S.stamp || x.stamp || ''; S.mgrSig = S.mgrSig || x.mgrSig || '';
    if (S.stamp || S.mgrSig) F.setDoc(F.doc(db, 'accSettings', 'main'), { stamp: S.stamp, mgrSig: S.mgrSig }, { merge: true }).catch(() => { }); } } catch (e) { } } // بتتحفظ في المحاسبة علشان المحاسب يشوفها كمان
  if (!d.at) { // أول مرة: بناخد البنك والختم والتوقيع من إعدادات المساحة لو متاحة
    try { const p = await F.getDoc(F.doc(db, 'svSettings', 'pay')); if (p.exists()) { const x = p.data(); if (x.bank && x.bank.iban) S.banks = [{ name: x.bank.name || '', ben: x.bank.ben || '', iban: x.bank.iban || '' }]; if (x.qr) S.qr = x.qr; if (x.co) { S.cr = x.co.cr || S.cr; S.vatNo = x.co.vat || S.vatNo; } } } catch (e) { }
    try { const m = await F.getDoc(F.doc(db, 'svSettings', 'main')); if (m.exists()) { const x = m.data(); S.stamp = S.stamp || x.stamp || ''; S.mgrSig = S.mgrSig || x.mgrSig || ''; S.mgr = x.mgr || S.mgr; } } catch (e) { }
  }
  // v20.68: حساب مصرف الإنماء هو الأساسي في المطالبات (أول حساب) + الـQR بتاعه — لو اتشال من الإعدادات بيفضل متشال
  if (!S.noAlinma) { const B = (S.banks || []).filter(b => b && (b.iban || b.name)), i = B.findIndex(b => ibK(b.iban) === ALINMA.iban); if (i < 0) B.unshift({ ...ALINMA }); else if (i > 0) B.unshift(B.splice(i, 1)[0]); if (!B[0].acc) B[0].acc = ALINMA.acc; S.banks = B; }
  if (!S.qr || (S.banks[0] && ibK(S.banks[0].iban) === ALINMA.iban && !S.qrSet)) S.qr = 'assets/img/alinma-qr.png';
}
const bank = () => (S.banks || []).find(b => b && b.iban) || {};
const ibanN = s => toEn(s).replace(/\s/g, '').toUpperCase();
const ibanF = s => ibanN(s).replace(/(.{4})/g, '$1 ').trim();
export function tafqit(v) { let n = Math.floor(+v || 0); const hl = Math.round(((+v || 0) - n) * 100); if (!n && !hl) return 'صفر ريال';
  const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'], hund = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  const u = x => { const h = Math.floor(x / 100), r = x % 100, P = []; if (h) P.push(hund[h]); if (r) P.push(r < 20 ? ones[r] : (r % 10 ? ones[r % 10] + ' و' : '') + tens[Math.floor(r / 10)]); return P.join(' و'); };
  const G = [['', '', '', ''], ['ألف', 'ألفان', 'آلاف', 'ألف'], ['مليون', 'مليونان', 'ملايين', 'مليون']]; const P = [];
  for (let i = 2; i >= 0; i--) { const k = Math.floor(n / 1000 ** i) % 1000; if (!k) continue; if (i === 0) P.push(u(k)); else P.push(k === 1 ? G[i][0] : k === 2 ? G[i][1] : k <= 10 ? u(k) + ' ' + G[i][2] : u(k) + ' ' + G[i][3]); }
  return (n ? P.join(' و') + ' ريال سعودي' : '') + (hl ? (n ? ' و' : '') + u(hl) + ' هللة' : '') + ' فقط لا غير'; }

/* ---------- الشكل العام ---------- */
const top = () => `<header class="top"><div class="top-in"><a class="brand" href="portal.html"><img src="assets/img/mark.png" alt="">قسم المحاسبة</a><div class="who"><span class="chip">👤 ${esc(myName() || 'المحاسب')}</span><button class="btn btn-ghost sm" id="lo">خروج</button></div></div></header>`;
function frame(html) { root.innerHTML = top() + `<main class="shell ac">${html}</main>`; $('#lo').onclick = () => F.signOut(auth); }
const isNew = r => r.status === 'open' && !r.seen, isOpen = r => r.status === 'open', isLate = r => r.status === 'open' && ageD(r) >= (+S.lateDays || 30);
const remD = () => +S.remDays || 3, ageC = r => Math.floor((Date.now() - (+r.at || Date.now())) / 864e5), isRem = r => r.status === 'open' && ageC(r) >= remD(); // v20.65: 🔔 فات 3 أيام ومتسددتش
const TABS = [['new', '🆕 جديدة', isNew], ['open', '⏳ تحت التحصيل', r => isOpen(r) && r.seen], ['rem', '🔔 ماتسددتش', isRem], ['late', '⚠️ متأخرة', isLate], ['paid', '✅ مدفوعة', r => r.status === 'paid'], ['all', '🗂 الكل', r => r.status !== 'cancel'], ['cancel', '✕ ملغية', r => r.status === 'cancel']];
const tabF = k => (TABS.find(x => x[0] === k) || TABS[0])[2];
const mStart = () => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); };
const payAt = p => { const t = p.d ? new Date(p.d + 'T12:00:00').getTime() : 0; return t || +p.at || 0; };

async function load() { const q = F.query(F.collection(db, 'finReqs'), F.orderBy('at', 'desc'), F.limit(2000)); const s = await (F.liveQ ? F.liveQ('fin:2000', q) : F.getDocs(q)); // v20.94: مستمع حي — المطالبات مابتتحمّلش من أولها تاني مع كل حفظ
 L = s.docs.map(d => ({ id: d.id, ...d.data() })); }

function vHome() {
  const M0 = mStart(), coll = L.reduce((s, r) => s + (r.pays || []).filter(p => payAt(p) >= M0).reduce((a, p) => a + num(p.amt), 0), 0), nRc = L.reduce((s, r) => s + (r.pays || []).filter(p => payAt(p) >= M0 && num(p.amt) > 0).length, 0);
  const op = L.filter(isOpen), lt = L.filter(isLate), nw = L.filter(isNew);
  const base = L.filter(tabF(TAB)), q = toEn(Q).trim().toLowerCase();
  const byD = base.filter(r => !BF || r.byName === BF), V = byD.filter(r => (!DF || r.dept === DF) && (!q || [r.client, r.title, r.claimNo, r.code, r.phone, r.byName, ...(r.pays || []).map(p => p.rno)].some(x => toEn(x).toLowerCase().includes(q))));
  const senders = {}; base.forEach(r => { if (r.byName) senders[r.byName] = (senders[r.byName] || 0) + 1; });
  frame(`<a class="glass-back" href="portal.html">→ البوابة</a>
  <div class="ac-hd"><div><h1>🧾 المحاسبة</h1><p>المطالبات والتحصيل والسندات — اللي عملته بنفسك واللي جالك من الأقسام</p></div><div class="ac-hb"><a class="btn btn-mi" href="#miles">🏗 استلامات الإشراف${MI.filter(m => m.st === 'new').length ? `<i>${MI.filter(m => m.st === 'new').length}</i>` : ''}</a><button class="btn btn-red" id="acNew">➕ مطالبة جديدة</button><a class="btn btn-ghost" href="#set">⚙ الإعدادات</a></div></div>
  <div class="ac-k"><button data-tab="new" class="k-new"><small>🆕 طلبات مالية جديدة</small><b>${nw.length}</b><i>${money(nw.reduce((s, r) => s + leftOf(r), 0))} ر.س</i></button><button data-tab="open" class="k-op"><small>⏳ تحت التحصيل</small><b>${money(op.reduce((s, r) => s + leftOf(r), 0))}</b><i>ر.س · ${op.length} مطالبة</i></button>
    <button data-tab="paid" class="k-ok"><small>✅ المحصّل الشهر ده</small><b>${money(coll)}</b><i>ر.س · ${nRc} دفعة</i></button><button data-tab="late" class="k-lt"><small>⚠️ متأخر أكتر من ${+S.lateDays || 30} يوم</small><b>${money(lt.reduce((s, r) => s + leftOf(r), 0))}</b><i>ر.س · ${lt.length} مطالبة</i></button></div>
  ${(() => { const rm = L.filter(isRem); return rm.length && TAB !== 'rem' ? `<button class="ac-rem" data-tab="rem">🔔 <b>${rm.length}</b> ${rm.length === 1 ? 'مطالبة' : 'مطالبات'} فات عليها ${remD()} أيام أو أكتر ولسه ماتسددتش — <u>${money(rm.reduce((s, r) => s + leftOf(r), 0))} ر.س</u><i>اعرضها ←</i></button>` : ''; })()}
  <nav class="ac-tabs">${TABS.map(([k, l, f]) => { const n = L.filter(f).length; return `<button data-tab="${k}" class="${TAB === k ? 'on' : ''} t-${k}">${l} <i>${n}</i></button>`; }).join('')}</nav>
  <div class="ac-f"><div class="ac-ch">${[['', 'كل الأقسام'], ...Object.entries(DEPT).map(([k, [i, l]]) => [k, i + ' ' + l])].map(([k, l]) => { const n = byD.filter(r => !k || r.dept === k).length; return k && !n ? '' : `<button data-df="${k}" class="${DF === k ? 'on' : ''}">${l} <i>${n}</i></button>`; }).join('')}</div>
    ${Object.keys(senders).length ? `<div class="ac-snd"><small>✨ اللي بعتوا:</small>${Object.entries(senders).sort((a, b) => b[1] - a[1]).map(([n, c]) => `<button data-bf="${esc(n)}" class="${BF === n ? 'on' : ''}"><span>${esc(n.trim().slice(0, 1))}</span>${esc(n)} <i>${c}</i></button>`).join('')}</div>` : ''}
    <input class="in ac-q" id="acQ" placeholder="🔍 بحث بالاسم أو البيان أو رقم المطالبة أو السند" value="${esc(Q)}"></div>
  <div class="ac-l" id="acL">${V.length ? V.map(cardH).join('') : `<div class="ac-empty">${TAB === 'new' ? '🎉 مفيش طلبات مالية جديدة' : 'مفيش مطالبات هنا'}</div>`}</div>`);
  $$('[data-tab]').forEach(b => b.onclick = () => { TAB = b.dataset.tab; vHome(); });
  $$('[data-df]').forEach(b => b.onclick = () => { DF = b.dataset.df; vHome(); });
  $$('[data-bf]').forEach(b => b.onclick = () => { BF = BF === b.dataset.bf ? '' : b.dataset.bf; vHome(); });
  const qi = $('#acQ'); qi.oninput = () => { Q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { vHome(); const n = $('#acQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  $('#acNew').onclick = () => { NC = null; location.hash = '#new'; }; // v20.70: شاشة «مطالبة جديدة» بتاعة المحاسب // v20.65: بعد الإنشاء على طول مربع المطالبة (البنود والضريبة)
  $('#acL').onclick = e => { const b = e.target.closest('[data-a]'); const c = e.target.closest('.ac-c'); if (!c) return; const r = L.find(x => x.id === c.dataset.id); if (!r) return;
    const a = b ? b.dataset.a : 'info'; if (a === 'claim') claimDlg(r); else if (a === 'pay') payDlg(r); else if (a === 'rc') rcDlg(r, (r.pays || []).filter(p => p.rno).slice(-1)[0]); else if (a === 'rem') claimDlg(r, 'msg'); else infoDlg(r); };
}
const deptB = r => { const d = DEPT[r.dept] || DEPT.acc; return `<span class="ac-dp dp-${esc(r.dept || 'acc')}">${d[0]} ${d[1]}</span>`; };
function cardH(r) {
  const amt = num(r.amount), paid = num(r.paid), left = leftOf(r), pc = amt ? Math.min(100, Math.round(paid / amt * 100)) : 0, last = (r.pays || []).slice(-1)[0];
  const st = r.status === 'paid' ? '<span class="ac-st s-ok">✅ مدفوعة</span>' : r.status === 'cancel' ? '<span class="ac-st s-x">✕ ملغية</span>' : isLate(r) ? `<span class="ac-st s-lt">⚠️ متأخرة ${ageD(r)} يوم</span>` : isRem(r) ? `<span class="ac-st s-rm">🔔 من ${ageC(r)} يوم ومتسددتش</span>` : !r.seen ? '<span class="ac-st s-new">🆕 جديدة</span>' : paid ? '<span class="ac-st s-pt">🟡 مدفوع جزء</span>' : '<span class="ac-st s-op">⏳ تحت التحصيل</span>';
  return `<div class="ac-c ${isNew(r) ? 'is-new' : ''} ${r.status === 'paid' ? 'is-paid' : ''} st-${esc(r.dept || 'acc')}" data-id="${esc(r.id)}">
    <div class="ac-r1">${deptB(r)}${st}${r.claimNo ? `<span class="ac-no" dir="ltr">${esc(r.claimNo)}</span>` : ''}</div>
    <div class="ac-nm"><b>${esc(r.client || 'بدون اسم')}</b><span>${esc(r.title || '')}${r.code ? ` · ملف <bdi>${esc(r.code)}</bdi>` : ''}</span></div>
    ${r.byName ? `<div class="ac-by"><span class="glow"><i>${esc(r.byName.trim().slice(0, 1))}</i>${esc(r.byName)}</span><small>بعتها ${ago(r.at)}${r.sentAt ? ' · 📤 اتبعتت للعميل' + (r.sentVia ? ' (' + esc(r.sentVia) + ')' : '') : ''}</small></div>` : ''}
    ${r.note ? `<p class="ac-nt">📝 ${esc(r.note)}</p>` : ''}
    <div class="ac-m"><div><small>المطلوب</small><b>${amt ? money(amt) : '<em>لسه محددش</em>'}</b></div><div><small>المدفوع</small><b class="g">${money(paid)}</b></div><div><small>الباقي</small><b class="${left ? 'r' : 'g'}">${amt ? money(left) : '—'}</b></div></div>
    ${amt ? `<div class="ac-bar"><i style="width:${pc}%"></i></div>` : ''}
    ${r.status === 'paid' && last ? `<p class="ac-pl">${esc(last.via || '')}${last.rno ? ' · سند <bdi>' + esc(last.rno) + '</bdi>' : ''} · ${dAr(payAt(last))}${last.by ? ' · ' + esc(last.by) : ''}</p>` : ''}
    <div class="ac-a">${r.status === 'open' ? `<button data-a="claim" class="b-cl">📄 مطالبة</button><button data-a="pay" class="b-pay">💳 دفع</button>${isLate(r) || isRem(r) ? '<button data-a="rem" class="b-rm">🔔 ذكّر العميل</button>' : ''}` : r.status === 'paid' ? `${(r.pays || []).some(p => p.rno) ? '<button data-a="rc" class="b-cl">🧾 سند القبض</button>' : ''}` : ''}<button data-a="info" class="b-in">⋯ التفاصيل</button></div></div>`;
}

/* ---------- مربع عام ---------- */
function modal(html, cls = '') { const ov = document.createElement('div'); ov.className = 'xl-ov ac-ov'; ov.innerHTML = `<div class="xl-box card ac-box ${cls}">${html}</div>`; document.body.appendChild(ov);
  const M = { ov, $: s => ov.querySelector(s), $$: s => [...ov.querySelectorAll(s)], close: () => ov.remove() }; ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) M.close(); }); return M; }
const save = async (r, up, logT) => { const now = Date.now(); up.upd = now; if (logT) up.log = [...(r.log || []), { at: now, by: myName(), t: logT }].slice(-60); await F.updateDoc(F.doc(db, 'finReqs', r.id), up); Object.assign(r, up); };
async function counter(key, pre) { const y = new Date().getFullYear(); const n = await F.runTransaction(db, async tx => { const ref = F.doc(db, 'accMeta', 'counters'); const d = await tx.get(ref); const v = ((d.exists() && d.data()[key + y]) || 0) + 1; tx.set(ref, { [key + y]: v }, { merge: true }); return v; }); return pre(y, String(n).padStart(4, '0')); }
const markSeen = r => { if (!r.seen) save(r, { seen: true, seenAt: Date.now(), seenBy: myName() }).catch(() => { }); };

/* ---------- المستندات (مطالبة رسمية · مطالبة مكتوبة · سند قبض) ---------- */
const vatOf = amt => S.vat ? Math.round(amt * (+S.vatRate || 15)) / 100 : 0;
// v20.65: بنود المطالبة + الضريبة — المبالغ اللي بتكتبها «غير شاملة» (بيزوّد الضريبة) أو «شاملة» (بيطلّعها منها) أو «بدون ضريبة»
const r2 = x => Math.round((+x || 0) * 100) / 100, VR = () => +S.vatRate || 15;
const m2 = v => r2(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const itemsOf = r => (Array.isArray(r.items) && r.items.length ? r.items : [{ t: r.title || '', q: 1, p: num(r.amount) }]).map(i => ({ t: String(i.t || ''), q: num(i.q) || 1, p: num(i.p) }));
const vmOf = r => r.vm || (S.vat ? 'in' : 'none');
function calc(items, vm) { const R0 = VR(), k = vm === 'in' ? 1 / (1 + R0 / 100) : 1, base = r2(items.reduce((s, i) => s + i.q * i.p, 0));
  let net, vat, gross; if (vm === 'in') { gross = base; net = r2(base * k); vat = r2(gross - net); } else if (vm === 'ex') { net = base; vat = r2(net * R0 / 100); gross = r2(net + vat); } else { net = gross = base; vat = 0; }
  return { rows: items.map(i => ({ ...i, up: r2(i.p * k), tot: r2(i.q * i.p * k) })), net, vat, gross }; }
function msgText(r) { const amt = leftOf(r) || num(r.amount), b = bank();
  return `السلام عليكم ورحمة الله وبركاته\nالأستاذ/ ${r.client || ''} المحترم\n\nنفيدكم بوجود مطالبة مالية${r.claimNo ? ' رقم ' + r.claimNo : ''} بخصوص: ${r.title || ''}${r.code ? ' — ملف ' + r.code : ''}\nالمبلغ المطلوب: ${money(amt)} ر.س${vmOf(r) !== 'none' ? ' (شامل ضريبة القيمة المضافة)' : ''}\n(${tafqit(amt)})\n${b.iban ? `\nللسداد بالتحويل البنكي:\n${b.name ? 'البنك: ' + b.name + '\n' : ''}${b.ben ? 'اسم المستفيد: ' + b.ben + '\n' : ''}${b.acc ? 'رقم الحساب: ' + b.acc + '\n' : ''}الآيبان: ${ibanF(b.iban)}\n` : ''}\nنرجو إرسال إيصال السداد بعد التحويل.\nشاكرين تعاونكم\n${S.co}${S.phone ? '\n📞 ' + S.phone : ''}`; }
// v19.94: نفس شكل مطالبة المساحة (الأحمر) — رأس ملوّن ببيانات الشركة · عنوان أحمر · جدول · صندوق المبلغ · التوقيعات · فوتر غامق
const lh = () => `<div class="pd2-hd"><span class="lgw"><img class="lg" src="${esc(S.logo || 'assets/img/mark.png')}" alt=""></span><div class="co"><b>${esc(S.co)}</b><small dir="ltr">${esc(S.coEn)}</small></div>
  <div class="ids">${S.phone ? `<span>📞 جوال: <b dir="ltr">${esc(S.phone)}</b></span>` : ''}${S.addr ? `<span>📍 ${esc(S.addr)}</span>` : ''}${S.cr ? `<span>س.ت: <b dir="ltr">${esc(S.cr)}</b></span>` : ''}${S.vatNo ? `<span>الرقم الضريبي: <b dir="ltr">${esc(S.vatNo)}</b></span>` : ''}</div></div>`;
const foot = tx => `<div class="pd2-ft"><span>${esc(S.co || '')}</span><span>${esc([tx ? 'الرقم الضريبي ' + (S.vatNo || TAX0) : S.phone && 'جوال ' + S.phone, S.email].filter(Boolean).join(' · '))}</span><span>${esc(S.addr || '')}</span></div>`;
const sigs = () => `<div class="pd2-sg"><div class="gm"><small>المدير العام</small><span class="ss">${S.mgrSig ? `<img class="sig" src="${esc(imS('mgrSig'))}" alt="">` : '<i class="ln"></i>'}${S.stamp ? `<img class="stp" src="${esc(imS('stamp'))}" alt="">` : ''}</span><b>${esc(S.mgr || 'م/ سعد مفرح الشمراني')}</b></div></div>`; // v19.94: المدير العام بس — الختم فوق الإمضاء (متداخلين)
const cdT = r => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(r && r.cdate || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], 9) : Date.now(); }; // v20.71: تاريخ المطالبة
function claimPage(r, kind) { const now = cdT(r);
  if (kind === 'txt') return `<div class="dc dc-txt"><h2>مطالبة مالية${r.claimNo ? ' رقم ' + esc(r.claimNo) : ''}</h2><p class="dt">التاريخ: ${dAr(now)}م — ${hijri(now)}</p><pre>${esc(msgText(r))}</pre></div>`;
  // v20.65: تصميم جديد — الشركة · العنوان · صندوق المرجع · كارت المُرسِل والعميل · جدول البنود (الكمية × سعر الوحدة) · الضريبة · المبلغ كتابةً · السداد · الختم والتوقيع
  const vm = vmOf(r), C = calc(itemsOf(r), vm), paid = num(r.paid), left = Math.max(0, r2(C.gross - paid)), due = paid ? left : C.gross, b = bank();
  const dueD = r.due ? dAr(new Date(r.due + 'T12:00:00').getTime()) : '', ttl = r.title || (C.rows[0] && C.rows[0].t) || '';
  const kv = (l, v, ltr) => v ? `<p><em>${l}:</em> ${ltr ? `<bdi dir="ltr">${esc(v)}</bdi>` : esc(v)}</p>` : '';
  return `<div class="pd2 cl3"><div class="c3-hd">
    <div class="c3-co"><img src="${esc(S.logo || 'assets/img/mark.png')}" alt=""><b>${esc(S.co)}</b><small dir="ltr">${esc(S.coEn)}</small></div>
    <div class="c3-tt"><h1>مطالبة مالية</h1><small dir="ltr">PAYMENT REQUEST</small></div>
    <div class="c3-ref"><span>رقم المطالبة: <b dir="ltr">${esc(r.claimNo || '—')}</b></span><span>التاريخ: <b>${dAr(now)}م</b></span><span class="hj">الموافق ${hijri(now)}</span>${dueD ? `<span>تاريخ الاستحقاق: <b>${dueD}م</b></span>` : ''}</div></div>
    <div class="c3-pp"><div class="c3-cd s"><h4>🏢 الشركة المُطالِبة (المُرسِل)</h4>${kv('اسم الشركة', S.co)}${kv('السجل التجاري', S.cr, 1)}${kv('الرقم الضريبي', S.vatNo || TAX0, 1)}</div>
      <div class="c3-cd c"><h4>👤 بيانات العميل (المُرسَل إليه)</h4>${kv('اسم العميل', r.client)}${kv('رقم الملف', r.code, 1)}${kv('الرقم الضريبي', r.cvat, 1)}</div></div>
    <p class="c3-sub"><b>الموضوع:</b> مطالبة مالية عن ${esc(ttl)}${r.code ? ` (ملف رقم <bdi>${esc(r.code)}</bdi>)` : ''}</p>
    <p class="c3-gr">السلام عليكم ورحمة الله وبركاته، وبعد:<br>نود إفادتكم ببيان المستحقات المالية المترتبة مقابل الخدمات الموضحة أدناه، ونرجو التكرم بسدادها.</p>
    <table class="c3-tb"><thead><tr><th>#</th><th>البيان / وصف الخدمة</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي (ر.س)</th></tr></thead>
      <tbody>${C.rows.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.t)}</td><td class="n">${x.q}</td><td class="n">${m2(x.up)}</td><td class="n">${m2(x.tot)}</td></tr>`).join('')}</tbody>
      <tfoot>${vm !== 'none' ? `<tr><td colspan="4">المجموع قبل الضريبة</td><td>${m2(C.net)}</td></tr><tr><td colspan="4">ضريبة القيمة المضافة (${VR()}%)</td><td>${m2(C.vat)}</td></tr>` : ''}
        <tr class="gt"><td colspan="4">الإجمالي النهائي المستحق${vm !== 'none' ? ' (شامل الضريبة)' : ''}</td><td>${m2(C.gross)}</td></tr>
        ${paid ? `<tr class="pd"><td colspan="4">المدفوع</td><td>${m2(paid)}</td></tr><tr class="gt"><td colspan="4">المتبقي المطلوب سداده</td><td>${m2(left)}</td></tr>` : ''}
        <tr class="wd"><td colspan="5"><b>المبلغ كتابةً:</b> ${tafqit(due)}</td></tr></tfoot></table>
    ${b.iban || S.qr ? `<div class="c3-bk"><div><h5>🏦 بيانات السداد</h5>${b.name ? `<span><em>اسم البنك:</em> ${esc(b.name)}</span>` : ''}${b.ben ? `<span><em>اسم الحساب:</em> ${esc(b.ben)}</span>` : ''}${b.acc ? `<span><em>رقم الحساب:</em> <b dir="ltr">${esc(b.acc)}</b></span>` : ''}${b.iban ? `<span class="ib"><em>الآيبان (IBAN):</em> <b dir="ltr">${esc(ibanF(b.iban))}</b></span>` : ''}<p class="c3-rc">نرجو إرسال إيصال السداد بعد التحويل</p></div>${S.qr ? `<figure class="c3-qr"><img src="${esc(S.qr)}" alt=""><figcaption>امسح للآيبان</figcaption></figure>` : ''}</div>` : ''}
    <div class="c3-end"><p>وتفضلوا بقبول خالص التحية والتقدير،،</p><div class="c3-sg"><small>ختم الشركة وتوقيع الإدارة</small><span class="ss">${S.mgrSig ? `<img class="sig" src="${esc(imS('mgrSig'))}" alt="">` : '<i class="ln"></i>'}${S.stamp ? `<img class="stp" src="${esc(imS('stamp'))}" alt="">` : ''}</span><b>${esc(S.mgr || 'م/ سعد مفرح الشمراني')}</b></div></div>
    ${foot(1)}</div>`; }
function rcPage(r, p) { const now = payAt(p) || Date.now();
  return `<div class="pd2">${lh()}<div class="pd2-tt"><h1>سند قبض</h1><small dir="ltr">RECEIPT VOUCHER</small></div>
    <div class="pd2-ref"><span>رقم السند: <b dir="ltr">${esc(p.rno || '—')}</b></span><span>التاريخ: <b>${dAr(now)}م</b> الموافق <b>${hijri(now)}</b></span></div><div class="pd2-bd">
    <table class="pd2-kv"><tr><th>استلمنا من</th><td><b>${esc(r.client || '')}</b></td></tr><tr><th>مبلغ وقدره</th><td><b>${money(p.amt)} ر.س</b> — ${tafqit(p.amt)}</td></tr><tr><th>وذلك عن</th><td>${esc(r.title || '')}${r.claimNo ? ` — مطالبة <bdi>${esc(r.claimNo)}</bdi>` : ''}</td></tr>
    <tr><th>طريقة الدفع</th><td>${esc(p.via || '—')}${p.bank ? ' · ' + esc(p.bank) : ''}${p.ref ? ` · مرجع <bdi>${esc(p.ref)}</bdi>` : ''}</td></tr><tr><th>إجمالي المطالبة</th><td>${money(r.amount)} ر.س</td></tr><tr class="g"><th>إجمالي المدفوع</th><td>${money(r.paid)} ر.س</td></tr><tr class="r"><th>الباقي</th><td>${money(leftOf(r))} ر.س</td></tr></table>
    <div class="pd2-amt g"><div><b>المبلغ المستلم</b><small>${tafqit(p.amt)}</small></div><strong>${money(p.amt)} <small>ر.س</small></strong></div><p class="end">شاكرين لكم حسن تعاونكم،،</p></div>${sigs()}${foot()}</div>`; }
async function pdfOf(html) { await prepSig(); const box = document.createElement('div'); box.className = 'dc-box'; box.innerHTML = html; document.body.appendChild(box);
  try { await Promise.all($$('img', box).map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    // v20.83: لو صورة الختم/الإمضاء (بعد شيل الخلفية) ماتحمّلتش ⇒ الأصلية
    for (const [cls, k] of [['stp', 'stamp'], ['sig', 'mgrSig']]) for (const i of $$('img.' + cls, box)) if (!i.naturalWidth && S[k] && i.src !== S[k]) await new Promise(r => { i.onload = i.onerror = r; i.src = S[k]; }); try { await document.fonts.ready; } catch (e) { } await new Promise(r => setTimeout(r, 120));
    const urls = []; for (const el of $$('.dc, .pd2', box)) { fitPage(el); urls.push(await PS.pageImage(el, { ratio: 2 })); } return await PS.pdfFromPages(urls); } finally { box.remove(); } }
// v20.68: لو المطالبة أطول من صفحة A4 (بنود كتير) المحتوى بيصغر شوية لحد ما ييجي في الصفحة — من غير ما حاجة تتقص
function fitPage(el) { const kids = [...el.children].filter(c => !c.classList.contains("pd2-ft")); let k = 1; const over = () => el.scrollHeight > el.clientHeight + 1 || kids.some(c => c.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom + 1);
  while (over() && k > .62) { k = Math.round((k - .03) * 100) / 100; kids.forEach(c => c.style.zoom = k); } if (k < 1) el.dataset.fit = k; }
const fnm = (pre, r) => `${pre} ${r.claimNo || ''} ${r.client || ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ');
// v20.73: الكمبيوتر — قايمة «ابعت على واتساب»: 💻 تطبيق واتساب (قايمة المشاركة بتاعة ويندوز/ماك — الملف بيتبعت على طول) · 🌐 واتساب ويب · 🖥 تطبيق واتساب (فتح المحادثة)
// المتصفح مايقدرش يعرف واتساب مفتوح فين ⇒ إنت بتختار مرة، والاختيار بيتحفظ ويبقى أول زرار بعد كده
let WAW = null; const waPre = () => { };
const WAK = 'sh.waWay'; const waWay = (v) => { try { if (v) localStorage.setItem(WAK, v); return localStorage.getItem(WAK) || ''; } catch (e) { return ''; } };
async function sharePdf(blob, name, phone, text) {
  if (PS.isTouch() && PS.canShareFiles()) { try { await PS.shareFile(blob, name, text); return 'مشاركة'; } catch (e) { if (e && e.name === 'AbortError') return ''; } }
  const n = PS.waNo(phone), canSh = PS.canShareFiles(), last = waWay();
  const W = [canSh && ['share', '💻', 'تطبيق واتساب على الجهاز', 'بيفتح قايمة المشاركة — اختار «WhatsApp» والملف يتبعت على طول'],
    ['web', '🌐', 'واتساب ويب (كروم / إيدج)', 'الملف بينزل والمحادثة بتتفتح في المتصفح — اسحب الملف جواها'],
    ['app', '🖥', 'تطبيق واتساب — افتح المحادثة', 'الملف بينزل والتطبيق بيفتح على المحادثة — اسحب الملف جواها']].filter(Boolean);
  W.sort((a, b) => (b[0] === last) - (a[0] === last));
  return new Promise(res => {
    const M = modal(`<h3>📤 ابعت المطالبة على واتساب</h3><p class="hint">${n ? `للعميل <bdi dir="ltr">${esc(phone)}</bdi>` : 'مفيش جوال للعميل — هتختار المحادثة بنفسك'} · الملف: <b>${esc(name)}</b></p>
      <div class="wa-ways">${W.map(([k, i, l, d]) => `<button type="button" data-w="${k}" class="${k === last ? 'last' : ''}"><i>${i}</i><b>${l}</b><small>${d}</small>${k === last ? '<em>آخر مرة</em>' : ''}</button>`).join('')}</div>
      <p class="err" id="wwE"></p><div class="xl-acts"><button class="btn btn-ghost" id="wwDl">⬇ تنزيل بس</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`, 'wa-dlg');
    let out = ''; const fin = () => { M.close(); res(out); };
    M.$('#wwDl').onclick = () => { PS.download(blob, name); out = 'تنزيل'; fin(); };
    M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) res(out); });
    M.$('.wa-ways').onclick = async e => { const b = e.target.closest('[data-w]'); if (!b) return; const w = b.dataset.w; waWay(w);
      if (w === 'share') { try { await navigator.share({ files: [new File([blob], name, { type: 'application/pdf' })], text }); out = 'مشاركة'; try { await PS.copyText(text); } catch (x) { } fin(); } catch (x) { if (x && x.name === 'AbortError') return; M.$('#wwE').textContent = 'قايمة المشاركة مااشتغلتش على الجهاز ده — اختار «واتساب ويب» أو «تطبيق واتساب»'; } return; }
      PS.download(blob, name); const q = `text=${encodeURIComponent(text)}`;
      if (w === 'web') { const u = `https://web.whatsapp.com/send?${n ? 'phone=' + n + '&' : ''}${q}`; const t = window.open(u, 'shamrani_wa'); if (!t) location.href = u; }
      else location.href = `whatsapp://send?${n ? 'phone=' + n + '&' : ''}${q}`;
      out = 'تنزيل'; fin(); dragHint(name, !!n); };
  }); }
const waX = () => { };
function dragHint(name, hasNo) { const o = document.createElement('div'); o.className = 'wa-hint'; o.innerHTML = `<b>⬇ الملف نزل على الجهاز</b><span>${hasNo ? 'محادثة العميل اتفتحت في الواتساب' : 'اختار المحادثة في الواتساب اللي اتفتح'} — <b>اسحب الملف «${esc(name)}»</b> من التنزيلات جوه المحادثة وابعته.</span><button type="button">تمام</button>`; document.body.appendChild(o); o.querySelector('button').onclick = () => o.remove(); setTimeout(() => o.remove(), 15000); }

/* ---------- «📄 مطالبة» — PDF رسمي (الافتراضي) · PDF مكتوب · رسالة ---------- */
async function claimDlg(r, mode0) {
  markSeen(r); let mode = mode0 || 'off';
  const M = modal(`<h3>📄 مطالبة — ${esc(r.client || '')}</h3><p class="hint">${deptB(r)} ${esc(r.title || '')}${r.byName ? ' · بعتها <b class="glow-t">' + esc(r.byName) + '</b>' : ''}</p>
    <div class="ac-mode">${[['off', '🏢', 'PDF رسمي', 'باسم الشركة · الباركود · الآيبان · التوقيع والختم'], ['txt', '📝', 'PDF مكتوب', 'ورقة بسيطة فيها نص المطالبة'], ['msg', '💬', 'رسالة نصية', 'رسالة واتساب تتبعت على طول']].map(([k, i, l, d]) => `<button type="button" data-m="${k}" class="${mode === k ? 'on' : ''}"><i>${i}</i><b>${l}</b><small>${d}</small>${k === 'off' ? '<em>الافتراضي</em>' : ''}</button>`).join('')}</div>
    <div class="fld"><label>الموضوع (المطالبة عن إيه)</label><input class="in" id="cmT" maxlength="160" value="${esc(r.title || '')}"></div>
    <div class="fld it-f"><label>🧾 بنود المطالبة</label><div class="it-h"><span>وصف الخدمة</span><span>الكمية</span><span>السعر</span><span>الإجمالي</span><span></span></div><div class="it-l" id="cmIt"></div><button type="button" class="it-add" id="cmAdd">➕ إضافة بند</button></div>
    <div class="fld"><label>🧮 المبالغ اللي كتبتها</label><div class="ac-seg s3" id="cmV"><button type="button" data-v="ex">➕ غير شامل الضريبة<small>بيزوّد ${VR()}% عليها</small></button><button type="button" data-v="in">✓ شامل الضريبة<small>بيطلّع الضريبة منها</small></button><button type="button" data-v="none">بدون ضريبة<small>المبلغ زي ما هو</small></button></div></div>
    <div class="it-tot" id="cmTot"></div>
    <div class="ac-g3"><div class="fld"><label>📱 جوال العميل</label><input class="in" id="cmP" dir="ltr" inputmode="tel" maxlength="15" value="${esc(r.phone || '')}" placeholder="05xxxxxxxx"></div><div class="fld"><label>الرقم الضريبي للعميل</label><input class="in" id="cmCV" dir="ltr" inputmode="numeric" maxlength="20" value="${esc(r.cvat || '')}" placeholder="اختياري"></div><div class="fld"><label>تاريخ الاستحقاق</label><input class="in" type="date" id="cmDu" value="${esc(r.due || dKey(Date.now() + remD() * 864e5))}"></div></div>
    <div class="ac-g2"><div class="fld"><label>📅 تاريخ المطالبة <small>الأساسي النهارده</small></label><input class="in" type="date" id="cmCd" value="${esc(r.cdate || dKey())}"></div><div></div></div>
    <div class="fld" id="cmMF"><label>✏️ نص الرسالة — عدّل زي ما تحب</label><textarea class="in" id="cmM" rows="9"></textarea></div>
    ${!S.stamp || !S.mgrSig ? `<p class="err" style="background:#fff4e5;color:#92400e;border-radius:10px;padding:8px 10px">⚠️ ${!S.stamp && !S.mgrSig ? 'الختم وتوقيع المدير' : !S.stamp ? 'الختم' : 'توقيع المدير'} مش مرفوعين في إعدادات المحاسبة — مش هيظهروا في المطالبة. ارفعهم من «⚙ الإعدادات» في المحاسبة.</p>` : ''}
    <div class="ac-pv" id="cmPv"></div><p class="err" id="cmE"></p>
    <div class="xl-acts"><button class="btn btn-ok" id="cmGo">📤 إرسال واتساب</button><button class="btn btn-ghost" id="cmDl">⬇ تنزيل</button><button class="btn btn-ghost" id="cmCp">📋 نسخ</button>${bank().iban ? '<button class="btn btn-ghost" id="cmIb">🏦 نسخ الآيبان</button>' : ''}<button class="btn btn-ghost" data-close>إغلاق</button></div>`, 'ac-wide');
  let dirty = false; const T = M.$('#cmM'); let IT = itemsOf(r), vm = vmOf(r);
  if (IT.length === 1 && !IT[0].p && !IT[0].t) IT[0].t = r.title || '';
  const items = () => IT.filter(i => i.t.trim() || i.p).map(i => ({ t: i.t.trim().slice(0, 160), q: num(i.q) || 1, p: num(i.p) }));
  const cur = () => { const it = items(), C = calc(it.length ? it : [{ t: '', q: 1, p: 0 }], vm); return { ...r, items: it, vm, amount: C.gross, net: C.net, vat: C.vat, title: M.$('#cmT').value.trim() || r.title || (it[0] && it[0].t) || '', phone: toEn(M.$('#cmP').value).replace(/\D/g, ''), cvat: toEn(M.$('#cmCV').value).replace(/\D/g, '').slice(0, 20), due: M.$('#cmDu').value || '', cdate: M.$('#cmCd').value || dKey() }; };
  // البنود: تبدأ ببند واحد، و«➕ إضافة بند» تزوّد براحتك
  const rowH = (i, k) => `<div class="it-r" data-i="${k}"><input class="in it-t" maxlength="160" placeholder="مثال: أتعاب الإشراف الهندسي" value="${esc(i.t)}"><small class="it-lq">الكمية</small><small class="it-lp">السعر (ر.س)</small><input class="in it-q" dir="ltr" inputmode="decimal" value="${esc(i.q)}"><input class="in it-p" dir="ltr" inputmode="decimal" placeholder="0" value="${i.p ? esc(i.p) : ''}"><b class="it-s"></b><button type="button" class="it-x" title="شيل البند" ${IT.length < 2 ? 'disabled' : ''}>✕</button></div>`;
  const drawIt = () => { M.$('#cmIt').innerHTML = IT.map(rowH).join(''); sums(); };
  const sums = () => { const C = calc(IT.map(i => ({ ...i, q: num(i.q) || 1, p: num(i.p) })), vm);
    M.$$('.it-r').forEach((e, k) => { e.querySelector('.it-s').textContent = m2((num(IT[k].q) || 1) * num(IT[k].p)); });
    M.$$('#cmV button').forEach(b => b.classList.toggle('on', b.dataset.v === vm));
    M.$('#cmTot').innerHTML = (vm !== 'none' ? `<div><small>المبلغ قبل الضريبة</small><b>${m2(C.net)}</b></div><div><small>الضريبة ${VR()}%</small><b>${m2(C.vat)}</b></div>` : '') + `<div class="g"><small>الإجمالي ${vm !== 'none' ? 'شامل الضريبة' : ''}</small><b>${m2(C.gross)} <i>ر.س</i></b></div>`; };
  M.$('#cmIt').addEventListener('input', e => { const row = e.target.closest('.it-r'); if (!row) return; const k = +row.dataset.i, x = IT[k]; if (e.target.classList.contains('it-t')) x.t = e.target.value; else if (e.target.classList.contains('it-q')) x.q = e.target.value; else if (e.target.classList.contains('it-p')) x.p = e.target.value; sums(); clearTimeout(M._t); M._t = setTimeout(paint, 300); });
  M.$('#cmIt').addEventListener('click', e => { const x = e.target.closest('.it-x'); if (!x || IT.length < 2) return; IT.splice(+x.closest('.it-r').dataset.i, 1); drawIt(); paint(); });
  M.$('#cmAdd').onclick = () => { IT.push({ t: '', q: 1, p: 0 }); drawIt(); const l = M.$$('.it-t'); l[l.length - 1].focus(); };
  M.$('#cmV').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; vm = b.dataset.v; sums(); paint(); };
  drawIt();
  const paint = () => { M.$$('.ac-mode button').forEach(b => b.classList.toggle('on', b.dataset.m === mode)); M.$('#cmMF').hidden = mode !== 'msg'; M.$('#cmDl').hidden = mode === 'msg'; M.$('#cmCp').hidden = mode !== 'msg';
    M.$('#cmGo').textContent = mode === 'msg' ? '💬 إرسال واتساب' : '📤 إرسال PDF واتساب'; if (!dirty) T.value = msgText(cur());
    const pv = M.$('#cmPv'); pv.hidden = mode === 'msg'; if (mode !== 'msg') { pv.innerHTML = `<div class="ac-pvi">${claimPage(cur(), mode)}</div>`; } };
  M.$('.ac-mode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; paint(); } };
  T.oninput = () => { dirty = true; }; ['#cmT', '#cmP', '#cmCV', '#cmDu', '#cmCd'].forEach(s => M.$(s).oninput = () => { clearTimeout(M._t); M._t = setTimeout(paint, 250); });
  paint();
  const prep = async () => { const x = cur(); if (!(num(x.amount) > 0)) { M.$('#cmE').textContent = 'اكتب سعر البند'; const p = M.$('.it-p'); if (p) p.focus(); return null; }
    if (r.id === '_pv') return x;
    const up = {}; if (num(x.amount) !== num(r.amount)) up.amount = num(x.amount); if (x.title !== r.title) up.title = x.title.slice(0, 160); if (x.phone && x.phone !== r.phone) up.phone = x.phone.slice(0, 15);
    if (JSON.stringify(x.items) !== JSON.stringify(r.items || null)) up.items = x.items.slice(0, 30); if (x.vm !== r.vm) up.vm = x.vm; if (x.net !== r.net) up.net = x.net; if (x.vat !== r.vat) up.vat = x.vat; if (x.cvat !== (r.cvat || '')) up.cvat = x.cvat; if (x.due !== (r.due || '')) up.due = x.due; if (x.cdate !== (r.cdate || '')) up.cdate = x.cdate;
    if (!r.claimNo) up.claimNo = await counter('c', (y, n) => `AC-${y}-${n}`); if (Object.keys(up).length) await save(r, up, up.amount != null ? `✎ المبلغ ${money(up.amount)}` : ''); return { ...r }; };
  const logSent = async how => { if (r.id === '_pv') return; try { await save(r, { sentAt: Date.now(), sentVia: how, seen: true }, `📤 اتبعتت المطالبة للعميل (${how})`); } catch (e) { } };
  M.$('#cmGo').onclick = async () => { const b = M.$('#cmGo'); b.disabled = true; M.$('#cmE').textContent = ''; if (mode !== 'msg') waPre();
    try { const x = await prep(); if (!x) return; const ph = x.phone;
      if (mode === 'msg') { if (ph.length < 9) { M.$('#cmE').textContent = 'اكتب جوال العميل'; return; } if (!dirty) T.value = msgText(x); PS.waOpen(ph, T.value.trim()); await logSent('رسالة واتساب'); M.close(); refresh(); return; }
      b.textContent = '⏳ بيتجهّز الملف…'; const blob = await pdfOf(claimPage(x, mode)); const how = await sharePdf(blob, fnm('مطالبة', x), ph, `مرفق مطالبة مالية${x.claimNo ? ' رقم ' + x.claimNo : ''} — ${S.co}`);
      if (how) { await logSent(mode === 'off' ? 'PDF رسمي' : 'PDF مكتوب'); toast('📤 المطالبة جاهزة ✓'); } refresh(); }
    catch (e) { M.$('#cmE').textContent = e.message || String(e); } finally { waX(); b.disabled = false; paint(); } };
  M.$('#cmDl').onclick = async () => { const b = M.$('#cmDl'); b.disabled = true; try { const x = await prep(); if (!x) return; PS.download(await pdfOf(claimPage(x, mode)), fnm('مطالبة', x)); if (!r.sentAt) await logSent('PDF تنزيل'); } catch (e) { M.$('#cmE').textContent = e.message || String(e); } b.disabled = false; };
  M.$('#cmCp').onclick = async () => { if (await PS.copyText(T.value)) toast('اتنسخت ✓'); };
  const ib = M.$('#cmIb'); if (ib) ib.onclick = async () => { if (await PS.copyText(ibanN(bank().iban))) toast('اتنسخ الآيبان ✓'); };
}

/* ---------- «💳 دفع» ---------- */
const METHODS = [['كاش', '💵'], ['تحويل بنكي', '🏦'], ['شبكة / مدى', '💳'], ['شيك', '🧾']];
function payDlg(r) {
  markSeen(r); const left = leftOf(r); let full = true, via = 'تحويل بنكي';
  const M = modal(`<h3>💳 تسجيل دفع${r.claimNo ? ' — <bdi>' + esc(r.claimNo) + '</bdi>' : ''}</h3><p class="hint">${esc(r.client || '')} · ${esc(r.title || '')}${num(r.amount) ? ` · المطلوب <b>${money(left)} ر.س</b>` : ''}</p>
    ${num(r.amount) ? `<div class="ac-seg s2" id="pyF"><button type="button" data-f="1" class="on">✓ المبلغ كامل ${money(left)}</button><button type="button" data-f="0">جزء من المبلغ</button></div>` : ''}
    <div class="fld" id="pyAF" ${num(r.amount) ? 'hidden' : ''}><label>المبلغ اللي اتدفع (ر.س)</label><input class="in ac-big" id="pyA" dir="ltr" inputmode="decimal" value="${num(r.amount) ? left : ''}"></div>
    <div class="fld"><label>طريقة الدفع</label><div class="ac-seg s4" id="pyM">${METHODS.map(([m, i]) => `<button type="button" data-v="${m}" class="${m === via ? 'on' : ''}">${i} ${m}</button>`).join('')}</div></div>
    <div class="ac-g2"><div class="fld"><label>تاريخ الدفع</label><input class="in" type="date" id="pyD" value="${dKey()}"></div><div class="fld"><label>رقم الحوالة / المرجع</label><input class="in" id="pyR" dir="ltr" maxlength="40" placeholder="اختياري"></div></div>
    <div class="fld" id="pyBF"><label>البنك المستلم</label><select class="in" id="pyB">${(S.banks || []).filter(b => b.name || b.iban).map(b => `<option>${esc(b.name || ibanF(b.iban))}</option>`).join('') || '<option>حساب الشركة</option>'}</select></div>
    <div class="fld"><label>📎 صورة الإيصال / التحويل (اختياري)</label><input type="file" accept="image/*" id="pyI" class="in"></div>
    <div class="ac-tip">🧾 هيتعمل سند قبض أوتوماتيك، والقسم اللي بعت المطالبة هيوصله إشعار${r.src === 'task' ? '، والمعاملة هتتنقل لأرشيف القسم لما تتدفع كاملة' : r.src === 'svpay' ? '، والدفعة هتتسجل في دفعات العميل في المساحة' : ''}</div>
    <p class="err" id="pyE"></p><div class="xl-acts"><button class="btn btn-ok" id="pyGo">✓ تأكيد الدفع وإصدار سند القبض</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const F_ = M.$('#pyF'); if (F_) F_.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; full = b.dataset.f === '1'; F_.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); M.$('#pyAF').hidden = full; if (!full) { M.$('#pyA').value = ''; M.$('#pyA').focus(); } else M.$('#pyA').value = left; };
  pasteZone(M.$('#pyI'));
  M.$('#pyM').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; via = b.dataset.v; M.$$('#pyM button').forEach(x => x.classList.toggle('on', x === b)); M.$('#pyBF').hidden = via === 'كاش'; };
  M.$('#pyGo').onclick = async () => { const a = full && num(r.amount) ? left : num(M.$('#pyA').value); if (!(a > 0)) return M.$('#pyE').textContent = 'اكتب المبلغ';
    if (num(r.amount) && a > left + 0.01 && !confirm(`المبلغ أكبر من الباقي (${money(left)}) — تكمّل؟`)) return;
    const b = M.$('#pyGo'); b.disabled = true; b.textContent = '⏳ جارٍ الحفظ…';
    try { const f = M.$('#pyI').files[0]; let img = ''; if (f) { const d = await F.compressImage(f, 1400, .75); const ref = await F.addDoc(F.collection(db, 'finMedia'), { img: d, req: r.id, at: Date.now(), by: me.uid }); img = ref.id; }
      const rno = await counter('r', (y, n) => `AC-R-${y}/${n}`), d = M.$('#pyD').value || dKey(), now = Date.now();
      const p = { id: PS.tok(6), amt: a, via, d, ref: M.$('#pyR').value.trim().slice(0, 40), bank: via === 'كاش' ? '' : M.$('#pyB').value, rno, img, by: myName(), from: 'acc', at: now };
      const paid = num(r.paid) + a, amount = num(r.amount) || a, isFull = paid >= amount - 0.01;
      await save(r, { pays: [...(r.pays || []), p], paid, amount, status: isFull ? 'paid' : 'open', seen: true, ...(isFull ? { paidAt: now } : {}) }, `💳 دفع ${money(a)} ر.س (${via}) — سند ${rno}`);
      M.close(); toast(isFull ? '✅ اتسددت — اتنقلت للمدفوعة' : '💵 اتسجلت الدفعة'); syncSrc(r, p, isFull); refresh(); rcDlg(r, p);
    } catch (e) { M.$('#pyE').textContent = F.authMsg ? F.authMsg(e) : String(e.message || e); b.disabled = false; b.textContent = 'حاول تاني'; } };
}
// الدفع عند المحاسب بيتسمّع في القسم اللي بعت المطالبة
async function syncSrc(r, p, isFull) {
  try {
    if (r.src === 'task' && r.srcId && isFull) await F.updateDoc(F.doc(db, 'tasks', r.srcId), { payDone: true, payAt: Date.now(), payBy: myName() + ' (المحاسبة)', upd: F.serverTimestamp() });
    if (r.src === 'svpay' && r.srcId) { const s = await F.getDoc(F.doc(db, 'svpay', r.srcId)); if (s.exists()) { const pays = [...(s.data().pays || []), { id: p.id, at: p.at, by: p.by, amt: p.amt, d: p.d, paidAt: new Date(p.d + 'T12:00:00').getTime(), method: p.via, ref: p.ref, note: `سداد مطالبة ${r.claimNo || ''} (المحاسبة)`.trim(), inst: '', img: '', st: 'paid', rc: p.rno, rcBy: p.by, acc: r.id }]; await F.updateDoc(F.doc(db, 'svpay', r.srcId), { pays, upd: Date.now() }); } }
  } catch (e) { console.warn('sync', e); toast('اتسجل الدفع ✓ — بس ماتحدّثش في القسم (صلاحيات)', 1); }
  A.notifyUser(F, db, r.by, `${isFull ? '✅ اتسددت' : '💵 دفعة'} — ${r.client || ''}`, `${money(p.amt)} ر.س · ${p.via}${r.title ? ' · ' + r.title : ''} — المحاسبة`, r.src === 'task' ? 'supervision.html#t/' + r.srcId : r.src === 'svpay' ? 'survey.html#pay' : '', me.uid);
}

/* ---------- سند القبض ---------- */
function rcDlg(r, p) { if (!p) return;
  const M = modal(`<h3>🧾 سند قبض <bdi>${esc(p.rno || '')}</bdi></h3><div class="ac-pv"><div class="ac-pvi">${rcPage(r, p)}</div></div>
    <div class="ac-g2"><div class="fld"><label>📱 جوال العميل</label><input class="in" id="rcP" dir="ltr" value="${esc(r.phone || '')}"></div></div><p class="err" id="rcE"></p>
    <div class="xl-acts"><button class="btn btn-ok" id="rcGo">📤 ابعته للعميل واتساب</button><button class="btn btn-ghost" id="rcDl">⬇ تنزيل PDF</button><button class="btn btn-ghost" data-close>إغلاق</button></div>`, 'ac-wide');
  const mk = () => pdfOf(rcPage(r, p)), nm = fnm('سند قبض ' + (p.rno || ''), { ...r, claimNo: '' });
  M.$('#rcDl').onclick = async () => { try { PS.download(await mk(), nm); } catch (e) { M.$('#rcE').textContent = e.message || String(e); } };
  M.$('#rcGo').onclick = async () => { const b = M.$('#rcGo'); b.disabled = true; b.textContent = '⏳…'; try { await sharePdf(await mk(), nm, toEn(M.$('#rcP').value).replace(/\D/g, ''), `مرفق سند قبض رقم ${p.rno} بمبلغ ${money(p.amt)} ر.س — شكراً لكم\n${S.co}`); } catch (e) { M.$('#rcE').textContent = e.message || String(e); } b.disabled = false; b.textContent = '📤 ابعته للعميل واتساب'; };
}

/* ---------- التفاصيل ---------- */
function infoDlg(r) { markSeen(r);
  const M = modal(`<h3>${deptB(r)} ${esc(r.client || '')}</h3>
    <dl class="kv ac-kv"><dt>البيان</dt><dd>${esc(r.title || '—')}</dd>${r.claimNo ? `<dt>رقم المطالبة</dt><dd dir="ltr">${esc(r.claimNo)}</dd>` : ''}<dt>بعتها</dt><dd><b class="glow-t">${esc(r.byName || '—')}</b> · ${dAr(r.at)} (${ago(r.at)})</dd>${r.code ? `<dt>الملف</dt><dd>${esc(r.code)}</dd>` : ''}${r.phone ? `<dt>الجوال</dt><dd dir="ltr">${esc(r.phone)}</dd>` : ''}
    <dt>المطلوب</dt><dd><b>${money(r.amount)}</b> ر.س</dd><dt>المدفوع</dt><dd class="g"><b>${money(r.paid)}</b> ر.س</dd><dt>الباقي</dt><dd class="r"><b>${money(leftOf(r))}</b> ر.س</dd>${r.note ? `<dt>ملاحظة</dt><dd>${esc(r.note)}</dd>` : ''}</dl>
    ${(r.pays || []).length ? `<h4>💵 الدفعات</h4><div class="ac-ps">${r.pays.map((p, i) => `<div><span>${dAr(payAt(p))}</span><b>${money(p.amt)}</b><span>${esc(p.via || '')}${p.from === 'dept' ? ' · من القسم' : ''}</span>${p.rno ? `<button class="btn btn-ghost sm" data-rc="${i}">🧾 <bdi>${esc(p.rno)}</bdi></button>` : '<span></span>'}${p.img ? `<button class="btn btn-ghost sm" data-im="${esc(p.img)}">📎</button>` : ''}</div>`).join('')}</div>` : ''}
    ${(r.log || []).length ? `<details><summary>📜 السجل (${r.log.length})</summary><ul class="ac-lg">${r.log.slice().reverse().map(l => `<li><b>${esc(l.t)}</b><small>${dAr(l.at)} · ${esc(l.by || '')}</small></li>`).join('')}</ul></details>` : ''}
    <div class="xl-acts">${r.status !== 'paid' ? '<button class="btn btn-ghost" id="inEd">✎ تعديل</button>' : ''}${r.status === 'open' ? '<button class="btn btn-ghost" id="inCx">✕ إلغاء المطالبة</button>' : r.status === 'cancel' ? '<button class="btn btn-ghost" id="inRs">↩ رجّعها</button>' : ''}${isOwner ? '<button class="btn btn-ghost" id="inDel" style="color:#c62828">🗑 حذف</button>' : ''}<button class="btn btn-ghost" data-close>إغلاق</button></div>`);
  M.$$('[data-rc]').forEach(b => b.onclick = () => { M.close(); rcDlg(r, r.pays[+b.dataset.rc]); });
  M.$$('[data-im]').forEach(b => b.onclick = async () => { try { const s = await F.getDoc(F.doc(db, 'finMedia', b.dataset.im)); if (s.exists()) { const w = window.open(''); if (w) w.document.write(`<img src="${s.data().img}" style="max-width:100%">`); } } catch (e) { toast(F.authMsg(e), 1); } });
  const ed = M.$('#inEd'); if (ed) ed.onclick = () => { M.close(); A.sendDlg({ F, db, me, byName: myName(), toast }, { id: r.id }, async () => { await load(); refresh(); }); };
  const cx = M.$('#inCx'); if (cx) cx.onclick = async () => { const why = prompt('سبب الإلغاء؟', ''); if (why === null) return; await save(r, { status: 'cancel' }, '✕ اتلغت' + (why ? ' — ' + why : '')); M.close(); refresh(); };
  const rs = M.$('#inRs'); if (rs) rs.onclick = async () => { await save(r, { status: leftOf(r) > 0 || !num(r.amount) ? 'open' : 'paid' }, '↩ رجعت'); M.close(); refresh(); };
  const dl = M.$('#inDel'); if (dl) dl.onclick = async () => { if (!confirm('حذف المطالبة نهائي؟')) return; await F.deleteDoc(F.doc(db, 'finReqs', r.id)); L = L.filter(x => x !== r); M.close(); refresh(); };
}

/* ---------- v20.65: 🏗 استلامات الإشراف (الأرضي · الأول · الملحق · أي سقف…) — تذكير للمحاسب ---------- */
async function loadMI() { try { const s = await F.getDocs(F.query(F.collection(db, 'accMiles'), F.orderBy('at', 'desc'), F.limit(300))); MI = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(m => ROOF.test(m.stage || '')); } catch (e) { MI = []; } }
// v20.83: المطالبات من استلامات السقف بس (مش الأعمدة ولا غيرها)
const ROOF = /سقف|أسقف|اسقف/;
const MST = [['new', '🆕 محتاجة قرار'], ['claim', '💰 اتعملها مطالبة'], ['done', '✓ اتشافت'], ['all', '🗂 الكل']];
const DEC = { approved: '✅ معتمد', conditional: '⚠️ معتمد بشروط', rejected: '❌ مرفوض' };
function miCard(m) {
  const st = m.st === 'new' ? '<span class="ac-st s-new">🆕 محتاجة قرار</span>' : m.st === 'claim' ? '<span class="ac-st s-op">💰 اتعملها مطالبة</span>' : '<span class="ac-st s-ok">✓ اتشافت</span>';
  const act = (m.st !== 'claim' ? '<button data-m="claim" class="b-pay">💰 اعمل مطالبة</button>' : m.fin ? '<button data-m="open" class="b-cl">📄 افتح المطالبة</button>' : '')
    + (m.st === 'new' ? '<button data-m="done" class="b-in">✓ تمام — مش محتاجة</button>' : '<button data-m="back" class="b-in">↩ رجّعها</button>');
  return `<div class="ac-c mi-c st-sup ${m.st === 'new' ? 'is-new' : ''}" data-id="${esc(m.id)}">
    <div class="ac-r1"><span class="ac-dp dp-sup">📋 الإشراف</span>${st}${m.irNo ? `<span class="ac-no" dir="ltr">${esc(m.irNo)}</span>` : ''}</div>
    <div class="ac-nm"><b>${esc(m.client || 'بدون اسم')}</b><span>${m.code ? `ملف <bdi>${esc(m.code)}</bdi>` : ''}</span></div>
    <p class="mi-stg">🏗 ${esc(m.stage)}</p><p class="mi-sub">${esc(m.type || '')}${m.decision ? ' · ' + esc(DEC[m.decision] || m.decision) : ''}</p>
    ${m.byName ? `<div class="ac-by"><span class="glow"><i>${esc(m.byName.trim().slice(0, 1))}</i>${esc(m.byName)}</span><small>${ago(m.at)} · ${dAr(m.at)}</small></div>` : ''}
    ${m.note ? `<p class="ac-nt">📝 ${esc(m.note)}</p>` : ''}
    <div class="ac-a">${act}</div></div>`;
}
function vMiles() {
  const V = MI.filter(m => MT === 'all' || m.st === MT);
  frame(`<a class="glass-back" href="#">→ المحاسبة</a><div class="ac-hd"><div><h1>🏗 استلامات الإشراف</h1><p>كل ما موظف يعمل تقرير استلام دور (الأرضي، الأول، الملحق، أي سقف…) بيوصلك هنا تذكير — تقرر تعمل مطالبة ولا لأ</p></div></div>
  <nav class="ac-tabs">${MST.map(([k, l]) => `<button data-mt="${k}" class="${MT === k ? 'on' : ''}">${l} <i>${MI.filter(m => k === 'all' || m.st === k).length}</i></button>`).join('')}</nav>
  <div class="ac-l" id="miL">${V.length ? V.map(miCard).join('') : `<div class="ac-empty">${MT === 'new' ? '🎉 مفيش استلامات محتاجة قرار' : 'مفيش حاجة هنا'}</div>`}</div>`);
  $$('[data-mt]').forEach(b => b.onclick = () => { MT = b.dataset.mt; vMiles(); });
  $('#miL').onclick = async e => {
    const b = e.target.closest('[data-m]'), c = e.target.closest('.mi-c'); if (!b || !c) return;
    const m = MI.find(x => x.id === c.dataset.id); if (!m) return; const a = b.dataset.m;
    const up = async (x, t) => { const now = Date.now(); x.upd = now; x.log = [...(m.log || []), { at: now, by: myName(), t }].slice(-30);
      try { await F.updateDoc(F.doc(db, 'accMiles', m.id), x); Object.assign(m, x); vMiles(); } catch (er) { toast(F.authMsg(er), 1); } };
    if (a === 'done') { const n = prompt('ملاحظة (اختياري) — ليه مش محتاجة مطالبة؟', ''); if (n === null) return; await up({ st: 'done', note: n.trim().slice(0, 200) }, '✓ اتشافت'); }
    else if (a === 'back') await up({ st: 'new' }, '↩ رجعت');
    else if (a === 'open') { const r = L.find(x => x.id === m.fin); if (r) claimDlg(r); else location.hash = '#r/' + encodeURIComponent(m.fin); }
    else if (a === 'claim') A.sendDlg({ F, db, me, byName: myName(), toast },
      { dept: 'sup', src: 'rep', srcId: m.rid || m.id, clientNo: m.clientNo ?? null, code: m.code || '', client: m.client || '', phone: m.phone || '', title: ('دفعة ' + m.stage).slice(0, 160) },
      async id => { await up({ st: 'claim', fin: id }, '💰 اتعملها مطالبة'); await load(); const r = L.find(x => x.id === id); if (r) claimDlg(r); });
  };
}

/* ---------- v20.70: 🧾 مطالبة جديدة — شاشة المحاسب (العميل · البنود · الضريبة · معاينة حيّة · إرسال) ---------- */
let NC = null, CLX = null;
async function loadCX() { if (CLX) return CLX; const M = new Map(); const add = (o, w) => { const k = normN(o.client); if (!k) return; const x = M.get(k) || { client: o.client, phone: '', cvat: '', code: '', clientNo: null, n: 0, w: 0 }; ['phone', 'cvat', 'code'].forEach(f => { if (!x[f] && o[f]) x[f] = String(o[f]); }); if (x.clientNo == null && o.clientNo != null) x.clientNo = o.clientNo; x.n += w ? 0 : 1; x.w = Math.max(x.w, +o.at || 0); M.set(k, x); };
  L.forEach(r => add(r));
  try { const s = await F.getDocs(F.collection(db, 'clients')); s.docs.forEach(d => { const c = d.data(); add({ client: c.name, phone: String(c.phone || c.mobile || (c.phones || '').split('/')[0] || '').replace(/\D/g, ''), code: (c.codes || [])[0] || '', clientNo: c.no ?? null }, 1); }); } catch (e) { } // لو معاه صلاحية العملاء
  CLX = [...M.values()]; return CLX; }
const normN = s => toEn(String(s || '')).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
function vNew() {
  const r = NC || (NC = { id: '_new', dept: 'acc', client: '', phone: '', cvat: '', code: '', clientNo: null, title: '', items: [{ t: '', q: 1, p: 0 }], vm: S.vat ? 'ex' : 'none', due: dKey(Date.now() + remD() * 864e5), cdate: dKey(), note: '', at: Date.now() });
  let mode = 'off';
  frame(`<a class="glass-back" href="#">→ المطالبات</a>
  <div class="nc-hd"><div><h1>🧾 مطالبة جديدة</h1><p>اكتب بيانات العميل والبنود — الضريبة والإجمالي بيتحسبوا لوحدهم، والمطالبة بتظهر جنبك زي ما هتوصل للعميل.</p></div><span class="nc-no">رقم المطالبة بيتحجز أول ما تحفظ</span></div>
  <div class="nc">
    <div class="nc-f">
      <section class="nc-s"><h2><i>1</i> العميل</h2>
        <div class="fld nc-cl"><label>اسم العميل / الشركة</label><input class="in" id="ncC" maxlength="120" autocomplete="off" placeholder="اكتب الاسم — هيطلعلك العملاء اللي اتعاملنا معاهم" value="${esc(r.client)}"><div class="nc-sg" id="ncSg" hidden></div></div>
        <div class="nc-g"><div class="fld"><label>📱 الجوال</label><input class="in" id="ncP" dir="ltr" inputmode="tel" maxlength="15" placeholder="05xxxxxxxx" value="${esc(r.phone)}"></div>
          <div class="fld"><label>رقم الملف <small>اختياري</small></label><input class="in" id="ncK" dir="ltr" maxlength="20" placeholder="2026/48" value="${esc(r.code)}"></div>
          <div class="fld"><label>الرقم الضريبي للعميل <small>اختياري</small></label><input class="in" id="ncV" dir="ltr" inputmode="numeric" maxlength="20" placeholder="3xxxxxxxxxxxxx3" value="${esc(r.cvat)}"></div></div>
        <div class="fld"><label>القسم</label><div class="nc-dp" id="ncD">${Object.entries(A.DEPT).map(([k, [i, l]]) => `<button type="button" data-d="${k}" class="${r.dept === k ? 'on' : ''}">${i} ${l}</button>`).join('')}</div></div></section>
      <section class="nc-s"><h2><i>2</i> البنود والمبالغ</h2>
        <div class="fld"><label>الموضوع</label><input class="in" id="ncT" maxlength="160" placeholder="مثال: أتعاب الإشراف الهندسي — المرحلة الأولى" value="${esc(r.title)}"></div>
        <div class="it-h"><span>وصف الخدمة</span><span>الكمية</span><span>السعر</span><span>الإجمالي</span><span></span></div><div class="it-l" id="ncIt"></div><button type="button" class="it-add" id="ncAdd">➕ إضافة بند</button>
        <div class="fld" style="margin-top:14px"><label>🧮 الأسعار اللي كتبتها</label><div class="ac-seg s3" id="ncVm"><button type="button" data-v="ex">➕ غير شامل الضريبة<small>بيزوّد ${VR()}% عليها</small></button><button type="button" data-v="in">✓ شامل الضريبة<small>بيطلّع الضريبة منها</small></button><button type="button" data-v="none">بدون ضريبة<small>المبلغ زي ما هو</small></button></div></div>
        <div class="it-tot" id="ncTot"></div></section>
      <section class="nc-s"><h2><i>3</i> الاستحقاق والملاحظات</h2>
        <div class="nc-g2"><div class="fld"><label>📅 تاريخ المطالبة <small>الأساسي النهارده</small></label><input class="in" type="date" id="ncCd" value="${esc(r.cdate)}"></div><div class="fld"><label>تاريخ الاستحقاق</label><input class="in" type="date" id="ncDu" value="${esc(r.due)}"></div><div class="fld"><label>ملاحظة داخلية <small>مش بتظهر للعميل</small></label><input class="in" id="ncN" maxlength="300" placeholder="اختياري" value="${esc(r.note)}"></div></div></section>
    </div>
    <aside class="nc-p"><div class="nc-pt"><b>👁 المعاينة</b><div class="nc-pm" id="ncM">${[['off', '🏢 رسمي'], ['txt', '📝 مكتوب']].map(([k, l]) => `<button type="button" data-m="${k}" class="${mode === k ? 'on' : ''}">${l}</button>`).join('')}</div></div><div class="nc-pv" id="ncPv"></div></aside>
  </div>
  <div class="nc-bar"><div class="nc-sum" id="ncSum"></div><p class="err" id="ncE"></p><div class="nc-acts"><button class="btn btn-ghost" id="ncSv">💾 حفظ</button><button class="btn btn-ghost" id="ncDl">⬇ PDF</button><button class="btn btn-ghost" id="ncMsg">💬 رسالة</button><button class="btn btn-ok" id="ncGo">📤 حفظ وإرسال واتساب</button></div></div>`);
  const IT = r.items;
  const items = () => IT.filter(i => String(i.t).trim() || num(i.p)).map(i => ({ t: String(i.t).trim().slice(0, 160), q: num(i.q) || 1, p: num(i.p) }));
  const cur = () => { const it = items(), C = calc(it.length ? it : [{ t: '', q: 1, p: 0 }], r.vm); return { ...r, items: it, amount: C.gross, net: C.net, vat: C.vat, title: r.title.trim() || (it[0] && it[0].t) || '', claimNo: r.claimNo || '' }; };
  const rowH = (i, k) => `<div class="it-r" data-i="${k}"><input class="in it-t" maxlength="160" placeholder="مثال: أتعاب الإشراف الهندسي" value="${esc(i.t)}"><small class="it-lq">الكمية</small><small class="it-lp">السعر (ر.س)</small><input class="in it-q" dir="ltr" inputmode="decimal" value="${esc(i.q)}"><input class="in it-p" dir="ltr" inputmode="decimal" placeholder="0" value="${num(i.p) ? esc(i.p) : ''}"><b class="it-s"></b><button type="button" class="it-x" title="شيل البند" ${IT.length < 2 ? 'disabled' : ''}>✕</button></div>`;
  let pvT; const pv = () => { clearTimeout(pvT); pvT = setTimeout(() => { const el = $('#ncPv'); if (!el) return; el.innerHTML = `<div class="ac-pvi">${claimPage(cur(), mode)}</div>`; }, 220); };
  const sums = () => { const C = calc(IT.map(i => ({ ...i, q: num(i.q) || 1, p: num(i.p) })), r.vm);
    $$('#ncIt .it-r').forEach((e, k) => { e.querySelector('.it-s').textContent = m2((num(IT[k].q) || 1) * num(IT[k].p)); });
    $$('#ncVm button').forEach(b => b.classList.toggle('on', b.dataset.v === r.vm));
    $('#ncTot').innerHTML = (r.vm !== 'none' ? `<div><small>قبل الضريبة</small><b>${m2(C.net)}</b></div><div><small>الضريبة ${VR()}%</small><b>${m2(C.vat)}</b></div>` : '') + `<div class="g"><small>الإجمالي${r.vm !== 'none' ? ' شامل الضريبة' : ''}</small><b>${m2(C.gross)} <i>ر.س</i></b></div>`;
    $('#ncSum').innerHTML = `<small>الإجمالي المستحق</small><b>${m2(C.gross)} <i>ر.س</i></b>${C.gross ? `<span>${esc(tafqit(C.gross))}</span>` : ''}`; pv(); };
  const drawIt = () => { $('#ncIt').innerHTML = IT.map(rowH).join(''); sums(); };
  $('#ncIt').addEventListener('input', e => { const row = e.target.closest('.it-r'); if (!row) return; const x = IT[+row.dataset.i], c = e.target.classList; if (c.contains('it-t')) x.t = e.target.value; else if (c.contains('it-q')) x.q = e.target.value; else if (c.contains('it-p')) x.p = e.target.value; sums(); });
  $('#ncIt').addEventListener('click', e => { const x = e.target.closest('.it-x'); if (!x || IT.length < 2) return; IT.splice(+x.closest('.it-r').dataset.i, 1); drawIt(); });
  $('#ncAdd').onclick = () => { IT.push({ t: '', q: 1, p: 0 }); drawIt(); const l = $$('#ncIt .it-t'); l[l.length - 1].focus(); };
  $('#ncVm').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { r.vm = b.dataset.v; sums(); } };
  $('#ncD').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; r.dept = b.dataset.d; $$('#ncD button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#ncM').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; $$('#ncM button').forEach(x => x.classList.toggle('on', x === b)); pv(); };
  const bind = (s, k, f = v => v) => { $(s).oninput = () => { r[k] = f($(s).value); pv(); }; };
  bind('#ncP', 'phone', v => toEn(v).replace(/\D/g, '').slice(0, 15)); bind('#ncK', 'code', v => v.trim()); bind('#ncV', 'cvat', v => toEn(v).replace(/\D/g, '').slice(0, 20)); bind('#ncT', 'title'); bind('#ncDu', 'due'); bind('#ncCd', 'cdate', v => v || dKey()); bind('#ncN', 'note');
  // اسم العميل + اقتراحات من العملاء اللي اتعاملنا معاهم (بياخد الجوال والملف والرقم الضريبي)
  const sg = $('#ncSg'); let SG = [];
  const pick = x => { r.client = x.client; r.phone = r.phone || x.phone; r.code = r.code || x.code; r.cvat = r.cvat || x.cvat; if (x.clientNo != null) r.clientNo = x.clientNo; $('#ncC').value = r.client; $('#ncP').value = r.phone; $('#ncK').value = r.code; $('#ncV').value = r.cvat; sg.hidden = true; pv(); $('#ncT').focus(); };
  $('#ncC').oninput = async () => { r.client = $('#ncC').value; r.clientNo = null; pv(); const q = normN(r.client); if (q.length < 2) { sg.hidden = true; return; } const X = await loadCX();
    SG = X.filter(x => normN(x.client).includes(q) || (x.phone && x.phone.includes(q)) || (x.code && x.code.includes(q))).sort((a, b) => b.n - a.n || b.w - a.w).slice(0, 7);
    sg.innerHTML = SG.map((x, i) => `<button type="button" data-i="${i}"><b>${esc(x.client)}</b><small>${[x.phone && `<bdi dir="ltr">${esc(x.phone)}</bdi>`, x.code && 'ملف ' + esc(x.code), x.n ? x.n + ' مطالبة قبل كده' : ''].filter(Boolean).join(' · ')}</small></button>`).join(''); sg.hidden = !SG.length; };
  sg.onmousedown = e => e.preventDefault(); sg.onclick = e => { const b = e.target.closest('[data-i]'); if (b) pick(SG[+b.dataset.i]); };
  $('#ncC').onblur = () => setTimeout(() => { sg.hidden = true; }, 150);
  // الحفظ: أول مرة بيتعمل المطالبة ويتحجز رقمها — بعد كده بيتحدّث
  let saved = null;
  const store = async () => { $('#ncE').textContent = ''; const x = cur();
    if (!r.client.trim()) { $('#ncE').textContent = 'اكتب اسم العميل'; $('#ncC').focus(); return null; }
    if (!(x.amount > 0)) { $('#ncE').textContent = 'اكتب سعر البند'; const p = $('#ncIt .it-p'); if (p) p.focus(); return null; }
    const data = { dept: r.dept, client: r.client.trim().slice(0, 120), phone: r.phone, code: r.code.slice(0, 20), clientNo: r.clientNo ?? null, cvat: r.cvat, title: x.title.slice(0, 160), items: x.items.slice(0, 30), vm: r.vm, amount: x.amount, net: x.net, vat: x.vat, due: r.due || '', cdate: r.cdate || dKey(), note: r.note.trim().slice(0, 300) };
    if (saved) { await save(saved, { ...data }, '✎ اتعدّلت'); return saved; }
    const id = 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), claimNo = await counter('c', (y, n) => `AC-${y}-${n}`);
    const d = await A.upsert(F, db, id, { ...data, src: 'acc', claimNo, seen: true, by: me.uid, byName: myName() }, { notify: false });
    saved = { ...d, id }; saved.log = [{ at: Date.now(), by: myName(), t: '🧾 اتعملت من المحاسبة' }]; try { await F.updateDoc(F.doc(db, 'finReqs', id), { log: saved.log }); } catch (e) { }
    r.claimNo = claimNo; L.unshift(saved); CLX = null; $('.nc-no').textContent = 'رقم المطالبة ' + claimNo; $('.nc-no').classList.add('ok'); pv(); return saved; };
  const sent = async how => { try { await save(saved, { sentAt: Date.now(), sentVia: how }, `📤 اتبعتت المطالبة للعميل (${how})`); } catch (e) { } };
  const busy = async (id, fn) => { const b = $(id), t = b.textContent; b.disabled = true; try { await fn(b); } catch (e) { $('#ncE').textContent = F.authMsg ? F.authMsg(e) : String(e.message || e); } finally { if (document.body.contains(b)) { b.disabled = false; b.textContent = t; } } };
  const done = () => { NC = null; TAB = 'open'; location.hash = '#'; };
  $('#ncSv').onclick = () => busy('#ncSv', async () => { if (await store()) { toast('💾 اتحفظت المطالبة ' + r.claimNo + ' ✓'); done(); } });
  const quota = e => /resource-exhausted/.test(String((e && e.code) || (e && e.message) || e)); // v20.94
  $('#ncDl').onclick = () => busy('#ncDl', async b => { let x; try { x = await store(); } catch (e) { if (!quota(e)) throw e; // v20.94: لو الحد اليومي لقاعدة البيانات خلص — الـ PDF بينزل برضه (من غير رقم) والحفظ يتعمل بعدين
      b.textContent = '⏳…'; PS.download(await pdfOf(claimPage(cur(), mode)), fnm('مطالبة', cur())); throw { msg: '⚠ نزّلت الـ PDF من غير رقم مطالبة، والمطالبة ماتحفظتش — الحد اليومي المجاني لقاعدة البيانات خلص، وبيرجع حوالي 11 الصبح بتوقيت السعودية. احفظها تاني بعدها علشان تاخد رقم.' }; } if (!x) return; b.textContent = '⏳…'; PS.download(await pdfOf(claimPage(cur(), mode)), fnm('مطالبة', cur())); if (!saved.sentAt) await sent('PDF تنزيل'); });
  $('#ncMsg').onclick = () => busy('#ncMsg', async () => { if (r.phone.length < 9) { $('#ncE').textContent = 'اكتب جوال العميل'; $('#ncP').focus(); return; } const x = await store(); if (!x) return; PS.waOpen(r.phone, msgText(cur())); await sent('رسالة واتساب'); done(); });
  $('#ncGo').onclick = () => { waPre(); busy('#ncGo', async b => { const x = await store(); if (!x) return waX(); b.textContent = '⏳ بيتجهّز الملف…'; const c = cur(); const how = await sharePdf(await pdfOf(claimPage(c, mode)), fnm('مطالبة', c), r.phone, `مرفق مطالبة مالية رقم ${c.claimNo} — ${S.co}`); if (how) { await sent(mode === 'off' ? 'PDF رسمي' : 'PDF مكتوب'); toast('📤 المطالبة جاهزة ✓'); done(); } }).finally(waX); };
  drawIt(); if (!r.client) setTimeout(() => $('#ncC').focus(), 50);
}

/* ---------- الإعدادات ---------- */
function vSet() {
  const img = (k, l) => `<div class="fld ac-img"><label>${l}</label><div>${S[k] ? `<img src="${esc(S[k])}" alt="">` : '<span class="hint">مفيش</span>'}<input type="file" accept="image/*" data-img="${k}" class="in">${S[k] && k !== 'logo' ? `<button class="btn btn-ghost sm" data-rm="${k}">✕ شيل</button>` : ''}</div></div>`;
  const B = [...(S.banks || []), { name: '', ben: '', iban: '' }].slice(0, 3);
  frame(`<a class="glass-back" href="#">→ المحاسبة</a><h1 class="ac-h1">⚙ إعدادات المحاسبة</h1><p class="desc">البيانات دي بتظهر في المطالبات وسندات القبض</p>
  <div class="card ac-set"><h3>🏢 الشركة</h3><div class="ac-g2"><div class="fld"><label>اسم الشركة</label><input class="in" data-k="co" value="${esc(S.co)}"></div><div class="fld"><label>بالإنجليزي</label><input class="in" dir="ltr" data-k="coEn" value="${esc(S.coEn)}"></div>
    <div class="fld"><label>السجل التجاري</label><input class="in" dir="ltr" data-k="cr" value="${esc(S.cr)}"></div><div class="fld"><label>الرقم الضريبي</label><input class="in" dir="ltr" data-k="vatNo" value="${esc(S.vatNo || TAX0)}"></div>
    <div class="fld"><label>العنوان</label><input class="in" data-k="addr" value="${esc(S.addr)}"></div><div class="fld"><label>الجوال</label><input class="in" dir="ltr" data-k="phone" value="${esc(S.phone)}"></div></div>
    <label class="ac-tg"><input type="checkbox" id="stVat" ${S.vat ? 'checked' : ''}> 🧮 المبالغ شاملة ضريبة القيمة المضافة</label><div class="fld" style="max-width:160px"><label>نسبة الضريبة %</label><input class="in" dir="ltr" data-k="vatRate" value="${esc(S.vatRate)}"></div></div>
  <div class="card ac-set"><h3>🏦 الحسابات البنكية</h3>${B.map((b, i) => `<div class="ac-g3"><div class="fld"><label>البنك</label><input class="in" data-b="${i}" data-f="name" value="${esc(b.name)}"></div><div class="fld"><label>اسم المستفيد</label><input class="in" data-b="${i}" data-f="ben" value="${esc(b.ben)}"></div><div class="fld"><label>الآيبان</label><input class="in" dir="ltr" data-b="${i}" data-f="iban" value="${esc(b.iban)}" placeholder="SA.."></div></div>`).join('')}${img('qr', '🔳 باركود التحويل (QR)')}</div>
  <div class="card ac-set"><h3>✍ التوقيع والختم</h3><div class="ac-g2"><div class="fld"><label>اسم المحاسب</label><input class="in" data-k="acct" value="${esc(S.acct)}"></div><div class="fld"><label>المسمّى</label><input class="in" data-k="acctT" value="${esc(S.acctT)}"></div><div class="fld"><label>المدير العام</label><input class="in" data-k="mgr" value="${esc(S.mgr)}"></div><div class="fld"><label>⚠️ المطالبة تبقى متأخرة بعد (يوم)</label><input class="in" dir="ltr" data-k="lateDays" value="${esc(S.lateDays)}"></div><div class="fld"><label>🔔 تنبيه لو ماتسددتش بعد (يوم)</label><input class="in" dir="ltr" data-k="remDays" value="${esc(S.remDays)}"></div></div>
    <div class="ac-g2">${img('sig', 'توقيع المحاسب')}${img('mgrSig', 'توقيع المدير العام')}${img('stamp', 'الختم')}${img('logo', 'اللوجو')}</div></div>
  <div class="row-acts"><button class="btn btn-red" id="stGo">💾 حفظ الإعدادات</button><button class="btn btn-ghost" id="stPv">👁 معاينة مطالبة</button></div>`);
  $$('[data-img]').forEach(i => i.onchange = async () => { const f = i.files[0]; if (!f) return; try { S[i.dataset.img] = await F.compressImage(f, i.dataset.img === 'qr' ? 700 : 520, .85); if (i.dataset.img === 'qr') S.qrSet = true; collect(); vSet(); } catch (e) { toast('تعذّر قراءة الصورة', 1); } });
  $$('[data-rm]').forEach(b => b.onclick = () => { S[b.dataset.rm] = ''; collect(); vSet(); });
  function collect() { $$('[data-k]').forEach(i => { S[i.dataset.k] = i.value.trim(); }); S.vat = $('#stVat').checked; S.vatRate = num(S.vatRate) || 15; S.lateDays = num(S.lateDays) || 30; S.remDays = num(S.remDays) || 3;
    const nb = [0, 1, 2].map(i => ({ name: (($(`[data-b="${i}"][data-f="name"]`) || {}).value || '').trim(), ben: (($(`[data-b="${i}"][data-f="ben"]`) || {}).value || '').trim(), iban: ibanN(($(`[data-b="${i}"][data-f="iban"]`) || {}).value || '') })).filter(b => b.name || b.iban); const ob = S.banks || []; nb.forEach(b => { const o = ob.find(x => ibK(x.iban) === ibK(b.iban)); if (o && o.acc) b.acc = o.acc; }); S.noAlinma = !nb.some(b => ibK(b.iban) === ALINMA.iban); S.banks = nb.length ? nb : [{ name: '', ben: '', iban: '' }]; }
  $('#stGo').onclick = async () => { collect(); const bad = S.banks.find(b => b.iban && !/^SA\d{22}$/.test(b.iban)); if (bad && !confirm(`الآيبان ${bad.iban} شكله مش صح (SA + 22 رقم) — تحفظ برضو؟`)) return;
    try { await F.setDoc(F.doc(db, 'accSettings', 'main'), { ...S, at: Date.now(), by: myName() }); toast('اتحفظت الإعدادات ✓'); } catch (e) { toast(F.authMsg(e), 1); } };
  $('#stPv').onclick = () => { collect(); claimDlg({ id: '_pv', client: 'عميل تجريبي', title: 'أتعاب إصدار شهادة الإشغال', items: [{ t: 'أتعاب إصدار شهادة الإشغال', q: 1, p: 8500 }], vm: 'ex', amount: 9775, paid: 0, dept: 'sup', byName: myName(), claimNo: 'AC-0000-0000', phone: '', status: 'open', seen: true, log: [] }); };
}

/* ---------- التشغيل ---------- */
let busy = false;
async function refresh() { if (location.hash === '#set' || location.hash === '#new') return; if (location.hash === '#miles') return vMiles(); vHome(); }
async function route() { const h = location.hash || '#';
  if (h === '#set') return vSet();
  if (h === '#new') { if (!L.length) { try { await load(); } catch (e) { } } return vNew(); }
  if (h === '#miles') { frame('<div style="min-height:50vh;display:grid;place-items:center"><div class="spinner"></div></div>'); await loadMI(); if (!L.length) { try { await load(); } catch (e) { } } return vMiles(); }
  if (!L.length && !busy) { busy = true; frame('<div style="min-height:50vh;display:grid;place-items:center"><div class="spinner"></div></div>'); try { await load(); } catch (e) { frame(`<p class="empty">${esc(F.authMsg(e))}</p>`); busy = false; return; } busy = false; }
  if (h === '#rem') { TAB = 'rem'; history.replaceState(null, '', '#'); return vHome(); } // v20.75: من إشعار «ماتسددتش»
  const m = h.match(/^#r\/(.+)$/); if (m) { const r = L.find(x => x.id === decodeURIComponent(m[1])); TAB = r ? (r.status === 'paid' ? 'paid' : r.status === 'cancel' ? 'cancel' : isNew(r) ? 'new' : isRem(r) ? 'rem' : 'open') : TAB; vHome(); if (r) infoDlg(r); history.replaceState(null, '', '#'); return; }
  vHome(); }
addEventListener('hashchange', route);
addEventListener('focus', async () => { if ((location.hash || '#') === '#' && !document.querySelector('.ac-ov')) { try { await load(); vHome(); } catch (e) { } } });
F.onAuthStateChanged(auth, async u => {
  if (!u) { location.replace('portal.html'); return; }
  me = u; isOwner = await F.ownerOf(u.uid); const VAx = await VA.resolve(u, isOwner); if (VAx) { me = VAx.me; emp = VAx.emp; isOwner = false; VA.banner(); }
  if (!isOwner && !VAx) { try { const s = await F.getDoc(F.doc(db, 'employees', u.uid)); emp = s.exists() ? s.data() : null; } catch (e) { emp = null; } }
  if (!can('acct')) { frame(`<a class="glass-back" href="portal.html">→ البوابة</a><div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p style="color:var(--mut);margin-top:8px">قسم المحاسبة محتاج صلاحية «قسم المحاسبة» من المالك.</p></div>`); return; }
  await loadS(); await prepSig(); await loadMI(); route();
  const rc = async () => { const n = await A.remCheck(F, db, { byName: myName(), by: me.uid, days: remD() }); if (n) { await load(); refresh(); } }; setTimeout(rc, 2500); setInterval(rc, 36e5); // v20.65: 🔔 تنبيه كل 3 أيام
});
