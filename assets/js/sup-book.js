// v16.9: حجز الإشراف — رابط خاص لكل عميل + قايمة الحجوزات في الإشراف + حجز من المكتب
import * as CD from './sup-codes.js?v=20.95';
import * as TK from './sup-task.js?v=20.95';
import * as GR from './greet.js?v=20.95';
import * as WT from './watarget.js?v=20.95';
import * as LP from './locpick.js?v=20.95';
import * as HS from './bk-slots.js?v=20.95';

export const STAGES = ['طلب إشراف / زيارة أولى', 'أعمال تجهيز الموقع', 'بدء المشروع', 'قبل صب الأساسات', 'قبل صب الميدات', 'قبل صب سقف الدور الأرضي', 'قبل صب سقف الدور الأول', 'قبل صب سقف الملحق', 'نهاية أعمال العظم', 'نهاية الواجهات والعزل', 'نهاية التمديدات الإلكتروميكانيكية', 'البلاط والنوافذ والأبواب', 'التسليم النهائي', 'شهادة الإشغال', 'أخرى'];
// v19.11: بنود الإشراف — «شامل» كل البنود · «عادي» البنود المختارة بس (نوع الإشراف مش بيظهر للعميل)
export const SUP_FULL = ['استلام أعمال اللبشة', 'استلام جدران البدروم', 'استلام أعمدة البدروم', 'استلام تأسيس أعمال السباكة والكهرباء بالبدروم', 'استلام سقف البدروم',
  'استلام أعمدة الدور الأرضي', 'استلام أعمال البناء (البلوك) للدور الأرضي', 'استلام أعمال السباكة والكهرباء والتكييف والدفاع المدني بالدور الأرضي', 'استلام سقف الدور الأرضي',
  'استلام أعمدة الدور الأول', 'استلام أعمال البناء (البلوك) للدور الأول', 'استلام أعمال السباكة والكهرباء والتكييف والدفاع المدني بالدور الأول', 'استلام سقف الدور الأول',
  'استلام أعمدة الدور الملحق', 'استلام أعمال البناء (البلوك) للدور الملحق', 'استلام أعمال السباكة والكهرباء والتكييف والدفاع المدني بالدور الملحق', 'استلام سقف الدور الملحق',
  'التقرير النهائي بانتهاء أعمال العظم', 'استلام أعمال اللياسة', 'استلام أعمال الجبس', 'استلام أعمال البلاط والدهانات', 'استلام أعمال الرخام', 'استلام أعمال الألمنيوم',
  'استلام أعمال الأبواب', 'استلام أعمال تشطيب السباكة والكهرباء', 'التقرير النهائي باستلام الموقع (طلب إصدار شهادة إشغال)'];
export const SUP_NORMAL = [1, 2, 3, 5, 6, 9, 10, 13, 14, 17, 18, 26].map(i => SUP_FULL[i - 1]);
export const SUP_L = { normal: '🛡 إشراف عادي', full: '🛡️ إشراف شامل' };
// v19.14: كارتين نوع الإشراف (عادي بنفسجي · شامل ذهبي) — الاختيار بيتعلّم بـ class «on»
export const supCardsHtml = (id, v) => `<div class="sup-cards" id="${id}">${[['normal', '🛡', 'إشراف عادي', 'البنود المختارة بس'], ['full', '🛡️', 'إشراف شامل', 'كل البنود']].map(([k, i, l, d]) => `<button type="button" class="sup-card sc-${k}${v === k ? ' on' : ''}" data-v="${k}" aria-pressed="${v === k}" title="دبل كليك = تعديل البنود"><span class="sc-i">${i}</span><b>${l}</b><small>${d}</small></button>`).join('')}</div><button type="button" class="sc-ed" data-sc-ed="${v === 'full' ? 'full' : 'normal'}">⚙️ بنود الإشراف (تعديل / إضافة)</button>`;
// v19.17: قوايم البنود قابلة للتعديل (المالك/مدير القسم) — محفوظة في bookLinks/_stages (مقروءة للعميل من صفحة الحجز) · «أخرى» دايمًا آخر واحد
export const STG_DOC = '_stages';
let CUST = null, CTX = null;
export const baseList = sup => (CUST && Array.isArray(CUST[sup]) && CUST[sup].length ? CUST[sup] : sup === 'full' ? SUP_FULL : SUP_NORMAL).filter(x => x && x !== 'أخرى');
export const setStages = d => { CUST = d && typeof d === 'object' ? d : null; };
export async function loadStages(ctx) { if (ctx) CTX = ctx; const { F, db } = CTX || {}; if (!F) return; try { const s = await F.getDoc(F.doc(db, 'bookLinks', STG_DOC)); setStages(s.exists() ? s.data() : null); } catch (e) { } }
export const stagesFor = sup => sup === 'full' || sup === 'normal' ? [...baseList(sup), 'أخرى'] : STAGES;
// تحديث نوع الإشراف في روابط الحجز الشغالة للعميل (علشان العميل يشوف البنود الصح)
export async function syncLinks(ctx, no, sup) { const { F, db } = ctx; const s = await F.getDocs(F.query(F.collection(db, 'bookLinks'), F.where('clientNo', '==', no))); await Promise.all(s.docs.filter(d => d.data().active).map(d => F.updateDoc(d.ref, { sup: sup || '' }))); }
// v20.5: موقع المشروع بيتنقل لروابط الحجز (عشان يظهر للعميل متحدد جاهز)
export async function syncGeo(ctx, no, geo) { const { F, db } = ctx; try { const s = await F.getDocs(F.query(F.collection(db, 'bookLinks'), F.where('clientNo', '==', no))); await Promise.all(s.docs.filter(d => d.data().active).map(d => F.updateDoc(d.ref, { geo: LP.geoClean(geo) }))); } catch (e) { } }
// v19.14: إيقاف الحجز (ملفات ناقصة) — بيتنقل لكل روابط العميل الشغالة
export async function syncHold(ctx, no, hold, miss) { const { F, db } = ctx; const s = await F.getDocs(F.query(F.collection(db, 'bookLinks'), F.where('clientNo', '==', no))); await Promise.all(s.docs.filter(d => d.data().active).map(d => F.updateDoc(d.ref, { hold: !!hold, miss: hold ? (miss || []) : [] }))); }
export const SLOTS = { am: 'صباحي (8 ص – 12 م)', pm: 'مسائي (12 م – 5 م)', ...Object.fromEntries(Object.entries(HS.HSLOTS).map(([k, v]) => [k, v[0]])) }; // v20.89: + المواعيد بالساعة
const STS = { new: ['🆕 جديد', 'red'], ok: ['✓ متأكد', 'ok'], done: ['✔ تم', ''], cancel: ['✕ ملغي', 'warn'] };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ms = x => x && x.toMillis ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : 0;
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const dayL = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return d; } };
const waNo = p => { const d = String(p || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''); return d ? '966' + d.replace(/^966/, '').replace(/^0/, '') : ''; };
const firstPhone = c => (String((c && c.phones) || '').split(/\s*\/\s*|\s+/).find(x => x.replace(/\D/g, '').length >= 9) || '');
const tok = () => { const a = new Uint8Array(15); crypto.getRandomValues(a); return Array.from(a, b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); };
export const linkUrl = t => new URL('book.html?t=' + t, location.href).href;

function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card bk-box">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) close(); }; return { ov, close, $: s => ov.querySelector(s) }; }

// v19.17: الإرسال للعميل — رقمه أو جروب (واتساب بيفتح قايمة المحادثات)
const toD = v => String(v || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, '');
const waFields = (k, ph, grp) => `<div class="fld"><label>💬 الإرسال لـ</label>${WT.html(k + 'Wt', { phone: ph, group: grp })}</div><div class="fld" id="${k}PF"><label>📱 رقم واتساب العميل</label><input class="in" id="${k}P" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(ph || '')}"></div>`;
const waBind = (root, k) => { const g = WT.bind(root, k + 'Wt', v => { root.querySelector('#' + k + 'PF').hidden = v === 'g'; }); return () => g() === 'g' ? { g: true, to: '' } : { g: false, to: toD(root.querySelector('#' + k + 'P').value) }; };
const waGo = (to, text) => { const u = WT.url(to, text); const w = window.open(u, TK.WA_WIN); if (!w) location.href = u; };
export function sendMsg(c, text, { title = '💬 إرسال للعميل', phone } = {}) {
  const ph = phone || firstPhone(c);
  const M = modal(`<h3>${title}</h3>${c && c.name ? `<p class="hint">${esc(c.name)}</p>` : ''}${waFields('sm', ph, c && c.waGroup)}<div class="fld"><label>✏️ الكلام — عدّل فيه زي ما تحب</label><textarea class="in sc-msg" id="smM" rows="10" maxlength="1500">${esc(text)}</textarea></div><p class="err" id="smE"></p><div class="xl-acts"><button class="btn btn-ok" id="smGo">💬 إرسال واتساب</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const get = waBind(M.ov, 'sm');
  M.$('#smGo').onclick = () => { const r = get(), t = M.$('#smM').value.trim(); if (!t) return M.$('#smM').focus(); if (!r.g && r.to.length < 9) { M.$('#smE').textContent = 'اكتب رقم واتساب العميل أو اختار «👥 جروب»'; return M.$('#smP').focus(); } waGo(r.to, t); M.close(); };
}
// v19.17: الساعة — «9:30 ص» (الحجوزات القديمة من غير ساعة بتظهر الفترة)
export const tmL = b => { const m = /^(\d{1,2}):(\d{2})$/.exec((b && b.time) || ''); if (!m) { const n = /^🕘 الساعة: ([^·]+)/.exec((b && b.notes) || ''); return n ? n[1].trim() : SLOTS[b && b.slot] || ''; } const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'ص' : 'م'}`; };

/* ---------- v19.17: ⚙️ تعديل بنود الإشراف (العادي / الشامل) ---------- */
export function stagesEditor(ctx, sup0) {
  ctx = ctx || CTX; if (!ctx) return; const can = TK.isBoss(ctx); let tab = sup0 === 'full' ? 'full' : 'normal';
  const W = { normal: baseList('normal').slice(), full: baseList('full').slice() };
  const M = modal(`<h3>⚙️ بنود الإشراف</h3><div class="bk-tabs" id="seT"><button data-t="normal">🛡 العادي</button><button data-t="full">🛡️ الشامل</button></div>
    <p class="hint">${can ? 'عدّل اسم البند، رتّب بالأسهم، امسح ✕، أو ضيف بند جديد — «أخرى» بتفضل آخر واحد. دي البنود اللي العميل بيختار منها وهو بيحجز.' : '👁 عرض بس — التعديل للمالك أو مدير القسم.'}</p>
    <div id="seL" class="se-l"></div>${can ? '<div class="se-add"><input class="in" id="seN" maxlength="80" placeholder="➕ اكتب بند جديد…"><button type="button" class="btn btn-ghost sm" id="seA">إضافة</button></div>' : ''}
    <div class="xl-acts">${can ? '<button class="btn btn-red" id="seSv">💾 حفظ</button><button type="button" class="btn btn-ghost sm" id="seRs">↺ القايمة الأصلية</button>' : ''}<button class="btn btn-ghost" data-close>قفل</button></div>`);
  const paint = () => { M.ov.querySelectorAll('#seT button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); const L = W[tab];
    M.$('#seL').innerHTML = L.map((x, i) => can ? `<div class="se-r" data-i="${i}"><span class="se-n">${i + 1}</span><input class="in" value="${esc(x)}" maxlength="80"><button type="button" class="btn btn-ghost sm" data-m="-1" ${i ? '' : 'disabled'} title="لفوق">↑</button><button type="button" class="btn btn-ghost sm" data-m="1" ${i < L.length - 1 ? '' : 'disabled'} title="لتحت">↓</button><button type="button" class="btn btn-ghost sm se-x" data-del title="مسح">✕</button></div>` : `<div class="se-r"><span class="se-n">${i + 1}</span><span>${esc(x)}</span></div>`).join('') + '<div class="se-r se-o"><span class="se-n">•</span><span>أخرى</span><small>دايمًا آخر واحد</small></div>'; };
  const pull = () => { if (can) W[tab] = [...M.ov.querySelectorAll('#seL .se-r[data-i] input')].map(i => i.value); };
  M.$('#seT').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; pull(); tab = b.dataset.t; paint(); };
  if (can) {
    M.$('#seL').onclick = e => { const r = e.target.closest('[data-i]'), mv = e.target.closest('[data-m]'), del = e.target.closest('[data-del]'); if (!r || (!mv && !del)) return; pull(); const L = W[tab], i = +r.dataset.i;
      if (del) { if (L[i].trim() && !confirm('تمسح «' + L[i] + '»؟')) return; L.splice(i, 1); } else { const j = i + +mv.dataset.m; [L[i], L[j]] = [L[j], L[i]]; } paint(); };
    const add = () => { const v = M.$('#seN').value.trim(); if (!v) return M.$('#seN').focus(); pull(); W[tab].push(v); M.$('#seN').value = ''; paint(); M.$('#seN').focus(); const l = M.$('#seL'); l.scrollTop = l.scrollHeight; };
    M.$('#seA').onclick = add; M.$('#seN').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    M.$('#seRs').onclick = () => { if (!confirm(`ترجّع قايمة «${tab === 'full' ? 'الشامل' : 'العادي'}» الأصلية؟`)) return; W[tab] = (tab === 'full' ? SUP_FULL : SUP_NORMAL).slice(); paint(); };
    M.$('#seSv').onclick = async () => { pull(); const clean = L => [...new Set(L.map(x => String(x).trim().slice(0, 80)).filter(x => x && x !== 'أخرى'))]; const d = { normal: clean(W.normal), full: clean(W.full) };
      if (!d.normal.length || !d.full.length) return ctx.toast('القايمة مينفعش تبقى فاضية', 1); const b = M.$('#seSv'); b.disabled = true;
      try { await ctx.F.setDoc(ctx.F.doc(ctx.db, 'bookLinks', STG_DOC), { ...d, active: false, upd: ctx.F.serverTimestamp(), by: ctx.me.uid, byName: ctx.byName || '' }); setStages(d);
        TK.actNote(ctx, TK.SUP, `⚙️ ${ctx.byName} عدّل بنود الإشراف`, `العادي ${d.normal.length} بند · الشامل ${d.full.length} بند`, 'supervision.html'); ctx.toast('اتحفظت البنود ✓ — العميل هيشوفها في صفحة الحجز'); M.close(); }
      catch (e) { ctx.toast(ctx.F.authMsg(e), 1); b.disabled = false; } };
  }
  paint();
}
if (typeof document !== 'undefined') {
  document.addEventListener('dblclick', e => { const c = e.target.closest('.sup-card'); if (c && CTX) { e.preventDefault(); stagesEditor(CTX, c.dataset.v); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-sc-ed]'); if (b && CTX) { e.preventDefault(); stagesEditor(CTX, b.dataset.scEd); } });
}

/* ---------- v19.17: 🗓 تغيير الموعد — تقويم + ساعة + صباحي/مسائي + رسالة للعميل ---------- */
function mvModal(b, c, ctx, done) {
  const { F, db, toast, byName } = ctx; const ph = b.phone || firstPhone(c); let ap = HS.half(b.slot) === 'pm' ? 'pm' : 'am', h0 = HS.isH(b.slot) ? ((+b.slot.slice(1)) % 12 || 12) + ':00' : '', dirty = false;
  const m0 = /^(\d{1,2}):(\d{2})$/.exec(b.time || ''); if (m0) { const h = +m0[1]; ap = h >= 12 ? 'pm' : 'am'; h0 = `${h % 12 || 12}:${m0[2]}`; }
  const M = modal(`<h3>🗓 تغيير موعد الزيارة</h3><p class="hint"><b>${esc(b.code || '')} ${esc(b.name || (c && c.name) || '')}</b></p>
    <div class="fld"><label>🏗 المرحلة</label><select class="in" id="mvS">${[...new Set([b.stage, ...stagesFor(c && c.supType)].filter(Boolean))].map(s => `<option ${s === b.stage ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
    <div class="row2"><div class="fld"><label>📅 اليوم</label><input class="in" type="date" id="mvD" value="${esc(b.date || today())}"><small class="hint" id="mvDl"></small></div>
    <div class="fld"><label>🕘 الساعة</label><div class="mv-t"><input class="in" id="mvH" dir="ltr" inputmode="decimal" placeholder="9:30" maxlength="5" value="${h0}"><div class="seg" id="mvAp"><button type="button" data-v="am">صباحي</button><button type="button" data-v="pm">مسائي</button></div></div><small class="hint">اكتب الساعة زي ما تحب: 9 أو 9:30 أو 14:15</small></div></div>
    ${waFields('mv', ph, c && c.waGroup)}
    <div class="fld"><label>✏️ رسالة العميل</label><textarea class="in sc-msg" id="mvM" rows="8" maxlength="1500"></textarea></div><p class="err" id="mvE"></p>
    <div class="xl-acts"><button class="btn btn-ok" id="mvWa">💬 حفظ وإرسال للعميل</button><button class="btn btn-red" id="mvSv">💾 حفظ بس</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const getWa = waBind(M.ov, 'mv');
  const time = () => { const v = String(M.$('#mvH').value).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫.,]/g, ':').replace(/\s/g, ''); if (!v) return '';
    const m = /^(\d{1,2})(?::(\d{1,2}))?$/.exec(v) || /^(\d{1,2})(\d{2})$/.exec(v); if (!m) return null; let h = +m[1]; const mi = +(m[2] || 0); if (h > 23 || mi > 59) return null;
    if (h >= 12) { if (ap !== 'pm') { ap = 'pm'; segP(); } } else if (ap === 'pm') h += 12; return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`; };
  const segP = () => M.ov.querySelectorAll('#mvAp button').forEach(x => x.classList.toggle('on', x.dataset.v === ap));
  const msg = () => { const t = time(), d = M.$('#mvD').value; return `السلام عليكم ورحمة الله\n${GR.greet(b.name || (c && c.name) || '', c && c.salut)}\n\nتم تحديد موعد *زيارة الإشراف* لمشروعكم${b.code ? ` (*${b.code}*)` : ''}:\nالمرحلة: *${M.$('#mvS').value}*\nالموعد: *${dayL(d)}${t ? ' — الساعة ' + tmL({ time: t }) : ' — ' + (SLOTS[ap] || '')}*\n\nلأي استفسار يسعدنا تواصلكم.\n\n*${OFFICE}*`; };
  const pv = () => { const d = M.$('#mvD').value; M.$('#mvDl').textContent = d ? dayL(d) : ''; if (!dirty) M.$('#mvM').value = msg(); };
  M.$('#mvAp').onclick = e => { const x = e.target.closest('[data-v]'); if (!x) return; ap = x.dataset.v; segP(); pv(); };
  M.$('#mvH').oninput = pv; M.$('#mvD').oninput = pv; M.$('#mvS').onchange = pv; M.$('#mvM').oninput = () => dirty = true; segP(); pv();
  const save = async send => { const d = M.$('#mvD').value, t = time(); M.$('#mvE').textContent = '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return M.$('#mvE').textContent = 'اختار اليوم من التقويم'; if (t === null) { M.$('#mvH').focus(); return M.$('#mvE').textContent = 'الساعة مش مفهومة — اكتبها كده: 9:30'; }
    const r = getWa(); if (send && !r.g && r.to.length < 9) { M.$('#mvP').focus(); return M.$('#mvE').textContent = 'اكتب رقم واتساب العميل أو اختار «👥 جروب»'; }
    const w = send ? window.open('', TK.WA_WIN) : null; const upd = { date: d, slot: ap, time: t || '', stage: M.$('#mvS').value, status: 'ok' };
    try { await F.updateDoc(F.doc(db, 'bookings', b.id), { ...upd, upd: F.serverTimestamp(), updBy: byName }); Object.assign(b, upd);
      if (send) { const u = WT.url(r.to, M.$('#mvM').value.trim()); if (w) w.location.href = u; else location.href = u; }
      TK.actNote(ctx, TK.SUP, `🗓 ${byName} غيّر موعد زيارة إشراف`, `${b.code || ''} ${b.name || ''} · ${dayL(d)} — ${tmL(b)}`, 'supervision.html#bookings');
      toast('اتحدّث الموعد ✓'); M.close(); done && done(); } catch (e) { if (w) w.close(); toast(F.authMsg(e), 1); } };
  M.$('#mvSv').onclick = () => save(false); M.$('#mvWa').onclick = () => save(true);
}

/* ---------- v19.17: ↪️ تحويل حجز متأكد لموظف ⇒ بيظهر في «📋 مهامي» عنده + إشعار ---------- */
async function fwBooking(b, c, ctx, done) {
  const { F, db, toast, me, byName } = ctx; const P = await TK.loadPeople(F, db); let to = null; const when = `${dayL(b.date)} — ${tmL(b)}`, ph = b.phone || firstPhone(c);
  const M = modal(`<h3>↪️ تحويل الزيارة لموظف</h3><p class="hint"><b>${esc(b.code || '')} ${esc(b.name || '')}</b> · 🏗 ${esc(b.stage || '')} · 📅 ${esc(when)}</p>
    <div class="fld"><label>👤 حوّلها لـ</label><div id="fwP"></div></div>
    <div class="fld"><label>📝 ملاحظة للموظف (اختياري)</label><textarea class="in" id="fwN" rows="2" maxlength="300" placeholder="مثلاً: خد معاك نموذج الاستلام"></textarea></div>
    <label class="ak-wa"><input type="checkbox" id="fwWa" checked> 📲 ابعتله واتساب كمان</label>
    <div class="xl-acts"><button class="btn btn-red" id="fwGo">↪️ تحويل</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  TK.picker(M.$('#fwP'), { list: [{ ...TK.meP(ctx), tag: '👤 أنا' }, ...P.filter(p => p.id !== me.uid)], onPick: p => { to = p; } });
  M.$('#fwGo').onclick = async () => { if (!to) return toast('اختار الموظف', 1); const g = M.$('#fwGo'); g.disabled = true; const note = M.$('#fwN').value.trim();
    const cc = { no: b.clientNo, name: b.name || (c && c.name) || '', code: b.code || (c ? CD.label(c) : '') }; const wa = M.$('#fwWa').checked && to.phone && to.id !== me.uid, w = wa ? window.open('', TK.WA_WIN) : null;
    try { const ids = await TK.createTasks(ctx, cc, [b.stage || 'زيارة إشراف'], { ...to, kind: 'p' }, false, `📅 زيارة إشراف ${when}`);
      await F.updateDoc(F.doc(db, 'tasks', ids[0]), { note: `📅 زيارة إشراف: ${when}${note ? ' — ' + note : ''}` }).catch(() => { });
      const up = { fwTo: to.id, fwName: to.name, fwTask: ids[0] }; await F.updateDoc(F.doc(db, 'bookings', b.id), { ...up, fwAt: F.serverTimestamp(), upd: F.serverTimestamp(), updBy: byName }); Object.assign(b, up);
      if (w) w.location.href = WT.url(to.phone, `السلام عليكم ${TK.eng(to.name)}\n\nاتحوّلتلك زيارة إشراف:\nالعميل: *${cc.code} ${cc.name}*\nالمرحلة: *${b.stage || ''}*\nالموعد: *${when}*${note ? '\nملاحظة: ' + note : ''}${ph ? '\nرقم العميل: ' + ph : ''}\n\nافتح «مهامي»: ${new URL('supervision.html#t/' + ids[0], location.href).href}\n\n${TK.eng(byName)}`);
      TK.actNote(ctx, TK.SUP, `↪️ ${byName} حوّل زيارة إشراف لـ ${to.name}`, `${cc.code} ${cc.name} · ${b.stage || ''} · ${when}`, 'supervision.html#bookings');
      toast(to.id === me.uid ? 'الزيارة بقت معاك ✓ — في «📋 مهامي»' : `اتحوّلت لـ ${to.name} ✓ — ظهرت في «مهامي» عنده`); M.close(); done && done(); }
    catch (e) { if (w) w.close(); toast(F.authMsg(e), 1); g.disabled = false; } };
}

/* ---------- v17: «➕ حجز لعميل» — ٣ تابات: رابط لعميل مسجّل · أحجز أنا · عميل جديد ---------- */
export const newUrl = t => new URL('book.html?n=' + t, location.href).href;
const OFFICE = 'شركة سعد الشمراني للاستشارات الهندسية';
// v20.95: سطر التواصل في رسايل الحجز ثابت: م/ خضر (مهما كان المهندس المختار)
export const CONTACT_LINE = 'للتواصل مع م/ خضر: 0599026384';
const engLine = () => `\n\n${CONTACT_LINE}`;
export async function bookModal(c, ctx) {
  const { F, db, toast, me, byName } = ctx; let C = ctx.C;
  const M = modal(`<h3>📅 حجز إشراف${c ? ' — ' + esc(c.name) : ''}</h3><div class="bk-tabs" id="bkT"><button data-t="link" class="on">🔗 رابط لعميل مسجّل</button><button data-t="me">📅 أحجز أنا</button><button data-t="new">🆕 عميل جديد</button></div><div id="bkB"></div>`);
  const B = M.$('#bkB'); let tab = 'link', pick = c || null;
  const getC = async () => { if (!C) { try { C = await ctx.loadClients(); } catch (e) { C = []; } } return C; };
  const clientSearch = async (onPick) => { await getC(); B.insertAdjacentHTML('afterbegin', `<div class="fld"><label>العميل (الرقم أو الاسم)</label><input class="in" id="sbQ" placeholder="مثلاً 2026/55 أو الصانع" autocomplete="off"></div><div class="list sb-res" id="sbR"></div>`);
    const norm = s => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
    B.querySelector('#sbQ').oninput = () => { const v = B.querySelector('#sbQ').value.trim(); const q = CD.parseNo(v); const L = !v ? [] : C.filter(x => (q && (q.y || q.internal != null) ? CD.matchNo(x, q) : norm(x.name).includes(norm(v)) || CD.matchNo(x, q))).slice(0, 8);
      B.querySelector('#sbR').innerHTML = L.map(x => `<button type="button" class="li" data-no="${x.no}"><span class="cno yc">${esc(CD.label(x))}</span><div class="main"><b>${esc(x.name)}</b><span>${esc([x.type, x.district].filter(Boolean).join(' · '))}</span></div></button>`).join(''); };
    B.querySelector('#sbR').onclick = e => { const b = e.target.closest('[data-no]'); if (!b) return; pick = C.find(x => x.no === +b.dataset.no); B.querySelector('#sbR').innerHTML = ''; B.querySelector('#sbQ').value = CD.label(pick) + ' — ' + pick.name; onPick(pick); };
    setTimeout(() => B.querySelector('#sbQ').focus(), 50); };
  // ١) رابط لعميل مسجّل
  const tabLink = async () => {
    B.innerHTML = `<div id="lkB"></div>`; if (!pick) { await clientSearch(() => tabLink()); return; }
    const x = pick; const H = B.querySelector('#lkB'); H.innerHTML = `<p class="hint">جارٍ تجهيز الرابط…</p>`;
    const make = async () => { const t = tok(); await F.setDoc(F.doc(db, 'bookLinks', t), { clientNo: x.no, code: CD.label(x), name: x.name || '', desc: [x.type, x.district].filter(Boolean).join(' · '), sup: x.supType || '', hold: !!x.bookHold, miss: x.bookHold ? (x.missDocs || []) : [], geo: LP.geoClean(x.geo), active: true, at: F.serverTimestamp(), by: me.uid, byName }); return t; };
    let t; try { const s = await F.getDocs(F.query(F.collection(db, 'bookLinks'), F.where('clientNo', '==', x.no))); const L = s.docs.filter(d => d.data().active).sort((a, b) => ms(b.data().at) - ms(a.data().at)); t = L.length ? L[0].id : await make(); const mi = x.bookHold ? (x.missDocs || []) : []; if (L.length && ((L[0].data().sup || '') !== (x.supType || '') || !!L[0].data().hold !== !!x.bookHold || JSON.stringify(L[0].data().miss || []) !== JSON.stringify(mi) || JSON.stringify(L[0].data().geo || null) !== JSON.stringify(LP.geoClean(x.geo)))) F.updateDoc(L[0].ref, { sup: x.supType || '', hold: !!x.bookHold, miss: mi, geo: LP.geoClean(x.geo) }).catch(() => { }); }
    catch (e) { H.innerHTML = `<p class="err">${esc(F.authMsg(e))}</p>`; return; }
    let ph = firstPhone(x), eng = null;
    H.innerHTML = `${c ? '' : `<p class="hint">العميل: <b>${esc(CD.label(x))} — ${esc(x.name)}</b> <button class="btn btn-ghost sm" id="lkCh">تغيير</button></p>`}${x.bookHold ? '<p class="hold-n">⛔ الحجز موقوف للعميل ده (ملفات ناقصة) — لما يفتح الرابط هيشوف رسالة الملفات الناقصة ومش هيقدر يحجز. اقفل الإيقاف من صفحة العميل علشان يحجز عادي.</p>' : ''}<p class="hint">ابعت الرابط ده للعميل — بيفتحله صفحة الحجز على طول باسمه ومشروعه. الرابط خاص بالعميل ده بس.</p>
      <div class="bk-url"><input class="in" dir="ltr" readonly value="${esc(linkUrl(t))}"><button class="btn btn-ghost sm" id="bkCp">📋 نسخ</button></div>
      <div class="fld"><label>💬 الإرسال لـ</label>${WT.html('lkWt', { phone: ph, group: x.waGroup })}</div><div class="fld" ${ph ? 'hidden' : ''} id="lkPhF"><label>📥 رقم واتساب العميل (مش متسجّل — هيتحفظ في ملفه)</label><input class="in" id="lkPh" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"></div>
      <div class="fld"><label>📤 رقم المهندس (المرسل)</label><div id="lkEng"></div></div><div class="bk-msg" id="lkMsg"></div>
      <div class="xl-acts"><button class="btn btn-ok" id="lkWa">💬 إرسال واتساب${ph ? ' لـ ' + esc(ph) : ''}</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(linkUrl(t))}">👁 افتح الصفحة</a><button class="btn btn-ghost sm" id="bkNew" title="الرابط القديم يقف ويتعمل واحد جديد">🔄 رابط جديد</button><button class="btn btn-ghost sm" data-close>قفل</button></div>`;
    const msg = () => `السلام عليكم ورحمة الله\n${GR.greet(x.name || '', x.salut)}\n\nتقدر تحجز موعد *زيارة الإشراف* لمشروعك (*${CD.label(x)}*) من الرابط ده:\n${linkUrl(t)}${engLine(eng)}\n\n*${OFFICE}*`;
    const pv = () => H.querySelector('#lkMsg').textContent = msg();
    const sp = await TK.senderPicker(H.querySelector('#lkEng'), ctx, p => { eng = p; pv(); }); eng = sp.get(); pv();
    const ch = H.querySelector('#lkCh'); if (ch) ch.onclick = () => { pick = null; tabLink(); };
    H.querySelector('#bkCp').onclick = async () => { try { await navigator.clipboard.writeText(linkUrl(t)); } catch (e) { const i = H.querySelector('.bk-url input'); i.select(); document.execCommand('copy'); } toast('اتنسخ الرابط ✓'); };
    H.querySelector('#bkNew').onclick = async () => { if (!confirm('الرابط القديم هيقف ومش هيشتغل. تعمل رابط جديد؟')) return; try { await F.updateDoc(F.doc(db, 'bookLinks', t), { active: false }); await make(); tabLink(); toast('اتعمل رابط جديد ✓'); } catch (e) { toast(F.authMsg(e), 1); } };
    const wt = WT.bind(H, 'lkWt', v => { H.querySelector('#lkPhF').hidden = v === 'g' || !!ph; H.querySelector('#lkWa').textContent = v === 'g' ? '👥 إرسال للجروب' : '💬 إرسال واتساب' + (ph ? ' لـ ' + ph : ''); });
    H.querySelector('#lkWa').onclick = async () => {
      if (wt() === 'g') return void window.open(WT.url('', msg()), TK.WA_WIN);
      let to = ph; if (!to) { to = F.toEn(H.querySelector('#lkPh').value).replace(/\D/g, ''); if (to.length < 9) { H.querySelector('#lkPh').focus(); return toast('اكتب رقم واتساب العميل', 1); }
        try { await F.updateDoc(F.doc(db, 'clients', String(x.no)), { phones: to }); x.phones = to; ph = to; ctx.dropCache && ctx.dropCache(); toast('اتحفظ رقم العميل في ملفه ✓'); } catch (e) { toast(F.authMsg(e), 1); } }
      window.open(`https://wa.me/${waNo(to)}?text=${encodeURIComponent(msg())}`, TK.WA_WIN); };
  };
  // ٢) أحجز أنا
  const tabMe = async () => { B.innerHTML = `<div id="sbF" ${pick ? '' : 'hidden'}><p class="hint" id="sbC">${pick ? `العميل: <b>${esc(CD.label(pick))} — ${esc(pick.name)}</b>` : ''}</p>
      <div class="row2"><div class="fld"><label>المرحلة</label><select class="in" id="sbS">${stagesFor(pick && pick.supType).map(s => `<option>${esc(s)}</option>`).join('')}</select></div><div class="fld"><label>اليوم</label><input class="in" type="date" id="sbD" min="${today()}" value="${today()}"></div></div>
      <div class="fld"><label>الوقت</label>${HS.html('sbT')}</div>
      <div class="fld"><label>ملاحظة (اختياري)</label><input class="in" id="sbN" maxlength="300"></div></div>
    <div class="xl-acts"><button class="btn btn-red" id="sbGo" ${pick ? '' : 'disabled'}>حجز</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`;
    if (!c) await clientSearch(p => { B.querySelector('#sbS').innerHTML = stagesFor(p.supType).map(s => `<option>${esc(s)}</option>`).join(''); B.querySelector('#sbF').hidden = false; B.querySelector('#sbGo').disabled = false; B.querySelector('#sbC').innerHTML = ''; });
    const HG = HS.bind(B.querySelector('#sbT'), B.querySelector('#sbD'));
    B.querySelector('#sbGo').onclick = async () => { if (!pick) return; const d = B.querySelector('#sbD').value, slot = HG.get(); if (!d) return toast('اختار اليوم', 1); if (!slot) return toast('اختار الساعة', 1); const g = B.querySelector('#sbGo'); g.disabled = true;
      try { await F.addDoc(F.collection(db, 'bookings'), { clientNo: pick.no, code: CD.label(pick), name: pick.name || '', stage: B.querySelector('#sbS').value, date: d, slot, notes: B.querySelector('#sbN').value.trim(), phone: firstPhone(pick), status: 'ok', src: 'staff', by: me.uid, byName, at: F.serverTimestamp() });
        TK.actNote(ctx, TK.SUP, `📅 ${byName} حجز زيارة إشراف`, `${CD.label(pick)} ${pick.name} · ${B.querySelector('#sbS').value} · ${d}`, 'supervision.html#bookings');
        toast('اتحجز ✓'); M.close(); ctx.done && ctx.done(); } catch (e) { toast(F.authMsg(e), 1); g.disabled = false; } };
  };
  // ٣) عميل جديد خالص: رابط تسجيل (مرة واحدة) — بيملا بياناته ويحجز، وبيتحوّل لعميل لوحده
  const tabNew = async () => {
    B.innerHTML = `<p class="hint">للعميل اللي مش متسجّل خالص: بيوصله رابط يملا فيه بياناته ويحجز الزيارة، وبيتعمل له ملف عميل برقم جديد لوحده.</p>
      <div class="fld"><label>📤 رقم المهندس (المرسل)</label><div id="nwEng"></div></div>
      <div class="fld"><label>💬 الإرسال لـ</label>${WT.html('nwWt')}</div>
      <div class="fld" id="nwToF"><label>📥 رقم العميل (المستلم)</label><input class="in" id="nwTo" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"></div>
      <div class="fld"><label>🛡 نوع الإشراف <small>(العميل بيشوف البنود بس — مش النوع)</small></label>${supCardsHtml('nwSup', '')}</div>
      <div class="bk-msg" id="nwMsg"></div>
      <div class="xl-acts"><button class="btn btn-ok" id="nwGo">💬 إنشاء الرابط وإرسال واتساب</button><button class="btn btn-ghost sm" id="nwCp">📋 إنشاء ونسخ الرابط</button><button class="btn btn-ghost sm" data-close>قفل</button></div>`;
    let eng = null, t = null, sup = '';
    B.querySelector('#nwSup').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || t) return; sup = sup === b.dataset.v ? '' : b.dataset.v; B.querySelectorAll('#nwSup button').forEach(x => x.classList.toggle('on', x.dataset.v === sup)); };
    const msg = () => `السلام عليكم ورحمة الله\n\nعلشان نحجز لك *زيارة الإشراف*، سجّل بياناتك واختار الميعاد من الرابط ده:\n${t ? newUrl(t) : '(الرابط بيتعمل لما تضغط إرسال)'}${engLine(eng)}\n\n*${OFFICE}*`;
    const pv = () => B.querySelector('#nwMsg').textContent = msg();
    const sp = await TK.senderPicker(B.querySelector('#nwEng'), ctx, p => { eng = p; pv(); }); eng = sp.get(); pv();
    const make = async () => { if (t) return t; const k = tok(); await F.setDoc(F.doc(db, 'newLinks', k), { active: true, at: F.serverTimestamp(), by: me.uid, byName, engName: (eng && eng.name) || byName, engPhone: (eng && eng.phone) || '', sup, to: F.toEn(B.querySelector('#nwTo').value).replace(/\D/g, '') }); t = k; pv(); return k; };
    const wt = WT.bind(B, 'nwWt', v => { B.querySelector('#nwToF').hidden = v === 'g'; });
    B.querySelector('#nwGo').onclick = async () => { const g = wt() === 'g', to = F.toEn(B.querySelector('#nwTo').value).replace(/\D/g, ''); if (!g && to.length < 9) { B.querySelector('#nwTo').focus(); return toast('اكتب رقم واتساب العميل', 1); }
      const w = window.open('', TK.WA_WIN); try { await make(); const u = WT.url(g ? '' : to, msg()); if (w) w.location.href = u; else location.href = u; toast('اتعمل الرابط ✓ — أول ما العميل يسجّل هيظهر في الحجوزات'); } catch (e) { if (w) w.close(); toast(F.authMsg(e), 1); } };
    B.querySelector('#nwCp').onclick = async () => { try { await make(); try { await navigator.clipboard.writeText(newUrl(t)); } catch (e) { } toast('اتعمل الرابط واتنسخ ✓'); } catch (e) { toast(F.authMsg(e), 1); } };
  };
  const go = () => ({ link: tabLink, me: tabMe, new: tabNew }[tab])();
  M.$('#bkT').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; if (!c) pick = null; M.$('#bkT').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); go(); };
  go();
}
export const linkModal = (c, ctx) => bookModal(c, ctx);

/* ---------- v17: العملاء اللي سجّلوا من «رابط عميل جديد» ⇒ ملف عميل برقم السنة الجاي (أول ما أي حد من الإشراف يفتح) ---------- */
let convBusy = false;
export async function convertNew(ctx) {
  const { F, db } = ctx; if (convBusy) return 0; convBusy = true; let n = 0;
  try {
    const s = await F.getDocs(F.query(F.collection(db, 'bookings'), F.where('src', '==', 'new'))); const L = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(b => b.clientNo == null);
    if (!L.length) return 0; const all = await ctx.loadClients(true); const Y = CD.nowYear();
    for (const b of L) {
      let NL = {}; try { const ns = await F.getDoc(F.doc(db, 'newLinks', b.token || b.id)); if (ns.exists()) NL = ns.data(); } catch (e) { }
      const [no, code] = await F.runTransaction(db, async tx => {
        const bref = F.doc(db, 'bookings', b.id), bs = await tx.get(bref); if (!bs.exists() || bs.data().clientNo != null) return [null, null];
        const mref = F.doc(db, 'meta', 'counters'); const m = await tx.get(mref); const md = m.exists() ? m.data() : {}; const no = Math.max(md.clientNo || 0, ...all.map(c => c.no || 0)) + 1;
        const yn = Math.max(md['y' + Y] || 0, CD.maxInYear(all, Y)) + 1, code = `${Y}/${yn}`; const lic = String(b.licNo || '').trim();
        const nm = String(b.name || '').trim(), normN = nm.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
        const c = { no, codes: [code], year: Y, name: nm, type: b.ctype || '', district: b.district || '', licenses: lic ? [{ no: lic, date: b.licDate || '' }] : [], service: '', serviceYear: '', phones: b.phone || '', notes: 'اتسجّل من رابط عميل جديد', occupancy: '', stages: {}, refs: [], reportsCount: 0, selfReg: true, ...(NL.sup ? { supType: NL.sup } : {}), ...(LP.okGeo(b.geo) ? { geo: LP.geoClean(b.geo), geoFrom: 'booking', geoAt: Date.now(), geoBk: b.id } : {}), createdAt: F.serverTimestamp(), createdBy: b.by || '', createdByName: 'العميل (رابط تسجيل)' + (b.engName ? ' — ' + b.engName : '') };
        c.search = [no, code, normN, lic].join(' ');
        tx.set(mref, { clientNo: no, ['y' + Y]: yn }, { merge: true }); tx.set(F.doc(db, 'clients', String(no)), c); tx.update(bref, { clientNo: no, code, convAt: F.serverTimestamp() }); return [no, code];
      });
      if (no) { n++; all.push({ no, codes: [code] }); // v19.11: الرابط مايقفلش في وش العميل — بيتعمله رابط حجز دايم (بنفس نوع الإشراف) والرابط القديم بيحوّل عليه
        let bookT = ''; try { bookT = tok(); await F.setDoc(F.doc(db, 'bookLinks', bookT), { clientNo: no, code, name: String(b.name || '').trim(), desc: [b.ctype, b.district].filter(Boolean).join(' · '), sup: NL.sup || '', geo: LP.geoClean(b.geo), active: true, at: F.serverTimestamp(), by: b.by || NL.by || '', byName: 'رابط تسجيل' }); } catch (e) { bookT = ''; }
        try { await F.updateDoc(F.doc(db, 'newLinks', b.token || b.id), { active: false, clientNo: no, ...(bookT ? { bookT } : {}) }); } catch (e) { } TK.notifyNewClient(F, db, { no, code, name: b.name, type: b.ctype, district: b.district }, 'رابط تسجيل'); }
    }
    if (n) { ctx.dropCache && ctx.dropCache(); ctx.toast && ctx.toast(`🆕 ${n} عميل جديد سجّل من الرابط واتعمله ملف ✓`); }
  } catch (e) { console.warn('convertNew', e); } finally { convBusy = false; }
  return n;
}

/* ---------- عدد الحجوزات الجديدة (للزرار) ---------- */
export async function newCount(F, db) { try { const s = await F.getDocs(F.query(F.collection(db, 'bookings'), F.where('status', '==', 'new'))); return s.size; } catch (e) { return 0; } }

/* ---------- قايمة الحجوزات ---------- */
export async function vBookings(host, ctx) {
  const { F, db, toast, loadClients, me, byName } = ctx;
  host.innerHTML = `<div class="hello"><div><h1>📅 حجوزات الإشراف</h1><p>الحجوزات اللي جات من رابط العميل أو اتعملت من المكتب.</p></div><button class="btn btn-red" id="bkAdd">➕ حجز لعميل</button></div>
    <div class="dv-f" id="bkF">${[['new', 'الجديدة'], ['ok', 'المتأكدة'], ['done', 'اللي خلصت'], ['cancel', 'الملغية'], ['', 'الكل']].map(([k, l], i) => `<button data-t="${k}" class="${i === 0 ? 'on' : ''}">${l}</button>`).join('')}</div><div class="bk-split"><div class="bk-side">${ctx.isOwner && ctx.delDocs ? `<div class="bk-sel" id="bkSel"><label class="bk-all"><input type="checkbox" id="bkAll"> تحديد الكل</label><b id="bkSelN"></b><button type="button" class="btn btn-red sm" id="bkDel" disabled>🗑 حذف المحدد</button></div>` : ''}<div class="list" id="bkList"><p class="empty">جارٍ التحميل…</p></div></div>
    <div class="bk-mapc" id="bkMapW"><div class="bk-leg"><span><i style="background:#E1262B"></i>جديد</span><span><i style="background:#f59e0b"></i>متأكد</span><span><i style="background:#16a34a"></i>تم</span><span><i style="background:#9ca3af"></i>ملغي</span><b id="bkMN"></b></div><div class="bk-map" id="bkMap"><p class="empty">جارٍ تحميل الخريطة…</p></div><p class="hint" style="margin:6px 2px">🧭 دوس على أي دبوس ← «الاتجاهات» تفتحلك طريق القيادة في جوجل ماب.</p></div></div>`;
  let ty = 'new', B = [], C = [], MAP = null, LAY = null, MK = {}, CS = null; const SEL = new Set();
  try { C = await loadClients(); } catch (e) { }
  const byNo = {}; C.forEach(c => byNo[c.no] = c);
  // v20.5: موقع الحجز ⇄ ملف العميل (ملف العميل هو الأساس)
  const gOf = b => { const c = byNo[b.clientNo]; return LP.okGeo(b.geo) ? b.geo : c && LP.okGeo(c.geo) ? c.geo : null; };
  const gDiff = b => { const c = byNo[b.clientNo]; return LP.okGeo(b.geo) && c && LP.okGeo(c.geo) && LP.geoDist(b.geo, c.geo) > 150; };
  const geoSync = async () => { let n = 0; for (const b of B) { const c = byNo[b.clientNo]; if (!c || !LP.okGeo(b.geo) || LP.okGeo(c.geo)) continue; const g = LP.geoClean(b.geo);
      try { const fr = await F.getDoc(F.doc(db, 'clients', String(c.no))); if (!fr.exists()) continue; const fd = fr.data(); if (LP.okGeo(fd.geo)) { c.geo = fd.geo; continue; } await F.updateDoc(F.doc(db, 'clients', String(c.no)), { geo: g, geoFrom: 'booking', geoAt: Date.now(), geoBk: b.id }); c.geo = g; c.geoFrom = 'booking'; n++; syncGeo(ctx, c.no, g); } catch (e) { } }
    if (n) { ctx.dropCache && ctx.dropCache(); toast(`📍 ${n} موقع اتسحب من الحجوزات لملفات العملاء ✓`); } };
  const load = async () => { await convertNew(ctx); try { const s = await F.getDocs(F.query(F.collection(db, 'bookings'), F.orderBy('at', 'desc'), F.limit(300))); B = s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { host.querySelector('#bkList').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; } paint(); geoSync().then(paint); };
  const PC = { new: '#E1262B', ok: '#f59e0b', done: '#16a34a', cancel: '#9ca3af' };
  const paintMap = async L => { const box = host.querySelector('#bkMap'); let Lf; try { Lf = await LP.leafletLib(); } catch (e) { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
    if (!MAP) { box.innerHTML = ''; MAP = Lf.map(box).setView([24.7136, 46.6753], 11); const osm = Lf.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(MAP);
      const sat = Lf.layerGroup([Lf.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }), Lf.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 })]);
      Lf.control.layers({ '🗺 خريطة': osm, '🛰 قمر صناعي': sat }, null, { position: 'topleft' }).addTo(MAP); LAY = Lf.featureGroup().addTo(MAP);
      MAP.on('popupopen', e => { const el = e.popup.getElement(); const bt = el && el.querySelector('[data-bkgo]'); if (bt) bt.onclick = () => { MAP.closePopup(); const it = host.querySelector(`.bk-i[data-id="${CSS.escape(bt.dataset.bkgo)}"]`); if (it) { it.scrollIntoView({ behavior: 'smooth', block: 'center' }); it.classList.add('bk-hl'); setTimeout(() => it.classList.remove('bk-hl'), 2200); } }; }); }
    LAY.clearLayers(); MK = {}; const P = L.map(b => [b, gOf(b)]).filter(x => x[1]);
    P.forEach(([b, g], i) => { const c = byNo[b.clientNo], col = PC[b.status || 'new'] || PC.new, ph = b.phone || firstPhone(c);
      const ic = Lf.divIcon({ className: '', html: `<span class="bk-pin" style="--c:${col}"><b>${i + 1}</b></span>`, iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] });
      Lf.marker([g.lat, g.lng], { icon: ic, title: b.name || '' }).bindPopup(`<div class="bk-pop"><b>${esc(b.name || (c && c.name) || '')}</b><small>${esc(b.code || (c ? CD.label(c) : 'جديد'))}${(c && c.district) || b.district ? ' · ' + esc((c && c.district) || b.district) : ''}</small><small>📅 ${esc(dayL(b.date))} · ${esc(tmL(b))}</small><small>🏗 ${esc(b.stage || '')}</small>${ph ? `<small>📞 <a href="tel:${esc(ph)}" dir="ltr">${esc(ph)}</a></small>` : ''}${!LP.okGeo(b.geo) ? '<small class="bk-src">📍 من ملف العميل</small>' : gDiff(b) ? '<small class="bk-src w">📍 موقع الحجز مختلف عن ملف العميل</small>' : ''}${csHtml(b)}<div class="bk-pa"><a class="btn btn-red sm" target="_blank" rel="noopener" href="${LP.dirUrl(g)}">🧭 الاتجاهات (قيادة)</a><button type="button" class="btn btn-ghost sm" data-bkgo="${esc(b.id)}">📄 الحجز</button></div></div>`, { maxWidth: 270, minWidth: 220 }).addTo(LAY);
      MK[b.id] = LAY.getLayers()[LAY.getLayers().length - 1]; });
    host.querySelector('#bkMN').textContent = `${P.length} من ${L.length} حجز على الخريطة` + (L.length > P.length ? ` · ${L.length - P.length} من غير موقع` : '');
    const key = P.map(x => x[0].id).join(','), refit = key !== MAP._bkKey; MAP._bkKey = key; setTimeout(() => { MAP.invalidateSize(); if (P.length && refit) MAP.fitBounds(LAY.getBounds().pad(.25), { maxZoom: 16 }); }, 60); };
  // v20.89: حالة العميل الحالية (من طلباته / شيت الإكسل) — بتظهر على الحجز اللي اتأكد
  const CS_I = [[/عظم/, '🧱'], [/تشطيب/, '🎨'], [/بلدي/, '🏛'], [/إشغال|اشغال/, '🏠'], [/مطالب/, '💰'], [/منته/, '✅']];
  const csOf = b => { if (!CS || b.clientNo == null) return ''; const k = String(b.clientNo), fl = CS.fl[k] || '', rq = CS.rq[k]; return fl && fl !== 'جديد' ? fl : rq ? rq.t : fl; };
  const csHtml = b => { if (b.status !== 'ok') return ''; const v = csOf(b); if (!v) return CS ? '' : '<span class="bk-cs ld">📊 حالة العميل…</span>'; const ic = (CS_I.find(x => x[0].test(v)) || [0, '📊'])[1]; return `<span class="bk-cs">${ic} حالة العميل: <b>${esc(v)}</b></span>`; };
  const loadCS = async () => { if (CS || !B.some(b => b.status === 'ok' && b.clientNo != null)) return; try { const [fl, rq] = await Promise.all([TK.flowStatuses(F, db, C), TK.reqStatuses(F, db)]); CS = { fl, rq }; } catch (e) { CS = { fl: {}, rq: {} }; } paint(); };
  // v20.89: تحديد الحجوزات وحذفها (المالك — بباسورد الحساب، وبيتسجل في سجل النشاط)
  const selPaint = L => { const bar = host.querySelector('#bkSel'); if (!bar) return; [...SEL].forEach(id => { if (!B.some(b => b.id === id)) SEL.delete(id); }); const vis = L.map(b => b.id), n = vis.filter(id => SEL.has(id)).length;
    host.querySelector('#bkSelN').textContent = SEL.size ? `${SEL.size} متحدد` : ''; host.querySelector('#bkDel').disabled = !SEL.size; host.querySelector('#bkDel').textContent = SEL.size ? `🗑 حذف المحدد (${SEL.size})` : '🗑 حذف المحدد';
    const all = host.querySelector('#bkAll'); all.checked = !!vis.length && n === vis.length; all.indeterminate = n > 0 && n < vis.length; };
  const curL = () => B.filter(b => !ty || (b.status || 'new') === ty);
  if (host.querySelector('#bkSel')) {
    host.querySelector('#bkAll').onchange = e => { curL().forEach(b => e.target.checked ? SEL.add(b.id) : SEL.delete(b.id)); paint(); };
    host.querySelector('#bkDel').onclick = async () => { const ids = [...SEL]; if (!ids.length) return; const X = B.filter(b => ids.includes(b.id)), what = `حذف ${ids.length} حجز نهائي: ${X.slice(0, 8).map(b => `${b.code || ''} ${b.name || ''} (${b.date || ''})`).join('، ')}${X.length > 8 ? ' …' : ''}`;
      const ok = await ctx.delDocs('bookings', ids, what); if (!ok) return;
      try { const u = F.auth && F.auth.currentUser; if (u) await F.addDoc(F.collection(db, 'actlog'), { by: u.uid, byName: String(byName || 'المالك').slice(0, 80), act: 'del', txt: `🗑 حذف ${ids.length} حجز إشراف`.slice(0, 200), sub: X.slice(0, 6).map(b => `${b.code || ''} ${b.name || ''} ${b.date || ''}`.trim()).join('، ').slice(0, 200), url: 'supervision.html#bookings', at: F.serverTimestamp() }); } catch (e) { }
      B = B.filter(b => !ids.includes(b.id)); SEL.clear(); paint(); };
  }
  const paint = () => {
    const L = B.filter(b => !ty || (b.status || 'new') === ty).sort((a, b) => ty === 'new' || ty === 'ok' ? String(a.date).localeCompare(String(b.date)) : 0);
    host.querySelectorAll('#bkF button').forEach(x => { const k = x.dataset.t, n = B.filter(b => !k || (b.status || 'new') === k).length; x.innerHTML = x.textContent.replace(/ \(\d+\)$/, '') + ` (${n})`; });
    host.querySelector('#bkList').innerHTML = L.length ? L.map(b => { const c = byNo[b.clientNo], st = STS[b.status || 'new'] || STS.new, ph = b.phone || firstPhone(c), past = b.date && b.date < today() && (b.status === 'new' || b.status === 'ok');
      
      return `<div class="li bk-i${SEL.has(b.id) ? ' bk-on' : ''}" data-id="${esc(b.id)}">${host.querySelector('#bkSel') ? `<label class="bk-ck" title="تحديد"><input type="checkbox" data-ck ${SEL.has(b.id) ? 'checked' : ''}></label>` : ''}<div class="bk-d"><b>${esc(dayL(b.date))}</b><small>${esc(tmL(b))}</small></div><div class="main"><b>${b.clientNo != null ? `<a href="#c/${b.clientNo}" class="cno yc sm">${esc(b.code || (c ? CD.label(c) : '#' + b.clientNo))}</a>` : '<span class="cno yc sm">جديد</span>'} ${esc(b.name || (c && c.name) || '')} <span class="chip ${st[1]}">${st[0]}</span>${past ? ' <span class="chip warn">⏰ الميعاد عدّى</span>' : ''}${b.fwName ? ` <a class="chip ok" href="#t/${esc(b.fwTask || '')}">↪️ مع ${esc(b.fwName)}</a>` : ''}</b><span>🏗 ${esc(b.stage || '')}${b.notes ? ' · 📝 ' + esc(b.notes) : ''}</span>${csHtml(b)}<span class="bk-m">${b.src === 'staff' ? '🏢 اتحجز من المكتب' + (b.byName ? ' — ' + esc(b.byName) : '') : b.src === 'cust' ? '📱 العميل حجز من حسابه' : b.src === 'new' ? '👤 عميل جديد — اتسجّل لوحده' + (b.engName ? ' (مع ' + esc(b.engName) + ')' : '') : '🔗 من رابط العميل'} · ${ms(b.at) ? new Date(ms(b.at)).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : ''}${ph ? ` · <span dir="ltr">${esc(ph)}</span>` : ''}</span></div>
        <div class="bk-a">${gOf(b) ? `<button type="button" class="btn btn-ghost sm" data-pin>📍 على الخريطة</button><a class="btn btn-ghost sm" target="_blank" rel="noopener" href="${LP.dirUrl(gOf(b))}" title="${LP.okGeo(b.geo) ? 'موقع الحجز' : 'من ملف العميل'}">🧭 الاتجاهات</a>` : '<span class="chip warn">📍 من غير موقع</span>'}${gDiff(b) ? '<span class="chip warn" title="الموقع اللي العميل حدده في الحجز بعيد عن الموقع المتسجّل في ملفه">📍 موقع مختلف</span>' : ''}${b.status !== 'ok' && b.status !== 'done' ? '<button class="btn btn-ok sm" data-s="ok">✓ تأكيد</button>' : ''}<button class="btn btn-ghost sm" data-mv>🗓 تغيير الموعد</button>${b.status !== 'done' ? '<button class="btn btn-ghost sm" data-s="done">✔ تم</button>' : ''}${b.status !== 'cancel' ? '<button class="btn btn-ghost sm" data-s="cancel">✕ إلغاء</button>' : ''}${b.status === 'ok' && b.clientNo != null ? `<button class="btn btn-ghost sm" data-fw>↪️ ${b.fwName ? 'غيّر الموظف' : 'تحويل لموظف'}</button>` : ''}<button class="btn btn-ghost sm" data-wa>💬 واتساب</button>${b.clientNo != null ? `<a class="btn btn-ghost sm" href="#c/${b.clientNo}">📂 ملف العميل</a>` : ''}</div></div>`; }).join('') : '<p class="empty">مفيش حجوزات هنا.</p>';
    paintMap(L); selPaint(L); loadCS();
  };
  host.querySelector('#bkF').onclick = e => { const b = e.target.closest('button'); if (!b) return; ty = b.dataset.t; host.querySelectorAll('#bkF button').forEach(x => x.classList.toggle('on', x === b)); paint(); };
  host.querySelector('#bkList').onclick = async e => {
    const it = e.target.closest('.bk-i'); if (!it) return; const b = B.find(x => x.id === it.dataset.id); const s = e.target.closest('[data-s]'), c = byNo[b.clientNo];
    const ck = e.target.closest('[data-ck]'); if (ck) { ck.checked ? SEL.add(b.id) : SEL.delete(b.id); it.classList.toggle('bk-on', ck.checked); return selPaint(curL()); }
    if (e.target.closest('[data-pin]')) { const m = MK[b.id]; if (m && MAP) { host.querySelector('#bkMapW').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); MAP.setView(m.getLatLng(), 17); m.openPopup(); } return; }
    if (e.target.closest('[data-mv]')) return mvModal(b, c, ctx, paint);
    if (e.target.closest('[data-fw]')) return fwBooking(b, c, ctx, paint);
    if (e.target.closest('[data-wa]')) return sendMsg(c || { name: b.name }, `السلام عليكم ورحمة الله\n${GR.greet(b.name || (c && c.name) || '', c && c.salut)}\n\nبخصوص حجز *زيارة الإشراف*:\nالمرحلة: *${b.stage}*\nالموعد: *${dayL(b.date)} — ${tmL(b)}*\n\n*${OFFICE}*`, { phone: b.phone || firstPhone(c) });
    if (!s) return; const upd = { status: s.dataset.s };
    try { await F.updateDoc(F.doc(db, 'bookings', b.id), { ...upd, upd: F.serverTimestamp(), updBy: byName }); Object.assign(b, upd); paint(); toast('اتحدّث الحجز ✓'); } catch (x) { toast(F.authMsg(x), 1); }
  };
  host.querySelector('#bkAdd').onclick = () => bookModal(null, { ...ctx, C, done: load });
  load();
}

