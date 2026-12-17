// v16.9: حجز الإشراف — رابط خاص لكل عميل + قايمة الحجوزات في الإشراف + حجز من المكتب
import * as CD from './sup-codes.js?v=19.15';
import * as TK from './sup-task.js?v=19.15';
import * as GR from './greet.js?v=19.15';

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
export const supCardsHtml = (id, v) => `<div class="sup-cards" id="${id}">${[['normal', '🛡', 'إشراف عادي', 'البنود المختارة بس'], ['full', '🛡️', 'إشراف شامل', 'كل البنود']].map(([k, i, l, d]) => `<button type="button" class="sup-card sc-${k}${v === k ? ' on' : ''}" data-v="${k}" aria-pressed="${v === k}"><span class="sc-i">${i}</span><b>${l}</b><small>${d}</small></button>`).join('')}</div>`;
export const stagesFor = sup => sup === 'full' ? [...SUP_FULL, 'أخرى'] : sup === 'normal' ? [...SUP_NORMAL, 'أخرى'] : STAGES;
// تحديث نوع الإشراف في روابط الحجز الشغالة للعميل (علشان العميل يشوف البنود الصح)
export async function syncLinks(ctx, no, sup) { const { F, db } = ctx; const s = await F.getDocs(F.query(F.collection(db, 'bookLinks'), F.where('clientNo', '==', no))); await Promise.all(s.docs.filter(d => d.data().active).map(d => F.updateDoc(d.ref, { sup: sup || '' }))); }
// v19.14: إيقاف الحجز (ملفات ناقصة) — بيتنقل لكل روابط العميل الشغالة
export async function syncHold(ctx, no, hold) { const { F, db } = ctx; const s = await F.getDocs(F.query(F.collection(db, 'bookLinks'), F.where('clientNo', '==', no))); await Promise.all(s.docs.filter(d => d.data().active).map(d => F.updateDoc(d.ref, { hold: !!hold }))); }
export const SLOTS = { am: 'صباحي (8 ص – 12 م)', pm: 'مسائي (12 م – 5 م)' };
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

/* ---------- v17: «➕ حجز لعميل» — ٣ تابات: رابط لعميل مسجّل · أحجز أنا · عميل جديد ---------- */
export const newUrl = t => new URL('book.html?n=' + t, location.href).href;
const OFFICE = 'شركة سعد الشمراني للاستشارات الهندسية';
const engLine = p => p && p.phone ? `\n\nللتواصل مع ${TK.eng(p.name)}: ${p.phone}` : '';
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
    const make = async () => { const t = tok(); await F.setDoc(F.doc(db, 'bookLinks', t), { clientNo: x.no, code: CD.label(x), name: x.name || '', desc: [x.type, x.district].filter(Boolean).join(' · '), sup: x.supType || '', hold: !!x.bookHold, active: true, at: F.serverTimestamp(), by: me.uid, byName }); return t; };
    let t; try { const s = await F.getDocs(F.query(F.collection(db, 'bookLinks'), F.where('clientNo', '==', x.no))); const L = s.docs.filter(d => d.data().active).sort((a, b) => ms(b.data().at) - ms(a.data().at)); t = L.length ? L[0].id : await make(); if (L.length && ((L[0].data().sup || '') !== (x.supType || '') || !!L[0].data().hold !== !!x.bookHold)) F.updateDoc(L[0].ref, { sup: x.supType || '', hold: !!x.bookHold }).catch(() => { }); }
    catch (e) { H.innerHTML = `<p class="err">${esc(F.authMsg(e))}</p>`; return; }
    let ph = firstPhone(x), eng = null;
    H.innerHTML = `${c ? '' : `<p class="hint">العميل: <b>${esc(CD.label(x))} — ${esc(x.name)}</b> <button class="btn btn-ghost sm" id="lkCh">تغيير</button></p>`}${x.bookHold ? '<p class="hold-n">⛔ الحجز موقوف للعميل ده (ملفات ناقصة) — لما يفتح الرابط هيشوف رسالة الملفات الناقصة ومش هيقدر يحجز. اقفل الإيقاف من صفحة العميل علشان يحجز عادي.</p>' : ''}<p class="hint">ابعت الرابط ده للعميل — بيفتحله صفحة الحجز على طول باسمه ومشروعه. الرابط خاص بالعميل ده بس.</p>
      <div class="bk-url"><input class="in" dir="ltr" readonly value="${esc(linkUrl(t))}"><button class="btn btn-ghost sm" id="bkCp">📋 نسخ</button></div>
      <div class="fld" ${ph ? 'hidden' : ''} id="lkPhF"><label>📥 رقم واتساب العميل (مش متسجّل — هيتحفظ في ملفه)</label><input class="in" id="lkPh" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"></div>
      <div class="fld"><label>📤 رقم المهندس (المرسل)</label><div id="lkEng"></div></div><div class="bk-msg" id="lkMsg"></div>
      <div class="xl-acts"><button class="btn btn-ok" id="lkWa">💬 إرسال واتساب${ph ? ' لـ ' + esc(ph) : ''}</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(linkUrl(t))}">👁 افتح الصفحة</a><button class="btn btn-ghost sm" id="bkNew" title="الرابط القديم يقف ويتعمل واحد جديد">🔄 رابط جديد</button><button class="btn btn-ghost sm" data-close>قفل</button></div>`;
    const msg = () => `السلام عليكم ورحمة الله\n${GR.greet(x.name || '', x.salut)}\n\nتقدر تحجز موعد *زيارة الإشراف* لمشروعك (*${CD.label(x)}*) من الرابط ده:\n${linkUrl(t)}${engLine(eng)}\n\n*${OFFICE}*`;
    const pv = () => H.querySelector('#lkMsg').textContent = msg();
    const sp = await TK.senderPicker(H.querySelector('#lkEng'), ctx, p => { eng = p; pv(); }); eng = sp.get(); pv();
    const ch = H.querySelector('#lkCh'); if (ch) ch.onclick = () => { pick = null; tabLink(); };
    H.querySelector('#bkCp').onclick = async () => { try { await navigator.clipboard.writeText(linkUrl(t)); } catch (e) { const i = H.querySelector('.bk-url input'); i.select(); document.execCommand('copy'); } toast('اتنسخ الرابط ✓'); };
    H.querySelector('#bkNew').onclick = async () => { if (!confirm('الرابط القديم هيقف ومش هيشتغل. تعمل رابط جديد؟')) return; try { await F.updateDoc(F.doc(db, 'bookLinks', t), { active: false }); await make(); tabLink(); toast('اتعمل رابط جديد ✓'); } catch (e) { toast(F.authMsg(e), 1); } };
    H.querySelector('#lkWa').onclick = async () => {
      let to = ph; if (!to) { to = F.toEn(H.querySelector('#lkPh').value).replace(/\D/g, ''); if (to.length < 9) { H.querySelector('#lkPh').focus(); return toast('اكتب رقم واتساب العميل', 1); }
        try { await F.updateDoc(F.doc(db, 'clients', String(x.no)), { phones: to }); x.phones = to; ph = to; ctx.dropCache && ctx.dropCache(); toast('اتحفظ رقم العميل في ملفه ✓'); } catch (e) { toast(F.authMsg(e), 1); } }
      window.open(`https://wa.me/${waNo(to)}?text=${encodeURIComponent(msg())}`, TK.WA_WIN); };
  };
  // ٢) أحجز أنا
  const tabMe = async () => { B.innerHTML = `<div id="sbF" ${pick ? '' : 'hidden'}><p class="hint" id="sbC">${pick ? `العميل: <b>${esc(CD.label(pick))} — ${esc(pick.name)}</b>` : ''}</p>
      <div class="row2"><div class="fld"><label>المرحلة</label><select class="in" id="sbS">${stagesFor(pick && pick.supType).map(s => `<option>${esc(s)}</option>`).join('')}</select></div><div class="fld"><label>اليوم</label><input class="in" type="date" id="sbD" min="${today()}" value="${today()}"></div></div>
      <div class="fld"><label>الوقت</label><div class="seg" id="sbT">${Object.entries(SLOTS).map(([k, l], i) => `<button type="button" data-v="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div></div>
      <div class="fld"><label>ملاحظة (اختياري)</label><input class="in" id="sbN" maxlength="300"></div></div>
    <div class="xl-acts"><button class="btn btn-red" id="sbGo" ${pick ? '' : 'disabled'}>حجز</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`;
    if (!c) await clientSearch(p => { B.querySelector('#sbS').innerHTML = stagesFor(p.supType).map(s => `<option>${esc(s)}</option>`).join(''); B.querySelector('#sbF').hidden = false; B.querySelector('#sbGo').disabled = false; B.querySelector('#sbC').innerHTML = ''; });
    let slot = 'am';
    B.querySelector('#sbT').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; slot = b.dataset.v; B.querySelector('#sbT').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
    B.querySelector('#sbGo').onclick = async () => { if (!pick) return; const d = B.querySelector('#sbD').value; if (!d) return toast('اختار اليوم', 1); const g = B.querySelector('#sbGo'); g.disabled = true;
      try { await F.addDoc(F.collection(db, 'bookings'), { clientNo: pick.no, code: CD.label(pick), name: pick.name || '', stage: B.querySelector('#sbS').value, date: d, slot, notes: B.querySelector('#sbN').value.trim(), phone: firstPhone(pick), status: 'ok', src: 'staff', by: me.uid, byName, at: F.serverTimestamp() });
        TK.actNote(ctx, TK.SUP, `📅 ${byName} حجز زيارة إشراف`, `${CD.label(pick)} ${pick.name} · ${B.querySelector('#sbS').value} · ${d}`, 'supervision.html#bookings');
        toast('اتحجز ✓'); M.close(); ctx.done && ctx.done(); } catch (e) { toast(F.authMsg(e), 1); g.disabled = false; } };
  };
  // ٣) عميل جديد خالص: رابط تسجيل (مرة واحدة) — بيملا بياناته ويحجز، وبيتحوّل لعميل لوحده
  const tabNew = async () => {
    B.innerHTML = `<p class="hint">للعميل اللي مش متسجّل خالص: بيوصله رابط يملا فيه بياناته ويحجز الزيارة، وبيتعمل له ملف عميل برقم جديد لوحده.</p>
      <div class="fld"><label>📤 رقم المهندس (المرسل)</label><div id="nwEng"></div></div>
      <div class="fld"><label>📥 رقم العميل (المستلم)</label><input class="in" id="nwTo" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"></div>
      <div class="fld"><label>🛡 نوع الإشراف <small>(العميل بيشوف البنود بس — مش النوع)</small></label>${supCardsHtml('nwSup', '')}</div>
      <div class="bk-msg" id="nwMsg"></div>
      <div class="xl-acts"><button class="btn btn-ok" id="nwGo">💬 إنشاء الرابط وإرسال واتساب</button><button class="btn btn-ghost sm" id="nwCp">📋 إنشاء ونسخ الرابط</button><button class="btn btn-ghost sm" data-close>قفل</button></div>`;
    let eng = null, t = null, sup = '';
    B.querySelector('#nwSup').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || t) return; sup = sup === b.dataset.v ? '' : b.dataset.v; B.querySelectorAll('#nwSup button').forEach(x => x.classList.toggle('on', x.dataset.v === sup)); };
    const msg = () => `السلام عليكم ورحمة الله\n\nعلشان نحجز لك *زيارة الإشراف*، سجّل بياناتك واختار الميعاد من الرابط ده:\n${t ? newUrl(t) : '(الرابط بيتعمل لما تضغط إرسال)'}${engLine(eng)}\n\n*${OFFICE}*`;
    const pv = () => B.querySelector('#nwMsg').textContent = msg();
    const sp = await TK.senderPicker(B.querySelector('#nwEng'), ctx, p => { eng = p; pv(); }); eng = sp.get(); pv();
    const make = async () => { if (t) return t; const k = tok(); await F.setDoc(F.doc(db, 'newLinks', k), { active: true, at: F.serverTimestamp(), by: me.uid, byName, engName: (eng && eng.name) || byName, engPhone: (eng && eng.phone) || '', sup, to: F.toEn(B.querySelector('#nwTo').value).replace(/\D/g, '') }); t = k; pv(); return k; };
    B.querySelector('#nwGo').onclick = async () => { const to = F.toEn(B.querySelector('#nwTo').value).replace(/\D/g, ''); if (to.length < 9) { B.querySelector('#nwTo').focus(); return toast('اكتب رقم واتساب العميل', 1); }
      const w = window.open('', TK.WA_WIN); try { await make(); const u = `https://wa.me/${waNo(to)}?text=${encodeURIComponent(msg())}`; if (w) w.location.href = u; else location.href = u; toast('اتعمل الرابط ✓ — أول ما العميل يسجّل هيظهر في الحجوزات'); } catch (e) { if (w) w.close(); toast(F.authMsg(e), 1); } };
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
        const c = { no, codes: [code], year: Y, name: nm, type: b.ctype || '', district: b.district || '', licenses: lic ? [{ no: lic, date: b.licDate || '' }] : [], service: '', serviceYear: '', phones: b.phone || '', notes: 'اتسجّل من رابط عميل جديد', occupancy: '', stages: {}, refs: [], reportsCount: 0, selfReg: true, ...(NL.sup ? { supType: NL.sup } : {}), createdAt: F.serverTimestamp(), createdBy: b.by || '', createdByName: 'العميل (رابط تسجيل)' + (b.engName ? ' — ' + b.engName : '') };
        c.search = [no, code, normN, lic].join(' ');
        tx.set(mref, { clientNo: no, ['y' + Y]: yn }, { merge: true }); tx.set(F.doc(db, 'clients', String(no)), c); tx.update(bref, { clientNo: no, code, convAt: F.serverTimestamp() }); return [no, code];
      });
      if (no) { n++; all.push({ no, codes: [code] }); // v19.11: الرابط مايقفلش في وش العميل — بيتعمله رابط حجز دايم (بنفس نوع الإشراف) والرابط القديم بيحوّل عليه
        let bookT = ''; try { bookT = tok(); await F.setDoc(F.doc(db, 'bookLinks', bookT), { clientNo: no, code, name: String(b.name || '').trim(), desc: [b.ctype, b.district].filter(Boolean).join(' · '), sup: NL.sup || '', active: true, at: F.serverTimestamp(), by: b.by || NL.by || '', byName: 'رابط تسجيل' }); } catch (e) { bookT = ''; }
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
    <div class="dv-f" id="bkF">${[['new', 'الجديدة'], ['ok', 'المتأكدة'], ['done', 'اللي خلصت'], ['cancel', 'الملغية'], ['', 'الكل']].map(([k, l], i) => `<button data-t="${k}" class="${i === 0 ? 'on' : ''}">${l}</button>`).join('')}</div><div class="list" id="bkList"><p class="empty">جارٍ التحميل…</p></div>`;
  let ty = 'new', B = [], C = [];
  try { C = await loadClients(); } catch (e) { }
  const byNo = {}; C.forEach(c => byNo[c.no] = c);
  const load = async () => { await convertNew(ctx); try { const s = await F.getDocs(F.query(F.collection(db, 'bookings'), F.orderBy('at', 'desc'), F.limit(300))); B = s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { host.querySelector('#bkList').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; } paint(); };
  const paint = () => {
    const L = B.filter(b => !ty || (b.status || 'new') === ty).sort((a, b) => ty === 'new' || ty === 'ok' ? String(a.date).localeCompare(String(b.date)) : 0);
    host.querySelectorAll('#bkF button').forEach(x => { const k = x.dataset.t, n = B.filter(b => !k || (b.status || 'new') === k).length; x.innerHTML = x.textContent.replace(/ \(\d+\)$/, '') + ` (${n})`; });
    host.querySelector('#bkList').innerHTML = L.length ? L.map(b => { const c = byNo[b.clientNo], st = STS[b.status || 'new'] || STS.new, ph = b.phone || firstPhone(c), past = b.date && b.date < today() && (b.status === 'new' || b.status === 'ok');
      const wa = `السلام عليكم ورحمة الله\n${GR.greet(b.name || '')}\n\nبخصوص حجز *زيارة الإشراف*:\nالمرحلة: *${b.stage}*\nالموعد: *${dayL(b.date)} — ${SLOTS[b.slot] || ''}*\n\n*${OFFICE}*`;
      return `<div class="li bk-i" data-id="${esc(b.id)}"><div class="bk-d"><b>${esc(dayL(b.date))}</b><small>${esc(SLOTS[b.slot] || '')}</small></div><div class="main"><b>${b.clientNo != null ? `<a href="#c/${b.clientNo}" class="cno yc sm">${esc(b.code || (c ? CD.label(c) : '#' + b.clientNo))}</a>` : '<span class="cno yc sm">جديد</span>'} ${esc(b.name || (c && c.name) || '')} <span class="chip ${st[1]}">${st[0]}</span>${past ? ' <span class="chip warn">⏰ الميعاد عدّى</span>' : ''}</b><span>🏗 ${esc(b.stage || '')}${b.notes ? ' · 📝 ' + esc(b.notes) : ''}</span><span class="bk-m">${b.src === 'staff' ? '🏢 اتحجز من المكتب' + (b.byName ? ' — ' + esc(b.byName) : '') : b.src === 'new' ? '👤 عميل جديد — اتسجّل لوحده' + (b.engName ? ' (مع ' + esc(b.engName) + ')' : '') : '🔗 من رابط العميل'} · ${ms(b.at) ? new Date(ms(b.at)).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : ''}${ph ? ` · <span dir="ltr">${esc(ph)}</span>` : ''}</span></div>
        <div class="bk-a">${b.status !== 'ok' && b.status !== 'done' ? '<button class="btn btn-ok sm" data-s="ok">✓ تأكيد</button>' : ''}<button class="btn btn-ghost sm" data-mv>🗓 تغيير الموعد</button>${b.status !== 'done' ? '<button class="btn btn-ghost sm" data-s="done">✔ تم</button>' : ''}${b.status !== 'cancel' ? '<button class="btn btn-ghost sm" data-s="cancel">✕ إلغاء</button>' : ''}${ph ? `<a class="btn btn-ghost sm" target="shamrani_wa" rel="noopener" href="https://wa.me/${waNo(ph)}?text=${encodeURIComponent(wa)}">💬 واتساب</a>` : ''}${b.clientNo != null ? `<a class="btn btn-ghost sm" href="#c/${b.clientNo}">📂 ملف العميل</a>` : ''}</div></div>`; }).join('') : '<p class="empty">مفيش حجوزات هنا.</p>';
  };
  host.querySelector('#bkF').onclick = e => { const b = e.target.closest('button'); if (!b) return; ty = b.dataset.t; host.querySelectorAll('#bkF button').forEach(x => x.classList.toggle('on', x === b)); paint(); };
  host.querySelector('#bkList').onclick = async e => {
    const it = e.target.closest('.bk-i'); if (!it) return; const b = B.find(x => x.id === it.dataset.id); const s = e.target.closest('[data-s]'), mv = e.target.closest('[data-mv]');
    let upd = null;
    if (s) upd = { status: s.dataset.s };
    if (mv) { const d = prompt('اليوم الجديد (مثلاً ' + today() + ')', b.date || today()); if (!d) return; if (!/^\d{4}-\d{2}-\d{2}$/.test(d.trim())) return toast('اكتب التاريخ كده: 2026-12-20', 1); const sl = confirm('صباحي؟ (إلغاء = مسائي)') ? 'am' : 'pm'; upd = { date: d.trim(), slot: sl, status: 'ok' }; }
    if (!upd) return;
    try { await F.updateDoc(F.doc(db, 'bookings', b.id), { ...upd, upd: F.serverTimestamp(), updBy: byName }); Object.assign(b, upd); paint(); toast('اتحدّث الحجز ✓'); } catch (x) { toast(F.authMsg(x), 1); }
  };
  host.querySelector('#bkAdd').onclick = () => bookModal(null, { ...ctx, C, done: load });
  load();
}

