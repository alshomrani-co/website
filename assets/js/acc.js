// v19.51: قسم المحاسبة — المطالبات المالية من كل الأقسام · مطالبة (PDF رسمي / PDF مكتوب / رسالة) · دفع وسند قبض · المدفوعة
import './click.js?v=20.55';
import * as F from './fb.js?v=20.55';
import * as VA from './viewas.js?v=20.55';
import * as PS from './pdfshare.js?v=20.55';
import * as A from './acc-send.js?v=20.55';
import { pasteZone } from './paste.js?v=20.55';
import './uizoom.js?v=20.55';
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

let me = null, emp = null, isOwner = false, S = null, L = [], TAB = 'new', DF = '', BF = '', Q = '';
const can = m => isOwner || (emp && emp.active !== false && Array.isArray(emp.mods) && emp.mods.includes(m));
const myName = () => isOwner ? ((emp && emp.name) || 'المالك') : ((emp && emp.name) || '');
const DEF_S = { co: 'شركة سعد مفرح مبارك الشمراني للاستشارات الهندسية', coEn: 'Saad Al-Shamrani Engineering Consultants', cr: '', vatNo: '', vat: false, vatRate: 15, addr: 'حي العارض — الرياض — المملكة العربية السعودية', phone: '0570086833', email: '',
  banks: [{ name: '', ben: '', iban: '' }], qr: '', logo: 'assets/img/mark.png', stamp: '', sig: '', acct: '', acctT: 'المحاسب', mgr: 'م/ سعد مفرح الشمراني', mgrSig: '', lateDays: 30 };
async function loadS() {
  let d = {}; try { const s = await F.getDoc(F.doc(db, 'accSettings', 'main')); if (s.exists()) d = s.data(); } catch (e) { }
  S = Object.assign(structuredClone(DEF_S), d);
  if (!d.at) { // أول مرة: بناخد البنك والختم والتوقيع من إعدادات المساحة لو متاحة
    try { const p = await F.getDoc(F.doc(db, 'svSettings', 'pay')); if (p.exists()) { const x = p.data(); if (x.bank && x.bank.iban) S.banks = [{ name: x.bank.name || '', ben: x.bank.ben || '', iban: x.bank.iban || '' }]; if (x.qr) S.qr = x.qr; if (x.co) { S.cr = x.co.cr || S.cr; S.vatNo = x.co.vat || S.vatNo; } } } catch (e) { }
    try { const m = await F.getDoc(F.doc(db, 'svSettings', 'main')); if (m.exists()) { const x = m.data(); S.stamp = S.stamp || x.stamp || ''; S.mgrSig = S.mgrSig || x.mgrSig || ''; S.mgr = x.mgr || S.mgr; } } catch (e) { }
  }
}
const bank = () => (S.banks || []).find(b => b && b.iban) || {};
const ibanN = s => toEn(s).replace(/\s/g, '').toUpperCase();
const ibanF = s => ibanN(s).replace(/(.{4})/g, '$1 ').trim();
export function tafqit(v) { let n = Math.floor(+v || 0); if (!n) return 'صفر ريال';
  const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'], hund = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  const u = x => { const h = Math.floor(x / 100), r = x % 100, P = []; if (h) P.push(hund[h]); if (r) P.push(r < 20 ? ones[r] : (r % 10 ? ones[r % 10] + ' و' : '') + tens[Math.floor(r / 10)]); return P.join(' و'); };
  const G = [['', '', '', ''], ['ألف', 'ألفان', 'آلاف', 'ألف'], ['مليون', 'مليونان', 'ملايين', 'مليون']]; const P = [];
  for (let i = 2; i >= 0; i--) { const k = Math.floor(n / 1000 ** i) % 1000; if (!k) continue; if (i === 0) P.push(u(k)); else P.push(k === 1 ? G[i][0] : k === 2 ? G[i][1] : k <= 10 ? u(k) + ' ' + G[i][2] : u(k) + ' ' + G[i][3]); }
  return P.join(' و') + ' ريال سعودي فقط لا غير'; }

/* ---------- الشكل العام ---------- */
const top = () => `<header class="top"><div class="top-in"><a class="brand" href="portal.html"><img src="assets/img/mark.png" alt="">قسم المحاسبة</a><div class="who"><span class="chip">👤 ${esc(myName() || 'المحاسب')}</span><button class="btn btn-ghost sm" id="lo">خروج</button></div></div></header>`;
function frame(html) { root.innerHTML = top() + `<main class="shell ac">${html}</main>`; $('#lo').onclick = () => F.signOut(auth); }
const isNew = r => r.status === 'open' && !r.seen, isOpen = r => r.status === 'open', isLate = r => r.status === 'open' && ageD(r) >= (+S.lateDays || 30);
const TABS = [['new', '🆕 جديدة', isNew], ['open', '⏳ تحت التحصيل', r => isOpen(r) && r.seen], ['late', '⚠️ متأخرة', isLate], ['paid', '✅ مدفوعة', r => r.status === 'paid'], ['all', '🗂 الكل', r => r.status !== 'cancel'], ['cancel', '✕ ملغية', r => r.status === 'cancel']];
const tabF = k => (TABS.find(x => x[0] === k) || TABS[0])[2];
const mStart = () => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); };
const payAt = p => { const t = p.d ? new Date(p.d + 'T12:00:00').getTime() : 0; return t || +p.at || 0; };

async function load() { const s = await F.getDocs(F.query(F.collection(db, 'finReqs'), F.orderBy('at', 'desc'), F.limit(2000))); L = s.docs.map(d => ({ id: d.id, ...d.data() })); }

function vHome() {
  const M0 = mStart(), coll = L.reduce((s, r) => s + (r.pays || []).filter(p => payAt(p) >= M0).reduce((a, p) => a + num(p.amt), 0), 0), nRc = L.reduce((s, r) => s + (r.pays || []).filter(p => payAt(p) >= M0 && num(p.amt) > 0).length, 0);
  const op = L.filter(isOpen), lt = L.filter(isLate), nw = L.filter(isNew);
  const base = L.filter(tabF(TAB)), q = toEn(Q).trim().toLowerCase();
  const byD = base.filter(r => !BF || r.byName === BF), V = byD.filter(r => (!DF || r.dept === DF) && (!q || [r.client, r.title, r.claimNo, r.code, r.phone, r.byName, ...(r.pays || []).map(p => p.rno)].some(x => toEn(x).toLowerCase().includes(q))));
  const senders = {}; base.forEach(r => { if (r.byName) senders[r.byName] = (senders[r.byName] || 0) + 1; });
  frame(`<a class="glass-back" href="portal.html">→ البوابة</a>
  <div class="ac-hd"><div><h1>🧾 قسم المحاسبة</h1><p>كل المطالبات المالية اللي بعتتها الأقسام في مكان واحد</p></div><div class="ac-hb"><button class="btn btn-red" id="acNew">➕ مطالبة جديدة</button><a class="btn btn-ghost" href="#set">⚙ الإعدادات</a></div></div>
  <div class="ac-k"><button data-tab="new" class="k-new"><small>🆕 طلبات مالية جديدة</small><b>${nw.length}</b><i>${money(nw.reduce((s, r) => s + leftOf(r), 0))} ر.س</i></button><button data-tab="open" class="k-op"><small>⏳ تحت التحصيل</small><b>${money(op.reduce((s, r) => s + leftOf(r), 0))}</b><i>ر.س · ${op.length} مطالبة</i></button>
    <button data-tab="paid" class="k-ok"><small>✅ المحصّل الشهر ده</small><b>${money(coll)}</b><i>ر.س · ${nRc} دفعة</i></button><button data-tab="late" class="k-lt"><small>⚠️ متأخر أكتر من ${+S.lateDays || 30} يوم</small><b>${money(lt.reduce((s, r) => s + leftOf(r), 0))}</b><i>ر.س · ${lt.length} مطالبة</i></button></div>
  <nav class="ac-tabs">${TABS.map(([k, l, f]) => { const n = L.filter(f).length; return `<button data-tab="${k}" class="${TAB === k ? 'on' : ''} t-${k}">${l} <i>${n}</i></button>`; }).join('')}</nav>
  <div class="ac-f"><div class="ac-ch">${[['', 'كل الأقسام'], ...Object.entries(DEPT).map(([k, [i, l]]) => [k, i + ' ' + l])].map(([k, l]) => { const n = byD.filter(r => !k || r.dept === k).length; return k && !n ? '' : `<button data-df="${k}" class="${DF === k ? 'on' : ''}">${l} <i>${n}</i></button>`; }).join('')}</div>
    ${Object.keys(senders).length ? `<div class="ac-snd"><small>✨ اللي بعتوا:</small>${Object.entries(senders).sort((a, b) => b[1] - a[1]).map(([n, c]) => `<button data-bf="${esc(n)}" class="${BF === n ? 'on' : ''}"><span>${esc(n.trim().slice(0, 1))}</span>${esc(n)} <i>${c}</i></button>`).join('')}</div>` : ''}
    <input class="in ac-q" id="acQ" placeholder="🔍 بحث بالاسم أو البيان أو رقم المطالبة أو السند" value="${esc(Q)}"></div>
  <div class="ac-l" id="acL">${V.length ? V.map(cardH).join('') : `<div class="ac-empty">${TAB === 'new' ? '🎉 مفيش طلبات مالية جديدة' : 'مفيش مطالبات هنا'}</div>`}</div>`);
  $$('[data-tab]').forEach(b => b.onclick = () => { TAB = b.dataset.tab; vHome(); });
  $$('[data-df]').forEach(b => b.onclick = () => { DF = b.dataset.df; vHome(); });
  $$('[data-bf]').forEach(b => b.onclick = () => { BF = BF === b.dataset.bf ? '' : b.dataset.bf; vHome(); });
  const qi = $('#acQ'); qi.oninput = () => { Q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { vHome(); const n = $('#acQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  $('#acNew').onclick = () => A.sendDlg({ F, db, me, byName: myName(), toast }, { chooseDept: true, dept: 'acc' }, async () => { await load(); TAB = 'new'; vHome(); });
  $('#acL').onclick = e => { const b = e.target.closest('[data-a]'); const c = e.target.closest('.ac-c'); if (!c) return; const r = L.find(x => x.id === c.dataset.id); if (!r) return;
    const a = b ? b.dataset.a : 'info'; if (a === 'claim') claimDlg(r); else if (a === 'pay') payDlg(r); else if (a === 'rc') rcDlg(r, (r.pays || []).filter(p => p.rno).slice(-1)[0]); else if (a === 'rem') claimDlg(r, 'msg'); else infoDlg(r); };
}
const deptB = r => { const d = DEPT[r.dept] || DEPT.acc; return `<span class="ac-dp dp-${esc(r.dept || 'acc')}">${d[0]} ${d[1]}</span>`; };
function cardH(r) {
  const amt = num(r.amount), paid = num(r.paid), left = leftOf(r), pc = amt ? Math.min(100, Math.round(paid / amt * 100)) : 0, last = (r.pays || []).slice(-1)[0];
  const st = r.status === 'paid' ? '<span class="ac-st s-ok">✅ مدفوعة</span>' : r.status === 'cancel' ? '<span class="ac-st s-x">✕ ملغية</span>' : isLate(r) ? `<span class="ac-st s-lt">⚠️ متأخرة ${ageD(r)} يوم</span>` : !r.seen ? '<span class="ac-st s-new">🆕 جديدة</span>' : paid ? '<span class="ac-st s-pt">🟡 مدفوع جزء</span>' : '<span class="ac-st s-op">⏳ تحت التحصيل</span>';
  return `<div class="ac-c ${isNew(r) ? 'is-new' : ''} ${r.status === 'paid' ? 'is-paid' : ''} st-${esc(r.dept || 'acc')}" data-id="${esc(r.id)}">
    <div class="ac-r1">${deptB(r)}${st}${r.claimNo ? `<span class="ac-no" dir="ltr">${esc(r.claimNo)}</span>` : ''}</div>
    <div class="ac-nm"><b>${esc(r.client || 'بدون اسم')}</b><span>${esc(r.title || '')}${r.code ? ` · ملف <bdi>${esc(r.code)}</bdi>` : ''}</span></div>
    ${r.byName ? `<div class="ac-by"><span class="glow"><i>${esc(r.byName.trim().slice(0, 1))}</i>${esc(r.byName)}</span><small>بعتها ${ago(r.at)}${r.sentAt ? ' · 📤 اتبعتت للعميل' + (r.sentVia ? ' (' + esc(r.sentVia) + ')' : '') : ''}</small></div>` : ''}
    ${r.note ? `<p class="ac-nt">📝 ${esc(r.note)}</p>` : ''}
    <div class="ac-m"><div><small>المطلوب</small><b>${amt ? money(amt) : '<em>لسه محددش</em>'}</b></div><div><small>المدفوع</small><b class="g">${money(paid)}</b></div><div><small>الباقي</small><b class="${left ? 'r' : 'g'}">${amt ? money(left) : '—'}</b></div></div>
    ${amt ? `<div class="ac-bar"><i style="width:${pc}%"></i></div>` : ''}
    ${r.status === 'paid' && last ? `<p class="ac-pl">${esc(last.via || '')}${last.rno ? ' · سند <bdi>' + esc(last.rno) + '</bdi>' : ''} · ${dAr(payAt(last))}${last.by ? ' · ' + esc(last.by) : ''}</p>` : ''}
    <div class="ac-a">${r.status === 'open' ? `<button data-a="claim" class="b-cl">📄 مطالبة</button><button data-a="pay" class="b-pay">💳 دفع</button>${isLate(r) ? '<button data-a="rem" class="b-rm">🔔 ذكّر</button>' : ''}` : r.status === 'paid' ? `${(r.pays || []).some(p => p.rno) ? '<button data-a="rc" class="b-cl">🧾 سند القبض</button>' : ''}` : ''}<button data-a="info" class="b-in">⋯ التفاصيل</button></div></div>`;
}

/* ---------- مربع عام ---------- */
function modal(html, cls = '') { const ov = document.createElement('div'); ov.className = 'xl-ov ac-ov'; ov.innerHTML = `<div class="xl-box card ac-box ${cls}">${html}</div>`; document.body.appendChild(ov);
  const M = { ov, $: s => ov.querySelector(s), $$: s => [...ov.querySelectorAll(s)], close: () => ov.remove() }; ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) M.close(); }); return M; }
const save = async (r, up, logT) => { const now = Date.now(); up.upd = now; if (logT) up.log = [...(r.log || []), { at: now, by: myName(), t: logT }].slice(-60); await F.updateDoc(F.doc(db, 'finReqs', r.id), up); Object.assign(r, up); };
async function counter(key, pre) { const y = new Date().getFullYear(); const n = await F.runTransaction(db, async tx => { const ref = F.doc(db, 'accMeta', 'counters'); const d = await tx.get(ref); const v = ((d.exists() && d.data()[key + y]) || 0) + 1; tx.set(ref, { [key + y]: v }, { merge: true }); return v; }); return pre(y, String(n).padStart(4, '0')); }
const markSeen = r => { if (!r.seen) save(r, { seen: true, seenAt: Date.now(), seenBy: myName() }).catch(() => { }); };

/* ---------- المستندات (مطالبة رسمية · مطالبة مكتوبة · سند قبض) ---------- */
const vatOf = amt => S.vat ? Math.round(amt * (+S.vatRate || 15)) / 100 : 0;
function msgText(r) { const amt = leftOf(r) || num(r.amount), b = bank();
  return `السلام عليكم ورحمة الله وبركاته\nالأستاذ/ ${r.client || ''} المحترم\n\nنفيدكم بوجود مطالبة مالية${r.claimNo ? ' رقم ' + r.claimNo : ''} بخصوص: ${r.title || ''}${r.code ? ' — ملف ' + r.code : ''}\nالمبلغ المطلوب: ${money(amt)} ر.س${S.vat ? ' (شامل ضريبة القيمة المضافة)' : ''}\n(${tafqit(amt)})\n${b.iban ? `\nللسداد بالتحويل البنكي:\n${b.name ? 'البنك: ' + b.name + '\n' : ''}${b.ben ? 'اسم المستفيد: ' + b.ben + '\n' : ''}الآيبان: ${ibanF(b.iban)}\n` : ''}\nنرجو إرسال صورة التحويل بعد السداد.\nشاكرين تعاونكم\n${S.co}${S.phone ? '\n📞 ' + S.phone : ''}`; }
// v19.94: نفس شكل مطالبة المساحة (الأحمر) — رأس ملوّن ببيانات الشركة · عنوان أحمر · جدول · صندوق المبلغ · التوقيعات · فوتر غامق
const lh = () => `<div class="pd2-hd"><span class="lgw"><img class="lg" src="${esc(S.logo || 'assets/img/mark.png')}" alt=""></span><div class="co"><b>${esc(S.co)}</b><small dir="ltr">${esc(S.coEn)}</small></div>
  <div class="ids">${S.phone ? `<span>📞 جوال: <b dir="ltr">${esc(S.phone)}</b></span>` : ''}${S.addr ? `<span>📍 ${esc(S.addr)}</span>` : ''}${S.cr ? `<span>س.ت: <b dir="ltr">${esc(S.cr)}</b></span>` : ''}${S.vatNo ? `<span>الرقم الضريبي: <b dir="ltr">${esc(S.vatNo)}</b></span>` : ''}</div></div>`;
const foot = () => `<div class="pd2-ft"><span>${esc(S.co || '')}</span><span>${esc([S.phone && 'جوال ' + S.phone, S.email].filter(Boolean).join(' · '))}</span><span>${esc(S.addr || '')}</span></div>`;
const sigs = () => `<div class="pd2-sg"><div class="gm"><small>المدير العام</small><span class="ss">${S.stamp ? `<img class="stp" src="${esc(S.stamp)}" alt="">` : ''}${S.mgrSig ? `<img class="sig" src="${esc(S.mgrSig)}" alt="">` : '<i class="ln"></i>'}</span><b>${esc(S.mgr || 'م/ سعد مفرح الشمراني')}</b></div></div>`; // v19.94: المدير العام بس — الختم فوق الإمضاء (متداخلين)
function claimPage(r, kind) { const amt = leftOf(r) || num(r.amount), vat = vatOf(amt / (S.vat ? 1 + (+S.vatRate || 15) / 100 : 1)), net = amt - vat, b = bank(), now = Date.now();
  if (kind === 'txt') return `<div class="dc dc-txt"><h2>مطالبة مالية${r.claimNo ? ' رقم ' + esc(r.claimNo) : ''}</h2><p class="dt">التاريخ: ${dAr(now)}م — ${hijri(now)}</p><pre>${esc(msgText(r))}</pre></div>`;
  return `<div class="pd2">${lh()}<div class="pd2-tt"><h1>مطالبة مالية</h1><small dir="ltr">PAYMENT REQUEST</small></div>
    <div class="pd2-ref"><span>رقم المطالبة: <b dir="ltr">${esc(r.claimNo || '—')}</b></span><span>التاريخ: <b>${dAr(now)}م</b> الموافق <b>${hijri(now)}</b></span></div><div class="pd2-bd">
    <p class="to">السادة / <b>${esc(r.client || '')}</b> المحترمين${r.code ? ` — ملف رقم <bdi>${esc(r.code)}</bdi>` : ''}</p><p>السلام عليكم ورحمة الله وبركاته، وبعد:<br>نفيدكم بالمبلغ المستحق علينا تحصيله مقابل الخدمات الموضحة أدناه، ونأمل التكرم بالسداد.</p>
    <table class="pd2-tb ac-tb"><tr><th>#</th><th>البيان</th><th>المبلغ (ر.س)</th></tr><tr><td>1</td><td>${esc(r.title || '')}</td><td>${money(S.vat ? net : amt)}</td></tr>${num(r.paid) ? `<tr class="mut"><td></td><td>إجمالي المطالبة ${money(r.amount)} — المدفوع ${money(r.paid)}</td><td></td></tr>` : ''}
    ${S.vat ? `<tr class="sub"><td></td><td>ضريبة القيمة المضافة ${+S.vatRate || 15}%</td><td>${money(vat)}</td></tr>` : ''}<tr class="tot"><td></td><td>الإجمالي المطلوب سداده</td><td>${money(amt)}</td></tr></table>
    <div class="pd2-amt"><div><b>المبلغ المطلوب سداده</b><small>${tafqit(amt)}</small></div><strong>${money(amt)} <small>ر.س</small></strong></div>
    ${b.iban || S.qr ? `<div class="pd2-pay"><div><b>بيانات السداد</b>${b.name ? `<span>البنك: ${esc(b.name)}</span>` : ''}${b.ben ? `<span>اسم المستفيد: ${esc(b.ben)}</span>` : ''}${b.iban ? `<span>رقم الآيبان: <b dir="ltr">${esc(ibanF(b.iban))}</b></span>` : ''}<small>نرجو إرسال صورة التحويل بعد السداد</small></div>${S.qr ? `<img src="${esc(S.qr)}" alt="">` : ''}</div>` : ''}
    <p class="end">وتفضلوا بقبول فائق الاحترام والتقدير،،</p></div>${sigs()}${foot()}</div>`; }
function rcPage(r, p) { const now = payAt(p) || Date.now();
  return `<div class="pd2">${lh()}<div class="pd2-tt"><h1>سند قبض</h1><small dir="ltr">RECEIPT VOUCHER</small></div>
    <div class="pd2-ref"><span>رقم السند: <b dir="ltr">${esc(p.rno || '—')}</b></span><span>التاريخ: <b>${dAr(now)}م</b> الموافق <b>${hijri(now)}</b></span></div><div class="pd2-bd">
    <table class="pd2-kv"><tr><th>استلمنا من</th><td><b>${esc(r.client || '')}</b></td></tr><tr><th>مبلغ وقدره</th><td><b>${money(p.amt)} ر.س</b> — ${tafqit(p.amt)}</td></tr><tr><th>وذلك عن</th><td>${esc(r.title || '')}${r.claimNo ? ` — مطالبة <bdi>${esc(r.claimNo)}</bdi>` : ''}</td></tr>
    <tr><th>طريقة الدفع</th><td>${esc(p.via || '—')}${p.bank ? ' · ' + esc(p.bank) : ''}${p.ref ? ` · مرجع <bdi>${esc(p.ref)}</bdi>` : ''}</td></tr><tr><th>إجمالي المطالبة</th><td>${money(r.amount)} ر.س</td></tr><tr class="g"><th>إجمالي المدفوع</th><td>${money(r.paid)} ر.س</td></tr><tr class="r"><th>الباقي</th><td>${money(leftOf(r))} ر.س</td></tr></table>
    <div class="pd2-amt g"><div><b>المبلغ المستلم</b><small>${tafqit(p.amt)}</small></div><strong>${money(p.amt)} <small>ر.س</small></strong></div><p class="end">شاكرين لكم حسن تعاونكم،،</p></div>${sigs()}${foot()}</div>`; }
async function pdfOf(html) { const box = document.createElement('div'); box.className = 'dc-box'; box.innerHTML = html; document.body.appendChild(box);
  try { await Promise.all($$('img', box).map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); try { await document.fonts.ready; } catch (e) { } await new Promise(r => setTimeout(r, 120));
    const urls = []; for (const el of $$('.dc, .pd2', box)) urls.push(await PS.pageImage(el, { ratio: 2 })); return await PS.pdfFromPages(urls); } finally { box.remove(); } }
const fnm = (pre, r) => `${pre} ${r.claimNo || ''} ${r.client || ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ');
async function sharePdf(blob, name, phone, text) { if (PS.isTouch() && PS.canShareFiles()) { try { await PS.shareFile(blob, name, text); return 'مشاركة'; } catch (e) { if (e && e.name === 'AbortError') return ''; } }
  PS.download(blob, name); if (phone) PS.waOpen(phone, text); return 'تنزيل'; }

/* ---------- «📄 مطالبة» — PDF رسمي (الافتراضي) · PDF مكتوب · رسالة ---------- */
async function claimDlg(r, mode0) {
  markSeen(r); let mode = mode0 || 'off';
  const M = modal(`<h3>📄 مطالبة — ${esc(r.client || '')}</h3><p class="hint">${deptB(r)} ${esc(r.title || '')}${r.byName ? ' · بعتها <b class="glow-t">' + esc(r.byName) + '</b>' : ''}</p>
    <div class="ac-mode">${[['off', '🏢', 'PDF رسمي', 'باسم الشركة · الباركود · الآيبان · التوقيع والختم'], ['txt', '📝', 'PDF مكتوب', 'ورقة بسيطة فيها نص المطالبة'], ['msg', '💬', 'رسالة نصية', 'رسالة واتساب تتبعت على طول']].map(([k, i, l, d]) => `<button type="button" data-m="${k}" class="${mode === k ? 'on' : ''}"><i>${i}</i><b>${l}</b><small>${d}</small>${k === 'off' ? '<em>الافتراضي</em>' : ''}</button>`).join('')}</div>
    <div class="ac-g2"><div class="fld"><label>المبلغ المطلوب (ر.س)</label><input class="in ac-big" id="cmA" dir="ltr" inputmode="decimal" value="${num(r.amount) ? esc(r.amount) : ''}"></div><div class="fld"><label>📱 جوال العميل</label><input class="in" id="cmP" dir="ltr" inputmode="tel" maxlength="15" value="${esc(r.phone || '')}" placeholder="05xxxxxxxx"></div></div>
    <div class="fld"><label>البيان</label><input class="in" id="cmT" maxlength="160" value="${esc(r.title || '')}"></div>
    <div class="fld" id="cmMF"><label>✏️ نص الرسالة — عدّل زي ما تحب</label><textarea class="in" id="cmM" rows="9"></textarea></div>
    <div class="ac-pv" id="cmPv"></div><p class="err" id="cmE"></p>
    <div class="xl-acts"><button class="btn btn-ok" id="cmGo">📤 إرسال واتساب</button><button class="btn btn-ghost" id="cmDl">⬇ تنزيل</button><button class="btn btn-ghost" id="cmCp">📋 نسخ</button>${bank().iban ? '<button class="btn btn-ghost" id="cmIb">🏦 نسخ الآيبان</button>' : ''}<button class="btn btn-ghost" data-close>إغلاق</button></div>`, 'ac-wide');
  let dirty = false; const T = M.$('#cmM');
  const cur = () => ({ ...r, amount: num(M.$('#cmA').value) || num(r.amount), title: M.$('#cmT').value.trim() || r.title, phone: toEn(M.$('#cmP').value).replace(/\D/g, '') });
  const paint = () => { M.$$('.ac-mode button').forEach(b => b.classList.toggle('on', b.dataset.m === mode)); M.$('#cmMF').hidden = mode !== 'msg'; M.$('#cmDl').hidden = mode === 'msg'; M.$('#cmCp').hidden = mode !== 'msg';
    M.$('#cmGo').textContent = mode === 'msg' ? '💬 إرسال واتساب' : '📤 إرسال PDF واتساب'; if (!dirty) T.value = msgText(cur());
    const pv = M.$('#cmPv'); pv.hidden = mode === 'msg'; if (mode !== 'msg') { pv.innerHTML = `<div class="ac-pvi">${claimPage(cur(), mode)}</div>`; } };
  M.$('.ac-mode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; paint(); } };
  T.oninput = () => { dirty = true; }; ['#cmA', '#cmT'].forEach(s => M.$(s).oninput = () => { clearTimeout(M._t); M._t = setTimeout(paint, 250); });
  paint();
  const prep = async () => { const x = cur(); if (!(num(x.amount) > 0)) { M.$('#cmE').textContent = 'اكتب المبلغ المطلوب'; M.$('#cmA').focus(); return null; }
    if (r.id === '_pv') return x;
    const up = {}; if (num(x.amount) !== num(r.amount)) up.amount = num(x.amount); if (x.title !== r.title) up.title = x.title.slice(0, 160); if (x.phone && x.phone !== r.phone) up.phone = x.phone.slice(0, 15);
    if (!r.claimNo) up.claimNo = await counter('c', (y, n) => `AC-${y}-${n}`); if (Object.keys(up).length) await save(r, up, up.amount != null ? `✎ المبلغ ${money(up.amount)}` : ''); return { ...r }; };
  const logSent = async how => { if (r.id === '_pv') return; try { await save(r, { sentAt: Date.now(), sentVia: how, seen: true }, `📤 اتبعتت المطالبة للعميل (${how})`); } catch (e) { } };
  M.$('#cmGo').onclick = async () => { const b = M.$('#cmGo'); b.disabled = true; M.$('#cmE').textContent = '';
    try { const x = await prep(); if (!x) return; const ph = x.phone;
      if (mode === 'msg') { if (ph.length < 9) { M.$('#cmE').textContent = 'اكتب جوال العميل'; return; } if (!dirty) T.value = msgText(x); PS.waOpen(ph, T.value.trim()); await logSent('رسالة واتساب'); M.close(); refresh(); return; }
      b.textContent = '⏳ بيتجهّز الملف…'; const blob = await pdfOf(claimPage(x, mode)); const how = await sharePdf(blob, fnm('مطالبة', x), ph, `مرفق مطالبة مالية${x.claimNo ? ' رقم ' + x.claimNo : ''} — ${S.co}`);
      if (how) { await logSent(mode === 'off' ? 'PDF رسمي' : 'PDF مكتوب'); toast('📤 المطالبة جاهزة ✓'); } refresh(); }
    catch (e) { M.$('#cmE').textContent = e.message || String(e); } finally { b.disabled = false; paint(); } };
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

/* ---------- الإعدادات ---------- */
function vSet() {
  const img = (k, l) => `<div class="fld ac-img"><label>${l}</label><div>${S[k] ? `<img src="${esc(S[k])}" alt="">` : '<span class="hint">مفيش</span>'}<input type="file" accept="image/*" data-img="${k}" class="in">${S[k] && k !== 'logo' ? `<button class="btn btn-ghost sm" data-rm="${k}">✕ شيل</button>` : ''}</div></div>`;
  const B = [...(S.banks || []), { name: '', ben: '', iban: '' }].slice(0, 3);
  frame(`<a class="glass-back" href="#">→ المحاسبة</a><h1 class="ac-h1">⚙ إعدادات المحاسبة</h1><p class="desc">البيانات دي بتظهر في المطالبات وسندات القبض</p>
  <div class="card ac-set"><h3>🏢 الشركة</h3><div class="ac-g2"><div class="fld"><label>اسم الشركة</label><input class="in" data-k="co" value="${esc(S.co)}"></div><div class="fld"><label>بالإنجليزي</label><input class="in" dir="ltr" data-k="coEn" value="${esc(S.coEn)}"></div>
    <div class="fld"><label>السجل التجاري</label><input class="in" dir="ltr" data-k="cr" value="${esc(S.cr)}"></div><div class="fld"><label>الرقم الضريبي</label><input class="in" dir="ltr" data-k="vatNo" value="${esc(S.vatNo)}"></div>
    <div class="fld"><label>العنوان</label><input class="in" data-k="addr" value="${esc(S.addr)}"></div><div class="fld"><label>الجوال</label><input class="in" dir="ltr" data-k="phone" value="${esc(S.phone)}"></div></div>
    <label class="ac-tg"><input type="checkbox" id="stVat" ${S.vat ? 'checked' : ''}> 🧮 المبالغ شاملة ضريبة القيمة المضافة</label><div class="fld" style="max-width:160px"><label>نسبة الضريبة %</label><input class="in" dir="ltr" data-k="vatRate" value="${esc(S.vatRate)}"></div></div>
  <div class="card ac-set"><h3>🏦 الحسابات البنكية</h3>${B.map((b, i) => `<div class="ac-g3"><div class="fld"><label>البنك</label><input class="in" data-b="${i}" data-f="name" value="${esc(b.name)}"></div><div class="fld"><label>اسم المستفيد</label><input class="in" data-b="${i}" data-f="ben" value="${esc(b.ben)}"></div><div class="fld"><label>الآيبان</label><input class="in" dir="ltr" data-b="${i}" data-f="iban" value="${esc(b.iban)}" placeholder="SA.."></div></div>`).join('')}${img('qr', '🔳 باركود التحويل (QR)')}</div>
  <div class="card ac-set"><h3>✍ التوقيع والختم</h3><div class="ac-g2"><div class="fld"><label>اسم المحاسب</label><input class="in" data-k="acct" value="${esc(S.acct)}"></div><div class="fld"><label>المسمّى</label><input class="in" data-k="acctT" value="${esc(S.acctT)}"></div><div class="fld"><label>المدير العام</label><input class="in" data-k="mgr" value="${esc(S.mgr)}"></div><div class="fld"><label>⚠️ المطالبة تبقى متأخرة بعد (يوم)</label><input class="in" dir="ltr" data-k="lateDays" value="${esc(S.lateDays)}"></div></div>
    <div class="ac-g2">${img('sig', 'توقيع المحاسب')}${img('mgrSig', 'توقيع المدير العام')}${img('stamp', 'الختم')}${img('logo', 'اللوجو')}</div></div>
  <div class="row-acts"><button class="btn btn-red" id="stGo">💾 حفظ الإعدادات</button><button class="btn btn-ghost" id="stPv">👁 معاينة مطالبة</button></div>`);
  $$('[data-img]').forEach(i => i.onchange = async () => { const f = i.files[0]; if (!f) return; try { S[i.dataset.img] = await F.compressImage(f, i.dataset.img === 'qr' ? 700 : 520, .85); collect(); vSet(); } catch (e) { toast('تعذّر قراءة الصورة', 1); } });
  $$('[data-rm]').forEach(b => b.onclick = () => { S[b.dataset.rm] = ''; collect(); vSet(); });
  function collect() { $$('[data-k]').forEach(i => { S[i.dataset.k] = i.value.trim(); }); S.vat = $('#stVat').checked; S.vatRate = num(S.vatRate) || 15; S.lateDays = num(S.lateDays) || 30;
    const nb = [0, 1, 2].map(i => ({ name: (($(`[data-b="${i}"][data-f="name"]`) || {}).value || '').trim(), ben: (($(`[data-b="${i}"][data-f="ben"]`) || {}).value || '').trim(), iban: ibanN(($(`[data-b="${i}"][data-f="iban"]`) || {}).value || '') })).filter(b => b.name || b.iban); S.banks = nb.length ? nb : [{ name: '', ben: '', iban: '' }]; }
  $('#stGo').onclick = async () => { collect(); const bad = S.banks.find(b => b.iban && !/^SA\d{22}$/.test(b.iban)); if (bad && !confirm(`الآيبان ${bad.iban} شكله مش صح (SA + 22 رقم) — تحفظ برضو؟`)) return;
    try { await F.setDoc(F.doc(db, 'accSettings', 'main'), { ...S, at: Date.now(), by: myName() }); toast('اتحفظت الإعدادات ✓'); } catch (e) { toast(F.authMsg(e), 1); } };
  $('#stPv').onclick = () => { collect(); claimDlg({ id: '_pv', client: 'عميل تجريبي', title: 'أتعاب إصدار شهادة الإشغال', amount: 8500, paid: 0, dept: 'sup', byName: myName(), claimNo: 'AC-0000-0000', phone: '', status: 'open', seen: true, log: [] }); };
}

/* ---------- التشغيل ---------- */
let busy = false;
async function refresh() { if (location.hash === '#set') return; vHome(); }
async function route() { const h = location.hash || '#';
  if (h === '#set') return vSet();
  if (!L.length && !busy) { busy = true; frame('<div style="min-height:50vh;display:grid;place-items:center"><div class="spinner"></div></div>'); try { await load(); } catch (e) { frame(`<p class="empty">${esc(F.authMsg(e))}</p>`); busy = false; return; } busy = false; }
  const m = h.match(/^#r\/(.+)$/); if (m) { const r = L.find(x => x.id === decodeURIComponent(m[1])); TAB = r ? (r.status === 'paid' ? 'paid' : r.status === 'cancel' ? 'cancel' : isNew(r) ? 'new' : 'open') : TAB; vHome(); if (r) infoDlg(r); history.replaceState(null, '', '#'); return; }
  vHome(); }
addEventListener('hashchange', route);
addEventListener('focus', async () => { if ((location.hash || '#') === '#' && !document.querySelector('.ac-ov')) { try { await load(); vHome(); } catch (e) { } } });
F.onAuthStateChanged(auth, async u => {
  if (!u) { location.replace('portal.html'); return; }
  me = u; isOwner = await F.ownerOf(u.uid); const VAx = await VA.resolve(u, isOwner); if (VAx) { me = VAx.me; emp = VAx.emp; isOwner = false; VA.banner(); }
  if (!isOwner && !VAx) { try { const s = await F.getDoc(F.doc(db, 'employees', u.uid)); emp = s.exists() ? s.data() : null; } catch (e) { emp = null; } }
  if (!can('acct')) { frame(`<a class="glass-back" href="portal.html">→ البوابة</a><div class="card" style="text-align:center;padding:40px"><h2>مفيش صلاحية</h2><p style="color:var(--mut);margin-top:8px">قسم المحاسبة محتاج صلاحية «قسم المحاسبة» من المالك.</p></div>`); return; }
  await loadS(); route();
});
