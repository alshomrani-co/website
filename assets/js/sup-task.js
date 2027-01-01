import * as SXL from './sup-xl.js?v=20.94';
import * as ACC from './acc-send.js?v=20.94';
import * as SMOD from './selmode.js?v=20.94';
import * as GR from './greet.js?v=20.94';
// v17: الموظفين (من حساباتهم) + تحويل رقم طلب لموظف + صفحة المهمة + الإشعارات (القسم الإنشائي)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const norm = s => toEn(String(s || '')).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const ms = x => x && x.toMillis ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : +x || 0;
export const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
export const waNo = p => { const d = toEn(p).replace(/\D/g, ''); return d ? '966' + d.replace(/^966/, '').replace(/^0/, '') : ''; };
// v17.5: «م/ الاسم» للموظفين في رسايل الواتساب (من غير تكرار) — والمالك = اسم الشركة
export const OFFICE_NAME = 'شركة سعد الشمراني للاستشارات الهندسية';
export const eng = n => { n = String(n || '').trim(); if (!n) return ''; if (n === 'المالك' || n === 'الإدارة') return OFFICE_NAME; return /^(م\s*[\/.]|مهندس|المهندس|eng)/i.test(n) ? n : 'م/ ' + n; };
export const WA_WIN = 'shamrani_wa'; // كل رسايل الواتساب في نفس التاب على الكمبيوتر
export const STRUCT = 'الإنشائي';
// v19.7: اسم القسم على الشاشة «الإتمام» — القيمة المحفوظة فاضلة «الإنشائي»
export const DNAME = d => d === STRUCT ? 'الإتمام' : d;
export const SUP = 'الإشراف';
// v20.94: الجرس ومتابعة الطلبات بقوا بيقروا من مستمع حي (مش إعادة تحميل كل 15 ثانية) — علشان حد Firebase اليومي مايخلصش
export const LQ = (F, k, q) => F.liveQ ? F.liveQ(k, q) : F.getDocs(q);
export const REMIND_DAYS = 3;
// v18: الحالات الـ 12 — الأربعة الأخيرة «منجزة» (بتتحوّل لمدير القسم للتأكيد)
export const TST = { new: ['🆕', 'جديد'], nstart: ['⏸', 'لم يبدأ'], cont: ['🔄', 'استمرار في العمل'], study: ['🔍', 'تحت الدراسة'], docs: ['📄', 'ناقص مستندات'], att: ['📎', 'استكمال المرفقات'], visit: ['🚧', 'انتظار زيارة الموقع'], loc: ['📍', 'تحديد موقع من المراقب'], bone: ['🧱', 'استكمال مراحل العظم'], fin: ['🎨', 'استكمال مراحل التشطيب'],
  up: ['⬆️', 'تم الرفع'], mun: ['🏛', 'تم الرفع — في انتظار رد البلدية'], rep: ['📝', 'تم تحرير تقرير فني'], occ: ['🏁', 'تم إصدار شهادة الإشغال'], iss: ['✅', 'تم الإصدار'], rej: ['❌', 'مرفوض'], arc: ['🗄', 'أرشيف'] };
export const DONE_ST = ['up', 'rep', 'occ', 'iss', 'rej', 'arc'];
// v19.44: «🗄 أرشيف» — حالة بتشيل المعاملة من المتابعة وتوديها الأرشيف · «الأرشيف» = المتمسح + المخلّص (غير الإشغال)
export const isArc = t => !!(t && (t.archived || nst(t.status) === 'arc'));
const LEG = { work: 'cont', fix: 'study', hold: 'nstart', done: 'up' }; // الحالات القديمة ⇒ أقرب حالة جديدة
export const nst = s => LEG[s] || (TST[s] ? s : 'new');
// v19.77: «حالة الطلب» في شيت الإكسل = حالة آخر طلب اتحدّث للعميل — بتتحدّث لوحدها مع كل تحديث
const slotL = k => ({ b9: '9 – 11 ص', b11: '11 ص – 1 م', b13: '1 – 3 م', b15: '3 – 4 م', h9: '9 – 10 ص', h10: '10 – 11 ص', h11: '11 ص – 12 م', h12: '12 – 1 م', h13: '1 – 2 م', h14: '2 – 4 م' })[k] || (k === 'pm' ? 'مسائي' : 'صباحي'); // v20.89: مواعيد الحجز بالساعة
const tms = v => !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : v.seconds ? v.seconds * 1000 : 0;
export async function reqStatuses(F, db) { const M = {};
  try { const s = await F.getDocs(F.query(F.collection(db, 'tasks'), F.limit(5000)));
    s.docs.forEach(d => { const t = d.data(); if (t.clientNo == null) return; const at = Math.max(tms(t.upd), tms(t.at), ...(t.log || []).map(x => +x.at || 0));
      const k = String(t.clientNo); if (M[k] && M[k].at >= at) return; const st = isArc(t) ? 'arc' : nst(t.status); M[k] = { at, st, t: TST[st][1] }; }); } catch (e) { console.warn('reqSt', e); }
  return M; }
// v19.97: عمود «الحالة» في الإكسل — جديد · استكمال مراحل العظم · استكمال مراحل التشطيب · انتظار البلدية · إتمام إصدار شهادة إشغال · مطالبة مالية · منتهية
export async function flowStatuses(F, db, clients) { const T = {}, M = {};
  try { const s = await F.getDocs(F.query(F.collection(db, 'tasks'), F.limit(5000))); s.docs.forEach(d => { const t = d.data(); if (t.clientNo == null) return; (T[String(t.clientNo)] = T[String(t.clientNo)] || []).push(t); }); } catch (e) { console.warn('flSt', e); return M; }
  (clients || []).forEach(c => { const L = T[String(c.no)] || [], k = String(c.no);
    if (!L.length) { if (c.xlSt) M[k] = c.xlSt; else if (!Object.keys(c.stages || {}).some(x => (c.stages || {})[x])) M[k] = 'جديد'; return; } // v20.66: مفيش طلبات ⇒ حالة الإكسل زي ما هي
    M[k] = flowOf(L); const xt = L.find(t => t.xlAuto && !isArc(t)); if (xt && M[k] === 'جديد' && c.xlSt) M[k] = c.xlSt; }); // v20.88: مهمة الإكسل (ناقص مستندات …) ⇒ الشيت يفضل بنفس الحالة
  return M; }
const occT = t => !t.archived && !t.arcOut && nst(t.status) === 'occ' && !!t.confirmed;
const flowOf = L => { const has = f => L.some(f), occ = occT;
  return has(t => occ(t) && t.sentAt && !t.payDone && !t.doneHidden) ? 'مطالبة مالية'
    : has(t => occ(t) && !t.sentAt && !t.payDone && !t.doneHidden) ? 'إتمام إصدار شهادة إشغال'
    : has(t => !isArc(t) && nst(t.status) === 'mun') ? 'انتظار البلدية'
    : has(t => !isArc(t) && nst(t.status) === 'fin') ? 'استكمال مراحل التشطيب'
    : has(t => !isArc(t) && nst(t.status) === 'bone') ? 'استكمال مراحل العظم'
    : L.every(t => isArc(t) || (occ(t) && (t.payDone || t.doneHidden)) || isDone(t.status)) ? 'منتهية' : 'جديد'; };
// v20.87: «حالة المشروع» في الإكسل ⇒ مهمة لمدير قسم الإتمام بس، بتظهر في فلتر المرحلة بتاعتها (🧱 العظم · 🎨 التشطيب · 🏛 البلدية · 🏠 الإشغال)
const xn = s => String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
// v20.88: كل حالات الفلاتر (مش العظم والتشطيب بس) — الكلمة بتتقري بأي كتابة (همزة · ة/ه · ى/ي · مسافات · رموز)
export const XL_MAP = [[/بلدي|امانه/, 'mun', 'انتظار البلدية', 'انتظار رد البلدية'], [/عظم|هيكل|خرسان/, 'bone', 'استكمال مراحل العظم', 'استكمال مراحل العظم'], [/تشطيب/, 'fin', 'استكمال مراحل التشطيب', 'استكمال مراحل التشطيب'],
  [/اشغال/, 'occ', 'إتمام إصدار شهادة إشغال', 'إصدار شهادة الإشغال'], [/مستند/, 'docs', '', 'ناقص مستندات'], [/مرفق/, 'att', '', 'استكمال المرفقات'], [/زياره/, 'visit', '', 'انتظار زيارة الموقع'], [/مراقب|تحديد موقع/, 'loc', '', 'تحديد موقع من المراقب'],
  [/دراسه|مراجعه/, 'study', '', 'تحت الدراسة'], [/استمرار|جاري|شغال/, 'cont', '', 'استمرار في العمل'], [/لم يبدا|ما بدا|موقوف|متوقف/, 'nstart', '', 'لم يبدأ']];
export const XL_END = /مطالب|منتهي|انته|^جديد$|^جديده$|^تم /;
export const xlKind = st => { const v = xn(st); if (!v || XL_END.test(v)) return null; const m = XL_MAP.find(x => x[0].test(v)); return m ? { k: m[1], flow: m[2], stage: m[3] } : null; };
export const xlTaskId = no => 'xl_' + no;
// آخر مرحلة فيها رقم طلب في الشيت (للعرض في المهمة بس)
const lastStage = (c, order) => { const S = c.stages || {}; let o = ''; (order || []).forEach(k => { const hit = Object.keys(S).find(x => (x === k || x.startsWith(k + ' (رخصة')) && S[x]); if (hit) o = `${k}: ${String(S[hit]).split(' — ')[0]}`; }); return o; };
export async function syncXlTasks(ctx, clients, order, onP) { const { F, db, me } = ctx; const from = meP(ctx), out = { add: 0, upd: 0, off: 0, by: {}, skip: {}, n: 0 };
  const s = await F.getDocs(F.query(F.collection(db, 'tasks'), F.limit(5000))); const T = {}, X = {};
  s.docs.forEach(d => { const t = { id: d.id, ...d.data() }; if (t.clientNo == null) return; if (t.xlAuto) X[String(t.clientNo)] = t; else (T[String(t.clientNo)] = T[String(t.clientNo)] || []).push(t); });
  const ops = [], now = Date.now(), ent = (st, note) => ({ at: now, by: me.uid, byName: ctx.byName, status: st, note });
  (clients || []).forEach(c => { if (c.no == null || c.archived) return; const k = String(c.no), x = X[k], real = T[k] || [], txt = String(c.xlSt || '').trim(); let want = xlKind(txt), src = txt;
    if (!want && !(txt && XL_END.test(xn(txt))) && ctx.colorOf && ctx.colorOf(c) === 'y') { want = xlKind('انتظار البلدية'); src = 'محتاج مراجعة البلدية (لون الصف)'; } // v20.88: الصف الأصفر في الشيت = محتاج مراجعة البلدية
    if (want) out.by[want.stage] = (out.by[want.stage] || 0) + 1; else if (txt && !XL_END.test(xn(txt))) out.skip[txt] = (out.skip[txt] || 0) + 1;
    const covered = want && real.some(t => !isArc(t) && (want.k === 'occ' ? occT(t) : nst(t.status) === want.k)); // المرحلة متسجّلة أصلاً بطلب حقيقي ⇒ مفيش تكرار
    if (!want || covered) { if (x && !x.archived) { ops.push([x.id, { archived: true, archivedBy: ctx.byName, xlSt: src, log: [...(x.log || []), ent(nst(x.status), covered ? '📊 اتشالت — المرحلة متسجّلة بطلب' : `📊 حالة المشروع في الإكسل بقت «${txt || 'جديد'}»`)].slice(-80), upd: F.serverTimestamp() }]); out.off++; } return; }
    const note = lastStage(c, order), code = (c.codes || [])[0] || '';
    out.n++; if (x && x.xlSt === src) return; // نفس الحالة ⇒ متلمسش اللي المدير عمله
    const base = { clientNo: c.no, code, clientName: c.name || '', stage: want.stage, status: want.k, xlAuto: true, xlSt: src, note: note ? 'آخر مرحلة في الشيت — ' + note : '', archived: false, confirmed: want.k === 'occ', upd: F.serverTimestamp() };
    if (x) { ops.push([x.id, { ...base, munFw: false, log: [...(x.log || []), ent(want.k, `📊 من شيت الإكسل: «${src}»`)].slice(-80) }]); out.upd++; }
    else { ops.push([xlTaskId(c.no), { ...base, reqNo: '', date: '', to: '', toName: 'مديري القسم', toPhone: '', toDept: STRUCT, toMgr: true, from: me.uid, fromName: from.name, fromPhone: from.phone || '', next: '', imp: false, log: [ent(want.k, `📊 من شيت الإكسل — «${src}» — لمديري قسم الإتمام`)], at: F.serverTimestamp() }, 1]); out.add++; } });
  for (let i = 0; i < ops.length; i += 400) { const wb = F.writeBatch(db); ops.slice(i, i + 400).forEach(([id, d, isNew]) => isNew ? wb.set(F.doc(db, 'tasks', id), d) : wb.update(F.doc(db, 'tasks', id), d)); await wb.commit(); onP && onP(Math.min(ops.length, i + 400), ops.length); }
  if (out.add + out.upd) { try { const P = await loadPeople(F, db); P.filter(p => p.mgr === STRUCT).forEach(m => notify(F, db, { to: 'u:' + m.id, kind: 'task', title: `📊 ${out.add + out.upd} مهمة من شيت الإكسل`, body: XL_MAP.map(m2 => m2[3]).join(' · '), url: 'supervision.html#struct', by: me.uid })); } catch (e) { } }
  return out; }
export const isDone = s => DONE_ST.includes(nst(s));
const OPEN = s => !isDone(s);
// v19.6: «انتظار رد البلدية» — مفتوحة لحد ما المدير يحوّلها لمهندس (munFw) والمهندس يكتب الرد · «تم الإصدار» بتروح «مكتملة» على طول
const isMun = t => nst(t && t.status) === 'mun', munWait = t => isMun(t) && !t.munFw;
export const stOf = t => TST[nst(t && t.status)];
const ROOT = new URL('../../', import.meta.url).href, abs = u => u ? new URL(u, ROOT).href : '#';
const nUrl = x => x.url || (x.kind === 'acc' ? 'accounting.html' : ''); // v20.75: إشعارات المحاسبة اللي من غير لينك ⇒ صفحة المحاسبة
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } };

/* ---------- الموظفين (من حساباتهم) ---------- */
let PEOPLE = null;
export async function loadPeople(F, db) {
  if (PEOPLE) return PEOPLE;
  try { const s = await F.getDocs(F.collection(db, 'people')); PEOPLE = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.active !== false && p.name).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar')); }
  catch (e) { PEOPLE = []; }
  return PEOPLE;
}
// بيحط رقم الموظف في people علشان يظهر في قايمة المهندسين
export async function syncMyPhone(F, db, me, emp) { try { if (!emp || !emp.phone) return; const s = await F.getDoc(F.doc(db, 'people', me.uid)); if (s.exists() && s.data().phone !== emp.phone) await F.updateDoc(F.doc(db, 'people', me.uid), { phone: emp.phone }); } catch (e) { } }
export const meP = ctx => ({ id: ctx.me.uid, name: ctx.byName || 'المالك', phone: (ctx.emp && ctx.emp.phone) || ls('sh.myPhone') || '', dept: (ctx.emp && ctx.emp.dept) || '' });
// v18: الأدوار — المالك/الإشراف (كل حاجة) · مدير القسم (طلبات قسمه) · الموظف (طلباته)
// v18.2: المدير = المالك أو «👔 مدير القسم» بس — صلاحية الإشراف لوحدها مش بتخلّي حد مدير
export const isBoss = ctx => !!(ctx.isOwner || mgrDept(ctx));
export const mgrDept = ctx => (ctx.emp && ctx.emp.active !== false && ctx.emp.mgr) || '';
export const mgrOf = (ctx, t) => !!ctx.isOwner || (!!mgrDept(ctx) && [mgrDept(ctx), 'الكل', ''].includes(t.toDept || ''));
const isEmpRole = ctx => !isBoss(ctx);

// خانة اختيار موظف بالبحث (الاسم/القسم/الرقم)
export function picker(host, { list, value, ph = 'اكتب اسم الموظف أو قسمه أو رقمه', onPick }) {
  host.classList.add('pp'); host.innerHTML = `<input class="in" placeholder="${esc(ph)}" autocomplete="off"><div class="pp-l" hidden></div>`;
  const inp = host.querySelector('input'), L = host.querySelector('.pp-l'); let cur = value || null;
  const lab = p => p ? `${p.name}${p.phone ? ' — ' + p.phone : ''}` : '';
  inp.value = lab(cur);
  const show = () => { const q = norm(inp.value === lab(cur) ? '' : inp.value); const R = list.filter(p => !q || q.split(' ').every(w => norm(`${p.name} ${p.dept || ''} ${p.phone || ''}`).includes(w))).slice(0, 30);
    L.innerHTML = R.length ? R.map(p => `<button type="button" data-id="${esc(p.id)}"><b>${esc(p.name)}</b>${p.tag || p.dept ? `<span style="color:var(--mut);font-size:12px">${esc(p.tag || DNAME(p.dept))}</span>` : ''}<small>${esc(p.phone || 'من غير رقم')}</small></button>`).join('') : '<p class="hint" style="padding:10px">مفيش موظف بالاسم ده</p>'; L.hidden = false; };
  inp.onfocus = () => { inp.select(); show(); }; inp.oninput = show;
  inp.onblur = () => setTimeout(() => { L.hidden = true; if (cur) inp.value = lab(cur); }, 180);
  L.onmousedown = e => e.preventDefault();
  L.onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; cur = list.find(p => p.id === b.dataset.id); inp.value = lab(cur); L.hidden = true; inp.blur(); onPick && onPick(cur); };
  return { get: () => cur, set: p => { cur = p; inp.value = lab(p); } };
}
// المرسل: الافتراضي رقمي أنا، وبيفتكر آخر اختيار
export async function senderPicker(host, ctx, onPick) {
  const P = await loadPeople(ctx.F, ctx.db); const mine = meP(ctx); const list = P.some(p => p.id === mine.id) ? P.map(p => p.id === mine.id && !p.phone ? { ...p, phone: mine.phone } : p) : [mine, ...P];
  let last = null; try { last = JSON.parse(ls('sh.sender') || 'null'); } catch (e) { }
  const def = (last && list.find(p => p.id === last.id)) || list.find(p => p.id === mine.id) || mine;
  const wrap = document.createElement('div'); host.appendChild(wrap); const extra = document.createElement('input'); extra.className = 'in'; extra.dir = 'ltr'; extra.inputMode = 'tel'; extra.placeholder = 'رقم المرسل (مش متسجّل في حسابه)'; extra.style.marginTop = '6px'; host.appendChild(extra);
  const chk = p => { extra.hidden = !!(p && p.phone && !p._typed); if (p && p._typed) extra.value = p.phone; };
  extra.oninput = () => { const p = pk.get(); if (!p) return; p.phone = toEn(extra.value).replace(/[^\d+]/g, ''); p._typed = 1; if (p.id === mine.id) ls('sh.myPhone', p.phone); onPick && onPick(p); };
  const pk = picker(wrap, { list, value: def, ph: 'المهندس اللي هيتواصل معاه العميل', onPick: p => { ls('sh.sender', JSON.stringify({ id: p.id })); chk(p); onPick && onPick(p); } });
  chk(def); return pk;
}

// رسالة صغيرة تحت (من غير ما نعتمد على toast بتاع كل صفحة)
const toastLite = m => { let t = document.getElementById('ntToast'); if (!t) { t = document.createElement('div'); t.id = 'ntToast'; t.style.cssText = 'position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:#16171A;color:#fff;padding:10px 18px;border-radius:12px;font-weight:700;z-index:99999;font-family:inherit;transition:opacity .3s;direction:rtl;pointer-events:none'; document.body.appendChild(t); } t.textContent = m; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = '0', 2200); };
/* ---------- الإشعارات ---------- */
// to: 'd:<القسم>' أو 'u:<uid>'
const NT_IC = { new: '📥', ok: '✅', rem: '⏰', note: '📝', seen: '👁', rep: '📋', msg: '💬' };
const ntKind = x => x.kind === 'note' ? 'note' : x.kind === 'remind' ? 'rem' : x.kind === 'chat' || x.kind === 'ticket' ? 'msg' : x.kind === 'rep' || /تقرير/.test(x.title || '') ? 'rep' : /✅|أكّد|اتأكد/.test(x.title || '') ? 'ok' : /👁/.test(x.title || '') ? 'seen' : 'new';
const ntLead = s => { s = String(s || ''); const m = s.match(/^\s*(\p{Extended_Pictographic}\uFE0F?)\s*/u); return m ? [m[1], s.slice(m[0].length)] : ['', s]; };
const ntWhen = t => { const d = (Date.now() - t) / 6e4, hm = new Date(t).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }); return d < 1 ? 'دلوقتي' : d < 60 ? `من ${Math.round(d)} دقيقة · ${hm}` : d < 1440 && new Date(t).toDateString() === new Date().toDateString() ? `النهارده ${hm}` : new Date(t).toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + hm; };
// v19.12: «📜 سجل النشاط» — كل إجراء بيتسجّل (مين · إيه · على أنهي عميل · إمتى) والمالك بس بيقراه
let ACTOR = null, LASTLOG = ''; export const setActor = (uid, name) => { if (uid) ACTOR = { uid, name: name || '' }; };
const actOf = (k, t) => /حذف|اتحذف|مسح|اتمسح|🗑/.test(t) ? 'del' : k === 'client' || /عميل جديد|ضاف عميل|أضاف/.test(t) ? 'add' : /تعديل|عدّل|اتعدّل/.test(t) ? 'edit' : k === 'rep' || /تقرير/.test(t) ? 'rep' : /ربط|اتربط|فك/.test(t) ? 'link' : 'task';
export async function alog(F, db, a) { try { const by = ACTOR || {}; if (!by.uid || (F.viewAs && F.viewAs())) return; const key = a.txt + '|' + (a.sub || ''); if (key === LASTLOG) return; LASTLOG = key; setTimeout(() => { if (LASTLOG === key) LASTLOG = ''; }, 4000);
  await F.addDoc(F.collection(db, 'actlog'), { by: by.uid, byName: String(by.name || '').slice(0, 80), act: a.act || 'task', txt: String(a.txt || '').slice(0, 200), sub: String(a.sub || '').slice(0, 200), url: String(a.url || '').slice(0, 200), at: F.serverTimestamp() }); } catch (e) { } }
export async function notify(F, db, n) { if (n.kind !== 'remind' && n.kind !== 'note' && n.kind !== 'rseen') alog(F, db, { act: actOf(n.kind, n.title || ''), txt: n.title, sub: n.body, url: n.url }); try { await F.addDoc(F.collection(db, 'notifs'), { to: n.to, kind: n.kind || '', title: String(n.title || '').slice(0, 120), body: String(n.body || '').slice(0, 300), url: n.url || '', by: n.by || '', at: F.serverTimestamp() }); } catch (e) { console.warn('notify', e); } }
export const notifyNewClient = (F, db, c, by) => notify(F, db, { to: 'd:' + STRUCT, kind: 'client', title: `🆕 عميل جديد ${c.code || ''}`, body: [c.name, c.type, c.district].filter(Boolean).join(' · '), url: `supervision.html#c/${c.no}`, by });

// جرس الإشعارات (الإشراف والبوابة)
export function mountBell(slot, ctx) {
  const { F, db, me, emp, isOwner } = ctx; if (!slot || !me) return; setActor(me.uid, ctx.byName || (isOwner ? 'المالك' : (emp && emp.name) || ''));
  phoneGate(ctx);
  const dept = (emp && emp.dept) || ''; const struct = isOwner || dept === STRUCT;
  slot.innerHTML = `<button class="bell" type="button" title="الإشعارات">🔔<i hidden></i></button>`; const btn = slot.querySelector('.bell'), badge = btn.querySelector('i');
  let items = [], first = true; const known = new Set();
  // v17.3: الإشعار بيفضل منوّر (مقري/مش مقري) لحد ما تعمل «تجاهل» — زي الشات
  const day = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), pid = x => x.kind === 'remind' ? x.id + '@' + day() : x.id;
  const store = k => ({ get: () => { try { return JSON.parse(ls(k + me.uid) || '{}'); } catch (e) { return {}; } }, add: ids => { const P = store(k).get(), now = Date.now(); ids.forEach(i => P[i] = now); Object.keys(P).forEach(x => { if (now - P[x] > 30 * 864e5) delete P[x]; }); ls(k + me.uid, JSON.stringify(P)); } });
  const DIS = store('sh.ntDis.'), POP = store('sh.ntPop.'), SNZ = store('sh.ntSnz.'), snzAt = x => +(SNZ.get()[pid(x)] || 0), snoozed = () => false;
  const snooze = (xs, until) => { const P = SNZ.get(); xs.forEach(x => P[pid(x)] = until); ls('sh.ntSnz.' + me.uid, JSON.stringify(P)); };
  const unread = () => { const D = DIS.get(), P = POP.get(); return items.filter(x => !x.own && !D[pid(x)] && !P[pid(x)]); };
  // v18.2: فتحت الجرس وقفلته ⇒ الرقم الأحمر يختفي (الإشعارات تفضل جوه لحد «👁 تم المشاهدة» أو «🗑 مسح الكل»)
  const HIDK = 'sh.ntHid.' + me.uid, hid = () => { try { return JSON.parse(ls(HIDK) || '{}'); } catch (e) { return {}; } }; // v19.21: مسح المتعلّم من الجرس
  const BSK = 'sh.ntBell.' + me.uid, CLK = 'sh.ntClr.' + me.uid, bellAt = () => +ls(BSK) || 0, clrAt = () => +ls(CLK) || 0;
  const badgeN = () => { const b = bellAt(); return unread().filter(x => x.t > b && snzAt(x) <= Date.now()).length; }; // v18: اللي اتفتح يتحسب مقروء
  // v18: التذكير — التنبيه يرجع في نص الشاشة كل X دقيقة (0 = إيقاف)
  const REMK = 'sh.ntRem.' + me.uid, remMin = () => { const v = ls(REMK); return v == null ? 5 : +v; };
  const REM_BAR = () => `<div class="nt-rem"><span>⏰ فكّرني كل:</span>${[[5, '5د'], [10, '10د'], [15, '15د'], [30, '30د'], [60, 'ساعة'], [0, 'إيقاف']].map(([m, l]) => `<button type="button" class="${remMin() === m ? 'on' : ''}" data-rem="${m}">${l}</button>`).join('')}</div>`;
  const paintBadge = () => { const n = badgeN(); badge.hidden = !n; badge.textContent = n > 9 ? '9+' : n; btn.classList.toggle('ring', !!n); };
  const load = async () => {
    const L = [];
    // كل قسم بيوصله إشعارات قسمه بس — والمالك بيشوف كله · واللي عمل الإجراء مايوصلوش
    try { const tos = ['u:' + me.uid]; if (dept) tos.push('d:' + dept); if (emp && emp.mgr) tos.push('m:' + emp.mgr); // v19: إشعارات مديري الأقسام
      const s = await LQ(F, 'nt:' + (isOwner ? 'own80' : [...new Set(tos)].join(',')), isOwner ? F.query(F.collection(db, 'notifs'), F.orderBy('at', 'desc'), F.limit(80)) : F.query(F.collection(db, 'notifs'), F.where('to', 'in', [...new Set(tos)])));
      s.docs.forEach(d => { const x = d.data(); L.push({ id: d.id, ...x, own: !!(x.by && x.by === me.uid), t: ms(x.at) || Date.now() }); }); } catch (e) { console.warn('notifs', e); }
    // 📅 طلبات إشراف جديدة من العملاء ← قسم الإشراف (والمالك)
    if (isOwner || dept === SUP) { try { const s = await LQ(F, 'bk:new', F.query(F.collection(db, 'bookings'), F.where('status', '==', 'new')));
      s.docs.forEach(d => { const b = d.data(); if (b.src === 'staff') return; L.push({ id: 'b' + d.id, kind: 'booking', title: `📅 طلب إشراف جديد — ${b.code || 'عميل جديد'} ${b.name || ''}`, body: `${b.stage || ''} · ${b.date || ''} ${slotL(b.slot)}${b.src === 'new' ? ' · 👤 عميل جديد' : ''}`, url: 'supervision.html#bookings', t: ms(b.at) || Date.now() }); }); } catch (e) { } }
    // v17.8: الدعم والمحادثات (للي معاه صلاحية الدعم) — طلبات خدمة جديدة ورسايل العملاء
    if (ctx.support) { try { const s = await LQ(F, 'tk:new30', F.query(F.collection(db, 'tickets'), F.where('status', '==', 'new'), F.limit(30)));
        s.docs.forEach(d => { const t = d.data(); if (t.seen) return; L.push({ id: 'k' + d.id, kind: 'ticket', title: `📩 طلب خدمة جديد${t.dept ? ' — ' + t.dept : ''}`, body: [t.name, t.phone].filter(Boolean).join(' · '), url: 'portal.html#support', t: ms(t.at) || Date.now() }); }); } catch (e) { }
      try { const s = await LQ(F, 'ch:40', F.query(F.collection(db, 'chats'), F.orderBy('upd', 'desc'), F.limit(40)));
        s.docs.forEach(d => { const c = d.data(); if (!(c.unread > 0)) return; const m = (c.msgs || []).filter(x => x.from === 'c').slice(-1)[0] || {}; const at = +m.at || ms(c.upd) || Date.now();
          L.push({ id: 'h' + d.id + '@' + at, kind: 'chat', title: c.late ? `⏰ ${c.name || 'عميل'} بيسأل عن تأخير${c.engName ? ' — مع ' + c.engName : ''}` : `💬 رسالة من ${c.name || 'عميل'}`, body: (c.task && c.task.stage ? `${c.task.stage}${c.task.reqNo ? ' · طلب ' + c.task.reqNo : ''} · ` : '') + (m.text || (m.file ? '📎 مرفق' : '')), url: 'portal.html#chats/' + d.id, t: at }); }); } catch (e) { } }
    // v19.44: محادثات العملاء اللي اتحوّلتلي («معاملتي متأخرة») — إشعار بصوت
    if (!ctx.support && !isOwner) { try { const s = await LQ(F, 'ch:eng:' + me.uid, F.query(F.collection(db, 'chats'), F.where('eng', '==', me.uid), F.limit(40)));
        s.docs.forEach(d => { const c = d.data(); if (!(c.unread > 0)) return; const m = (c.msgs || []).filter(x => x.from === 'c').slice(-1)[0] || {}; const at = +m.at || ms(c.upd) || Date.now();
          L.push({ id: 'h' + d.id + '@' + at, kind: 'chat', title: c.late ? `⏰ ${c.name || 'عميل'} بيسأل عن تأخير` : `💬 رسالة من ${c.name || 'عميل'}`, body: `${c.cno != null ? 'ملف ' + c.cno + ' · ' : ''}${c.task && c.task.stage ? c.task.stage + (c.task.reqNo ? ' · طلب ' + c.task.reqNo : '') + ' · ' : ''}${m.text || (m.file ? '📎 مرفق' : '')}`, url: 'portal.html#chats/' + d.id, t: at }); }); } catch (e) { } }
    // ⏰ تذكير: طلب ماتحدّثش من ٣ أيام أو جه ميعاد المتابعة
    try { const q = struct ? F.query(F.collection(db, 'tasks'), F.limit(300)) : F.query(F.collection(db, 'tasks'), F.where('to', '==', me.uid), F.limit(100));
      const s = await LQ(F, struct ? 'tasks:300' : 'tasks:to100:' + me.uid, q); const now = Date.now(), td = today();
      s.docs.forEach(d => { const t = { id: d.id, ...d.data() }; if (!OPEN(t.status) || t.archived) return; if (!struct && t.to !== me.uid) return; const last = ms(t.upd) || ms(t.at); const due = t.next && t.next <= td, old = now - last > REMIND_DAYS * 864e5;
        if (due || old) L.push({ id: 'r' + t.id, kind: 'remind', title: `⏰ ${due ? 'ميعاد متابعة' : `ماتحدّثش من ${Math.floor((now - last) / 864e5)} يوم`} — ${t.stage || ''}`, body: `${t.code || ''} ${t.clientName || ''} · طلب ${t.reqNo || ''} · مع ${t.toName || ''}`, url: `supervision.html#t/${t.id}`, t: due ? Date.parse(t.next) || last : last + REMIND_DAYS * 864e5 }); }); } catch (e) { }
    // v19.37: قسم الفحص يشوف تنبيهات الفحص بس · والإشراف مايشوفش تنبيهات الفحص
    const pg = location.pathname, isInsp = x => /inspect\.html/.test(x.url || '');
    const scoped = /inspect\.html$/.test(pg) ? L.filter(isInsp) : /supervision\.html$/.test(pg) ? L.filter(x => !isInsp(x)) : L;
    const seen = new Set(), clr = clrAt(), H = hid(); items = scoped.filter(x => Date.now() - x.t < 21 * 864e5 && x.t > clr && !H[x.id]).sort((a, b) => b.t - a.t).filter(x => { const k = (x.title || '') + '|' + (x.body || ''); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 60);
    const D = DIS.get(), fresh = items.filter(x => !x.own && !known.has(x.id) && !D[pid(x)]); items.forEach(x => known.add(x.id));
    if (!first && fresh.length && !snoozed()) { beep(); sysNotify(fresh, go); } first = false;
    paintBadge(); const box = document.querySelector('.nt-box'); if (box) paintBox(box); popCheck();
  };
  const go = x => { POP.add([pid(x)]); const full = abs(nUrl(x)), [pg, h] = full.split('#'); if (pg === location.href.split('#')[0] && h != null) location.hash = h; else location.href = full; };
  const hm = t => new Date(t).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
  // v19: الإشعار أوضح — أيقونة ولون حسب النوع · 3 سطور: إيه اللي حصل / العميل والمرحلة / إمتى
  const row = (x, D, pop) => { const opened = !!POP.get()[pid(x)], sn = !!D[pid(x)], on = !x.own && !sn && !opened, sz = snzAt(x) > Date.now(); const [em, ttl] = ntLead(x.title), k = ntKind(x); return `<div class="nt-it nt2 k-${k} ${on ? 'new' : ''} ${x.own ? 'own' : ''} ${opened || sn ? 'done' : ''}" data-id="${esc(x.id)}"><span class="nt-ic">${em || NT_IC[k]}</span><div class="nt-tx"><b>${x.own ? '<em class="nt-you">انت</em> ' : ''}${esc(ttl)}</b>${x.body ? `<span class="nt-l2">${esc(x.body)}</span>` : ''}<small>${ntWhen(x.t)}${sz ? ` · ⏰ هيرجع ${hm(snzAt(x))}` : ''}${opened ? ' · <i class="nt-ok">✓ اتفتح</i>' : sn ? ' · <i class="nt-ok">✓ اتشاف</i>' : ''}</small></div><div class="nt-ac"><button class="btn ${on ? 'btn-red' : 'btn-ghost'} sm" data-a="open">فتح</button>${on ? `<button class="btn btn-ghost sm" data-a="dis">👁 تم المشاهدة</button>${pop ? '<button class="btn btn-ghost sm" data-a="snz1" title="فكّرني بالإشعار ده بعدين">⏰</button>' : ''}` : ''}</div></div>`; };
  const SNZ_BAR = (one) => `<div class="nt-snz2"${one ? ' data-one="' + esc(one) + '"' : ''}><span>⏰ فكّرني بعد:</span><button class="btn btn-ghost sm" data-m="5">5 د</button><button class="btn btn-ghost sm" data-m="15">15 د</button><button class="btn btn-ghost sm" data-m="30">30 د</button><button class="btn btn-ghost sm" data-m="60">ساعة</button><button class="btn btn-ghost sm" data-m="T">لبكره 9 الصبح</button><span class="nt-cm"><input type="number" min="1" max="1440" placeholder="…" aria-label="دقايق"><button class="btn btn-ghost sm" data-m="C">دقيقة ✓</button></span></div>`;
  const untilOf = (m, box) => { if (m === 'T') { const d = new Date(Date.now() + 3 * 36e5); d.setUTCDate(d.getUTCDate() + 1); d.setUTCHours(6, 0, 0, 0); return d.getTime(); } if (m === 'C') { const v = +(box.querySelector('.nt-cm input') || {}).value; return v > 0 ? Date.now() + Math.min(1440, v) * 6e4 : 0; } return Date.now() + +m * 6e4; };
  function paintBox(box) { const D = DIS.get(), U = unread(); box.innerHTML = `<div class="nt-hd"><h4>🔔 الإشعارات${U.length ? ` <small>(${U.length} جديد)</small>` : ''}</h4><div class="nt-hb">${items.length ? '<button class="btn btn-ghost sm" data-a="sel">☑️ تحديد</button><button class="btn btn-ghost sm" data-a="clr">🗑 مسح الكل</button>' : ''}<button class="btn btn-ghost sm nt-cx" data-a="close" title="قفل" aria-label="قفل">✕</button></div></div>${PERM_BAR()}${items.length ? items.map(x => row(x, D)).join('') : '<p class="empty">مفيش إشعارات</p>'}${REM_BAR()}`; }
  const setRem = m => { ls(REMK, String(m)); document.querySelectorAll('.nt-rem [data-rem]').forEach(x => x.classList.toggle('on', +x.dataset.rem === m)); toastLite(m ? `⏰ هفكّرك كل ${m >= 60 ? 'ساعة' : m + ' دقايق'}` : '⏰ التذكير اتوقف'); };
  const act = (e, box, onDone) => { const r = e.target.closest('[data-rem]'); if (r) { setRem(+r.dataset.rem); return true; }
    if (e.target.closest('[data-a="nperm"]')) { askPerm().then(() => { if (box && document.body.contains(box)) paintBox(box); }); return true; } const b = e.target.closest('[data-a]'); if (!b) return false; const a = b.dataset.a, it = b.closest('[data-id]'), x = it && items.find(y => y.id === it.dataset.id);
    if (a === 'open' && x) { onDone && onDone(); go(x); } else if (a === 'dis' && x) DIS.add([pid(x)]); else if (a === 'disall') DIS.add(unread().map(pid));
    else if (a === 'close') { if (box) box.remove(); ls(BSK, String(Date.now())); }
    else if (a === 'sel' && box) { const api = SMOD.attach({ list: box, attr: 'data-id', btnHost: false, noun: 'إشعار متعلّم', actions: [{ l: '🗑 مسح المتعلّم', cls: 'd', run: async ids => { const H = hid(); ids.forEach(i => H[i] = Date.now()); Object.keys(H).forEach(k => { if (Date.now() - H[k] > 30 * 864e5) delete H[k]; }); ls(HIDK, JSON.stringify(H)); items = items.filter(y => !ids.includes(y.id)); paintBadge(); if (document.body.contains(box)) paintBox(box); try { paintDock(); } catch (x) { } return true; } }] }); api.on ? api.stop() : api.start(); return true; }
    else if (a === 'clr') { if (!confirm('تمسح كل الإشعارات اللي في الجرس؟')) return true; ls(CLK, String(Date.now())); ls(BSK, String(Date.now())); items = []; }
    paintBadge(); if (box && document.body.contains(box)) paintBox(box); try { paintDock(); } catch (x) { } return true; };
  btn.onclick = () => { ls(BSK, String(Date.now())); paintBadge(); try { paintDock(); } catch (x) { } const old = document.querySelector('.nt-box'); if (old) { old.remove(); return; } const box = document.createElement('div'); box.className = 'nt-box'; paintBox(box); document.body.appendChild(box);
    const off = e => { if (!box.contains(e.target) && !btn.contains(e.target) && !(e.target.closest && e.target.closest('.sm-bar, .xl-ov'))) { box.remove(); ls(BSK, String(Date.now())); paintBadge(); removeEventListener('pointerdown', off, true); } }; setTimeout(() => addEventListener('pointerdown', off, true), 0);
    box.onclick = e => act(e, box, () => box.remove()); };
  // v17.8: التنبيه بيظهر في نص الصفحة مرة واحدة — ✕ أو «فتح» ⇒ بيصغر لزرار تحت (زي الشات) بينوّر لحد ما تفتحهم
  const MINK = 'sh.ntMin.' + me.uid, isMin = () => { try { const m = remMin(), t = +localStorage.getItem(MINK) || 0; if (!t) return false; return !m || Date.now() - t < m * 6e4; } catch (e) { return false; } };
  const setMin = () => { try { localStorage.setItem(MINK, String(Date.now())); } catch (e) { } };
  const pending = () => { const D = DIS.get(), P = POP.get(), now = Date.now(), b = bellAt(); return items.filter(x => !x.own && !D[pid(x)] && !P[pid(x)] && snzAt(x) <= now && x.t > b); };
  if (!document.getElementById('ntDockCss')) { const st = document.createElement('style'); st.id = 'ntDockCss'; st.textContent = `
.nt-pop-h{align-items:center;gap:10px}.nt-pop-h .nt-x{margin-inline-start:auto;width:38px;height:38px;border-radius:12px;border:1px solid #e4e0d8;background:#f4f2ee;font:inherit;font-size:17px;font-weight:800;cursor:pointer;color:#333;display:grid;place-items:center}
.nt-dock{position:fixed;bottom:18px;left:18px;z-index:8990;display:flex;flex-direction:column;align-items:flex-start;gap:10px;direction:rtl;font-family:inherit;max-width:calc(100vw - 36px)}
.nt-pill{display:flex;align-items:center;gap:9px;border:0;cursor:pointer;background:#E1262B;color:#fff;border-radius:99px;padding:11px 16px 11px 12px;font:inherit;font-weight:800;font-size:15px;animation:ntGlow 1.8s ease-in-out infinite}
.nt-pill i{background:#fff;color:#E1262B;border-radius:99px;min-width:25px;height:25px;display:grid;place-items:center;font-style:normal;font-size:13.5px;padding:0 6px}
@keyframes ntGlow{0%,100%{box-shadow:0 0 0 4px rgba(225,38,43,.16),0 10px 26px rgba(225,38,43,.3)}50%{box-shadow:0 0 0 9px rgba(225,38,43,.24),0 12px 30px rgba(225,38,43,.42)}}
.nt-panel{width:min(400px,calc(100vw - 36px));max-height:min(62vh,560px);background:#fff;color:#16171A;border-radius:20px;box-shadow:0 22px 60px rgba(0,0,0,.28);padding:12px;display:flex;flex-direction:column;gap:8px;text-align:start}
.nt-panel .nt-ph{display:flex;align-items:center;gap:8px;font-weight:800;color:#E1262B}.nt-panel .nt-ph small{background:#fee2e2;color:#b91c1c;border-radius:99px;padding:1px 8px;font-size:12.5px}
.nt-panel .nt-ph button{margin-inline-start:auto;width:34px;height:34px;border-radius:10px;border:1px solid #e4e0d8;background:#f4f2ee;font:inherit;font-weight:800;cursor:pointer}
.nt-panel .nt-pl{overflow:auto;display:grid;gap:6px;max-height:none}.nt-panel .nt-it{flex-direction:row}.nt-panel .nt-it.done{opacity:1;background:#fafafa;border-color:#eee}
.nt-panel .nt-pf{display:flex;gap:8px}.nt-panel .nt-pf>*{flex:1;text-align:center;justify-content:center}
@media (max-width:560px){.nt-panel .nt-it{flex-direction:column;align-items:stretch}}
html[data-theme=dark] .nt-panel{background:#1d1e22;color:#eee}`; document.head.appendChild(st); }
  let dock = null, panelOpen = false;
  function paintDock() {
    const L = pending(); if (!L.length && !panelOpen) { if (dock) { dock.remove(); dock = null; } return; }
    if (!dock) { dock = document.createElement('div'); dock.className = 'nt-dock'; document.body.appendChild(dock);
      dock.onclick = e => { const m = e.target.closest('[data-d]'); if (m) { const a = m.dataset.d; if (a === 'pill') panelOpen = !panelOpen; else if (a === 'min') panelOpen = false; else if (a === 'disall') { DIS.add(pending().map(pid)); panelOpen = false; } paintDock(); paintBadge(); return; }
        const b = e.target.closest('[data-a]'); if (!b) return; const it = b.closest('[data-id]'), x = it && items.find(y => y.id === it.dataset.id); if (!x) return;
        if (b.dataset.a === 'open') { panelOpen = false; paintDock(); go(x); } else if (b.dataset.a === 'dis') { DIS.add([pid(x)]); paintDock(); paintBadge(); } }; }
    const D = DIS.get(), P = POP.get(), shown = items.filter(x => !x.own && !D[pid(x)]).slice(0, 25);
    dock.innerHTML = `${panelOpen ? `<div class="nt-panel"><div class="nt-ph">🔔 تنبيهات <small>${L.length}</small><button type="button" data-d="min" title="صغّرها">–</button></div><div class="nt-pl">${shown.length ? shown.map(x => { const opened = !!P[pid(x)]; return `<div class="nt-it ${opened ? 'done' : 'new'}" data-id="${esc(x.id)}"><div class="nt-tx"><b>${esc(x.title)}</b><span>${esc(x.body || '')}</span><small>${new Date(x.t).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })}${opened ? ' · ✓ اتفتح' : ''}</small></div><div class="nt-ac"><button class="btn btn-red sm" data-a="open">فتح</button>${opened ? '' : '<button class="btn btn-ghost sm" data-a="dis">👁 تم المشاهدة</button>'}</div></div>`; }).join('') : '<p class="empty">مفيش تنبيهات</p>'}</div><div class="nt-pf"><a class="btn btn-ghost sm" href="${esc(abs('supervision.html#follow'))}">📋 متابعة الطلبات</a>${L.length ? '<button class="btn btn-ghost sm" data-d="disall">👁 شُفتهم كلهم</button>' : ''}</div></div>` : ''}${L.length ? `<button class="nt-pill" type="button" data-d="pill">🔔 تنبيهات <i>${L.length > 99 ? '99+' : L.length}</i></button>` : ''}`;
  }
  addEventListener('hashchange', () => { if (panelOpen) { panelOpen = false; paintDock(); } });
  function popCheck() {
    if (isMin()) { if (!document.querySelector('.nt-pop')) paintDock(); return; }
    if (document.querySelector('.nt-pop') || document.hidden) return; const D = DIS.get(), P = POP.get(), now = Date.now();
    const bA = bellAt(), due = items.filter(x => !x.own && !D[pid(x)] && !P[pid(x)] && now - x.t >= 120e3 && snzAt(x) <= now && x.t > bA); if (!due.length) return;
    const box = document.createElement('div'); box.className = 'nt-pop';
    const live = () => { const D2 = DIS.get(), P2 = POP.get(), n2 = Date.now(); return due.filter(x => !D2[pid(x)] && !P2[pid(x)] && snzAt(x) <= n2); };
    const minimize = () => { setMin(); box.remove(); paintBadge(); paintDock(); };
    const paint = (one) => { const L2 = live(); if (!L2.length) { box.remove(); paintBadge(); paintDock(); return; } const D2 = DIS.get();
      box.innerHTML = `<div class="nt-pop-c" role="alertdialog" aria-live="assertive"><div class="nt-pop-h">🔔 تنبيهات <small>${L2.length}</small><button type="button" class="nt-x" data-a="min" title="صغّرها تحت" aria-label="صغّرها">✕</button></div><div class="nt-pl">${L2.map(x => row(x, D2, true) + (one === x.id ? SNZ_BAR(x.id) : '')).join('')}</div>
        ${one ? '' : PERM_BAR() + REM_BAR()}<div class="nt-pop-a"><a class="btn btn-ghost" href="${esc(abs('supervision.html#follow'))}" data-a="tasks">📋 متابعة الطلبات</a><button class="btn btn-ghost" data-a="disall2">👁 شُفتهم كلهم</button></div></div>`; };
    paint(); document.body.appendChild(box); beep();
    box.onclick = e => { if (e.target === box) { minimize(); return; } const rm = e.target.closest('[data-rem]'); if (rm) { setRem(+rm.dataset.rem); return; } const m = e.target.closest('[data-m]'); if (m) { const bar = m.closest('.nt-snz2'), t = untilOf(m.dataset.m, bar); if (!t) { const i = bar.querySelector('input'); if (i) i.focus(); return; }
        const one = bar.dataset.one, L2 = live(); snooze(one ? L2.filter(x => x.id === one) : L2, t); paint(); paintBadge(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, it = b.closest('[data-id]');
      if (a === 'min') return minimize();
      if (a === 'nperm') { askPerm().then(() => paint()); return; }
      if (a === 'tasks') { setMin(); box.remove(); return; }
      if (a === 'disall2') { DIS.add(live().map(pid)); box.remove(); paintBadge(); paintDock(); return; }
      if (a === 'snz1' && it) return paint(it.dataset.id);
      if (a === 'open') { setMin(); act(e, null, () => box.remove()); paintDock(); return; }
      act(e); paint(); };
  }
  let hc = 0; load(); const iv = setInterval(() => { if (!document.body.contains(btn)) return clearInterval(iv); if (!document.hidden || ++hc % 2 === 0) load(); }, 15e3); // v19: كل 15 ثانية · v19.40: وفي الخلفية كل 30 ثانية
  const pc = setInterval(() => { if (!document.body.contains(btn)) return clearInterval(pc); popCheck(); }, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.contains(btn)) load(); });
}
// صوت التنبيه (نغمتين خفاف)
// v19.40: إشعار من الجهاز نفسه (ويندوز / ماك / أندرويد) بصوت — شغال والصفحة مصغّرة أو في تبويب تاني
const NOK = () => 'Notification' in window;
export const PERM_BAR = () => { if (!NOK()) return ''; const p = Notification.permission; if (p === 'granted') return '';
  return p === 'denied' ? '<p class="nt-perm off">🔕 إشعارات الجهاز مقفولة — افتحها من قفل 🔒 جنب عنوان الموقع ← الإشعارات ← سماح</p>' : '<button type="button" class="nt-perm" data-a="nperm">🔔 فعّل إشعارات الجهاز (بصوت) — توصلك والصفحة مصغّرة</button>'; };
export async function askPerm() { if (!NOK()) return 'unsupported'; let r = Notification.permission; if (r === 'default') { try { r = await Notification.requestPermission(); } catch (e) { } }
  if (r === 'granted') { try { await showSys('🔔 الإشعارات اشتغلت', 'هيوصلك إشعار بصوت مع أي تنبيه جديد', location.href, 'sh-test'); } catch (e) { } } return r; }
async function showSys(title, body, url, tag) { const o = { body, icon: abs('assets/img/icon-192.png'), badge: abs('assets/img/icon-192.png'), dir: 'rtl', lang: 'ar', tag, renotify: true, silent: false, requireInteraction: false, data: { url } };
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg && reg.showNotification) { await reg.showNotification(title, o); return; } } catch (e) { }
  const n = new Notification(title, o); n.onclick = () => { try { window.focus(); } catch (e) { } n.close(); const [pg, h] = url.split('#'); if (pg === location.href.split('#')[0] && h != null) location.hash = h; else location.href = url; }; }
function sysNotify(L, go) { if (!NOK() || Notification.permission !== 'granted') return; if (!document.hidden && document.hasFocus()) return;
  const x = L[0], more = L.length > 1 ? ` (+${L.length - 1} تنبيه تاني)` : ''; showSys(String(x.title || 'تنبيه جديد').slice(0, 90), String(x.body || '').slice(0, 160) + more, (nUrl(x) ? abs(nUrl(x)) : location.href), 'sh-' + String(x.id).slice(0, 40)).catch(() => { });
  try { if (navigator.setAppBadge) navigator.setAppBadge(L.length).catch(() => { }); } catch (e) { } }
export function beep() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A(); [[880, 0], [1175, .16]].forEach(([f, t0]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, c.currentTime + t0); g.gain.exponentialRampToValueAtTime(.2, c.currentTime + t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t0 + .35); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + .4); }); setTimeout(() => c.close(), 1000); } catch (e) { } }
try { const un = () => { try { const A = window.AudioContext || window.webkitAudioContext; if (A) { const c = new A(); c.resume().then(() => c.close()); } } catch (e) { } removeEventListener('pointerdown', un, true); }; addEventListener('pointerdown', un, true); } catch (e) { }

/* ---------- v17.4: رقم الجوال إجباري لكل موظف ---------- */
let gateOn = false;
export function phoneGate(ctx) {
  const { F, db, me, emp, isOwner } = ctx; if (gateOn || isOwner || !emp || !me || /^05\d{8}$/.test(toEn(emp.phone || '').replace(/\D/g, ''))) return; if (document.querySelector('.ph-gate')) return; gateOn = true;
  const box = document.createElement('div'); box.className = 'nt-pop ph-gate';
  box.innerHTML = `<div class="nt-pop-c" role="dialog" aria-modal="true"><div class="nt-pop-h">📱 رقم الجوال</div><b>سجّل رقم جوالك علشان زمايلك يقدروا يتواصلوا معاك والعملاء يوصلوا للمهندس.</b>
    <div class="fld"><label>رقم الجوال</label><input class="in" id="pgA" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" maxlength="14" value="${esc(toEn(emp.phone || '').replace(/\D/g, ''))}"></div>
    <div class="fld"><label>اكتبه تاني للتأكيد</label><input class="in" id="pgB" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" maxlength="14"></div><p class="err" id="pgE"></p>
    <div class="nt-pop-a"><button class="btn btn-red" id="pgGo" style="flex:1">💾 حفظ</button></div></div>`;
  document.body.appendChild(box); const $g = q => box.querySelector(q); setTimeout(() => $g('#pgA').focus(), 80);
  $g('#pgGo').onclick = async () => { const a = toEn($g('#pgA').value).replace(/\D/g, '').replace(/^966/, '0'), b = toEn($g('#pgB').value).replace(/\D/g, '').replace(/^966/, '0');
    if (!/^05\d{8}$/.test(a)) return $g('#pgE').textContent = 'الرقم لازم يكون 10 أرقام ويبدأ بـ 05'; if (a !== b) return $g('#pgE').textContent = 'الرقمين مش زي بعض';
    $g('#pgGo').disabled = true; try { await F.updateDoc(F.doc(db, 'employees', me.uid), { phone: a }); emp.phone = a; try { await F.updateDoc(F.doc(db, 'people', me.uid), { phone: a }); } catch (e) { } PEOPLE = null; box.remove(); gateOn = false; } catch (e) { $g('#pgE').textContent = F.authMsg ? F.authMsg(e) : String(e); $g('#pgGo').disabled = false; } };
  box.querySelectorAll('input').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') $g('#pgGo').click(); });
}

/* ---------- v17.3: إشعار لكل إجراء في القسم (للقسم كله ماعدا اللي عمله) ---------- */
export const actNote = (ctx, deptName, title, body, url) => notify(ctx.F, ctx.db, { to: 'd:' + deptName, kind: 'act', title, body, url: url || '', by: ctx.me && ctx.me.uid });

/* ---------- v17.3: أي حذف = المالك بس + باسورد حسابه ---------- */
export function ownerGuard(ctx, what) {
  const { F, toast } = ctx; if (!ctx.isOwner) { toast('الحذف للمالك بس 🔒', 1); return Promise.resolve(false); }
  const u = F.auth && F.auth.currentUser; if (!u) return Promise.resolve(false);
  const pwd = (u.providerData || []).some(p => p.providerId === 'password'), goog = (u.providerData || []).some(p => p.providerId === 'google.com');
  return new Promise(res => { const M = modal(`<h3>🔒 تأكيد الحذف</h3><p class="hint">${esc(what)}</p>${pwd ? '<div class="fld"><label>باسورد حساب المالك</label><input class="in" type="password" id="ogP" autocomplete="current-password" dir="ltr"></div>' : ''}<p class="err" id="ogE"></p>
      <div class="xl-acts">${pwd ? '<button class="btn btn-red" id="ogGo">🗑 حذف</button>' : ''}${goog ? '<button class="btn btn-ghost" id="ogG">تأكيد بحساب Google</button>' : ''}<button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    let done = false; const fin = v => { if (done) return; done = true; M.close(); res(v); }; M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) fin(false); });
    const ok = () => fin(true), bad = e => { M.$('#ogE').textContent = /wrong-password|invalid-credential|invalid-login/.test(String(e && e.code)) ? 'الباسورد غلط' : (F.authMsg ? F.authMsg(e) : String(e)); };
    const go = M.$('#ogGo'); if (go) { const P = M.$('#ogP'); setTimeout(() => P.focus(), 50); P.onkeydown = e => { if (e.key === 'Enter') go.click(); };
      go.onclick = async () => { if (!P.value) return P.focus(); go.disabled = true; try { await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, P.value)); ok(); } catch (e) { bad(e); go.disabled = false; } }; }
    const g = M.$('#ogG'); if (g) g.onclick = async () => { try { await F.reauthenticateWithPopup(u, new F.GoogleAuthProvider()); ok(); } catch (e) { bad(e); } };
  });
}

/* ---------- v17.4: كل رقم طلب ليه صفحة متابعة (حالة + سجل) — والتحويل بيتسجل جواها ---------- */
function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card bk-box">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) close(); }; return { ov, close, $: s => ov.querySelector(s), $$: s => [...ov.querySelectorAll(s)] }; }
export const reqId = (no, stage) => { let h = 5381; for (const ch of String(stage)) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return 'rq_' + no + '_' + h.toString(36); };
const DEPTS_NOTE = [SUP, STRUCT];
const noteDepts = (ctx, title, body, url) => DEPTS_NOTE.forEach(d => actNote(ctx, d, title, body, url));
const lastLog = t => (t.log || [])[(t.log || []).length - 1] || {};
// v19.1: الطلب اللي اترفع (رقم طلب) ومش محوّل لحد = للقسمين — بيظهر في «مهامي» عند الإنشائي والإشراف، وأول واحد يحدّثه ياخده (القديمة كانت toDept فاضي)
export const deptAll = t => !t.to && ((t.toDept || '') === 'الكل' || (!t.toDept && /رفع الطلب/.test(String(((t.log || [])[0] || {}).note || ''))));
// بيتنادى لما رقم طلب يتضاف/يتعدّل/يتحذف من صفحة العميل
export async function trackReq(ctx, c, stage, reqNo, date, mode, svc) {
  const { F, db, me } = ctx; const id = reqId(c.no, stage), ref = F.doc(db, 'tasks', id), code = ctx.code || '';
  try { const s = await F.getDoc(ref), ex = s.exists() ? s.data() : null; const ent = { at: Date.now(), by: me.uid, byName: ctx.byName, status: ex ? ex.status || 'new' : 'new' };
    if (mode === 'del') { if (ex) await F.updateDoc(ref, { archived: true, log: [...(ex.log || []), { ...ent, note: `اتحذف رقم الطلب ${ex.reqNo || ''}` }].slice(-80), upd: F.serverTimestamp() }); return id; }
    if (!ex) { await F.setDoc(ref, { clientNo: c.no, code, clientName: c.name || '', stage, reqNo: reqNo || '', date: date || '', to: '', toName: '', toPhone: '', toDept: mode === 'open' ? '' : 'الكل', from: me.uid, fromName: ctx.byName, fromPhone: (meP(ctx).phone) || '', note: '', status: 'new', next: '', archived: false, ...(svc ? { svcNo: svc } : {}), log: [{ ...ent, note: mode === 'open' ? `اتفتحت صفحة المتابعة لطلب رقم ${reqNo || ''}` : `${ctx.byName} رفع الطلب رقم ${reqNo || ''}${date ? ' بتاريخ ' + date : ''}` }], at: F.serverTimestamp(), upd: F.serverTimestamp() }); }
    else if (mode !== 'open') await F.updateDoc(ref, { reqNo: reqNo || '', date: date || ex.date || '', archived: false, ...(svc !== undefined ? { svcNo: svc || '' } : {}), ...(!ex.to && !ex.toDept ? { toDept: 'الكل' } : {}), log: [...(ex.log || []), { ...ent, note: `اتعدّل رقم الطلب ${ex.reqNo || ''} ← ${reqNo || ''}${date ? ' · ' + date : ''}` }].slice(-80), upd: F.serverTimestamp() });
    if (mode !== 'open' && mode !== 'quiet') noteDepts(ctx, `📝 ${ctx.byName} ${ex && !ex.archived ? 'عدّل' : 'رفع'} طلب «${stage}» رقم ${reqNo}`, `${code} ${c.name}${date ? ' · ' + date : ''}`, 'supervision.html#t/' + id);
  } catch (e) { console.warn('trackReq', e); }
  return id;
}
// الدوس على رقم الطلب ⇒ صفحة المتابعة (ولو رقم قديم: بتتعمل له صفحة)
export async function openReq(ctx, c, stage, reqNo, date, existing) { if (existing) { location.hash = '#t/' + existing.id; return; } const id = await trackReq(ctx, c, stage, reqNo, date, 'open'); location.hash = '#t/' + id; }

export async function forwardModal(c, stage, reqNo, ctx) {
  const { F, db, toast, me } = ctx; const code = ctx.code || '';
  const M = modal(`<h3>↪️ تحويل طلب لموظف</h3><p class="hint"><b>${esc(stage)}</b> · طلب رقم <b dir="ltr">${esc(reqNo || '—')}</b> · ${esc(code)} ${esc(c.name)}</p>
    <div class="fld"><label>📤 من (المرسل)</label><div id="fwFrom"></div></div>
    <div class="fld"><label>📥 حوّله لـ (المهندس المستلم)</label><div id="fwTo"></div></div>
    <div class="fld"><label>المطلوب (ملاحظة للمستلم — اختياري)</label><textarea class="in" id="fwN" rows="3" maxlength="500" placeholder="مثلاً: راجع ملاحظات البلدية وارفع التعديل"></textarea></div>
    <div class="bk-msg" id="fwMsg"></div>
    <div class="xl-acts"><button class="btn btn-ok" id="fwGo">↪️ تحويل وإرسال واتساب</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const P = await loadPeople(F, db); let to = null, from = null;
  const msg = (url = '…') => { const n = M.$('#fwN').value.trim(); return `السلام عليكم ${to ? eng(to.name) : ''}\n\nتم تحويل طلب لك:\nالمرحلة: *${stage}*${reqNo ? `\nرقم الطلب: *${reqNo}*` : ''}\nالعميل: *${code} ${c.name}*${n ? '\nالمطلوب: ' + n : ''}\n\nتابع وحدّث الحالة من هنا:\n${url}\n\nمحوّل من: ${from ? eng(from.name) : ''}${from && from.phone ? ' (' + from.phone + ')' : ''}`; };
  const pv = () => M.$('#fwMsg').textContent = msg();
  picker(M.$('#fwTo'), { list: [...(isBoss(ctx) ? [{ ...meP(ctx), tag: '👤 أنا' }] : []), ...P.filter(p => p.id !== me.uid)], onPick: p => { to = p; pv(); M.$('#fwGo').textContent = p && p.id === me.uid ? '📌 خده لنفسي' : '↪️ تحويل وإرسال واتساب'; } });
  const sp = await senderPicker(M.$('#fwFrom'), ctx, p => { from = p; pv(); }); from = sp.get(); M.$('#fwN').oninput = pv; pv();
  M.$('#fwGo').onclick = async () => {
    if (!to) return toast('اختار الموظف اللي هتحوّله الطلب', 1); from = sp.get() || meP(ctx); const b = M.$('#fwGo'); b.disabled = true;
    const self = to.id === me.uid, w = self ? null : window.open('', WA_WIN);
    try {
      const note = M.$('#fwN').value.trim(); const id = ctx.taskId || await trackReq(ctx, c, stage, reqNo, '', 'open'); const ref = F.doc(db, 'tasks', id); const s = await F.getDoc(ref), ex = s.exists() ? s.data() : {};
      await F.updateDoc(ref, { to: to.id, toName: to.name, toPhone: to.phone || '', toDept: to.dept || '', from: me.uid, fromName: from.name, fromPhone: from.phone || '', note, ackAt: 0, log: [...(ex.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: ex.status || 'work', note: self ? `📌 ${ctx.byName} أخد الطلب لنفسه${note ? ' — ' + note : ''}` : `اتحوّل لـ ${to.name}${note ? ' — ' + note : ''}` }].slice(-80), upd: F.serverTimestamp() });
      const url = new URL('supervision.html#t/' + id, location.href).href;
      if (self) { toast('الطلب بقى معاك ✓ — في «📋 مهامي»'); M.close(); ctx.done && ctx.done(); return; }
      notify(F, db, { to: 'u:' + to.id, kind: 'task', title: `📌 طلب محوّل ليك — ${stage}`, body: `${code} ${c.name} · من ${from.name}`, url: 'supervision.html#t/' + id, by: me.uid });
      const wa = `https://wa.me/${waNo(to.phone)}?text=${encodeURIComponent(msg(url))}`; if (w) w.location.href = wa; else location.href = wa;
      actNote(ctx, SUP, `↪️ ${from.name} حوّل طلب «${stage}» لـ ${to.name}`, `${code} ${c.name}${reqNo ? ' · رقم ' + reqNo : ''}`, 'supervision.html#t/' + id);
      toast('اتحوّل الطلب ✓'); M.close(); ctx.done && ctx.done();
    } catch (e) { if (w) w.close(); toast(F.authMsg ? F.authMsg(e) : String(e), 1); b.disabled = false; }
  };
}
// v17.7: «اطلب من موظف» — قايمة موظفين الإنشائي/الإشراف + «الكل» + واتساب اختياري
const fwMsg = (to, stage, reqNo, code, cname, note, url, from) => `السلام عليكم ${to ? eng(to.name) : ''}\n\nتم تحويل طلب لك:\nالمرحلة: *${stage}*${reqNo ? `\nرقم الطلب: *${reqNo}*` : ''}\nالعميل: *${code} ${cname}*${note ? '\nالمطلوب: ' + note : ''}\n\nتابع وحدّث الحالة من هنا:\n${url}\n\nمحوّل من: ${from ? eng(from.name) : ''}${from && from.phone ? ' (' + from.phone + ')' : ''}`;
// v17.8: قايمة موظفين مخصوصة (بحث + سكرول بالماوس) بدل قايمة المتصفح اللي بتتلخبط مع تكبير الصفحة
function ddPick(host, { groups, ph, all, onPick }) {
  host.classList.add('dd'); let cur = null, open = false;
  const lab = p => p === '*' ? '👥 الكل (الإتمام والإشراف)' : p ? (String(p.id || '').startsWith('@') ? p.name : eng(p.name)) : ph;
  host.innerHTML = `<button type="button" class="dd-b in"><span></span><i>▾</i></button><div class="dd-p" hidden><input class="in dd-q" placeholder="🔍 ابحث بالاسم أو القسم أو الرقم" autocomplete="off"><div class="dd-l"></div></div>`;
  const B = host.querySelector('.dd-b'), P = host.querySelector('.dd-p'), Q = host.querySelector('.dd-q'), L = host.querySelector('.dd-l');
  const setB = () => { B.querySelector('span').textContent = lab(cur); B.classList.toggle('ph', !cur); };
  const row = p => `<button type="button" class="dd-i${cur === p ? ' on' : ''}" data-id="${esc(p.id)}"><b>${esc(String(p.id || "").startsWith("@") ? p.name : eng(p.name))}</b><small class="${p.phone ? '' : 'np'}">${p.phone ? esc(p.phone) : '📵 من غير رقم — الواتساب مش هيوصله'}</small></button>`;
  const paint = () => { const q = norm(Q.value); const ok = p => !q || q.split(' ').every(w => norm(`${p.name} ${p.dept || ''} ${p.phone || ''}`).includes(w));
    const G = groups.map(([d, Ls]) => [d, Ls.filter(ok)]).filter(x => x[1].length);
    L.innerHTML = (all && !q ? `<button type="button" class="dd-i dd-all${cur === '*' ? ' on' : ''}" data-id="*"><b>👥 الكل (الإتمام والإشراف)</b><small>الإشعار يوصل للقسمين، وأول واحد يحدّثه ياخده</small></button>` : '') + (G.length ? G.map(([d, Ls]) => `<div class="dd-g">${esc(DNAME(d))}</div>${Ls.map(row).join('')}`).join('') : '<p class="dd-e">مفيش موظف بالاسم ده</p>'); };
  const show = v => { open = v; P.hidden = !v; host.classList.toggle('on', v); if (v) { Q.value = ''; paint(); setTimeout(() => Q.focus(), 30); const on = L.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); } };
  B.onclick = () => show(!open); Q.oninput = paint;
  Q.onkeydown = e => { if (e.key === 'Escape') show(false); if (e.key === 'Enter') { e.preventDefault(); const f = L.querySelector('.dd-i'); if (f) f.click(); } };
  L.onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; const id = b.dataset.id; cur = id === '*' ? '*' : groups.flatMap(g => g[1]).find(p => p.id === id) || null; setB(); show(false); onPick && onPick(cur); };
  document.addEventListener('pointerdown', e => { if (open && !host.contains(e.target)) show(false); }, true);
  setB(); return { get: () => cur, focus: () => show(true), set: v => { cur = v; setB(); } };
}
// v19.8: تحويل لموظف جوه البرنامج (الواتساب اختياري) — من «ردود الموظفين» و«كل المفتوح» وصفحة الطلب و«انتظار رد البلدية»
// الطلب العادي بيرجع «🆕 جديد» عند الموظف الجديد · طلب «انتظار رد البلدية» بيفضل على حالته والمهندس يكتب الرد
// v19.9: قايمة موظفين ظاهرة جوه النافذة (مش منسدلة) + بحث بأي حرف أو جزء من الاسم
const ME_G = '👤 أنا';
const nrmS = x => norm(x).replace(/[ً-ْٰـ]/g, '').replace(/[\/\\.\-_,،:()«»"']/g, ' ').replace(/\s+/g, ' ').trim();
function inlinePick(host, { groups, onPick }) {
  // v19.10: مقفولة بسهم ▾ وبتفتح جوه النافذة نفسها (مش منسدلة فوق الحاجات فمش بتتقصّ)
  host.classList.add('ip'); let cur = null, open = false;
  host.innerHTML = `<button type="button" class="in ip-b"><span>👤 اختار الموظف…</span><i>▾</i></button><div class="ip-p" hidden><input class="in ip-q" placeholder="🔍 اكتب أي حرف أو جزء من الاسم أو القسم أو الرقم" autocomplete="off"><div class="ip-l"></div></div>`;
  const B = host.querySelector('.ip-b'), P = host.querySelector('.ip-p'), Q = host.querySelector('.ip-q'), L = host.querySelector('.ip-l'), all = groups.flatMap(g => g[1]);
  const row = p => `<button type="button" class="ip-i${cur === p ? ' on' : ''}" data-id="${esc(p.id)}"><b>${esc(eng(p.name))}</b><small class="${p.phone ? '' : 'np'}">${p.phone ? esc(p.phone) : '📵 من غير رقم'}</small></button>`;
  const paint = () => { const q = nrmS(Q.value); const ok = p => !q || q.split(' ').every(w => nrmS(`${p.name} ${p.dept || ''} ${DNAME(p.dept || '')} ${p.phone || ''}`).includes(w));
    const G = groups.map(([d, Ls]) => [d, Ls.filter(ok)]).filter(x => x[1].length);
    L.innerHTML = G.length ? G.map(([d, Ls]) => `<div class="ip-g">${esc(DNAME(d))} <i>${Ls.length}</i></div>${Ls.map(row).join('')}`).join('') : '<p class="ip-e">مفيش موظف بالاسم ده</p>'; };
  const setB = () => { B.querySelector('span').innerHTML = cur ? `✅ ${esc(eng(cur.name))}${cur.dept ? ` <small>· ${esc(DNAME(cur.dept))}</small>` : ''}` : '👤 اختار الموظف…'; B.classList.toggle('ok', !!cur); };
  const show = v => { open = v; P.hidden = !v; host.classList.toggle('on', v); B.querySelector('i').textContent = v ? '▴' : '▾'; if (v) { Q.value = ''; paint(); setTimeout(() => { Q.focus(); const on = L.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }, 30); } };
  B.onclick = () => show(!open); Q.oninput = paint;
  Q.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); show(false); B.focus(); } if (e.key === 'Enter') { e.preventDefault(); const f = L.querySelector('.ip-i'); if (f) f.click(); } };
  L.onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; cur = all.find(p => p.id === b.dataset.id) || null; host.classList.remove('bad'); setB(); show(false); onPick && onPick(cur); };
  const out = e => { if (!host.isConnected) return document.removeEventListener('pointerdown', out, true); if (open && !host.contains(e.target)) show(false); }; document.addEventListener('pointerdown', out, true);
  setB(); return { get: () => cur, focus: () => { host.classList.add('bad'); show(true); } };
}
export async function munFwModal(t, ctx, done) {
  const { F, db, toast, me } = ctx; const mun = isMun(t); const P = (await loadPeople(F, db)).filter(p => p.id !== me.uid && p.id !== t.to);
  const DL = [...new Set([...DEPTS_NOTE, ...P.map(p => p.dept || '').filter(Boolean)])]; const G = DL.map(d => [d, P.filter(p => p.dept === d)]).filter(x => x[1].length); const nd = P.filter(p => !p.dept); if (nd.length) G.push(['بدون قسم', nd]);
  if (isBoss(ctx) && t.to !== me.uid) G.unshift([ME_G, [meP(ctx)]]); // v19.11: المدير يقدر ياخد الطلب لنفسه
  const cur = stOf(t);
  const M = modal(`<h3>${mun ? '🏛 تحويل لمهندس — رد البلدية' : '↪️ تحويل لموظف تاني'}</h3><p class="hint"><b>${esc(t.stage)}</b> · طلب رقم <b dir="ltr">${esc(t.reqNo || '—')}</b> · ${esc(t.code || '')} ${esc(t.clientName || '')}${t.toName ? ` · حالياً مع <b>${esc(t.toName)}</b> (${cur[0]} ${esc(cur[1])})` : ''}</p>
    <div class="fld"><label>📥 ${mun ? 'المهندس اللي هيروح البلدية' : 'حوّله لـ'}</label><div id="mfTo"></div></div>
    <div class="fld"><label>المطلوب (اختياري)</label><textarea class="in" id="mfN" rows="3" maxlength="500" placeholder="${mun ? 'مثلاً: روح البلدية وهات ردهم على الطلب' : 'مثلاً: راجع الرفع وكمّل المرحلة'}"></textarea></div>
    <label class="ak-wa"><input type="checkbox" id="mfWa"> 📲 واتساب كمان</label>
    <p class="hint">${mun ? 'الطلب هيظهر في «مهامي» عند المهندس ويوصله إشعار. يكتب رد البلدية ويختار «✅ تم الإصدار» أو الحالة المناسبة.' : 'الطلب هيظهر في «📌 المهام» عند الموظف الجديد بحالة «🆕 جديد» ويوصله إشعار. رد الموظف الأول فاضل في السجل.'}</p>
    <div class="xl-acts"><button class="btn btn-ok" id="mfGo">↪️ تحويل</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const TO = inlinePick(M.$('#mfTo'), { groups: G });
  M.$('#mfGo').onclick = async () => { const to = TO.get(); if (!to || to === '*') { TO.focus(); return toast('اختار الموظف', 1); } const b = M.$('#mfGo'); b.disabled = true; const note = M.$('#mfN').value.trim(), wa = M.$('#mfWa').checked;
    const self = to.id === me.uid, w = wa && !self ? window.open('', WA_WIN) : null;
    try { const lnote = self ? `📌 ${ctx.byName} أخد الطلب لنفسه${note ? ' — ' + note : ''}` : mun ? `🏛 اتحوّل لـ ${to.name} يجيب رد البلدية${note ? ' — ' + note : ''}` : `↪️ اتحوّل${t.toName ? ' من ' + t.toName : ''} لـ ${to.name} بعد «${cur[1]}»${note ? ' — المطلوب: ' + note : ''}`;
      const st = mun ? 'mun' : 'new', log = [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note: lnote }].slice(-80);
      const up = { to: to.id, toName: to.name, toPhone: to.phone || '', note, ackAt: 0, log, upd: F.serverTimestamp() }; if (mun) up.munFw = true; else Object.assign(up, { status: 'new', confirmed: false });
      await F.updateDoc(F.doc(db, 'tasks', t.id), up);
      const url = 'supervision.html#t/' + t.id;
      if (!self) notify(F, db, { to: 'u:' + to.id, kind: 'task', title: mun ? `🏛 روح البلدية وهات الرد — ${t.stage}` : `📌 طلب محوّل ليك — ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''} · من ${ctx.byName}${note ? ' · ' + note : ''}`, url, by: me.uid });
      if (w) { const L = `https://wa.me/${to.phone ? waNo(to.phone) : ''}?text=${encodeURIComponent(fwMsg(to, t.stage, t.reqNo, t.code || '', t.clientName || '', note, new URL(url, ROOT).href, meP(ctx)))}`; w.location.href = L; }
      Object.assign(t, up, { upd: Date.now() }); toast(self ? 'الطلب بقى معاك ✓ — في «📋 مهامي»' : `اتحوّل لـ ${eng(to.name)} ✓`); M.close(); done && done();
    } catch (e) { if (w) w.close(); toast(F.authMsg ? F.authMsg(e) : String(e), 1); b.disabled = false; } };
}
export const fwInApp = munFwModal;
export async function askInline(host, c, ctx, get) {
  const { F, db, me, toast } = ctx; if (!host) return; const P = (await loadPeople(F, db)).filter(p => p.id !== me.uid);
  // v18: كل الموظفين، متقسّمين بالقسم (الإشراف والإنشائي الأول)
  const DL = [...new Set([...DEPTS_NOTE, ...P.map(p => p.dept || '').filter(Boolean)])]; let G = DL.map(d => [d, P.filter(p => p.dept === d)]).filter(x => x[1].length); const nd = P.filter(p => !p.dept); if (nd.length) G.push(['بدون قسم', nd]);
  if (isBoss(ctx)) G.unshift([ME_G, [meP(ctx)]]); // v19.11: المدير يدّي نفسه الطلب
  host.innerHTML = `<div id="akTo"></div><label class="ak-wa ak-imp" title="الطلب يظهر أول القايمة عند الموظف بعلامة حمرا"><input type="checkbox" id="akImp"> ⭐ مهم</label><label class="ak-wa" title="بعد ما الطلب يتبعت تتفتح رسالة واتساب"><input type="checkbox" id="akWa"> 📲 واتساب كمان</label><div id="akWaTo" hidden></div><button type="button" class="btn btn-ghost sm" id="akGo">↪️ اطلب من موظف</button>`;
  const $a = q => host.querySelector(q);
  const sync = () => { $a('#akWaTo').hidden = !($a('#akWa').checked && TO.get() === '*'); };
  const TO = ddPick($a('#akTo'), { groups: G, ph: '👤 اختار الموظف…', all: true, onPick: sync });
  const WT = ddPick($a('#akWaTo'), { groups: G, ph: '📲 الواتساب لمين؟' });
  $a('#akWa').onchange = sync;
  // v19.1: «➕ إضافة» رقم الطلب وفيه موظف متحدد ⇒ الطلب يروح للموظف ده بس (مهامه + إشعاره) مش للقسمين
  host._pick = () => TO.get(); host._wa = () => $a('#akWa').checked;
  const send = async (pre) => {
    const v = TO.get(); if (!v) { TO.focus(); return toast('اختار الموظف أو «الكل»', 1); }
    const all = v === '*', to = all ? null : v, self = !all && to.id === me.uid, wa = $a('#akWa').checked && !self, waTo = all ? WT.get() : to, imp = $a('#akImp').checked;
    if (wa && all && !waTo) { WT.focus(); return toast('اختار الموظف اللي هتبعتله على الواتساب', 1); }
    const { k: stage, n: reqNo, taskId } = get(); const code = ctx.code || '', from = meP(ctx); const b = $a('#akGo'); b.disabled = true; const w = pre !== undefined ? pre : wa ? window.open('', WA_WIN) : null;
    try {
      const id = taskId || await trackReq(ctx, c, stage, reqNo, '', 'open'); const ref = F.doc(db, 'tasks', id); const s = await F.getDoc(ref), ex = s.exists() ? s.data() : {};
      await F.updateDoc(ref, { to: all ? '' : to.id, toName: all ? 'القسم كله' : to.name, toPhone: all ? '' : to.phone || '', toDept: all ? 'الكل' : to.dept || '', from: me.uid, fromName: from.name, fromPhone: from.phone || '', note: '', ackAt: 0, imp, status: ex.status || 'new', log: [...(ex.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: ex.status || 'work', note: all ? 'اتبعت للقسم كله (الإتمام والإشراف)' : self ? `📌 ${ctx.byName} أخد الطلب لنفسه` : `اتطلب من ${to.name}` }].slice(-80), upd: F.serverTimestamp() });
      const url = 'supervision.html#t/' + id, title = `${imp ? '⭐ مهم — ' : '📌 '}طلب جديد${all ? ' للقسم' : ' ليك'} — ${stage}`, body = `${code} ${c.name} · من ${from.name}`;
      if (all) DEPTS_NOTE.forEach(d => notify(F, db, { to: 'd:' + d, kind: 'task', title, body, url, by: me.uid })); else if (!self) notify(F, db, { to: 'u:' + to.id, kind: 'task', title, body, url, by: me.uid });
      if (w) { const L = `https://wa.me/${waTo && waTo.phone ? waNo(waTo.phone) : ''}?text=${encodeURIComponent(fwMsg(waTo, stage, reqNo, code, c.name, '', new URL(url, ROOT).href, from))}`; w.location.href = L; }
      toast(all ? 'اتبعت للقسم كله ✓' : self ? 'الطلب بقى معاك ✓ — في «📋 مهامي»' : `اتبعت لـ ${eng(to.name)} ✓`); ctx.done && ctx.done(); return true;
    } catch (e) { if (w) w.close(); toast(F.authMsg ? F.authMsg(e) : String(e), 1); b.disabled = false; }
  };
  host._send = send; $a('#akGo').onclick = () => send();
}
// حالة كل طلب لعميل (للعرض جنب الرقم)
export async function clientTasks(F, db, no) { try { const s = await F.getDocs(F.query(F.collection(db, 'tasks'), F.where('clientNo', '==', no))); const m = {}; s.docs.map(d => ({ id: d.id, ...d.data() })).filter(t => !t.archived).sort((a, b) => ms(a.upd || a.at) - ms(b.upd || b.at)).forEach(t => m[t.stage] = t); return m; } catch (e) { return {}; } }
export const taskChip = t => { if (!t) return ''; const s = STL(t); return t.toName && OPEN(t.status) ? `<button type="button" class="tsk tsk-fw st-${esc(nst(t.status))}" data-fw title="غيّر المهندس">${s[0]} مع ${esc(t.toName)} <i>✏️ تغيير</i></button>` : `<a class="tsk st-${esc(nst(t.status))}" href="#t/${esc(t.id)}" title="افتح متابعة الطلب">${s[0]} ${s[1]}</a>`; };
const ago = t => { const d = Math.floor((Date.now() - (ms(t.upd) || ms(t.at))) / 864e5); return d <= 0 ? 'النهارده' : d === 1 ? 'من يوم' : `من ${d} أيام`; };
const late = t => OPEN(t.status) && ((t.next && t.next <= today()) || Date.now() - (ms(t.upd) || ms(t.at)) > REMIND_DAYS * 864e5);
const canWork = ctx => ctx.canSup || ctx.isOwner || !!mgrDept(ctx) || (ctx.emp && [STRUCT, SUP].includes(ctx.emp.dept));

// v17.6: الموظف بيكتب رقم الطلب ⇒ يتسجّل في ملف العميل (رقم + تاريخ بس)
export async function setClientStage(ctx, t, n, date) {
  if (t && t.xlAuto) return; // v20.87: مهمة «حالة المشروع» من الإكسل مش مرحلة في الشيت
  const { F, db } = ctx; const { stageType } = await import('./sup-xl.js?v=20.94'); const pair = stageType(t.stage) === 2;
  const v = pair && date ? `${n} — ${date}` : n, ref = F.doc(db, 'clients', String(t.clientNo));
  const args = [new F.FieldPath('stages', t.stage), v]; if (!pair) args.push(new F.FieldPath('stageDates', t.stage), date || ''); args.push('stagesBy', ctx.byName, 'stagesAt', F.serverTimestamp());
  await F.updateDoc(ref, ...args);
}
const needConfirm = t => isDone(t.status) && !t.confirmed && !['iss', 'arc'].includes(nst(t.status)) && !t.archived;
export const stLabel = t => STL(t);
const STL = t => needConfirm(t) ? [stOf(t)[0], stOf(t)[1] + ' — مستني تأكيد المدير'] : stOf(t);
const empLast = t => [...(t.log || [])].reverse().find(l => l.by && l.by === t.to) || null; // آخر تحديث من الموظف المستلم
const newUpd = t => { const l = empLast(t); return !!(l && (l.at || 0) > (+t.seenAt || 0)); };   // فيه تحديث من الموظف لسه المدير ما شافوش
const wasSeen = t => !!(+t.seenAt && !newUpd(t) && empLast(t));
const impB = t => t.imp ? ' <span class="imp-b">⭐ مهم</span>' : '';
async function confirmTask(ctx, t, ok, why) { const { F, db, me } = ctx; const st = ok ? 'up' : 'study';
  await F.updateDoc(F.doc(db, 'tasks', t.id), ok ? { confirmed: true, confirmedAt: F.serverTimestamp(), confirmedBy: ctx.byName, ackAt: Date.now(), log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: nst(t.status), note: '✅ اتأكد واتعتمد من المدير' + (why ? ' — ' + why : '') }].slice(-80), upd: F.serverTimestamp() }
    : { status: 'study', confirmed: false, ackAt: Date.now(), log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: 'study', note: '🔁 رجع للموظف' + (why ? ': ' + why : '') }].slice(-80), upd: F.serverTimestamp() });
  if (t.to && t.to !== me.uid) notify(F, db, { to: 'u:' + t.to, kind: 'task', title: ok ? `✅ المدير أكّد ${reqName(t.stage)}` : `🔁 رجعلك ${reqName(t.stage)}`, body: `${t.code || ''} ${t.clientName || ''}${why ? ' · ' + why : ''}`, url: 'supervision.html#t/' + t.id, by: me.uid });
  void st; }

/* ---------- صفحة متابعة الطلب ---------- */
// v18: مديرين القسم (من people.mgr) — بيوصلهم إشعار لما الموظف ينجز
async function notifyMgrs(ctx, t, title, body, url) { const { F, db, me } = ctx; const P = await loadPeople(F, db); const dept = t.toDept && t.toDept !== 'الكل' ? t.toDept : '';
  const M = P.filter(p => p.mgr && p.id !== me.uid && (dept ? p.mgr === dept : DEPTS_NOTE.includes(p.mgr)));
  M.forEach(p => notify(F, db, { to: 'u:' + p.id, kind: 'task', title, body, url, by: me.uid })); return M.length; }
const stBtns = (st, iss) => `<div class="tk-st" id="tkS">${Object.entries(TST).filter(([k]) => !DONE_ST.includes(k) && k !== 'mun').map(([k, [i, l]]) => `<button type="button" data-k="${k}" class="${k === st ? 'on' : ''}">${i} ${l}</button>`).join('')}</div>
  <div class="tk-st tk-dn"><span class="tk-dl">منجزة ⬅</span>${['up', 'mun', 'rep', 'occ', 'iss', 'rej', 'arc'].filter(k => k !== 'iss' || iss).map(k => `<button type="button" data-k="${k}" class="dn ${k === 'rej' ? 'rj' : k === 'mun' ? 'mn' : k === 'arc' ? 'ar' : ''} ${k === st ? 'on' : ''}">${TST[k][0]} ${TST[k][1]}</button>`).join('')}</div>`;
// v19.11: «📄 ناقص مستندات» — قايمة المستندات + رسالة مترقّمة بتتكتب لوحدها
export const DOCS_REQ = ['عقد التنفيذ مع المقاول (موثّق غرفة تجارية)', 'السجل التجاري للمقاول', 'تعهد المقاول', 'تعهد فحص السقالات', 'صور تسوير الموقع (الشينكو)', 'السجل للمالك الموجود في الرخصة', 'تعهد المالك', 'وثيقة التأمين', 'إرفاق وثيقة التعاقد مع ناقل نفايات معتمد'];
const docsList = L => L.map((d, i) => `${i + 1}- ${d}`).join('\n');
const docsMsg = L => `السلام عليكم\nمطلوب توفير\n${docsList(L)}`;
const lastDocs = t => (t.log || []).slice().reverse().find(l => Array.isArray(l.docs) && l.docs.length);
// رسالة للعميل من أي بند في السجل (ترحيب + اسم العميل + بخصوص الطلب + الكلام + الأرقام + اسم الشركة)
const entryMsg = (t, l) => `السلام عليكم ورحمة الله\n${GR.greet(t.clientName || '', t.salut)}\n\nبخصوص ${reqName(t.stage)}:\n${l.docs && l.docs.length ? 'مطلوب توفير\n' + docsList(l.docs) : String(l.note || '').replace(/^🏛 رد البلدية: /, 'رد البلدية: ')}${t.reqNo ? `\nرقم الطلب: *${t.reqNo}*` : ''}\nرقم المشروع: *${t.code || ''}*\n\nلأي استفسار يسعدنا تواصلكم.\n\n*${OFFICE_NAME}*`;
let JUST_DOCS = null;
export async function vTask(host, id, ctx) {
  const { F, db, toast, me } = ctx;
  let t; try { const s = await F.getDoc(F.doc(db, 'tasks', id)); if (!s.exists()) { host.innerHTML = '<p class="empty">الطلب ده مش موجود أو اتمسح.</p>'; return; } t = { id, ...s.data() }; } catch (e) { host.innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const myDept = (ctx.emp && ctx.emp.dept) || '', mine = t.to === me.uid, boss = isBoss(ctx), mgr = mgrOf(ctx, t);
  const canEdit = mine || mgr || !!ctx.canSup || DEPTS_NOTE.includes(myDept) || (!t.to && t.toDept === myDept); /* v20.89: أي حساب ليه صلاحية الإشراف أو من قسم الإنشائي/الإشراف بيشوف قوايم الحالات */ let st = nst(t.status); const canSend = canEdit || boss;
  const needRq = isEmpRole(ctx) && !mgr, showSeen = mgr && !mine && newUpd(t); if (mine && +t.seenAt) ls('sh.sack.' + id, String(Date.now()));
  host.innerHTML = `<div class="hello"><div><h1>📌 ${esc(t.stage)}${impB(t)}</h1><p>طلب رقم <b dir="ltr">${esc(t.reqNo || '—')}</b>${t.date ? ` · رفع ${esc(t.date)}` : ''} · ${esc(t.code || '')} ${esc(t.clientName || '')}</p></div><div class="row-acts">${boss ? `<a class="btn btn-ghost" href="#c/${t.clientNo}">📂 ملف العميل</a><button class="btn btn-ghost" id="tkFw">↪️ ${t.to ? 'تحويل تاني' : 'تحويل لموظف'}</button>` : ''}${mgr && munWait(t) ? '<button class="btn btn-blue" id="tkMun">🏛 حوّل لمهندس يجيب رد البلدية</button>' : ''}${showSeen ? '<button class="btn btn-blue" id="tkSeen">👁 شُفت التحديث</button>' : ''}${mgr ? `<button class="btn btn-ghost" id="tkImp">${t.imp ? '☆ شيل «مهم»' : '⭐ مهم'}</button>` : ''}${needConfirm(t) && mgr ? '<button class="btn btn-ok" id="tkOk">✅ تأكيد</button><button class="btn btn-ghost" id="tkBack">🔁 رجّعه للموظف</button>' : ''}${mgr && ((isDone(t.status) && (t.confirmed || st === 'iss')) || (boss && !needConfirm(t))) ? `<button class="btn ${isDone(t.status) ? 'btn-ok' : 'btn-ghost'}" id="tkCl">📤 ${isDone(t.status) ? (t.sentAt ? 'ابعت للعميل تاني' : 'ابعت للعميل') : 'بلّغ العميل بالحالة'}</button>${canSend ? `<button class="btn btn-ghost sm" id="tkAcc">💰 ${t.accAt ? 'المطالبة عند المحاسب' : 'مطالبة مالية للمحاسبة'}</button>` : ''}` : ''}</div></div>
    ${t.archived ? '<p class="err">⚠️ رقم الطلب ده اتحذف من صفحة العميل.</p>' : ''}
    <div class="grid2"><div class="card"><h3>📋 الطلب</h3><dl class="kv"><dt>الحالة</dt><dd><b class="st-b sb-${stG(t)}">${STL(t)[0]} ${esc(STL(t)[1])}</b>${t.confirmed ? ' <span class="chip ok">✅ اتأكد</span>' : ''}${late(t) ? ' <span class="chip warn">⏰ محتاج متابعة</span>' : ''}${!mine && wasSeen(t) ? ` <span class="chip seen-b">👁 اتشاف${t.seenBy ? ' — ' + esc(t.seenBy) : ''}</span>` : ''}${showSeen ? ' <span class="chip new-b">🆕 تحديث جديد من الموظف</span>' : ''}${mine ? seenBar(t, true) : ''}</dd>${t.munReply ? `<dt>🏛 رد البلدية</dt><dd><b>${esc(t.munReply)}</b></dd>` : ''}${t.svcNo ? `<dt>رقم الخدمة</dt><dd><b dir="ltr">${esc(t.svcNo)}</b></dd>` : ''}<dt>مع</dt><dd>${t.to ? `<b>${esc(t.toName)}</b>${t.toPhone ? ` <a dir="ltr" href="tel:${esc(t.toPhone)}">${esc(t.toPhone)}</a>` : ''}` : t.toName ? `<b>👥 ${esc(t.toName)}</b> <small>— أول موظف يحدّثه يبقى باسمه</small>` : 'القسم (مش متحوّل لحد)'}</dd><dt>رفعه</dt><dd>${esc(t.fromName || '')}${t.fromPhone ? ` <a dir="ltr" href="tel:${esc(t.fromPhone)}">${esc(t.fromPhone)}</a>` : ''}</dd>${t.note ? `<dt>المطلوب</dt><dd>${esc(t.note)}</dd>` : ''}${t.next ? `<dt>المتابعة الجاية</dt><dd dir="ltr">${esc(t.next)}</dd>` : ''}<dt>آخر تحديث</dt><dd>${ago(t)}</dd>${t.sentAt ? `<dt>للعميل</dt><dd>✓ اتبعت ${new Date(ms(t.sentAt) || +t.sentAt).toLocaleDateString('ar-SA')}</dd>` : ''}</dl>
      ${t.fromPhone && t.from !== me.uid ? `<a class="btn btn-ok sm" target="shamrani_wa" rel="noopener" href="https://wa.me/${waNo(t.fromPhone)}?text=${encodeURIComponent(`السلام عليكم ${eng(t.fromName)}\n\nبخصوص طلب: *${t.stage}*${t.reqNo ? `\nرقم الطلب: *${t.reqNo}*` : ''}\nالعميل: *${t.code || ''} ${t.clientName || ''}*\nالحالة: *${TST[st][1]}*\n\n${eng(ctx.byName)}`)}">💬 واتساب لـ ${esc(t.fromName || 'المرسل')}</a>` : ''}</div>
    <div class="card"><h3>✏️ تحديث / رد</h3>${canEdit ? `${stBtns(st, isMun(t) || st === 'iss')}
      <div class="dc-box" id="tkDocs" ${st === 'docs' ? '' : 'hidden'}><h4>📄 المستندات الناقصة <small>علّم على الناقص — والرسالة بتتكتب لوحدها</small></h4><div class="dc-l">${DOCS_REQ.map((d, i) => `<label class="dc-i"><input type="checkbox" data-d="${i}"><span>${esc(d)}</span></label>`).join('')}</div><div class="dc-x" id="dcX"></div>
        <div class="dc-add"><input class="in" id="dcIn" maxlength="160" placeholder="✏️ مطلوب تاني مش في القايمة… اكتبه هنا" autocomplete="off"><button type="button" class="btn btn-ghost sm" id="dcAdd">➕ إضافة</button></div>
        <div class="dc-pv-w"><b>👁 الرسالة</b><pre class="dc-pv" id="dcPv"></pre><button type="button" class="btn btn-ghost sm" id="dcCp">📋 نسخ الرسالة</button></div></div>
      <div class="row2" style="margin-top:12px"><div class="fld"><label>رقم الطلب${needRq ? ' <b style="color:var(--red)">*</b>' : ''}</label><input class="in" id="tkR" dir="ltr" inputmode="numeric" value="${esc(t.reqNo || '')}" placeholder="${needRq ? 'لازم تكتب رقم الطلب' : 'لسه مافيش رقم'}"></div><div class="fld"><label>📅 تاريخ الرفع</label><input class="in" type="date" id="tkRD" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? t.date : '')}"></div></div>
      <div class="fld"><label>🔢 رقم الخدمة</label><input class="in" id="tkSv" dir="ltr" maxlength="40" value="${esc(t.svcNo || '')}" placeholder="اختياري" autocomplete="off"></div>
      ${isMun(t) ? `<div class="fld mun-f"><label>🏛 رد البلدية <b style="color:var(--red)">*</b></label><textarea class="in" id="tkM" rows="3" maxlength="500" placeholder="اكتب رد البلدية، وبعدين اختار «✅ تم الإصدار» أو الحالة المناسبة">${esc(t.munReply || '')}</textarea></div>` : ''}
      <div class="fld"><label>ملاحظة / رد</label><textarea class="in" id="tkN" rows="3" maxlength="1500" placeholder="اكتب اللي حصل أو ردّك…"></textarea>
        <div class="tk-ph"><button type="button" class="btn btn-ghost sm" data-ph="cam">📷 صوّر</button><button type="button" class="btn btn-ghost sm" data-ph="gal">🖼 من المعرض</button><span class="hint">صور مع الملاحظة — لحد ${PH_MAX}</span></div><div class="tk-th" id="tkTh"></div></div>
      <div class="fld"><label>📅 المتابعة الجاية (اختياري)</label><input class="in" type="date" id="tkD" value="${esc(t.next || '')}"></div>
      <p class="err" id="tkE"></p><div class="row-acts" style="justify-content:flex-start"><button class="btn btn-red" id="tkGo">💾 حفظ</button></div>` : '<p class="hint">الطلب ده مش محوّل ليك.</p>'}</div></div>
    <h3 class="sec-t">📜 السجل</h3><div class="card"><ul class="tk-log tl2">${(t.log || []).slice().reverse().map((l, i) => { const k = nst(l.status), g = stG({ status: k }), mn = /^🏛 رد البلدية/.test(l.note || ''); return `<li class="lg-${g}${i === 0 ? ' lg-last' : ''}${mn ? ' lg-mun' : ''}"><div class="lg-h"><b class="st-b sb-${g}">${TST[k][0]} ${esc(TST[k][1])}</b>${i === 0 ? '<span class="lg-new">الأحدث</span>' : ''}</div>${l.note ? `<p class="lg-n">${esc(l.note)}</p>` : ''}${Array.isArray(l.ph) && l.ph.length ? `<div class="lg-ph">${l.ph.map(p => `<button type="button" class="lg-im" data-tm="${esc(p)}" title="كبّر الصورة"><img alt=""></button>`).join('')}</div>` : ''}${l.note && canSend && !/^📤/.test(l.note) ? `<div class="lg-a">${l.sent ? '<span class="chip ok">✓ اتبعت للعميل</span>' : ''}<button type="button" class="btn btn-ghost sm lg-send" data-li="${(t.log || []).length - 1 - i}">📤 ${l.sent ? 'ابعت تاني' : 'ابعت للعميل'}</button></div>` : ''}<small class="lg-m"><span>👤 ${esc(l.byName || '')}</span><span>🕒 ${new Date(l.at).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })}</span>${l.next ? `<span>📅 متابعة ${esc(l.next)}</span>` : ''}</small></li>`; }).join('') || '<li class="lg-e">لسه مفيش</li>'}</ul></div>`;
  const re = () => vTask(host, id, ctx);
  // v19.11: «📤 ابعت للعميل» من أي بند في السجل (المدير والموظف)
  const lgU = host.querySelector('.tk-log'); if (lgU) loadThumbs(lgU, ctx); if (lgU) lgU.onclick = e => { const im = e.target.closest('[data-tm]'); if (im) { const i = im.querySelector('img'); if (i && i.src) photoView([...lgU.querySelectorAll(`[data-tm]`)].filter(x => x.closest('.lg-ph') === im.closest('.lg-ph')).map(x => x.querySelector('img').src).filter(Boolean), i.src); return; } const b = e.target.closest('[data-li]'); if (!b) return; const li = +b.dataset.li, l = (t.log || [])[li]; if (l) sendClient(t, ctx, re, { text: entryMsg(t, l), li }); };
  if (JUST_DOCS === id) { JUST_DOCS = null; const ld = lastDocs(t); if (ld) { host.querySelector('.hello').insertAdjacentHTML('afterend', '<div class="card dc-now"><b>📄 اتسجّلت المستندات الناقصة — تبعتها للعميل عشان يكمّلها؟</b><button class="btn btn-ok" id="dcNow">📤 ابعتها للعميل دلوقتي</button></div>'); host.querySelector('#dcNow').onclick = () => sendClient(t, ctx, re, { text: entryMsg(t, ld), li: (t.log || []).lastIndexOf(ld) }); } }
  // v19.3: أي خانة لازم تتملى وهي فاضية بتنوّر لحد ما تتملى
  const need = () => { const k = host.querySelector('.tk-st .on') ? host.querySelector('.tk-st .on').dataset.k : nst(t.status); [['#tkR', true], ['#tkRD', true], ['#tkN', ['docs', 'att', 'rej'].includes(k)]].forEach(([q, must]) => { const el = host.querySelector(q); if (!el) return; const empty = !String(el.value || '').trim(); el.classList.toggle('need', must && empty); const lb = el.closest('.fld') && el.closest('.fld').querySelector('label'); if (lb) { let x = lb.querySelector('.need-t'); if (must && empty) { if (!x) lb.insertAdjacentHTML('beforeend', ' <span class="need-t">فاضي</span>'); } else if (x) x.remove(); } }); };
  host.addEventListener('input', need); host.addEventListener('click', () => setTimeout(need, 0)); setTimeout(need, 0);
  const fw = host.querySelector('#tkFw'); if (fw) fw.onclick = () => munFwModal(t, ctx, re); // v19.8: جوه البرنامج والواتساب اختياري
  const cl = host.querySelector('#tkCl'); if (cl) cl.onclick = () => sendClient(t, ctx, re);
  const ac = host.querySelector('#tkAcc'); if (ac) ac.onclick = () => ACC.sendDlg(ctx, accPre(t), async () => { if (!t.accAt) { try { await F.updateDoc(F.doc(db, 'tasks', id), { accAt: Date.now() }); } catch (e) { } } re(); });
  const mb = host.querySelector('#tkMun'); if (mb) mb.onclick = () => munFwModal(t, ctx, re);
  const okB = host.querySelector('#tkOk'); if (okB) okB.onclick = async () => { okB.disabled = true; try { await confirmTask(ctx, t, true); toast('اتأكد ✓ — تقدر تبعته للعميل دلوقتي'); re(); } catch (e) { toast(F.authMsg(e), 1); okB.disabled = false; } };
  const bk = host.querySelector('#tkBack'); if (bk) bk.onclick = async () => { const why = prompt('ليه راجع؟ (هيوصل للموظف)', ''); if (why === null) return; try { await confirmTask(ctx, t, false, why.trim()); toast('رجع للموظف ✓'); re(); } catch (e) { toast(F.authMsg(e), 1); } };
  const ib = host.querySelector('#tkImp'); if (ib) ib.onclick = async () => { try { await F.updateDoc(F.doc(db, 'tasks', id), { imp: !t.imp, log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note: t.imp ? 'اتشالت علامة «مهم»' : '⭐ اتعلّم «مهم»' }].slice(-80), upd: F.serverTimestamp() });
    if (!t.imp && t.to && t.to !== me.uid) notify(F, db, { to: 'u:' + t.to, kind: 'task', title: `⭐ طلب مهم — ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''}`, url: 'supervision.html#t/' + id, by: me.uid }); re(); } catch (e) { toast(F.authMsg(e), 1); } };
  const sn = host.querySelector('#tkSeen'); if (sn) sn.onclick = async () => { sn.disabled = true; try { await F.updateDoc(F.doc(db, 'tasks', id), { seenAt: Date.now(), seenBy: ctx.byName, log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note: '👁 تمت المشاهدة' }].slice(-80) });
    if (t.to && t.to !== me.uid) notify(F, db, { to: 'u:' + t.to, kind: 'task', title: `👁 المدير شاف تحديثك — ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''} · ${ctx.byName}`, url: 'supervision.html#t/' + id, by: me.uid }); toast('اتبعت للموظف إنك شفت ✓'); re(); } catch (e) { toast(F.authMsg(e), 1); sn.disabled = false; } };
  if (!canEdit) return;
  // v19.11: لوحة «ناقص مستندات»
  const DB = host.querySelector('#tkDocs'), NT = host.querySelector('#tkN'), ld0 = lastDocs(t); let XTRA = ld0 ? ld0.docs.filter(d => !DOCS_REQ.includes(d)) : [];
  if (ld0) DB.querySelectorAll('[data-d]').forEach(c => { c.checked = ld0.docs.includes(DOCS_REQ[+c.dataset.d]); });
  const docsSel = () => [...[...DB.querySelectorAll('[data-d]:checked')].map(c => DOCS_REQ[+c.dataset.d]), ...XTRA];
  const dPaint = () => { DB.querySelector('#dcX').innerHTML = XTRA.map((d, i) => `<span class="dc-t">${esc(d)}<button type="button" data-xr="${i}" title="شيل">✕</button></span>`).join('');
    const L = docsSel(); DB.querySelector('#dcPv').textContent = L.length ? docsMsg(L) : '— علّم على مستند واحد على الأقل —';
    if (st === 'docs' && (!NT.value.trim() || NT.dataset.auto === '1')) { NT.value = L.length ? docsMsg(L) : ''; NT.dataset.auto = '1'; need(); } };
  NT.addEventListener('input', () => { NT.dataset.auto = '0'; });
  const dAdd = () => { const v = DB.querySelector('#dcIn').value.trim(); if (!v) return DB.querySelector('#dcIn').focus(); XTRA.push(v.slice(0, 160)); DB.querySelector('#dcIn').value = ''; dPaint(); DB.querySelector('#dcIn').focus(); };
  DB.querySelector('#dcAdd').onclick = dAdd; DB.querySelector('#dcIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); dAdd(); } };
  DB.addEventListener('change', e => { if (e.target.matches('[data-d]')) dPaint(); });
  DB.querySelector('#dcX').onclick = e => { const b = e.target.closest('[data-xr]'); if (!b) return; XTRA.splice(+b.dataset.xr, 1); dPaint(); };
  DB.querySelector('#dcCp').onclick = async () => { const L = docsSel(); if (!L.length) return toast('علّم على المستندات الناقصة الأول', 1); const tx = docsMsg(L); try { await navigator.clipboard.writeText(tx); } catch (e) { const a = document.createElement('textarea'); a.value = tx; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } toast('اتنسخت الرسالة ✓'); };
  if (st === 'docs') dPaint(); else DB.querySelector('#dcPv').textContent = '— علّم على مستند واحد على الأقل —';
  host.querySelector('.card #tkS').parentElement.addEventListener('click', e => { const b = e.target.closest('.tk-st [data-k]'); if (!b) return; st = b.dataset.k; host.querySelectorAll('.tk-st button').forEach(x => x.classList.toggle('on', x === b));
    DB.hidden = st !== 'docs'; if (st === 'docs') dPaint(); else if (NT.dataset.auto === '1') { NT.value = ''; NT.dataset.auto = '0'; need(); } });
  host.querySelector('#tkGo').onclick = async () => { const note = host.querySelector('#tkN').value.trim(), next = host.querySelector('#tkD').value, rn = toEn(host.querySelector('#tkR').value).replace(/\s/g, ''), rd = host.querySelector('#tkRD').value, sv = toEn(host.querySelector('#tkSv').value).trim().slice(0, 40), svCh = sv !== (t.svcNo || ''); const rqCh = rn !== (t.reqNo || '') || (rn && rd !== (t.date || '')); const old = nst(t.status);
    const E = host.querySelector('#tkE'); E.textContent = ''; host.querySelector('#tkR').classList.remove('bad');
    if (needRq && !rn) { E.textContent = 'اكتب رقم الطلب الأول'; const r = host.querySelector('#tkR'); r.classList.add('bad'); r.focus(); return; }
    const mEl = host.querySelector('#tkM'), mr = mEl ? mEl.value.trim() : '', mrCh = !!mr && mr !== (t.munReply || '');
    if (mEl && st !== 'mun' && !mr) { E.textContent = 'اكتب رد البلدية الأول'; mEl.classList.add('bad'); mEl.focus(); return; }
    const dL = st === 'docs' ? docsSel() : []; if (st === 'docs' && !dL.length) { E.textContent = 'علّم على المستندات الناقصة (واحد على الأقل)'; DB.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (st === old && !note && next === (t.next || '') && !rqCh && !mrCh && !svCh && !PH.length) return toast('مفيش تغيير', 1);
    const b = host.querySelector('#tkGo'); b.disabled = true;
    try { if (rqCh && rn) { try { await setClientStage(ctx, t, rn, rd); } catch (x) { console.warn('stage', x); } }
      if (svCh) { try { await F.updateDoc(F.doc(db, 'clients', String(t.clientNo)), new F.FieldPath('stageSvc', t.stage), sv); } catch (x) { console.warn('svc', x); } }
      let phIds = []; if (PH.length) { b.textContent = '⏳ رفع الصور…'; for (const d of PH) { const r = await F.addDoc(F.collection(db, 'tmedia'), { by: me.uid, task: id, data: d, at: Date.now() }); phIds.push(r.id); } }
      const log = [...(t.log || []), ...(rqCh && rn ? [{ at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note: `${t.reqNo ? 'اتعدّل رقم الطلب ' + t.reqNo + ' ← ' : 'اتكتب رقم الطلب '}${rn}${rd ? ' · ' + rd : ''}` }] : []), ...(mrCh ? [{ at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note: '🏛 رد البلدية: ' + mr }] : []), ...(svCh ? [{ at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note: sv ? `🔢 رقم الخدمة ${sv}` : '🔢 اتشال رقم الخدمة' }] : []), ...(note || st !== old || next !== (t.next || '') || phIds.length ? [{ at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note, next, ...(dL.length ? { docs: dL } : {}), ...(phIds.length ? { ph: phIds } : {}) }] : [])].slice(-80);
      const up = { status: st, next, log, upd: F.serverTimestamp(), updBy: ctx.byName }; if (rqCh && rn) { up.reqNo = rn; up.date = rd; } if (svCh) up.svcNo = sv; if (mrCh) up.munReply = mr; if (st === 'mun' && old !== 'mun') up.munFw = false; if (isDone(st) && !isDone(old)) { if (mgr && mine) Object.assign(up, { confirmed: true, confirmedAt: F.serverTimestamp(), confirmedBy: ctx.byName }); else up.confirmed = false; } // v19.11: المدير لما يخلّص طلب لنفسه بيتعتمد على طول if (!t.to && ctx.emp && !ctx.isOwner && t.from !== me.uid && !mgr) { const mp = meP(ctx); Object.assign(up, { to: me.uid, toName: ctx.byName, toPhone: mp.phone || '', toDept: mp.dept || '' }); }
      await F.updateDoc(F.doc(db, 'tasks', id), up);
      alog(F, db, { act: 'task', txt: `${TST[st][0]} ${ctx.byName}: ${st !== old ? 'غيّر الحالة ← ' + TST[st][1] : rqCh && rn ? 'كتب رقم الطلب ' + rn : 'حدّث الطلب'}`, sub: `${t.stage} — ${t.code || ''} ${t.clientName || ''}${note ? ' · ' + note : ''}`, url: 'supervision.html#t/' + id });
      const url = 'supervision.html#t/' + id, body = `${t.code || ''} ${t.clientName || ''} · ${ctx.byName}${mrCh ? ' · 🏛 ' + mr : ''}${note ? ': ' + note : ''}`;
      const toMun = st === 'mun' && old !== 'mun', toIss = st === 'iss' && old !== 'iss';
      const toArc = st === 'arc' && old !== 'arc';
      const ttl = toArc ? `🗄 ${ctx.byName}: نقل ${t.stage} للأرشيف` : toIss ? `✅ ${ctx.byName}: تم الإصدار — ${t.stage} · جاهز يتبعت للعميل` : toMun ? `🏛 ${ctx.byName}: تم الرفع — ${t.stage} · مستني رد البلدية` : isDone(st) && !isDone(old) ? `${TST[st][0]} ${ctx.byName}: ${TST[st][1]} — ${t.stage} · ${mgr && mine ? 'جاهز يتبعت للعميل' : 'مستني تأكيدك'}` : rqCh && rn && st === old ? `📝 ${ctx.byName} كتب رقم الطلب ${rn} — ${t.stage}` : `${TST[st][0]} ${TST[st][1]} — ${t.stage}`;
      if (t.from && t.from !== me.uid) notify(F, db, { to: 'u:' + t.from, kind: 'task', title: ttl, body, url, by: me.uid });
      if ((isDone(st) && !isDone(old)) || toMun) notifyMgrs(ctx, t, ttl, body, url);
      if (t.to && t.to !== me.uid) notify(F, db, { to: 'u:' + t.to, kind: 'task', title: `💬 ${ctx.byName} ردّ على طلب ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''}${note ? ' · ' + note : ''}`, url, by: me.uid });
      noteDepts(ctx, `${TST[st][0]} ${ctx.byName}: ${TST[st][1]} — ${t.stage}`, `${t.code || ''} ${t.clientName || ''}${note ? ' · ' + note : ''}`, url);
      PH.length = 0; toast(toArc ? 'اتحفظ ✓ — اتنقلت لـ «🗄 الأرشيف»' : toIss ? 'اتحفظ ✓ — في «🗄 الأرشيف» وجاهز يتبعت للعميل' : toMun ? 'اتحفظ ✓ — راح للمدير في «انتظار رد البلدية»' : isDone(st) && !isDone(old) && !mgr ? 'اتحفظ ✓ — اتبعت لمدير القسم للتأكيد' : isDone(st) && !isDone(old) && mine ? (st === 'occ' ? 'اتحفظ ✓ — في «🏠 تم إصدار شهادة الإشغال»' : 'اتحفظ ✓ — في «🗄 الأرشيف»') : 'اتحفظ ✓'); if (dL.length && note) JUST_DOCS = id; re(); } catch (e) { toast(F.authMsg(e), 1); b.disabled = false; b.textContent = '💾 حفظ'; } };
  // v19.44: صور مع الملاحظة — 📷 كاميرا أو 🖼 معرض (بتتصغّر قبل الرفع)
  const PH = []; const th = host.querySelector('#tkTh');
  const thPaint = () => { th.innerHTML = PH.map((d, i) => `<span class="tk-t"><img src="${d}" alt=""><button type="button" data-rx="${i}" title="شيل">✕</button></span>`).join(''); };
  th.onclick = e => { const x = e.target.closest('[data-rx]'); if (x) { PH.splice(+x.dataset.rx, 1); thPaint(); } };
  host.querySelector('.tk-ph').onclick = e => { const b = e.target.closest('[data-ph]'); if (!b) return; if (PH.length >= PH_MAX) return toast(`لحد ${PH_MAX} صور بس`, 1);
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (b.dataset.ph === 'cam') inp.setAttribute('capture', 'environment'); else inp.multiple = true;
    inp.onchange = async () => { for (const f of [...inp.files].slice(0, PH_MAX - PH.length)) { try { PH.push(await shrinkPh(f)); } catch (x) { toast('الصورة دي مش راضية تتفتح', 1); } } thPaint(); }; inp.click(); };
}
const PH_MAX = 6;
function shrinkPh(f) { return new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let d = c.toDataURL('image/jpeg', .74); if (d.length > 900000) d = c.toDataURL('image/jpeg', .55); res(d); }; im.onerror = e => { URL.revokeObjectURL(u); rej(e); }; im.src = u; }); }
const TMC = {};
function loadThumbs(box, ctx) { box.querySelectorAll('[data-tm]').forEach(async b => { const id = b.dataset.tm, i = b.querySelector('img'); try { if (!TMC[id]) { const d = await ctx.F.getDoc(ctx.F.doc(ctx.db, 'tmedia', id)); TMC[id] = d.exists() ? d.data().data : ''; } if (TMC[id]) i.src = TMC[id]; else b.classList.add('gone'); } catch (e) { b.classList.add('gone'); } }); }
function photoView(L, cur) { let i = Math.max(0, L.indexOf(cur)); const ov = document.createElement('div'); ov.className = 'tk-lb'; const show = () => { ov.innerHTML = `<img src="${L[i]}" alt=""><button type="button" class="tk-lbx" aria-label="قفل">✕</button>${L.length > 1 ? `<button type="button" class="tk-lbn p">›</button><button type="button" class="tk-lbn n">‹</button><small>${i + 1} / ${L.length}</small>` : ''}`; };
  show(); document.body.appendChild(ov); ov.onclick = e => { if (e.target.closest('.tk-lbn')) { i = (i + (e.target.closest('.p') ? -1 : 1) + L.length) % L.length; show(); return; } if (e.target.tagName !== 'IMG') ov.remove(); }; }
// v18: رسالة العميل على حسب الحالة — بتتعدّل قبل الإرسال، وتتبعت رسالة واتساب أو خطاب PDF بلوجو الشركة
const reqName = s => /^طلب/.test(String(s || '').trim()) ? String(s).trim() : 'طلب ' + String(s || '').trim();
const CLINE = { new: s => `نفيدكم بأنه تم استلام *${s}* وسيتم البدء فيه`, nstart: s => `نفيدكم بأن *${s}* لم يبدأ بعد وسيتم البدء فيه قريباً`, cont: s => `نفيدكم بأنه جاري العمل على *${s}*`, study: s => `نفيدكم بأن *${s}* تحت الدراسة`,
  docs: s => `نفيدكم بأن *${s}* يحتاج استكمال بعض المستندات`, att: s => `نفيدكم بأن *${s}* يحتاج استكمال المرفقات`, visit: s => `نفيدكم بأن *${s}* بانتظار زيارة الموقع`, loc: s => `نفيدكم بأن *${s}* بانتظار تحديد الموقع من المراقب`, bone: s => `نفيدكم بأنه جاري استكمال مراحل العظم الخاصة بـ *${s}*`, fin: s => `نفيدكم بأنه جاري استكمال مراحل التشطيب الخاصة بـ *${s}*`, arc: s => `نفيدكم بأنه تم الانتهاء من *${s}*`,
  up: s => `نفيدكم بأنه تم رفع *${s}* على منصة بلدي`, mun: s => `نفيدكم بأنه تم رفع *${s}* على منصة بلدي وبانتظار رد البلدية`, iss: s => `نفيدكم بأنه تم إصدار *${s}*`, rep: s => `نفيدكم بأنه تم تحرير التقرير الفني الخاص بـ *${s}*`, occ: s => `نفيدكم بأنه تم إصدار شهادة الإشغال الخاصة بـ *${s}*`, rej: s => `نفيدكم بأن *${s}* تم رفضه وجاري المعالجة` };
export const clientMsg = t => `السلام عليكم ورحمة الله\n${GR.greet(t.clientName || '', t.salut)}\n\n${(CLINE[nst(t.status)] || CLINE.up)(reqName(t.stage))}${t.reqNo ? `\nرقم الطلب: *${t.reqNo}*` : ''}\nرقم المشروع: *${t.code || ''}*\n\nلأي استفسار يسعدنا تواصلكم.\n\n*${OFFICE_NAME}*`;
const plain = x => String(x || '').replace(/\*/g, '');
// الخطاب: ترويسة بلوجو الشركة + الكلام + جدول البيانات (بيتحوّل لصورة ثم PDF A4 بالطول)
// v19.3: الخطاب بيتبني من النص المتعدّل نفسه — «رقم الطلب: …» وأخواتها بتروح الجدول، والباقي هو الكلام (*عريض*)
function letterEl(t, txt) { const d = new Date(), ds = d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }), st0 = stOf(t);
  const kv = {}, keep = []; let to = t.clientName || '', sal = t.salut || ''; String(txt || '').split('\n').forEach(l => { const x = l.trim(); let m;
    if ((m = x.match(/^(رقم الطلب|رقم المشروع|المرحلة|الحالة|تاريخ الرفع)\s*[:：]\s*(.*)$/))) { kv[m[1]] = plain(m[2]).trim(); return; }
    if ((m = x.match(/^(الأستاذ|المهندس|الدكتور|السادة)(?:\s*المكرم)?\s*\/\s*(.*?)(\s*—?\s*المحترمين)?$/))) { to = plain(m[2]).trim(); sal = { 'الأستاذ': 'ust', 'المهندس': 'eng', 'الدكتور': 'dr', 'السادة': 'co' }[m[1]]; return; }
    if (/^السلام عليكم/.test(x) || /^لأي استفسار/.test(x) || /الشمراني للاستشارات/.test(x)) return; keep.push(l); });
  const body = keep.join('\n').replace(/\n{3,}/g, '\n\n').trim(), rich = v => esc(v).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const code = 'رقم المشروع' in kv ? kv['رقم المشروع'] : '', req = 'رقم الطلب' in kv ? kv['رقم الطلب'] : '', stg = kv['المرحلة'] || t.stage || '', stt = kv['الحالة'] || `${st0[0]} ${st0[1]}`, dt = kv['تاريخ الرفع'] || t.date || '';
  const st = [stt, '']; t = { ...t, clientName: to, code, reqNo: req, stage: stg, date: dt };
  const el = document.createElement('div'); el.className = 'lt-page'; el.setAttribute('dir', 'rtl');
  el.innerHTML = `<div class="lt-hd"><img src="${new URL('assets/img/mark.png', ROOT).href}" alt=""><div><b>شركة سعد مفرح الشمراني</b><small>للاستشارات الهندسية</small></div><span class="lt-dt">${esc(ds)}</span></div>
    <p class="lt-to">${esc(GR.greet(t.clientName, sal))}</p><p>السلام عليكم ورحمة الله وبركاته،</p><div class="lt-body">${rich(body)}</div>
    <table class="lt-t">${t.code ? `<tr><td>رقم المشروع</td><td><b dir="ltr">${esc(t.code)}</b></td></tr>` : ''}<tr><td>المرحلة</td><td>${esc(t.stage || '')}</td></tr>${t.reqNo ? `<tr><td>رقم الطلب</td><td><b dir="ltr">${esc(t.reqNo)}</b></td></tr>` : ''}<tr><td>الحالة</td><td>${esc(st[0])}</td></tr>${t.date ? `<tr><td>تاريخ الرفع</td><td dir="ltr">${esc(t.date)}</td></tr>` : ''}</table>
    <p>ولأي استفسار يسعدنا تواصلكم، وتفضلوا بقبول فائق الاحترام والتقدير،</p><p class="lt-sg"><b>شركة سعد مفرح الشمراني للاستشارات الهندسية</b></p>
    <div class="lt-ft">الرياض – حي العارض – شارع ريحانة بنت زيد · واتساب واتصال 0570086833 · s3adalshomrani2022@gmail.com</div>`;
  return el; }
export async function sendClient(t, ctx, done, opt = {}) {
  const { F, db, toast, me } = ctx; let ph = '', had = false, grp = ''; try { const s = await F.getDoc(F.doc(db, 'clients', String(t.clientNo))); ph = s.exists() ? String(s.data().phones || '').split(/[,،\s]+/).find(x => toEn(x).replace(/\D/g, '').length >= 9) || '' : ''; had = !!ph; grp = s.exists() ? s.data().waGroup || '' : ''; } catch (e) { }
  const WT = await import('./watarget.js?v=20.94'); // v19.17: رقم العميل أو جروب
  const ldS = !opt.text && nst(t.status) === 'docs' ? lastDocs(t) : null; if (ldS) opt = { text: entryMsg(t, ldS), li: (t.log || []).lastIndexOf(ldS) }; // v19.11: ناقص مستندات ⇒ القايمة نفسها
  const full = mgrOf(ctx, t); // الموظف: بيتسجّل في السجل بس (sentAt/رقم العميل للمدير)
  const orig = opt.text || clientMsg(t), st = stOf(t); let mode = 'msg';
  const M = modal(`<h3>📤 ابعت للعميل</h3><p class="hint"><b>${esc(t.stage)}</b>${t.reqNo ? ` · طلب <b dir="ltr">${esc(t.reqNo)}</b>` : ''} · ${esc(t.code || '')} ${esc(t.clientName || '')} · الحالة: ${st[0]} ${esc(st[1])}</p>
    <div class="sc-mode" id="scMd"><button type="button" data-m="msg" class="on">💬 رسالة واتساب</button><button type="button" data-m="pdf">📄 ملف PDF بلوجو الشركة</button></div>
    <div class="fld"><label>💬 الإرسال لـ</label>${WT.html('scWt', { phone: ph, group: grp })}</div>
    <div class="fld" id="scPF"><label>📱 رقم واتساب العميل${had ? '' : ' (هيتحفظ في ملفه)'}</label><input class="in" id="scP" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(ph)}"></div>
    <div class="fld"><label>✏️ الكلام — عدّل فيه زي ما تحب</label><textarea class="in sc-msg" id="scM" rows="10" maxlength="1500">${esc(orig)}</textarea></div>
    <div id="scPv" class="sc-pv" hidden></div><p class="err" id="scE"></p>
    <div class="xl-acts"><button class="btn btn-ok" id="scGo">💬 إرسال واتساب</button><button class="btn btn-ghost" id="scDl" hidden>⬇ تنزيل الملف</button><button class="btn btn-ghost" id="scR">↺ رجّع النص الأصلي</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const wt = WT.bind(M.ov, 'scWt', v => { M.$('#scPF').hidden = v === 'g'; }); const G = () => wt() === 'g';
  const T = M.$('#scM'); setTimeout(() => { T.focus(); T.setSelectionRange(0, 0); T.scrollTop = 0; }, 60);
  const pv = () => { const box = M.$('#scPv'); box.hidden = mode !== 'pdf'; if (mode === 'pdf') { box.innerHTML = ''; const el = letterEl(t, T.value); box.appendChild(el); } };
  M.$('#scMd').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; M.$$('#scMd button').forEach(x => x.classList.toggle('on', x === b)); M.$('#scGo').textContent = mode === 'pdf' ? '📄 إرسال PDF واتساب' : '💬 إرسال واتساب'; M.$('#scDl').hidden = mode !== 'pdf'; pv(); };
  let pvT = 0; T.oninput = () => { if (mode === 'pdf') { clearTimeout(pvT); pvT = setTimeout(pv, 200); } };
  M.$('#scR').onclick = () => { T.value = orig; T.focus(); pv(); };
  const fname = () => `خطاب ${t.code || ''} ${t.stage || ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
  const mkPdf = async () => { const PS = await import('./pdfshare.js?v=20.94'); const el = letterEl(t, T.value), wr = document.createElement('div'); wr.className = 'lt-off'; wr.appendChild(el); document.body.appendChild(wr); try { await new Promise(r => setTimeout(r, 150)); return await PS.makePdf(el, false); } finally { wr.remove(); } };
  const logSent = async (txt, how) => { const p = G() ? '' : toEn(M.$('#scP').value).replace(/\D/g, ''); if (G()) how += ' — جروب';
    if (full && p.length >= 9 && (!had || toEn(ph).replace(/\D/g, '') !== p)) { try { await F.updateDoc(F.doc(db, 'clients', String(t.clientNo)), { phones: had ? `${ph}, ${p}` : p }); } catch (e) { } }
    const log = [...(t.log || [])]; if (opt.li != null && log[opt.li]) log[opt.li] = { ...log[opt.li], sent: Date.now() };
    log.push({ at: Date.now(), by: me.uid, byName: ctx.byName, status: nst(t.status), note: `📤 اتبعت للعميل (${how})${txt !== orig ? ' — نص متعدّل' : ''} — ${opt.li != null ? 'بند من السجل' : st[1]} — بواسطة ${ctx.byName}` });
    const up = { log: log.slice(-80), upd: F.serverTimestamp() }; if (full) Object.assign(up, { sentAt: F.serverTimestamp(), sentBy: ctx.byName, arcOut: false });
    try { await F.updateDoc(F.doc(db, 'tasks', t.id), up); toast('اتسجّل إنه اتبعت للعميل ✓'); if (full && nst(t.status) === 'occ' && t.confirmed) accAuto(ctx, t); } catch (e) { toast(full ? F.authMsg(e) : 'اتبعت ✓ (ماتسجّلش في السجل — الطلب متقفل)', !full ? 0 : 1); }
    done && done(); };
  M.$('#scDl').onclick = async () => { const b = M.$('#scDl'); b.disabled = true; try { const PS = await import('./pdfshare.js?v=20.94'); PS.download(await mkPdf(), fname()); } catch (e) { toast(e.message || 'تعذّر عمل الـ PDF', 1); } b.disabled = false; };
  M.$('#scGo').onclick = async () => {
    const p = toEn(M.$('#scP').value).replace(/\D/g, ''), txt = T.value.trim(); if (!G() && p.length < 9 && mode === 'msg') { M.$('#scE').textContent = 'اكتب رقم واتساب العميل أو اختار «👥 جروب»'; return M.$('#scP').focus(); } if (!txt) return T.focus();
    if (mode === 'msg') { const L = WT.url(G() ? '' : p, txt); const w = window.open(L, WA_WIN); M.close(); if (!w) location.href = L; return logSent(txt, 'رسالة واتساب'); }
    const PS = await import('./pdfshare.js?v=20.94'); const b = M.$('#scGo'); b.disabled = true; b.textContent = '⏳ بيتجهّز الملف…';
    const short = `السلام عليكم ورحمة الله\nمرفق خطاب بخصوص ${reqName(t.stage)}${t.reqNo ? ' رقم ' + t.reqNo : ''} — مشروع ${t.code || ''}\n\n${OFFICE_NAME}`;
    const touch = PS.isTouch(), canFiles = !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'a.pdf', { type: 'application/pdf' })] }));
    const w = !(touch && canFiles) && (G() || p.length >= 9) ? window.open('', WA_WIN) : null;
    try { const blob = await mkPdf();
      if (touch && canFiles) { try { await navigator.share({ files: [new File([blob], fname(), { type: 'application/pdf' })], text: short, title: fname() }); } catch (e) { if (e && e.name === 'AbortError') { b.disabled = false; b.textContent = '📄 إرسال PDF واتساب'; return; } PS.download(blob, fname()); toast('اتنزّل الملف — ابعته من واتساب', 1); } }
      else { PS.download(blob, fname()); if (w) w.location.href = WT.url(G() ? '' : p, short); toast(G() ? 'اتنزّل الملف — اختار الجروب في واتساب واسحب الملف جوه' : 'اتنزّل الملف — اسحبه جوه شات العميل وابعته', 1); }
      M.close(); logSent(txt, 'PDF'); } catch (e) { if (w) w.close(); toast(e.message || 'تعذّر عمل الـ PDF', 1); b.disabled = false; b.textContent = '📄 إرسال PDF واتساب'; } };
}

/* ---------- 📋 متابعة الطلبات: اللي عملته · ردود الموظفين · مكتملة ابعتها للعميل ---------- */
async function loadTasks(ctx, keepArc) { const { F, db, me } = ctx; const all = canWork(ctx), mq = F.query(F.collection(db, 'tasks'), F.where('to', '==', me.uid), F.limit(300));
  // v18.3: طلباتي اللي باسمي بتيجي في طلب لوحدها — علشان ماتقعش من الحد لو الطلبات كتير
  const [a, b] = await Promise.all([all ? LQ(F, 'tasks:2000', F.query(F.collection(db, 'tasks'), F.limit(2000))) : null, LQ(F, 'tasks:to300:' + me.uid, mq).catch(e => { if (!all) throw e; return null; })]);
  const M = new Map(); [a, b].forEach(s => s && s.docs.forEach(d => M.set(d.id, { id: d.id, ...d.data() })));
  return [...M.values()].filter(t => keepArc || !t.archived).sort((a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at))); }
let FL_PREV = 0, FL_ME = '';
const isNewC = t => FL_PREV && (ms(t.upd) || 0) > FL_PREV && t.updBy && t.updBy !== FL_ME;
// v18.2: شريط «المدير شاف» عند الموظف — رمادي لحد ما المدير يدوس «شُفت»، وبعدها أخضر منوّر لحد ما الموظف يفتح الطلب
const hmT = v => new Date(+v).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
const seenBar = (t, opened) => { if (!empLast(t)) return ''; if (newUpd(t)) return '<span class="sb-bar wait">⏳ المدير لسه ما شافش آخر تحديث</span>'; if (!+t.seenAt) return '';
  const on = !opened && +t.seenAt > (+ls('sh.sack.' + t.id) || 0); return `<span class="sb-bar seen ${on ? 'on' : ''}">${on ? '<i class="sb-dot"></i>' : ''}👁 المدير${t.seenBy ? ' (' + esc(t.seenBy) + ')' : ''} شاف تحديثك <small>${hmT(t.seenAt)}</small></span>`; };
// v19: لون لكل نوع معاملة — إشراف · صب · مراحل التنفيذ · التسليم · الإشغال
export const TYPES = { sup: ['📋', 'إشراف'], pour: ['🏗', 'صب'], exec: ['🧱', 'تنفيذ'], hand: ['🔑', 'تسليم'], occ: ['🏠', 'إشغال'] };
export const typeOf = st => { const s = String(st || ''); return /إشغال|اشغال|شهاد/.test(s) ? 'occ' : /تسليم/.test(s) ? 'hand' : /صب/.test(s) ? 'pour' : /نهاية|بلاط|واجه|تمديد|عظم|عزل|نوافذ/.test(s) ? 'exec' : 'sup'; };
const tyChip = t => { const k = typeOf(t.stage); return `<span class="ty-c ty-${k}">${TYPES[k][0]} ${TYPES[k][1]}</span>`; };
const SEL = new Set();
// v19.7: فلتر «حسب الإشعار» — عناوين عمود «الإشعار» في شيت البلدية ⇒ المراحل اللي تحتها
const NOTI = [['أعمال تجهيز الموقع', /تجهيز/], ['بدء المشروع', /بدء المشروع/], ['قبل صب الأساسات', /[أا]ساسات/], ['قبل صب الميدات', /الميدات/], ['قبل صب سقف كل دور', /صب سقف/],
  ['نهاية أعمال العظم وبداية أعمال التمديدات الإلكتروميكانيك', /العظم/], ['نهاية أعمال الواجهات وبداية أعمال العزل', /الواجهات|العزل/], ['نهاية أعمال التمديد للأعمال الإلكتروميكانيك', /نهاية (ال)?تمديد/],
  ['أعمال البلاط وتركيب النوافذ والأبواب', /البلاط|النوافذ/], ['التسليم النهائي', /التسليم/], ['إصدار شهادة الإشغال', /[إا]شغال|شهاد/]];
const card = (t, extra = '', cls = '', my = false, ck = false) => { const s = STL(t), l = lastLog(t); return `<div class="fl-c ty-${typeOf(t.stage)} ${late(t) ? 'late' : ''} ${t.imp ? 'imp' : ''} ${cls}" data-id="${esc(t.id)}">${ck ? `<label class="fl-ck" title="اختيار"><input type="checkbox" data-ck="${esc(t.id)}" ${SEL.has(t.id) ? 'checked' : ''}></label>` : ''}<a class="fl-m" href="#t/${esc(t.id)}"><span class="cno yc">${esc(t.code || '')}</span><b>${esc(t.stage)} <span dir="ltr">${esc(t.reqNo || '')}</span> ${tyChip(t)}</b>${t.svcNo ? `<span class="fl-sv">🔢 خدمة <b dir="ltr">${esc(t.svcNo)}</b></span>` : ''}${t.xlAuto ? `<span class="fl-sv">📊 من شيت الإكسل${t.note ? ' · ' + esc(t.note.replace(/^آخر مرحلة في الشيت — /, '')) : ''}</span>` : t.reqNo ? '' : '<span class="nr-w">⚠️ رقم الطلب لسه متسجلش</span>'}<span class="fl-cn">${esc(t.clientName || '')}${impB(t)}${isNewC(t) ? ' <span class="fl-bd new-b">🆕 جديد</span>' : ''}</span>
  <span class="fl-s"><b class="st-b sb-${stG(t)}">${s[0]} ${esc(s[1])}</b>${t.toName ? ' · مع ' + esc(t.toName) : ''} · ${ago(t)}${late(t) ? ' · <em>⏰ متأخر</em>' : ''}</span>${my ? '' : wasSeen(t) ? `<span class="fl-bd seen-b">👁 اتشاف${t.seenBy ? ' — ' + esc(t.seenBy) : ''} · ${hmT(t.seenAt)}</span>` : ''}${l.note ? `<span class="fl-l">«${esc(String(l.note).slice(0, 90))}» — ${esc(l.byName || '')}</span>` : ''}${my ? seenBar(t) : ''}</a>${extra}</div>`; };
const byImp = (a, b) => (b.imp ? 1 : 0) - (a.imp ? 1 : 0);
// v19.3: لون الحالة — أحمر مرفوض · أخضر منجز · أصفر مستني حاجة · برتقالي شغّال · أزرق جديد
const stG = t => { const k = nst(t.status); return k === 'arc' ? 'a' : k === 'rej' ? 'r' : DONE_ST.includes(k) ? 'g' : ['docs', 'att', 'visit', 'loc', 'mun'].includes(k) ? 'y' : ['cont', 'study', 'bone', 'fin'].includes(k) ? 'o' : 'b'; };
const noteDone = (uid, id) => { try { return !!JSON.parse(ls('sh.noteDone.' + uid) || '{}')[id]; } catch (e) { return false; } };
const setNoteDone = (uid, id) => { let P = {}; try { P = JSON.parse(ls('sh.noteDone.' + uid) || '{}'); } catch (e) { } P[id] = Date.now(); ls('sh.noteDone.' + uid, JSON.stringify(P)); };
async function loadNotes(ctx) { const { F, db, me } = ctx; try { const s = await LQ(F, 'nt:u:' + me.uid, F.query(F.collection(db, 'notifs'), F.where('to', '==', 'u:' + me.uid)));
  return s.docs.map(d => ({ id: 'n' + d.id, ...d.data() })).filter(x => x.kind === 'note').map(x => ({ id: x.id, _note: true, toDept: 'x', title: x.title, text: x.body, url: x.url, at: x.at, upd: x.at })); } catch (e) { return []; } }
const noteCard = t => `<div class="fl-c nt-card" data-id="${esc(t.id)}"><a class="fl-m" href="${esc(t.url || '#')}"><b>📝 ${esc(String(t.title || '').replace(/^📝\s*/, ''))}</b><span class="fl-s">${esc(ago(t))}</span><span class="nt-q">«${esc(t.text || '')}»</span></a><div class="fl-a"><a class="btn btn-ghost sm" href="${esc(t.url || '#')}">فتح التقرير</a><button class="btn btn-ok sm" data-a="nok">✅ تمام</button></div></div>`;
// ===== v19.12: اختيار البنود + «لمين» + إنشاء الطلبات (إضافة عميل · كل المشاريع) =====
let STAGE_LIST = []; export const setStages = L => { STAGE_LIST = (L || []).filter(Boolean); };
export function stagePicker(host, pre = []) { if (!host) return () => []; const L = STAGE_LIST.length ? STAGE_LIST : ['طلب إشراف', 'التسليم النهائي', 'مرحلة الإشغال / الشهادة'];
  host.innerHTML = `<div class="sp-top"><button type="button" class="btn btn-ghost sm" data-sp="all">☑️ تحديد الكل</button><button type="button" class="btn btn-ghost sm" data-sp="none">مسح الاختيار</button><b class="sp-n"></b></div><div class="sp-l">${L.map(k => `<label class="sp-i ty-${typeOf(k)}"><input type="checkbox" value="${esc(k)}" ${pre.includes(k) ? 'checked' : ''}><span>${TYPES[typeOf(k)][0]} ${esc(k)}</span></label>`).join('')}</div>`;
  const get = () => [...host.querySelectorAll('.sp-l input:checked')].map(i => i.value); const cnt = () => { const n = get().length; host.querySelector('.sp-n').textContent = n ? `✓ ${n} ${n === 1 ? 'بند' : 'بنود'}` : 'لسه مختارتش بنود'; };
  host.onclick = e => { const b = e.target.closest('[data-sp]'); if (!b) return; host.querySelectorAll('.sp-l input').forEach(i => i.checked = b.dataset.sp === 'all'); cnt(); }; host.onchange = cnt; cnt(); return get; }
const MGRS_ID = '@mgrs';
export async function whoPicker(host, ctx, { dept = STRUCT, def = 'mgrs' } = {}) { const { F, db } = ctx; const P = await loadPeople(F, db), mgrs = P.filter(p => p.mgr === dept);
  const mgrO = { id: MGRS_ID, name: mgrs.length ? `👔 ${mgrs.length > 1 ? 'مديري' : 'مدير'} قسم ${dept === STRUCT ? 'الإتمام' : dept}${mgrs.length === 1 ? ' — ' + mgrs[0].name : ''}` : `👥 قسم ${dept === STRUCT ? 'الإتمام' : dept} كله (لسه مفيش مدير)`, dept };
  const DL = [...new Set([...DEPTS_NOTE, ...P.map(p => p.dept || '').filter(Boolean)])]; const G = [['🎯 الأساسي', [mgrO]], [ME_G, [meP(ctx)]], ...DL.map(d => [d, P.filter(p => p.dept === d && p.id !== ctx.me.uid)]).filter(x => x[1].length)];
  const TO = ddPick(host, { groups: G, ph: '👤 لمين؟', all: true }); if (def === 'me') TO.set && TO.set(meP(ctx)); else TO.set && TO.set(mgrO);
  return () => { const v = TO.get(); if (!v || v.id === MGRS_ID) return mgrs.length === 1 ? { ...mgrs[0], kind: 'p' } : mgrs.length ? { kind: 'mgrs', dept, list: mgrs } : { kind: 'all', dept }; if (v === '*') return { kind: 'all', dept: 'الكل' }; return { ...v, kind: 'p', dept0: dept }; }; }
export async function createTasks(ctx, c, stages, who, imp, why = '') { const { F, db, me } = ctx; const from = meP(ctx), code = c.code || ctx.code || '', ids = [];
  const tgt = who.kind === 'p' ? { to: who.id, toName: who.name, toPhone: who.phone || '', toDept: who.dept || who.dept0 || '', toMgr: false } : who.kind === 'mgrs' ? { to: '', toName: 'مديري القسم', toPhone: '', toDept: who.dept, toMgr: true } : { to: '', toName: 'القسم كله', toPhone: '', toDept: who.dept, toMgr: false };
  for (const k of (stages.length ? stages : ['متابعة المشروع'])) { const id = reqId(c.no, k), ref = F.doc(db, 'tasks', id); let ex = null; try { const d = await F.getDoc(ref); ex = d.exists() ? d.data() : null; } catch (e) { }
    const ent = { at: Date.now(), by: me.uid, byName: ctx.byName, status: ex ? nst(ex.status) : 'new', note: `${why || 'اتطلب'} — ${tgt.toName}` };
    if (ex && !ex.archived) await F.updateDoc(ref, { ...tgt, imp: !!imp || !!ex.imp, from: me.uid, fromName: from.name, fromPhone: from.phone || '', log: [...(ex.log || []), ent].slice(-80), upd: F.serverTimestamp() });
    else await F.setDoc(ref, { clientNo: c.no, code, clientName: c.name || '', stage: k, reqNo: '', date: '', ...tgt, from: me.uid, fromName: from.name, fromPhone: from.phone || '', note: '', status: 'new', next: '', imp: !!imp, archived: false, log: [ent], at: F.serverTimestamp(), upd: F.serverTimestamp() });
    ids.push(id); }
  const title = `${imp ? '⭐ مهم — ' : '📌 '}${ids.length} ${ids.length === 1 ? 'طلب جديد' : 'طلبات جديدة'} — ${c.name || ''}`, body = `${code} · ${(stages.length ? stages : ['متابعة المشروع']).slice(0, 5).join('، ')}${stages.length > 5 ? ' …' : ''} · من ${from.name}`, url = 'supervision.html#c/' + c.no;
  if (who.kind === 'p') { if (who.id !== me.uid) notify(F, db, { to: 'u:' + who.id, kind: 'task', title, body, url, by: me.uid }); } else if (who.kind === 'mgrs') who.list.forEach(m => notify(F, db, { to: 'u:' + m.id, kind: 'task', title, body, url, by: me.uid })); else (who.dept === 'الكل' ? DEPTS_NOTE : [who.dept]).forEach(d => notify(F, db, { to: 'd:' + d, kind: 'task', title, body, url, by: me.uid }));
  return ids; }
export async function assignModal(ctx, clients, { done, dept = STRUCT } = {}) { const { toast } = ctx;
  const M = modal(`<h3>↪️ وجّه ${clients.length === 1 ? 'المشروع' : clients.length + ' مشاريع'}</h3><p class="hint">${esc(clients.slice(0, 8).map(c => (c.code ? c.code + ' ' : '') + c.name).join('، '))}${clients.length > 8 ? ' …' : ''}</p>
    <div class="fld"><label>👤 لمين؟</label><div id="amWho"></div></div><div class="fld"><label>📋 المراحل اللي هيحتاجها <small class="hint">(لو مختارتش هيتعمل طلب «متابعة المشروع»)</small></label><div id="amStg"></div></div>
    <label class="ak-wa ak-imp"><input type="checkbox" id="amImp"> ⭐ مهم</label><label class="ak-wa"><input type="checkbox" id="amWa"> 📲 واتساب كمان</label><div class="xl-acts"><button class="btn btn-red" id="amGo">↪️ وجّه</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const getW = await whoPicker(M.$('#amWho'), ctx, { def: 'me', dept }), getS = stagePicker(M.$('#amStg'));
  M.$('#amGo').onclick = async () => { const who = getW(), st = getS(), imp = M.$('#amImp').checked, wa = M.$('#amWa').checked && who.kind === 'p' && who.phone && who.id !== ctx.me.uid; const b = M.$('#amGo'); b.disabled = true; b.textContent = '⏳ …'; const w = wa ? window.open('', WA_WIN) : null; let n = 0;
    try { for (const c of clients) { n += (await createTasks(ctx, c, st, who, imp, '↪️ اتوجّه')).length; }
      if (w) w.location.href = `https://wa.me/${waNo(who.phone)}?text=${encodeURIComponent(`السلام عليكم ${eng(who.name)}\nاتوجّهلك ${n} طلب على ${clients.length} مشروع:\n${clients.slice(0, 10).map(c => '• ' + (c.code || '') + ' ' + c.name).join('\n')}\n\nافتح «مهامي»: ${new URL('supervision.html#my', ROOT).href}`)}`;
      M.close(); toast(`اتعمل ${n} طلب ✓`); done && done(); } catch (e) { if (w) w.close(); toast(F_msg(ctx, e), 1); b.disabled = false; b.textContent = '↪️ وجّه'; } }; }
const F_msg = (ctx, e) => ctx.F.authMsg ? ctx.F.authMsg(e) : String(e && e.message || e);
const STF = () => { const O = Object.keys(TST).filter(k => !DONE_ST.includes(k)), D = Object.keys(TST).filter(k => DONE_ST.includes(k));
  return `<option value="">🚦 كل الحالات</option><option value="open">⏳ كل اللي لسه شغّالين</option><option value="done">✅ كل المنجز</option><optgroup label="لسه شغّالين">${O.map(k => `<option value="s:${k}">${TST[k][0]} ${esc(TST[k][1])}</option>`).join('')}</optgroup><optgroup label="منجزة">${D.map(k => `<option value="s:${k}">${TST[k][0]} ${esc(TST[k][1])}</option>`).join('')}</optgroup>`; };
const clientsCache = () => { try { const c = JSON.parse(localStorage.getItem('sh.clients2') || 'null'); return (c && c.list) || null; } catch (e) { return null; } };
export async function vFollow(host, ctx, tab, dept) {
  const SK = 'sh.fl:' + location.hash + ':' + (dept || ''), SV = (() => { try { return JSON.parse(sessionStorage.getItem(SK) || '{}'); } catch (e) { return {}; } })(); if (!tab && SV.tab) tab = SV.tab; // v19.17: التبويب والبحث بيرجعوا زي ما كانوا
  const { F, db, me, toast } = ctx; const emp = !isBoss(ctx), myDept = (ctx.emp && ctx.emp.dept) || '';
  const mine = t => t.to === me.uid || (!t.to && (t.toMgr ? mgrDept(ctx) === (t.toDept || '') : DEPTS_NOTE.includes(myDept) && ([myDept, 'الكل'].includes(t.toDept || '') || deptAll(t)))); // v19.12: «مديري القسم» بس
  const scope = t => mgrOf(ctx, t) || t.to === me.uid; const inDept = t => !dept || (dept === STRUCT ? [STRUCT, 'الكل'].includes(t.toDept || '') || deptAll(t) : t.toDept !== STRUCT); // v18.3: الإشراف = كل طلباتي ما عدا اللي للإنشائي
  const seenB = t => newUpd(t) && t.to !== me.uid ? '<button class="btn btn-blue sm" data-a="seen">👁 شُفت التحديث</button>' : '';
  const mgrX = t => mgrOf(ctx, t) && needConfirm(t) ? '<div class="fl-a">' + (newUpd(t) && t.to !== me.uid ? '<span class="fl-bd new-b">🆕 تحديث جديد من الموظف</span>' : '') + seenB(t) + '<button class="btn btn-ok sm" data-a="ok">✅ تأكيد</button><button class="btn btn-ghost sm" data-a="back">🔁 رجّعه</button><button class="btn btn-blue sm" data-a="fw">↪️ حوّل لموظف</button><a class="btn btn-ghost sm" data-a="rep">💬 رد</a></div>' : mgrOf(ctx, t) && newUpd(t) && t.to !== me.uid ? '<div class="fl-a"><span class="fl-bd new-b">🆕 تحديث جديد من الموظف</span>' + seenB(t) + '<button class="btn btn-blue sm" data-a="fw">↪️ حوّل لموظف</button><a class="btn btn-ghost sm" data-a="rep">💬 رد</a></div>' : '';
  // v18.1: «📋 مهامي» (الطلبات اللي اتبعتتلي): المهام ← المنجزة (لما أخلّص) ← المعلّقة (لما المدير يشوف) ← تختفي لما يعتمد
  const MY = {
    mt: { g: 'my', t: '📌 المهام', f: t => mine(t) && OPEN(t.status) && !isMun(t), sort: (a, b) => byImp(a, b) || (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at)), x: t => isMun(t) ? `<div class="fl-a"><span class="fl-bd mun-b">🏛 روح البلدية وهات الرد${t.fromName ? '' : ''}</span></div>` : !empLast(t) ? '<div class="fl-a"><span class="fl-bd new-b">🆕 جديد — لسه ما بدأتش</span></div>' : '' },
    md: { g: 'my', t: '✅ المهام المنجزة', f: t => mine(t) && needConfirm(t) && newUpd(t), sort: byImp, x: t => `<div class="fl-a"><span class="fl-bd">${stOf(t)[0]} ${esc(stOf(t)[1])} · مستني مدير القسم</span></div>` },
    mm: { g: 'my', t: '🏛 انتظار رد البلدية', f: t => mine(t) && isMun(t), sort: byImp, x: t => `<div class="fl-a"><span class="fl-bd mun-b">🏛 ${t.munFw ? 'روح البلدية وهات الرد' : 'مستني رد البلدية'} — افتح واكتب الرد</span></div>` },
    mp: { g: 'my', t: '⏸ المهام المعلّقة', f: t => mine(t) && needConfirm(t) && !newUpd(t), sort: byImp, x: t => `<div class="fl-a"><span class="fl-bd">${stOf(t)[0]} ${esc(stOf(t)[1])} · ⏳ مستنية الاعتماد${t.seenBy ? ' من ' + esc(t.seenBy) : ''}</span></div>` } };
  const BOSS = {
    sent: { g: 'boss', t: '📤 اللي بعته', f: t => scope(t) && OPEN(t.status) && !empLast(t) && t.to !== me.uid && (t.from === me.uid || mgrOf(ctx, t)), sort: byImp, x: () => '' },
    rep: { g: 'boss', t: '📥 ردود الموظفين', f: t => scope(t) && t.to !== me.uid && !munWait(t) && (needConfirm(t) || newUpd(t)), sort: byImp, x: mgrX },
    open: { g: 'boss', t: '📌 كل المفتوح', f: t => scope(t) && (OPEN(t.status) || needConfirm(t)), sort: (a, b) => byImp(a, b) || (ms(a.upd) || ms(a.at)) - (ms(b.upd) || ms(b.at)), x: t => mgrX(t) || (mgrOf(ctx, t) ? '<div class="fl-a"><button class="btn btn-blue sm" data-a="fw">↪️ حوّل لموظف</button></div>' : '') },
    done: { g: 'boss', t: '🏠 تم إصدار شهادة الإشغال', f: t => nst(t.status) === 'occ' && t.confirmed && !inArc(t) && !inClaim(t) && (t.from === me.uid || mgrOf(ctx, t)), x: t => `<div class="fl-a">${t.sentAt ? `<span class="chip ok">✓ اتبعت للعميل ${new Date(ms(t.sentAt) || +t.sentAt).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long' })}</span>` : ''}<button class="btn btn-ok sm" data-a="send">📤 ${t.sentAt ? 'ابعت تاني' : 'ابعت للعميل'}</button><button class="btn btn-ghost sm" data-a="hide">🗄 للأرشيف</button></div>` } };
  BOSS.mun = { g: 'boss', t: '🏛 انتظار رد البلدية', f: t => munWait(t) && (t.from === me.uid || mgrOf(ctx, t)), sort: byImp, x: t => `<div class="fl-a">${newUpd(t) && t.to !== me.uid ? '<span class="fl-bd new-b">🆕 اترفع — مستني رد البلدية</span>' : ''}<button class="btn btn-blue sm" data-a="munfw">↪️ حوّل لمهندس</button><button class="btn btn-ghost sm" data-a="send">📤 بلّغ العميل</button></div>` };
  // v19.44: «🧱 استكمال مراحل العظم» · «🎨 استكمال مراحل التشطيب» · «🗄 الأرشيف» (المتمسح والمخلّص من عند الموظف والمدير)
  const arcX = t => `<div class="fl-a"><span class="fl-bd arc-b">${t.archived ? '🗑 اتمسحت' + (t.archivedBy ? ' — ' + esc(t.archivedBy) : '') : nst(t.status) === 'arc' ? '🗄 اتأرشفت' : `${stOf(t)[0]} ${esc(stOf(t)[1])}`}</span>${t.sentAt ? '<span class="chip ok">✓ اتبعت للعميل</span>' : ''}${t.payDone ? '<span class="chip ok">💰 تم السداد</span>' : ''}${!t.archived || nst(t.status) === 'arc' ? `<button class="btn btn-ghost sm" data-a="send">📤 ${t.sentAt ? 'ابعت تاني' : 'ابعت للعميل'}</button>` : ''}${mgrOf(ctx, t) ? '<button class="btn btn-ghost sm" data-a="unarc">↩️ رجّعها للمتابعة</button>' : ''}</div>`;
  const stTab = (k, ttl) => ({ g: 'boss', t: ttl, f: t => scope(t) && nst(t.status) === k, sort: byImp, x: t => mgrOf(ctx, t) ? '<div class="fl-a"><button class="btn btn-blue sm" data-a="fw">↪️ حوّل لموظف</button></div>' : '' });
  { const B = { sent: BOSS.sent, rep: BOSS.rep, open: BOSS.open, bone: stTab('bone', '🧱 استكمال مراحل العظم'), fin: stTab('fin', '🎨 استكمال مراحل التشطيب'), mun: BOSS.mun, done: BOSS.done, claim: { g: 'boss', t: '💰 المطالبة المالية', f: t => inClaim(t) && (t.from === me.uid || mgrOf(ctx, t)), sort: (a, b) => (ms(a.sentAt) || +a.sentAt || 0) - (ms(b.sentAt) || +b.sentAt || 0), x: t => `<div class="fl-a"><span class="chip ok">📤 اتبعت للعميل ${new Date(ms(t.sentAt) || +t.sentAt || Date.now()).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long' })}</span>${(accAuto(ctx, t), '')}${accChip(t)}<button class="btn btn-ok sm" data-a="paid">✓ تم السداد</button><button class="btn btn-ghost sm" data-a="acc">💰 المبلغ للمحاسبة</button><button class="btn btn-ghost sm" data-a="send">📤 ذكّر العميل</button></div>` }, arc: { g: 'boss', arc: 1, t: '🗄 الأرشيف', f: t => inArc(t) && (t.from === me.uid || t.to === me.uid || mgrOf(ctx, t)), sort: (a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at)), x: arcX } };
    Object.keys(BOSS).forEach(k => delete BOSS[k]); Object.assign(BOSS, B); }
  MY.ma = { g: 'my', arc: 1, t: '🗄 الأرشيف', f: t => t.to === me.uid && inArc(t), sort: (a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at)), x: arcX };
  { const x0 = MY.mt.x; MY.mt.x = t => (mgrOf(ctx, t) && (t.toMgr || !t.to || t.to === me.uid) ? '<div class="fl-a"><button class="btn btn-blue sm" data-a="fw">↪️ حوّل لموظف</button></div>' : '') + x0(t); } // v19.12: المدير يحوّل من «مهامي»
  MY.mn = { g: 'my', t: '📝 الملحوظات', f: t => t._note && !noteDone(me.uid, t.id), x: () => '' };
  Object.values({ ...MY, ...BOSS }).forEach(c => { if (c === MY.mn) return; const f = c.f; c.f = c.arc ? t => !t._note && f(t) : t => !t._note && !isArc(t) && f(t); });
  if (!emp) delete MY.ma; // المدير: الأرشيف في «المتابعة»
  let COLS = emp ? MY : { ...MY, ...BOSS };
  let keys = Object.keys(COLS); try { FL_PREV = +sessionStorage.getItem('sh.prevSeen.fl') || 0; } catch (e) { } FL_ME = ctx.byName || '';
  host.innerHTML = `<div class="hello"><div><h1>📋 ${emp ? 'مهامي' : 'متابعة الطلبات'}${dept ? ` <small class="fl-dp">${dept === STRUCT ? '🏛️ قسم الإتمام' : '📋 الإشراف'}</small>` : ''}</h1><p>${emp ? 'الطلبات اللي معاك أو مع قسمك — المهم فوق. لما تخلّص مهمة بتتنقل لـ«المهام المنجزة» لحد ما مدير القسم يأكّدها.' : 'كل الطلبات في مكان واحد: الجديدة، وردود الموظفين، وكل المفتوح، واللي اتأكد وجاهز يتبعت للعميل.'}</p></div></div>
    <div class="fl-q"><input class="in" id="flQ" placeholder="🔍 بحث (عميل، رقم طلب، مرحلة، موظف)"><select class="in fl-f" id="flF" aria-label="نوع المعاملة"><option value="">🔎 الكل</option></select><select class="in fl-f" id="flS" aria-label="الحالة">${STF()}</select><input class="in fl-ft" id="flFT" placeholder="✏️ اكتب المرحلة أو أي كلمة…" autocomplete="off" hidden><button class="btn btn-ghost sm" id="flFTx" type="button" title="مسح" hidden>✕</button><button class="btn btn-ghost sm" id="flAll" type="button">☑️ تحديد الكل</button><button class="btn btn-ok sm" id="flSheet2" type="button" title="لو مفيش حاجة متعلّمة بيفتح كل اللي ظاهر في التاب">📊 افتح في شيت</button></div>
    <div class="fl-tabs" id="flT"></div>
    <div class="fl-sel" id="pjSel" hidden><b id="pjSN"></b><span style="flex:1"></span><button class="btn btn-blue" id="pjGo" type="button">↪️ وجّه المتعلّم</button>${ctx.isOwner && ctx.delClients ? '<button class="btn btn-red" id="pjDel" type="button">🗑 حذف المتعلّم</button>' : ''}<button class="btn btn-ghost" id="pjX" type="button">✕</button></div>
    <div class="fl-board" id="flB"><p class="empty">جارٍ التحميل…</p></div>
    <div class="fl-sel" id="flSel" hidden><b id="flSN"></b><span style="flex:1"></span><button class="btn btn-ok" id="flSheet" type="button">📊 افتح في شيت</button>${isBoss(ctx) ? '<button class="btn btn-blue" id="flFw" type="button">↪️ تحويل المتعلّم</button>' : ''}${ctx.isOwner ? '<button class="btn btn-red" id="flDel" type="button">🗑 مسح المتعلّم</button>' : ''}<button class="btn btn-ghost" id="flSX" type="button">✕</button></div>`;
  const getAll = async () => [...(await loadTasks(ctx, true)), ...(await loadNotes(ctx))].filter(inDept);
  let L = []; try { L = await getAll(); } catch (e) { host.querySelector('#flB').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  // «مهامي» بتظهر للمدير/الإشراف بس لو فيه طلبات اتبعتتله
  const hasN = dept !== STRUCT && L.some(MY.mn.f); if (!hasN) { COLS = { ...COLS }; delete COLS.mn; } // v19.11: الملحوظات تظهر بس لما يكون فيه ملحوظات — ومش في قسم الإتمام
  if (!emp && !hasN && !L.some(t => !t._note && !isArc(t) && mine(t))) COLS = BOSS; COLS = { ...COLS, pj: { g: 'pj', t: '📁 كل المشاريع', f: () => false, x: () => '' } };
  if (!emp) { const NW = { g: 'boss', t: '🆕 جديد', f: () => false, x: () => '' }, O = {}; let put = false; Object.entries(COLS).forEach(([k, v]) => { if (!put && v.g === 'boss') { O.nw = NW; put = true; } O[k] = v; }); if (!put) O.nw = NW; COLS = O; }
  keys = Object.keys(COLS);
  if (!tab || !COLS[tab] || tab === 'mine') { const nz = keys.find(k => L.some(COLS[k].f)); tab = (COLS.mt && L.some(COLS.mt.f)) ? 'mt' : nz || keys[0]; }
  else if (!L.some(COLS[tab].f)) { const g = COLS[tab].g, nz = keys.find(k => COLS[k].g === g && L.some(COLS[k].f)); if (nz) tab = nz; } // التاب فاضي ⇒ روح على اللي فيه طلبات في نفس المجموعة
  const grpL = { my: '📋 مهامي', boss: '📊 المتابعة', pj: '📂 المشاريع' }; let lastG = '';
  host.querySelector('#flT').innerHTML = keys.map(k => { const g = COLS[k].g, lab = g !== lastG && Object.keys(COLS).some(x => COLS[x].g !== g) ? `<span class="fl-gl">${grpL[g]}</span>` : ''; lastG = g; return lab + `<button data-t="${k}">${COLS[k].t} <i></i></button>`; }).join('');
  // v19: فلتر المعاملة (الكل أساسي) + اختيار ⇒ «افتح في شيت»
  const fSel = host.querySelector('#flF'); const fillF = () => { const v = fSel.value, st = [...new Set(L.filter(t => !t._note).map(t => t.stage).filter(Boolean))];
    fSel.innerHTML = '<option value="">🔎 الكل</option><optgroup label="حسب النوع">' + Object.entries(TYPES).map(([k, y]) => `<option value="g:${k}">${y[0]} ${y[1]}</option>`).join('') + '</optgroup><optgroup label="حسب الإشعار">' + NOTI.map(([n], i) => `<option value="n:${i}">${esc(n)}</option>`).join('') + '</optgroup><option value="free">✏️ اكتب بنفسك…</option>'; fSel.value = v; if (fSel.value !== v) fSel.value = ''; void st; };
  const fT = host.querySelector('#flFT'), fX = host.querySelector('#flFTx');
  const okF = t => { const v = fSel.value; if (!v || t._note) return true; if (v === 'free') { const q = norm(fT.value); return !q || q.split(' ').every(w => norm(`${t.stage || ''} ${t.reqNo || ''}`).includes(w)); }
    return v.startsWith('g:') ? typeOf(t.stage) === v.slice(2) : v.startsWith('n:') ? NOTI[+v.slice(2)][1].test(String(t.stage || '')) : true; };
  const ftSync = () => { const on = fSel.value === 'free'; fT.hidden = fX.hidden = !on; if (on) setTimeout(() => fT.focus(), 30); };
  fT.oninput = () => paint(); fX.onclick = () => { fT.value = ''; fSel.value = ''; ftSync(); paint(); };
  const vis = () => { const q = norm(host.querySelector('#flQ').value); const ok = t => !q || q.split(' ').every(w => norm(`${t.code} ${t.clientName} ${t.stage} ${t.reqNo} ${t.svcNo || ''} ${t.toName} ${t.fromName} ${t.text || ''}`).includes(w)); const c = COLS[tab]; if (!c) return []; return L.filter(c.f).filter(ok).filter(okF).filter(okS); };
  const paintSel = () => { [...SEL].forEach(id => { if (!L.some(t => t.id === id && !isArc(t))) SEL.delete(id); }); const b = host.querySelector('#flSel'); b.hidden = !SEL.size; host.querySelector('#flSN').textContent = `☑️ ${SEL.size} متعلّم`; };
  // v19.12: فلتر الحالة + تاب «📁 كل المشاريع» (حتى اللي ملهمش طلبات) ⇒ تعلّم وتوجّه
  const sSel = host.querySelector('#flS'); const okS = t => { const v = sSel.value; if (!v || t._note) return true; const k = nst(t.status); return v === 'open' ? !DONE_ST.includes(k) : v === 'done' ? DONE_ST.includes(k) : k === v.slice(2); };
  let PJ = clientsCache() || [], pjMode = 'all', pjLoaded = false; const PSEL = new Set();
  const pjLoad = () => { if (pjLoaded) return; pjLoaded = true; F.getDocs(F.collection(db, 'clients')).then(s => { PJ = s.docs.map(d => d.data()).sort((a, b) => (b.no || 0) - (a.no || 0)); if (tab === 'pj' || COLS.nw) paint(); }).catch(() => { }); };
  const pjCnt = () => { const C = {}; L.forEach(t => { if (t._note || t.clientNo == null || t.archived) return; const o = C[t.clientNo] || (C[t.clientNo] = { n: 0, d: 0 }); o.n++; if (isDone(t.status)) o.d++; }); return C; };
  const xlNew = c => !c.xlSt || /^جديد/.test(String(c.xlSt).trim()); // v20.66: حالة المشروع من الإكسل
  const pjEmpty = (c, C) => !C[c.no] && !Object.keys(c.stages || {}).filter(k => (c.stages || {})[k]).length;
  // v19.13: فلاتر «كل المشاريع» — السنة · الحالة · الإشراف · النوع · الحي · لون الشيت · الترتيب (بتتجمع مع بعض وبتتحفظ)
  const PF0 = { y: '', st: '', xs: '', sup: '', ty: '', ds: '', col: '', sort: 'new' }; let PF = { ...PF0 }; try { Object.assign(PF, JSON.parse(sessionStorage.getItem('sh.pjF') || '{}')); } catch (e) { } if (pjMode === 'empty') PF.st = 'empty';
  const pjYears = c => (c.codes || []).map(k => +String(k).split('/')[0]).filter(Boolean);
  const pjSt = (c, C) => { const o = C[c.no]; if (pjEmpty(c, C)) return 'empty'; if (o) return o.d < o.n ? 'open' : 'done'; return 'nums'; };
  const PJ_ST = [['empty', '⚪ مفيش عليه حاجة'], ['open', '🟠 عليه طلبات مفتوحة'], ['done', '✅ كل طلباته منجزة'], ['nums', '🔢 ليه أرقام طلبات بس']];
  const PJ_COL = [['y', '🟡 ' + SXL.COLOR_L.y], ['b', '🔵 ' + SXL.COLOR_L.b], ['r', '🔴 ' + SXL.COLOR_L.r]];
  const opts = (L, v, all) => `<option value="">${all}</option>` + L.map(([k, l]) => `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const uniq = f => { const M = {}; PJ.forEach(c => { const v = String(f(c) || '').trim(); if (v) M[v] = (M[v] || 0) + 1; }); return Object.entries(M).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${k} (${n})`]); };
  const pjCard = (c, C) => { const o = C[c.no], e = pjEmpty(c, C); return `<div class="fl-c pj-c ${e ? 'pj-e' : ''}" data-pj="${esc(c.no)}"><label class="fl-ck" title="اختيار"><input type="checkbox" data-pk="${esc(c.no)}" ${PSEL.has(+c.no) ? 'checked' : ''}></label><a class="fl-m" href="#c/${esc(c.no)}"><span class="cno yc">${esc((c.codes || [])[0] || c.no)}</span><b>${esc(c.name || '')}</b>${c.bookHold ? '<span class="hold-tag sm" title="الحجز موقوف — ملفات ناقصة">⛔ الحجز موقوف</span>' : ''}<span class="fl-s">${c.xlSt && !xlNew(c) ? `<b class="st-b sb-x">📊 ${esc(c.xlSt)}</b>${e ? '' : ' · '}` : ''}${e && !(c.xlSt && !xlNew(c)) ? '<b class="st-b sb-b">⚪ مفيش حاجة متنفّذة</b>' : e ? '' : o ? `<b class="st-b sb-o">${o.n} ${o.n === 1 ? 'طلب' : 'طلبات'} · ${o.d} منجز</b>` : `<b class="st-b sb-g">${Object.keys(c.stages || {}).length} رقم طلب</b>`}${c.type ? ' · ' + esc(c.type) : ''}</span></a></div>`; };
  // v19.97: «🆕 جديد» — العملاء اللي اتضافوا ولسه مااتبعتلهمش أي أمر (مفيش طلبات ولا أرقام طلبات)
  const nwList = q => { const C = pjCnt(); return PJ.filter(c => c.createdAt && pjEmpty(c, C) && xlNew(c) && !c.archived && (!q || q.split(' ').every(w => norm(`${c.name || ''} ${(c.codes || []).join(' ')} ${c.no} ${c.type || ''} ${c.district || ''}`).includes(w)))).sort((a, b) => (ms(b.createdAt) || 0) - (ms(a.createdAt) || 0) || (b.no || 0) - (a.no || 0)); };
  const nwHtml = q => { const R = nwList(q); return R.length ? `<div class="pj-bar"><span class="hint">عملاء اتضافوا ولسه مااتبعتلهمش أي أمر — علّم اللي عايزه ودوس «↪️ وجّه المتعلّم»</span></div>` + R.map(c => pjCard(c, pjCnt()).replace('class="fl-s">', 'class="fl-s">' + (c.createdByName ? `👤 ${esc(c.createdByName)} · ` : ''))).join('') : `<p class="empty">${pjLoaded || PJ.length ? 'مفيش عملاء جداد — كل العملاء اتبعتلهم أوامر ✓' : 'جارٍ التحميل…'}</p>`; };
  const pjHtml = q => { const C = pjCnt(); const all = PJ.filter(c => !q || q.split(' ').every(w => norm(`${c.name || ''} ${(c.codes || []).join(' ')} ${c.no} ${(c.licenses || []).map(l => l.no).join(' ')} ${c.type || ''} ${c.district || ''} ${c.plot || ''} ${c.plan || ''}`).includes(w)));
    let R = all.filter(c => (!PF.y || pjYears(c).includes(+PF.y)) && (!PF.st || pjSt(c, C) === PF.st) && (!PF.sup || (PF.sup === 'none' ? !c.supType : c.supType === PF.sup))
      && (!PF.xs || String(c.xlSt || 'جديد').trim() === PF.xs) && (!PF.ty || String(c.type || '').trim() === PF.ty) && (!PF.ds || String(c.district || '').trim() === PF.ds) && (!PF.col || SXL.clientColor(c) === PF.col));
    const nT = c => (C[c.no] || {}).n || 0;
    R.sort(PF.sort === 'old' ? (a, b) => (a.no || 0) - (b.no || 0) : PF.sort === 'name' ? (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar') : PF.sort === 'most' ? (a, b) => nT(b) - nT(a) || (b.no || 0) - (a.no || 0) : (a, b) => (b.no || 0) - (a.no || 0));
    const tot = R.length, on = Object.keys(PF0).some(k => k !== 'sort' && PF[k]); R = R.slice(0, 150);
    const Ys = [...new Set(PJ.flatMap(pjYears))].sort((a, b) => b - a).map(y => [y, String(y)]);
    return `<div class="pj-bar pj-flt">
      <select class="in" data-pf="y" aria-label="السنة">${opts(Ys, PF.y, '📅 كل السنين')}</select>
      <select class="in" data-pf="st" aria-label="الحالة">${opts(PJ_ST, PF.st, '📊 كل الحالات')}</select>
      <select class="in" data-pf="xs" aria-label="حالة المشروع">${opts(uniq(c => c.xlSt || 'جديد'), PF.xs, '📊 كل حالات المشروع')}</select>
      <select class="in" data-pf="sup" aria-label="الإشراف">${opts([['normal', '🛡 إشراف عادي'], ['full', '🛡️ إشراف شامل'], ['none', '— من غير إشراف']], PF.sup, '🛡 كل الإشراف')}</select>
      <select class="in" data-pf="ty" aria-label="نوع المشروع">${opts(uniq(c => c.type), PF.ty, '🏠 كل الأنواع')}</select>
      <select class="in" data-pf="ds" aria-label="الحي">${opts(uniq(c => c.district), PF.ds, '📍 كل الأحياء')}</select>
      <select class="in" data-pf="col" aria-label="لون الشيت">${opts(PJ_COL, PF.col, '🎨 كل الألوان')}</select>
      <select class="in" data-pf="sort" aria-label="الترتيب"><option value="new" ${PF.sort === 'new' ? 'selected' : ''}>↕️ الأحدث</option><option value="old" ${PF.sort === 'old' ? 'selected' : ''}>↕️ الأقدم</option><option value="name" ${PF.sort === 'name' ? 'selected' : ''}>↕️ بالاسم</option><option value="most" ${PF.sort === 'most' ? 'selected' : ''}>↕️ الأكتر طلبات</option></select>
      ${on ? '<button class="btn btn-ghost sm" id="pjClr" type="button">✕ مسح الفلاتر</button>' : ''}</div>
      <div class="pj-bar"><button class="btn btn-ghost sm" id="pjAll" type="button">☑️ تحديد اللي ظاهر</button><span class="hint"><b>${tot}</b> مشروع${on || q ? ` من ${PJ.length}` : ''}${tot > 150 ? ' — بيظهر أول 150، اكتب في البحث أو ضيّق الفلاتر' : ''}</span></div>`
      + (R.map(c => pjCard(c, C)).join('') || `<p class="empty">${PJ.length ? 'مفيش' : 'جارٍ تحميل المشاريع…'}</p>`); };
  const paintPS = () => { const b = host.querySelector('#pjSel'); b.hidden = !PSEL.size || (tab !== 'pj' && tab !== 'nw'); host.querySelector('#pjSN').textContent = `☑️ ${PSEL.size} مشروع متعلّم`; };
  const paint = () => { const q = norm(host.querySelector('#flQ').value); const ok = t => !q || q.split(' ').every(w => norm(`${t.code} ${t.clientName} ${t.stage} ${t.reqNo} ${t.svcNo || ''} ${t.toName} ${t.fromName} ${t.text || ''}`).includes(w));
    if (tab === 'pj' || COLS.nw) pjLoad();
    host.querySelector('#flB').innerHTML = Object.entries(COLS).map(([k, c]) => { if (k === 'nw') { host.querySelector('#flT [data-t="nw"] i').textContent = nwList('').length; return `<section class="fl-col ${k === tab ? 'on' : ''}" data-col="nw"><h3>${c.t}</h3>${k === tab ? nwHtml(q) : ''}</section>`; } if (k === 'pj') { host.querySelector(`#flT [data-t="pj"] i`).textContent = PJ.length || ''; return `<section class="fl-col ${k === tab ? 'on' : ''}" data-col="pj"><h3>${c.t}</h3>${k === tab ? pjHtml(q) : ''}</section>`; } const R = L.filter(c.f).filter(ok).filter(okF).filter(okS); if (c.sort) R.sort(c.sort); host.querySelector(`#flT [data-t="${k}"] i`).textContent = R.length; return `<section class="fl-col ${k === tab ? 'on' : ''}" data-col="${k}"><h3>${c.t} <i>${R.length}</i></h3>${R.length ? R.map(t => t._note ? noteCard(t) : card(t, c.x(t), c.g === 'boss' && mgrOf(ctx, t) && t.to !== me.uid && newUpd(t) ? 'glow' : c.g === 'my' && (k === 'mt' || k === 'md') ? 'tyg' : '', c.g === 'my', true)).join('') : '<p class="empty">مفيش</p>'}</section>`; }).join('');
    host.querySelectorAll('#flT button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); paintSel(); paintPS(); };
  sSel.onchange = () => paint();
  host.querySelector('#flB').addEventListener('change', e => { const m = e.target.closest('[data-pf]'); if (m) { PF[m.dataset.pf] = m.value; pjMode = 'all'; try { sessionStorage.setItem('sh.pjF', JSON.stringify(PF)); } catch (x) { } paint(); return; } const c = e.target.closest('[data-pk]'); if (c) { c.checked ? PSEL.add(+c.dataset.pk) : PSEL.delete(+c.dataset.pk); paintPS(); } });
  host.querySelector('#flB').addEventListener('click', e => { if (e.target.closest('#pjClr')) { PF = { ...PF0 }; try { sessionStorage.removeItem('sh.pjF'); } catch (x) { } return paint(); } if (!e.target.closest('#pjAll')) return; host.querySelectorAll('#flB [data-pk]').forEach(i => { i.checked = true; PSEL.add(+i.dataset.pk); }); paintPS(); });
  host.querySelector('#pjX').onclick = () => { PSEL.clear(); paint(); };
  const pjD = host.querySelector('#pjDel'); if (pjD) pjD.onclick = async () => { const Cs = PJ.filter(c => PSEL.has(+c.no)); if (!Cs.length) return; if (await ctx.delClients(Cs)) { const D = new Set(Cs.map(c => +c.no)); PJ = PJ.filter(c => !D.has(+c.no)); PSEL.clear(); paint(); } }; // v19.21
  host.querySelector('#pjGo').onclick = () => { const Cs = PJ.filter(c => PSEL.has(+c.no)).map(c => ({ no: c.no, code: (c.codes || [])[0] || '', name: c.name || '' })); if (!Cs.length) return; assignModal(ctx, Cs, { dept: dept || STRUCT, done: () => { PSEL.clear(); vFollow(host, ctx, 'mt', dept); } }); };
  const fwB = host.querySelector('#flFw'); if (fwB) fwB.onclick = async () => { const T = L.filter(t => SEL.has(t.id) && !t._note); if (!T.length) return;
    const M = modal(`<h3>↪️ تحويل ${T.length} ${T.length === 1 ? 'طلب' : 'طلبات'}</h3><p class="hint">${esc([...new Set(T.map(t => t.clientName))].slice(0, 10).join('، '))}</p><div class="fld"><label>👤 لمين؟</label><div id="bfW"></div></div><div class="xl-acts"><button class="btn btn-blue" id="bfGo">↪️ حوّل</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    const getW = await whoPicker(M.$('#bfW'), ctx, { dept: dept || STRUCT });
    M.$('#bfGo').onclick = async () => { const who = getW(), b = M.$('#bfGo'); b.disabled = true; b.textContent = '⏳ …'; const G = {}; T.forEach(t => { (G[t.clientNo] = G[t.clientNo] || { c: { no: t.clientNo, code: t.code, name: t.clientName }, st: [] }).st.push(t.stage); });
      try { for (const g of Object.values(G)) await createTasks(ctx, g.c, g.st, who, false, '↪️ اتحوّل'); M.close(); SEL.clear(); L = await getAll(); paint(); toast('اتحوّل ✓'); } catch (e) { toast(F.authMsg(e), 1); b.disabled = false; b.textContent = '↪️ حوّل'; } }; };
  fillF(); fSel.onchange = () => { ftSync(); paint(); };
  host.querySelector('#flAll').onclick = () => { const V = vis().filter(t => !t._note); const all = V.length && V.every(t => SEL.has(t.id)); V.forEach(t => all ? SEL.delete(t.id) : SEL.add(t.id)); paint(); };
  host.querySelector('#flB').addEventListener('change', e => { const c = e.target.closest('[data-ck]'); if (!c) return; c.checked ? SEL.add(c.dataset.ck) : SEL.delete(c.dataset.ck); paintSel(); });
  host.querySelector('#flSX').onclick = () => { SEL.clear(); paint(); };
  host.querySelector('#flSheet2').onclick = () => { if (!SEL.size) vis().filter(t => !t._note).forEach(t => SEL.add(t.id)); if (!SEL.size) return toast('مفيش مهام في التاب ده', 1); host.querySelector('#flSheet').click(); };
  const dB = host.querySelector('#flDel'); if (dB) dB.onclick = () => { const T = L.filter(t => SEL.has(t.id) && !t._note); if (!T.length) return; const names = [...new Set(T.map(t => t.clientName).filter(Boolean))];
    const M = modal(`<h3>🗑 مسح ${T.length} مهمة؟</h3><p class="hint">${esc(names.slice(0, 12).join('، '))}${names.length > 12 ? ` … و${names.length - 12} كمان` : ''}</p><p class="hint">المهام هتتشال من «متابعة الطلبات» و«مهامي» وتتنقل لـ «🗄 الأرشيف». أرقام الطلبات في ملفات العملاء مش هتتمسح.</p><div class="xl-acts"><button class="btn btn-red" id="dlGo">🗑 أيوه امسح</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    let armT = 0; M.$('#dlGo').onclick = async () => { const b = M.$('#dlGo');
      // v19.44: تأكيد على دوستين — الأولى بتنبّه، والتانية بتمسح (بترجع لوحدها بعد 5 ثواني)
      if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = '⚠️ متأكد؟ دوس تاني للمسح'; clearTimeout(armT); armT = setTimeout(() => { b.classList.remove('arm'); b.textContent = '🗑 أيوه امسح'; }, 5000); return; }
      clearTimeout(armT); b.disabled = true; b.textContent = '⏳ …'; let ok = 0;
      for (const t of T) { try { await F.updateDoc(F.doc(db, 'tasks', t.id), { archived: true, archivedBy: ctx.byName, log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: nst(t.status), note: '🗑 اتمسحت من متابعة الطلبات — في الأرشيف' }].slice(-80), upd: F.serverTimestamp() }); ok++; } catch (e) { toast(F.authMsg(e), 1); break; } }
      M.close(); if (ok) { const D = new Set(T.slice(0, ok).map(t => t.id)); L.forEach(t => { if (D.has(t.id)) { t.archived = true; t.archivedBy = ctx.byName; } }); SEL.clear(); fillF(); paint(); toast(`اتمسح ${ok} ✓ — في «🗄 الأرشيف»`); } }; };
  host.querySelector('#flSheet').onclick = async () => { const T = L.filter(t => SEL.has(t.id)); const P = {}; await Promise.all([...new Set(T.map(t => t.clientNo).filter(x => x != null))].map(async n => { try { const d = await F.getDoc(F.doc(db, 'clients', String(n))); if (d.exists()) P[n] = d.data(); } catch (e) { } }));
    const phone = n => { const c = P[n] || {}; return String(c.phones || c.phone || '').split(/[,،\/\s]+/).filter(Boolean)[0] || ''; };
    const rows = T.map(t => [t.stage || '', t.clientName || (P[t.clientNo] || {}).name || '', phone(t.clientNo), t.code || String(t.clientNo || ''), t.reqNo || '', t.svcNo || '', stOf(t)[1], t.date || new Date(ms(t.upd) || ms(t.at) || Date.now()).toLocaleDateString('en-GB'), '']);
    // v19.44: المعاملات مش بتتشال — التحديد بس بيتلغي، و«رجوع» من الشيت بيرجّعك لنفس التاب
    try { sessionStorage.setItem('sh.grid', JSON.stringify({ title: 'كشف المعاملات', head: ['المعاملة', 'العميل', 'الجوال', 'الملف', 'رقم الطلب', 'رقم الخدمة', 'الحالة', 'التاريخ', 'ملاحظات'], rows, types: T.map(t => typeOf(t.stage)), back: location.hash || '#follow' })); } catch (e) { }
    SEL.clear(); svF(); location.hash = '#grid'; };
  host.querySelector('#flT').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; svF(); paint(); } };
  const svF = () => { try { sessionStorage.setItem(SK, JSON.stringify({ tab, q: host.querySelector('#flQ').value })); } catch (e) { } };
  if (SV.q) host.querySelector('#flQ').value = SV.q;
  host.querySelector('#flQ').oninput = () => { svF(); paint(); };
  const out = (b, after) => { const el = b.closest('.fl-c'); el.classList.add('out'); setTimeout(after || paint, 260); };
  host.querySelector('#flB').onclick = async e => { if (e.target.closest('.fl-ck')) return; const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); const id = b.closest('[data-id]').dataset.id, t = L.find(x => x.id === id); if (!t) return;
    if (b.dataset.a === 'rep') return location.hash = '#t/' + id;
    if (b.dataset.a === 'nok') { setNoteDone(me.uid, id); toast('تمام ✓'); return out(b); }
    if (b.dataset.a === 'seen') { try { await F.updateDoc(F.doc(db, 'tasks', id), { seenAt: Date.now(), seenBy: ctx.byName, log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: nst(t.status), note: '👁 تمت المشاهدة' }].slice(-80) }); t.seenAt = Date.now(); t.seenBy = ctx.byName;
        if (t.to && t.to !== me.uid) notify(F, db, { to: 'u:' + t.to, kind: 'task', title: `👁 المدير شاف تحديثك — ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''} · ${ctx.byName}`, url: 'supervision.html#t/' + id, by: me.uid }); toast('اتبعت للموظف إنك شفت ✓'); paint(); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'send') return sendClient(t, ctx, () => { const nw = !t.sentAt && nst(t.status) === 'occ' && t.confirmed; t.sentAt = t.sentAt || Date.now(); t.arcOut = false; paint(); if (nw) toastLite('💰 اتنقل لـ «المطالبة المالية»'); });
    if (b.dataset.a === 'munfw' || b.dataset.a === 'fw') return munFwModal(t, ctx, () => { toastLite(isMun(t) ? '🏛 اتنقل لمهام المهندس' : '↪️ اتنقل لمهام الموظف الجديد'); paint(); });
    if (b.dataset.a === 'acc') { ACC.sendDlg(ctx, accPre(t), () => { t.accAt = t.accAt || Date.now(); F.updateDoc(F.doc(db, 'tasks', id), { accAt: t.accAt }).catch(() => { }); }); return; }
    if (b.dataset.a === 'paid') { if (!confirm(`تأكيد السداد لـ «${t.clientName || ''}» — ${t.stage || ''}؟ الطلب هيتنقل لـ «🗄 الأرشيف»`)) return; try { const up = { payDone: true, payAt: Date.now(), payBy: ctx.byName || '', log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: nst(t.status), note: '💰 تم السداد' }].slice(-80), upd: F.serverTimestamp() }; await F.updateDoc(F.doc(db, 'tasks', id), up); Object.assign(t, up, { upd: Date.now() }); ACC.deptPaid(F, db, 'task_' + id, { byName: ctx.byName || '', by: me.uid }); out(b); toastLite('💰 تم السداد — اتنقل للأرشيف'); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'hide') { if (!confirm('تنقل الطلب ده لـ «🗄 الأرشيف»؟ (الطلب نفسه مش هيتمسح)')) return; try { await F.updateDoc(F.doc(db, 'tasks', id), { doneHidden: true }); t.doneHidden = true; out(b); toastLite('🗄 اتنقل للأرشيف'); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'unarc') { if (!confirm('ترجّع الطلب ده لمتابعة الطلبات؟')) return; const st0 = nst(t.status) === 'arc' ? 'cont' : nst(t.status); try { const up = { archived: false, doneHidden: false, arcOut: true, payDone: false, status: st0, log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: st0, note: '↩️ رجعت من الأرشيف' }].slice(-80), upd: F.serverTimestamp() }; await F.updateDoc(F.doc(db, 'tasks', id), up); Object.assign(t, up, { upd: Date.now() }); out(b); toastLite('↩️ رجعت للمتابعة'); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'ok') { try { await confirmTask(ctx, t, true); t.confirmed = true; t.ackAt = Date.now(); toast(nst(t.status) === 'occ' ? 'اتأكد ✓ — اتنقل لـ «🏠 تم إصدار شهادة الإشغال»' : 'اتأكد ✓ — اتنقل لـ «🗄 الأرشيف»'); out(b); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'back') { const why = prompt('ليه راجع؟ (هيوصل للموظف)', ''); if (why === null) return; try { await confirmTask(ctx, t, false, why.trim()); t.status = 'study'; t.ackAt = Date.now(); paint(); toast('رجع للموظف ✓'); } catch (x) { toast(F.authMsg(x), 1); } return; } };
  // الموبايل: سحب يمين/شمال بين القوايم
  let sx = null; const B = host.querySelector('#flB'); B.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); B.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) < 70 || innerWidth > 900) return; const i = keys.indexOf(tab); tab = keys[Math.max(0, Math.min(keys.length - 1, i + (dx > 0 ? 1 : -1)))]; paint(); }, { passive: true });
  paint();
  // v19: التحديث بيظهر لوحده — كل 15 ثانية (ولما ترجع للأبلكيشن) من غير رفرش
  const sig = A => A.map(t => [t.id, ms(t.upd), +t.seenAt || 0, t.status, t.confirmed ? 1 : 0, t.to, t.imp ? 1 : 0].join(':')).join('|');
  let busy = false; const live = async () => { if (busy || document.hidden || !document.body.contains(host.querySelector('#flB'))) return; busy = true;
    try { const N = await getAll(); if (sig(N) !== sig(L)) { const was = sig(L) !== ''; L = N; fillF(); paint(); if (was) toastLite('🔄 فيه تحديث جديد'); } } catch (e) { } busy = false; };
  const iv = setInterval(() => { if (!document.body.contains(host.querySelector('#flB'))) { clearInterval(iv); document.removeEventListener('visibilitychange', live); return; } live(); }, 15e3);
  document.addEventListener('visibilitychange', live);
}
// v18: عدد الجديد على كارت «قسم الإنشائي» في البوابة
export async function deptCount(ctx, dept = STRUCT, since = 0) { const { F, db, me } = ctx; try { const s = await LQ(F, 'tasks:800', F.query(F.collection(db, 'tasks'), F.limit(800))); const boss = !!ctx.isOwner || mgrDept(ctx) === dept;
  const inD = t => deptAll(t) || (dept === STRUCT ? [STRUCT, 'الكل'].includes(t.toDept || '') : (t.to === me.uid ? t.toDept !== STRUCT : [dept, 'الكل'].includes(t.toDept || '')));
  return s.docs.map(d => ({ id: d.id, ...d.data() })).filter(t => !t.archived && inD(t)).filter(t => { const tm = ms(t.upd) || ms(t.at);
    if (!boss && t.to === me.uid && +t.seenAt > since && empLast(t) && !newUpd(t)) return true; // المدير شاف تحديثي
    return (((t.to === me.uid || (!t.to && !boss)) && OPEN(t.status) && !empLast(t)) || (boss && t.to !== me.uid && (needConfirm(t) || newUpd(t)))) && (!since || tm > since); }).length; } catch (e) { return 0; } }
/* ---------- 📌 المهام اللي لسه ماخلصتش ---------- */
export async function vOpen(host, ctx) {
  const { F, me } = ctx; host.innerHTML = `<div class="hello"><div><h1>📌 المهام اللي لسه ماخلصتش</h1><p>${canWork(ctx) ? 'كل الطلبات المفتوحة — الأقدم فوق، واللي فات عليها 3 أيام من غير تحديث بالأحمر.' : 'الطلبات اللي معاك.'}</p></div><a class="btn btn-ghost" href="#follow">📋 متابعة الطلبات</a></div><div class="fl-q"><input class="in" id="opQ" placeholder="🔍 بحث"></div><div class="list" id="opL"><p class="empty">جارٍ التحميل…</p></div>`;
  let L = []; try { L = (await loadTasks(ctx)).filter(t => OPEN(t.status) || (needConfirm(t) && isBoss(ctx))).sort((a, b) => (ms(a.upd) || ms(a.at)) - (ms(b.upd) || ms(b.at))); } catch (e) { host.querySelector('#opL').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const paint = () => { const q = norm(host.querySelector('#opQ').value), R = L.filter(t => !q || norm(`${t.code} ${t.clientName} ${t.stage} ${t.reqNo} ${t.toName}`).includes(q)); host.querySelector('#opL').innerHTML = R.length ? R.map(t => card(t, needConfirm(t) ? '<div class="fl-a"><a class="btn btn-ok sm" href="#t/' + esc(t.id) + '">✅ افتح وأكّد</a></div>' : '')).join('') : '<p class="empty">مفيش مهام مفتوحة 🎉</p>'; };
  host.querySelector('#opQ').oninput = paint; paint(); void me;
}
// للتوافق: #tasks = متابعة الطلبات
export const vTasks = (host, ctx) => vFollow(host, ctx);
/* ---------- v19.44: الإكسل — شيتات سجل كل حاجة (الطلبات بكل الحالات جنب بعض · تقارير الإشراف · تقارير الفحص · الحجوزات · الأرشيف) ---------- */
// الخانات: { v, k } — k: h رأس · on حالة عدّت عليها · cur الحالة الحالية · t إجمالي
const dGB = x => { const m = ms(x) || (typeof x === 'number' ? x : 0); return m ? new Date(m + 3 * 36e5).toISOString().slice(0, 10).split('-').reverse().join('/') : ''; };
const dStr = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v).split('-').reverse().join('/') : String(v || '');
// v19.48: الأرشيف = اللي خلص بشهادة الإشغال واتبعت للعميل (أو اتشال للأرشيف) بس
const occOk = t => !t.archived && !t.arcOut && nst(t.status) === 'occ' && !!t.confirmed;
// v19.49: اتبعت للعميل ⇒ «💰 المطالبة المالية» ⇒ «✓ تم السداد» ⇒ الأرشيف
// v19.51: المطالبة المالية بتوصل لقسم المحاسبة (task_<id>) — والدفع من أي ناحية بيتسمّع في التانية
const accPre = t => ({ id: 'task_' + t.id, dept: ACC.deptOfTask(t), src: 'task', srcId: t.id, clientNo: t.clientNo ?? null, code: t.code || '', client: t.clientName || '', phone: t.clientPhone || '', title: `${t.stage || ''}${t.reqNo ? ' — طلب ' + t.reqNo : ''}` });
const ACC_Q = new Set();
async function accAuto(ctx, t) { if (t.accAt || ACC_Q.has(t.id)) return; ACC_Q.add(t.id); const { F, db, me } = ctx;
  try { await ACC.upsert(F, db, 'task_' + t.id, { ...accPre(t), by: me.uid, byName: ctx.byName || '' }); t.accAt = Date.now(); await F.updateDoc(F.doc(db, 'tasks', t.id), { accAt: t.accAt }).catch(() => { }); } catch (e) { console.warn('acc', e); } }
const accChip = t => t.accAt ? '<span class="chip" style="background:#ecfdf5;color:#0f766e">🧾 عند المحاسب</span>' : '';
const inClaim = t => occOk(t) && !!t.sentAt && !t.payDone && !t.doneHidden;
const inArc = t => occOk(t) && (!!t.payDone || !!t.doneHidden);
const arcWhy = t => t.payDone ? '💰 تم السداد' : '🗄 اتشالت للأرشيف';
export async function recordSheets(ctx) {
  const { F, db } = ctx; const get = async (c, q) => { try { const s = await F.getDocs(q || F.query(F.collection(db, c), F.limit(3000))); return s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { return null; } };
  const [T, R, FR, B] = await Promise.all([get('tasks'), get('reports'), get('freports'), get('bookings')]); const out = [];
  const H = L => L.map(v => ({ v, k: 'h' }));
  if (T) { const SK = Object.keys(TST), byT = (a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at)); T.sort(byT);
    const first = t => { const M = {}; (t.log || []).forEach(l => { const k = nst(l.status); if (l.at && !M[k]) M[k] = l.at; }); const c = nst(t.status); if (!M[c]) M[c] = ms(t.upd) || ms(t.at) || 0; return M; };
    const head = ['الملف', 'العميل', 'المعاملة', 'رقم الطلب', 'رقم الخدمة', 'تاريخ الرفع', 'مع', 'من', 'الحالة الحالية', 'آخر تحديث', ...SK.map(k => `${TST[k][0]} ${TST[k][1]}`), 'في الأرشيف'];
    const rows = [H(head)], cnt = {}; SK.forEach(k => cnt[k] = 0);
    T.forEach(t => { const c = nst(t.status), M = first(t), arc = inArc(t); if (!arc) cnt[c]++;
      rows.push([t.code || String(t.clientNo ?? ''), t.clientName || '', t.stage || '', t.reqNo || '', t.svcNo || '', dStr(t.date), t.toName || '', t.fromName || '', `${TST[c][0]} ${TST[c][1]}`, dGB(t.upd || t.at), ...SK.map(k => M[k] ? { v: dGB(M[k]), k: k === c ? 'cur' : 'on' } : { v: '', k: 'e' }), arc ? arcWhy(t) : '']); });
    rows.push([{ v: 'العدد الحالي (من غير الأرشيف)', k: 't' }, ...Array(9).fill({ v: '', k: 't' }), ...SK.map(k => ({ v: cnt[k], k: 't' })), { v: T.filter(inArc).length, k: 't' }]);
    out.push({ name: 'الطلبات (أوامر الشغل)', rows, cols: [9, 24, 26, 11, 13, 11, 16, 16, 22, 11, ...SK.map(() => 10), 11], freeze: 'D2', heights: { 0: 54 } });
    const A = T.filter(inArc);
    out.push({ name: 'الأرشيف', rows: [H(['الملف', 'العميل', 'المعاملة', 'رقم الطلب', 'رقم الخدمة', 'الحالة', 'مع', 'ليه في الأرشيف', 'آخر تحديث']), ...A.map(t => [t.code || String(t.clientNo ?? ''), t.clientName || '', t.stage || '', t.reqNo || '', t.svcNo || '', stOf(t)[1], t.toName || '', arcWhy(t), dGB(t.upd || t.at)])], cols: [9, 24, 26, 11, 13, 22, 16, 22, 11], freeze: 'A2' }); }
  const DEC = { approved: 'معتمد', conditional: 'معتمد بشروط', rejected: 'مرفوض' };
  if (R) { R.sort((a, b) => ms(b.at) - ms(a.at)); out.push({ name: 'تقارير الإشراف', rows: [H(['رقم التقرير', 'الملف', 'العميل / المشروع', 'نوع الزيارة', 'التاريخ', 'المهندس', 'القرار']), ...R.map(r => [r.irNo || '', r.code || String(r.clientNo ?? ''), r.clientName || r.project || '', r.type || '', r.date || dGB(r.at), r.byName || '', DEC[r.decision] || ''])], cols: [14, 9, 30, 22, 12, 18, 14], freeze: 'A2' }); }
  if (FR) { FR.sort((a, b) => ms(b.at) - ms(a.at)); out.push({ name: 'تقارير الفحص', rows: [H(['رقم التقرير', 'العميل', 'المقاول', 'الحي', 'نوع العقار', 'تاريخ الزيارة', 'المهندس', 'النتيجة', 'الحالة']), ...FR.map(r => [r.no || '', (r.client || {}).name || '', (r.prop || {}).contractor || '', (r.prop || {}).district || '', (r.prop || {}).type || '', dStr((r.visit || {}).date), r.byName || '', r.score != null ? r.score + '%' : '', r.draft ? 'مسودة' : 'نهائي'])], cols: [14, 24, 22, 14, 14, 12, 18, 10, 10], freeze: 'A2' }); }
  if (B) { const BS = { new: 'جديد', ok: 'متأكد', done: 'تم', cancel: 'ملغي' }; B.sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))); out.push({ name: 'حجوزات الإشراف', rows: [H(['الملف', 'الاسم', 'المرحلة', 'التاريخ', 'الفترة', 'الحالة', 'من', 'الجوال', 'ملاحظات']), ...B.map(b => [b.code || String(b.clientNo ?? ''), b.name || '', b.stage || '', dStr(b.date), slotL(b.slot), BS[b.status || 'new'] || '', b.src === 'staff' ? 'الموظف' : 'العميل', b.phone || '', b.notes || ''])], cols: [9, 24, 26, 12, 9, 10, 9, 14, 30], freeze: 'A2' }); }
  return out;
}
