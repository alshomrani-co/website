// v19.51: قسم المحاسبة — كل مطالبة مالية من أي قسم بتتحفظ في finReqs/{id} وتوصل للمحاسب
// الدفع من أي مكان (المحاسب أو القسم) بيتسمّع في الكل: القسم بيعلّم «تم السداد» ⇒ المطالبة عند المحاسب بتبقى مدفوعة، والعكس
export const DEPT = { sv: ['📐', 'المساحة'], sup: ['📋', 'الإشراف'], st: ['🏗', 'الإتمام'], ar: ['🏛', 'المعماري'], in: ['🔍', 'الفحص'], acc: ['🧾', 'المحاسبة'] };
export const ACC_DEPT = 'المحاسبة';
export const deptOfTask = t => ({ 'الإنشائي': 'st', 'المعماري': 'ar' })[t && t.toDept] || 'sup';
export const num = v => { const x = parseFloat(String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; };
export const money = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('en-US');
export const leftOf = r => Math.max(0, num(r.amount) - num(r.paid));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dKey = (t = Date.now()) => new Date(t + 3 * 36e5).toISOString().slice(0, 10);

async function note(F, db, to, title, body, url, by) { try { await F.addDoc(F.collection(db, 'notifs'), { to, kind: 'acc', title: String(title).slice(0, 120), body: String(body || '').slice(0, 300), url: url || '', by: by || '', at: F.serverTimestamp() }); } catch (e) { } }
export const notifyAcc = (F, db, id, r, title) => note(F, db, 'd:' + ACC_DEPT, title || `💰 مطالبة مالية جديدة — ${(DEPT[r.dept] || DEPT.acc)[1]}`, `${r.client || ''}${r.title ? ' · ' + r.title : ''}${num(r.amount) ? ' · ' + money(r.amount) + ' ر.س' : ''} — ${r.byName || ''}`, 'accounting.html#r/' + id, r.by);
export const notifyUser = (F, db, uid, title, body, url, by) => uid ? note(F, db, 'u:' + uid, title, body, url, by) : null;

// إنشاء المطالبة لو مش موجودة (أو تحديث بياناتها الأساسية من غير ما نلمس الدفعات)
export async function upsert(F, db, id, base, { notify = true } = {}) {
  const ref = F.doc(db, 'finReqs', id); let cur = null; try { const s = await F.getDoc(ref); cur = s.exists() ? s.data() : null; } catch (e) { }
  if (cur) { const up = {}; ['client', 'phone', 'title', 'clientNo', 'code'].forEach(k => { if (base[k] != null && base[k] !== '' && base[k] !== cur[k]) up[k] = base[k]; });
    if (num(base.amount) && !num(cur.amount)) up.amount = num(base.amount);
    if (Object.keys(up).length && cur.status !== 'paid') { up.upd = Date.now(); await F.updateDoc(ref, up); } return { id, ...cur, ...up, isNew: false }; }
  const d = { dept: 'acc', src: 'manual', srcId: '', clientNo: null, code: '', client: '', phone: '', title: '', note: '', amount: 0, paid: 0, pays: [], status: 'open', seen: false, claimNo: '', at: Date.now(), upd: Date.now(), log: [], ...base };
  d.amount = num(d.amount); d.log = [{ at: Date.now(), by: d.byName || '', t: '📥 اتبعتت للمحاسبة' }];
  await F.setDoc(ref, d); if (notify) notifyAcc(F, db, id, d); return { id, ...d, isNew: true };
}

// القسم علّم «تم السداد» ⇒ المطالبة عند المحاسب بتتقفل مدفوعة
export async function deptPaid(F, db, id, { byName = '', by = '', via = 'اتعلّم من القسم' } = {}) {
  const ref = F.doc(db, 'finReqs', id); let r; try { const s = await F.getDoc(ref); if (!s.exists()) return false; r = s.data(); } catch (e) { return false; }
  if (r.status === 'paid') return true; const amt = leftOf(r), now = Date.now();
  const pays = [...(r.pays || []), { id: Math.random().toString(36).slice(2, 8), amt, via, d: dKey(), ref: '', rno: '', by: byName, from: 'dept', at: now }];
  await F.updateDoc(ref, { pays, paid: num(r.amount) || num(r.paid), status: 'paid', paidAt: now, upd: now, log: [...(r.log || []), { at: now, by: byName, t: `✅ اتعلّم «تم السداد» من ${(DEPT[r.dept] || DEPT.acc)[1]}` }].slice(-60) });
  notifyAcc(F, db, id, { ...r, by }, `✅ اتسدد من القسم — ${r.client || ''}`); return true;
}

// دفعة اتسجلت في القسم (المساحة) ⇒ بتتوزّع على المطالبات المفتوحة لنفس العميل بالأقدم
export async function applyPay(F, db, srcId, amt, info = {}) {
  let L = []; try { const s = await F.getDocs(F.query(F.collection(db, 'finReqs'), F.where('srcId', '==', srcId))); L = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.status === 'open' && leftOf(r) > 0).sort((a, b) => (a.at || 0) - (b.at || 0)); } catch (e) { return; }
  let pool = num(amt); const now = Date.now();
  for (const r of L) { if (pool <= 0) break; const a = Math.min(pool, leftOf(r)); pool -= a; const paid = num(r.paid) + a, full = paid >= num(r.amount) - 0.01;
    const pays = [...(r.pays || []), { id: Math.random().toString(36).slice(2, 8), amt: a, via: info.via || '', d: info.d || dKey(), ref: info.ref || '', rno: info.rno || '', by: info.byName || '', from: 'dept', at: now }];
    try { await F.updateDoc(F.doc(db, 'finReqs', r.id), { pays, paid, status: full ? 'paid' : 'open', ...(full ? { paidAt: now } : {}), upd: now, log: [...(r.log || []), { at: now, by: info.byName || '', t: `💵 دفعة ${money(a)} اتسجلت من ${(DEPT[r.dept] || DEPT.acc)[1]}${info.rno ? ' — سند ' + info.rno : ''}` }].slice(-60) });
      if (full) notifyAcc(F, db, r.id, r, `✅ اتسدد من القسم — ${r.client || ''}`); } catch (e) { }
  }
}

/* «💰 ابعت مطالبة للمحاسبة» — نفس المربع في كل الأقسام */
export async function sendDlg(ctx, pre = {}, done) {
  const { F, db, me, toast } = ctx, byName = ctx.byName || '';
  let cur = null; if (pre.id) { try { const s = await F.getDoc(F.doc(db, 'finReqs', pre.id)); cur = s.exists() ? s.data() : null; } catch (e) { } }
  if (cur && cur.status === 'paid') { toast && toast('✅ المطالبة دي اتسددت خلاص'); return; }
  const v = { ...pre, ...(cur || {}) }, D = pre.chooseDept;
  const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card" style="max-width:480px"><h3>💰 ${cur ? 'مطالبة مالية عند المحاسب' : 'ابعت مطالبة مالية للمحاسبة'}</h3>
    <p class="hint">${cur ? `اتبعتت للمحاسب${cur.byName ? ' — ' + esc(cur.byName) : ''} · ${num(cur.paid) ? `اتدفع ${money(cur.paid)} من ${money(cur.amount)}` : 'لسه ماتدفعتش'}` : 'المطالبة هتوصل لقسم المحاسبة، ولما تتدفع هيوصلك إشعار.'}</p>
    ${D ? `<div class="fld"><label>القسم</label><select class="in" id="asD">${Object.entries(DEPT).map(([k, [i, l]]) => `<option value="${k}" ${v.dept === k ? 'selected' : ''}>${i} ${l}</option>`).join('')}</select></div>` : ''}
    <div class="fld"><label>العميل</label><input class="in" id="asC" maxlength="120" value="${esc(v.client || '')}"></div>
    <div class="fld"><label>📱 جوال العميل</label><input class="in" id="asP" dir="ltr" inputmode="tel" maxlength="15" placeholder="05xxxxxxxx" value="${esc(v.phone || '')}"></div>
    <div class="fld"><label>البيان (المطالبة عن إيه)</label><input class="in" id="asT" maxlength="160" value="${esc(v.title || '')}" placeholder="مثال: أتعاب إصدار شهادة الإشغال"></div>
    <div class="fld"><label>المبلغ (ر.س)</label><input class="in" id="asA" dir="ltr" inputmode="decimal" style="font-size:20px;font-weight:800" value="${num(v.amount) ? esc(v.amount) : ''}" placeholder="سيبه فاضي لو المحاسب هيحدده"></div>
    <div class="fld"><label>ملاحظة للمحاسب (اختياري)</label><textarea class="in" id="asN" rows="2" maxlength="300">${esc(v.note || '')}</textarea></div>
    <p class="err" id="asE"></p><div class="xl-acts"><button class="btn btn-red" id="asGo">${cur ? '💾 حفظ التعديل' : '📤 ابعت للمحاسبة'}</button><button class="btn btn-ghost" id="asX">إلغاء</button></div></div>`;
  document.body.appendChild(ov); const $ = s => ov.querySelector(s); const close = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) close(); }; $('#asX').onclick = close; setTimeout(() => $(num(v.amount) ? '#asT' : '#asA').focus(), 60);
  $('#asGo').onclick = async () => { const b = $('#asGo'), c = $('#asC').value.trim(), t = $('#asT').value.trim(); if (!c) return $('#asE').textContent = 'اكتب اسم العميل'; if (!t) return $('#asE').textContent = 'اكتب البيان';
    b.disabled = true; const amount = num($('#asA').value), phone = String($('#asP').value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 15), nt = $('#asN').value.trim().slice(0, 300);
    try { const id = pre.id || ('m_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
      if (cur) { const now = Date.now(); await F.updateDoc(F.doc(db, 'finReqs', id), { client: c.slice(0, 120), phone, title: t.slice(0, 160), amount, note: nt, upd: now, log: [...(cur.log || []), { at: now, by: byName, t: '✎ اتعدّلت من القسم' + (num(cur.amount) !== amount ? ` — المبلغ ${money(amount)}` : '') }].slice(-60) }); }
      else await upsert(F, db, id, { dept: D ? $('#asD').value : (pre.dept || 'acc'), src: pre.src || 'manual', srcId: pre.srcId || '', clientNo: pre.clientNo ?? null, code: pre.code || '', client: c.slice(0, 120), phone, title: t.slice(0, 160), amount, note: nt, by: me.uid, byName });
      close(); toast && toast(cur ? 'اتحفظ ✓' : '📤 اتبعتت للمحاسبة ✓'); done && done(id); }
    catch (e) { b.disabled = false; $('#asE').textContent = F.authMsg ? F.authMsg(e) : String(e.message || e); } };
}

// v20.75: 🔔 تنبيه المطالبات اللي ماتسددتش — «ملخّص واحد في اليوم» بدل إشعار لكل مطالبة
// مرة واحدة في اليوم لكل الشركة (accMeta/rem — حتى لو كذا جهاز فاتح) ⇒ إشعار واحد للمحاسبة + إشعار واحد لكل موظف بعدد مطالباته
export async function remCheck(F, db, { byName = '', by = '', days } = {}) {
  try { let D = +days; if (!D) { try { const s = await F.getDoc(F.doc(db, 'accSettings', 'main')); D = s.exists() ? +s.data().remDays : 0; } catch (e) { } } D = D > 0 ? D : 3;
    const today = dKey(), ref = F.doc(db, 'accMeta', 'rem');
    const go = await F.runTransaction(db, async tx => { const d = await tx.get(ref); if (d.exists() && d.data().day === today) return false; tx.set(ref, { day: today, at: Date.now(), by: byName || '' }); return true; }).catch(() => false);
    if (!go) return 0;
    const snap = await F.getDocs(F.query(F.collection(db, 'finReqs'), F.where('status', '==', 'open'), F.limit(500))); const now = Date.now();
    const due = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => now - (+r.at || now) >= D * 864e5 && leftOf(r) > 0);
    if (!due.length) return 0;
    const old = Math.max(...due.map(r => Math.floor((now - (+r.at || now)) / 864e5))), tot = due.reduce((a, r) => a + leftOf(r), 0);
    await note(F, db, 'd:' + ACC_DEPT, `🔔 ${due.length} ${due.length === 1 ? 'مطالبة' : 'مطالبات'} لسه ماتسددتش`, `فات عليها ${D} أيام أو أكتر (أقدمهم من ${old} يوم) · الباقي ${money(tot)} ر.س`, due.length === 1 ? 'accounting.html#r/' + encodeURIComponent(due[0].id) : 'accounting.html#rem', by); // v20.75: «فتح» ⇒ عند العميل على طول
    const byU = {}; due.forEach(r => { if (r.by && r.by !== by) (byU[r.by] = byU[r.by] || []).push(r); });
    for (const [u, L] of Object.entries(byU)) await note(F, db, 'u:' + u, `🔔 ${L.length} ${L.length === 1 ? 'مطالبة بعتها' : 'مطالبات بعتها'} لسه ماتسددتش`, L.slice(0, 3).map(r => r.client || '').filter(Boolean).join('، ') + (L.length > 3 ? ' …' : ''), L.length === 1 ? 'accounting.html#r/' + encodeURIComponent(L[0].id) : 'accounting.html#rem', by);
    return due.length; } catch (e) { return 0; } }
