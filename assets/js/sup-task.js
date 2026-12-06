// v17: الموظفين (من حساباتهم) + تحويل رقم طلب لموظف + صفحة المهمة + الإشعارات (القسم الإنشائي)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const norm = s => toEn(String(s || '')).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const ms = x => x && x.toMillis ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : +x || 0;
export const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
export const waNo = p => { const d = toEn(p).replace(/\D/g, ''); return d ? '966' + d.replace(/^966/, '').replace(/^0/, '') : ''; };
export const STRUCT = 'الإنشائي';
export const SUP = 'الإشراف';
export const REMIND_DAYS = 3;
export const TST = { work: ['⏳', 'جاري العمل'], up: ['📤', 'اترفع على بلدي'], fix: ['🔁', 'محتاج تعديل'], docs: ['📄', 'ناقص مستندات'], done: ['✅', 'تم / اعتمد'], rej: ['❌', 'مرفوض'], hold: ['⏸', 'متوقف'] };
const OPEN = s => !['done', 'rej'].includes(s || 'work');
const ROOT = new URL('../../', import.meta.url).href, abs = u => u ? new URL(u, ROOT).href : '#';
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

// خانة اختيار موظف بالبحث (الاسم/القسم/الرقم)
export function picker(host, { list, value, ph = 'اكتب اسم الموظف أو قسمه أو رقمه', onPick }) {
  host.classList.add('pp'); host.innerHTML = `<input class="in" placeholder="${esc(ph)}" autocomplete="off"><div class="pp-l" hidden></div>`;
  const inp = host.querySelector('input'), L = host.querySelector('.pp-l'); let cur = value || null;
  const lab = p => p ? `${p.name}${p.phone ? ' — ' + p.phone : ''}` : '';
  inp.value = lab(cur);
  const show = () => { const q = norm(inp.value === lab(cur) ? '' : inp.value); const R = list.filter(p => !q || q.split(' ').every(w => norm(`${p.name} ${p.dept || ''} ${p.phone || ''}`).includes(w))).slice(0, 30);
    L.innerHTML = R.length ? R.map(p => `<button type="button" data-id="${esc(p.id)}"><b>${esc(p.name)}</b>${p.dept ? `<span style="color:var(--mut);font-size:12px">${esc(p.dept)}</span>` : ''}<small>${esc(p.phone || 'من غير رقم')}</small></button>`).join('') : '<p class="hint" style="padding:10px">مفيش موظف بالاسم ده</p>'; L.hidden = false; };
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

/* ---------- الإشعارات ---------- */
// to: 'd:<القسم>' أو 'u:<uid>'
export async function notify(F, db, n) { try { await F.addDoc(F.collection(db, 'notifs'), { to: n.to, kind: n.kind || '', title: String(n.title || '').slice(0, 120), body: String(n.body || '').slice(0, 300), url: n.url || '', by: n.by || '', at: F.serverTimestamp() }); } catch (e) { console.warn('notify', e); } }
export const notifyNewClient = (F, db, c, by) => notify(F, db, { to: 'd:' + STRUCT, kind: 'client', title: `🆕 عميل جديد ${c.code || ''}`, body: [c.name, c.type, c.district].filter(Boolean).join(' · '), url: `supervision.html#c/${c.no}`, by });

// جرس الإشعارات (الإشراف والبوابة)
export function mountBell(slot, ctx) {
  const { F, db, me, emp, isOwner } = ctx; if (!slot || !me) return;
  const dept = (emp && emp.dept) || ''; const struct = isOwner || dept === STRUCT;
  slot.innerHTML = `<button class="bell" type="button" title="الإشعارات">🔔<i hidden></i></button>`; const btn = slot.querySelector('.bell'), badge = btn.querySelector('i');
  let items = [], first = true; const known = new Set();
  // v17.3: الإشعار بيفضل منوّر (مقري/مش مقري) لحد ما تعمل «تجاهل» — زي الشات
  const day = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), pid = x => x.kind === 'remind' ? x.id + '@' + day() : x.id;
  const store = k => ({ get: () => { try { return JSON.parse(ls(k + me.uid) || '{}'); } catch (e) { return {}; } }, add: ids => { const P = store(k).get(), now = Date.now(); ids.forEach(i => P[i] = now); Object.keys(P).forEach(x => { if (now - P[x] > 30 * 864e5) delete P[x]; }); ls(k + me.uid, JSON.stringify(P)); } });
  const DIS = store('sh.ntDis.'), POP = store('sh.ntPop.'), snoozed = () => (+ls('sh.ntSnooze.' + me.uid) || 0) > Date.now();
  const unread = () => { const D = DIS.get(); return items.filter(x => !D[pid(x)]); };
  const paintBadge = () => { const n = unread().length; badge.hidden = !n; badge.textContent = n > 9 ? '9+' : n; btn.classList.toggle('ring', !!n); };
  const load = async () => {
    const L = [];
    // كل قسم بيوصله إشعارات قسمه بس — والمالك بيشوف كله · واللي عمل الإجراء مايوصلوش
    try { const tos = ['u:' + me.uid]; if (dept) tos.push('d:' + dept);
      const s = await F.getDocs(isOwner ? F.query(F.collection(db, 'notifs'), F.orderBy('at', 'desc'), F.limit(80)) : F.query(F.collection(db, 'notifs'), F.where('to', 'in', [...new Set(tos)])));
      s.docs.forEach(d => { const x = d.data(); if (x.by && x.by === me.uid) return; L.push({ id: d.id, ...x, t: ms(x.at) || Date.now() }); }); } catch (e) { console.warn('notifs', e); }
    // 📅 طلبات إشراف جديدة من العملاء ← قسم الإشراف (والمالك)
    if (isOwner || dept === SUP) { try { const s = await F.getDocs(F.query(F.collection(db, 'bookings'), F.where('status', '==', 'new')));
      s.docs.forEach(d => { const b = d.data(); if (b.src === 'staff') return; L.push({ id: 'b' + d.id, kind: 'booking', title: `📅 طلب إشراف جديد — ${b.code || 'عميل جديد'} ${b.name || ''}`, body: `${b.stage || ''} · ${b.date || ''} ${b.slot === 'pm' ? 'مسائي' : 'صباحي'}${b.src === 'new' ? ' · 👤 عميل جديد' : ''}`, url: 'supervision.html#bookings', t: ms(b.at) || Date.now() }); }); } catch (e) { } }
    // ⏰ تذكير: طلب ماتحدّثش من ٣ أيام أو جه ميعاد المتابعة
    try { const q = struct ? F.query(F.collection(db, 'tasks'), F.limit(300)) : F.query(F.collection(db, 'tasks'), F.where('to', '==', me.uid), F.limit(100));
      const s = await F.getDocs(q); const now = Date.now(), td = today();
      s.docs.forEach(d => { const t = { id: d.id, ...d.data() }; if (!OPEN(t.status)) return; if (!struct && t.to !== me.uid) return; const last = ms(t.upd) || ms(t.at); const due = t.next && t.next <= td, old = now - last > REMIND_DAYS * 864e5;
        if (due || old) L.push({ id: 'r' + t.id, kind: 'remind', title: `⏰ ${due ? 'ميعاد متابعة' : `ماتحدّثش من ${Math.floor((now - last) / 864e5)} يوم`} — ${t.stage || ''}`, body: `${t.code || ''} ${t.clientName || ''} · طلب ${t.reqNo || ''} · مع ${t.toName || ''}`, url: `supervision.html#t/${t.id}`, t: due ? Date.parse(t.next) || last : last + REMIND_DAYS * 864e5 }); }); } catch (e) { }
    items = L.filter(x => Date.now() - x.t < 21 * 864e5).sort((a, b) => b.t - a.t).slice(0, 60);
    const D = DIS.get(), fresh = items.filter(x => !known.has(x.id) && !D[pid(x)]); items.forEach(x => known.add(x.id));
    if (!first && fresh.length && !snoozed()) beep(); first = false;
    paintBadge(); const box = document.querySelector('.nt-box'); if (box) paintBox(box); popCheck();
  };
  const go = x => { POP.add([pid(x)]); const full = abs(x.url), [pg, h] = full.split('#'); if (pg === location.href.split('#')[0] && h != null) location.hash = h; else location.href = full; };
  const row = (x, D, withOpen = true) => `<div class="nt-it ${D[pid(x)] ? '' : 'new'}" data-id="${esc(x.id)}"><div class="nt-tx"><b>${esc(x.title)}</b><span>${esc(x.body || '')}</span><small>${new Date(x.t).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })}</small></div><div class="nt-ac">${withOpen ? '<button class="btn btn-red sm" data-a="open">فتح</button>' : ''}${D[pid(x)] ? '' : '<button class="btn btn-ghost sm" data-a="dis">✓ تجاهل</button>'}</div></div>`;
  function paintBox(box) { const D = DIS.get(), U = unread(); box.innerHTML = `<div class="nt-hd"><h4>🔔 الإشعارات${U.length ? ` <small>(${U.length} جديد)</small>` : ''}</h4>${U.length ? '<button class="btn btn-ghost sm" data-a="disall">✓ تجاهل الكل</button>' : ''}</div>${snoozed() ? `<p class="nt-sn">⏸ التنبيهات متوقفة لحد ${new Date(+ls('sh.ntSnooze.' + me.uid)).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' })} <button class="btn btn-ghost sm" data-a="unsnooze">رجّعها</button></p>` : ''}${items.length ? items.map(x => row(x, D)).join('') : '<p class="empty">مفيش إشعارات</p>'}`; }
  const act = (e, box, onDone) => { const b = e.target.closest('[data-a]'); if (!b) return false; const a = b.dataset.a, it = b.closest('[data-id]'), x = it && items.find(y => y.id === it.dataset.id);
    if (a === 'open' && x) { onDone && onDone(); go(x); } else if (a === 'dis' && x) DIS.add([pid(x)]); else if (a === 'disall') DIS.add(unread().map(pid)); else if (a === 'unsnooze') ls('sh.ntSnooze.' + me.uid, '0');
    else if (a.startsWith('snz')) { const m = { snz15: 15 * 6e4, snz60: 36e5 }[a]; let t = Date.now() + (m || 0); if (a === 'snzT') { const d = new Date(Date.now() + 3 * 36e5); d.setUTCDate(d.getUTCDate() + 1); d.setUTCHours(5, 0, 0, 0); t = d.getTime(); } ls('sh.ntSnooze.' + me.uid, String(t)); }
    paintBadge(); if (box && document.body.contains(box)) paintBox(box); return true; };
  btn.onclick = () => { const old = document.querySelector('.nt-box'); if (old) { old.remove(); return; } const box = document.createElement('div'); box.className = 'nt-box'; paintBox(box); document.body.appendChild(box);
    const off = e => { if (!box.contains(e.target) && !btn.contains(e.target)) { box.remove(); removeEventListener('pointerdown', off, true); } }; setTimeout(() => addEventListener('pointerdown', off, true), 0);
    box.onclick = e => act(e, box, () => box.remove()); };
  // لو الإشعار ما اتفتحش خلال دقيقتين ⇒ قايمة في نص الصفحة (فتح / تجاهل لكل واحد · تجاهل الكل · إغلاق مؤقت)
  function popCheck() {
    if (document.querySelector('.nt-pop') || document.hidden || snoozed()) return; const D = DIS.get(), P = POP.get(), now = Date.now();
    const due = items.filter(x => !D[pid(x)] && !P[pid(x)] && now - x.t >= 120e3); if (!due.length) return;
    const box = document.createElement('div'); box.className = 'nt-pop';
    const paint = () => { const D2 = DIS.get(), P2 = POP.get(), L2 = due.filter(x => !D2[pid(x)] && !P2[pid(x)]); if (!L2.length) { box.remove(); return; }
      box.innerHTML = `<div class="nt-pop-c" role="alertdialog" aria-live="assertive"><div class="nt-pop-h">🔔 تنبيهات <small>${L2.length}</small></div><div class="nt-pl">${L2.map(x => row(x, D2)).join('')}</div>
        <div class="nt-pop-a"><button class="btn btn-ghost" data-a="disall2">✓ تجاهل الكل</button><span class="nt-snz">⏸ إغلاق مؤقت: <button class="btn btn-ghost sm" data-a="snz15">15 د</button><button class="btn btn-ghost sm" data-a="snz60">ساعة</button><button class="btn btn-ghost sm" data-a="snzT">لبكره</button></span></div></div>`; };
    paint(); document.body.appendChild(box); beep();
    box.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target === box) { POP.add(due.map(pid)); box.remove(); } return; } const a = b.dataset.a;
      if (a === 'disall2') { DIS.add(due.map(pid)); box.remove(); paintBadge(); return; }
      if (a.startsWith('snz')) { act(e); POP.add(due.map(pid)); box.remove(); return; }
      if (a === 'open') { act(e, null, () => box.remove()); return; }
      act(e); paint(); };
  }
  load(); const iv = setInterval(() => { if (!document.body.contains(btn)) return clearInterval(iv); load(); }, 30e3);
  const pc = setInterval(() => { if (!document.body.contains(btn)) return clearInterval(pc); popCheck(); }, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.contains(btn)) load(); });
}
// صوت التنبيه (نغمتين خفاف)
export function beep() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A(); [[880, 0], [1175, .16]].forEach(([f, t0]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, c.currentTime + t0); g.gain.exponentialRampToValueAtTime(.2, c.currentTime + t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t0 + .35); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + .4); }); setTimeout(() => c.close(), 1000); } catch (e) { } }
try { const un = () => { try { const A = window.AudioContext || window.webkitAudioContext; if (A) { const c = new A(); c.resume().then(() => c.close()); } } catch (e) { } removeEventListener('pointerdown', un, true); }; addEventListener('pointerdown', un, true); } catch (e) { }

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

/* ---------- تحويل رقم طلب لموظف ---------- */
function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card bk-box">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) close(); }; return { ov, close, $: s => ov.querySelector(s) }; }
export async function forwardModal(c, stage, reqNo, ctx) {
  const { F, db, toast, me } = ctx; const code = ctx.code || '';
  const M = modal(`<h3>↪️ تحويل طلب لموظف</h3><p class="hint"><b>${esc(stage)}</b> · طلب رقم <b dir="ltr">${esc(reqNo || '—')}</b> · ${esc(code)} ${esc(c.name)}</p>
    <div class="fld"><label>📤 من (المرسل)</label><div id="fwFrom"></div></div>
    <div class="fld"><label>📥 حوّله لـ (المهندس المستلم)</label><div id="fwTo"></div></div>
    <div class="fld"><label>المطلوب (ملاحظة للمستلم — اختياري)</label><textarea class="in" id="fwN" rows="3" maxlength="500" placeholder="مثلاً: راجع ملاحظات البلدية وارفع التعديل"></textarea></div>
    <div class="bk-msg" id="fwMsg"></div>
    <div class="xl-acts"><button class="btn btn-ok" id="fwGo">↪️ تحويل وإرسال واتساب</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const P = await loadPeople(F, db); let to = null, from = null;
  const msg = (url = '…') => `السلام عليكم ${to ? to.name : ''} 👋\nمحوّل لك طلب: ${stage}${reqNo ? ' — رقم ' + reqNo : ''}\nالعميل: ${code} ${c.name}${M.$('#fwN').value.trim() ? '\nالمطلوب: ' + M.$('#fwN').value.trim() : ''}\nتابع وحدّث الحالة من هنا:\n${url}\n— محوّل من: ${from ? from.name : ''}${from && from.phone ? ' (' + from.phone + ')' : ''}`;
  const pv = () => M.$('#fwMsg').textContent = msg();
  picker(M.$('#fwTo'), { list: P.filter(p => p.id !== me.uid), onPick: p => { to = p; pv(); } });
  const sp = await senderPicker(M.$('#fwFrom'), ctx, p => { from = p; pv(); }); from = sp.get(); M.$('#fwN').oninput = pv; pv();
  M.$('#fwGo').onclick = async () => {
    if (!to) return toast('اختار الموظف اللي هتحوّله الطلب', 1); from = sp.get() || meP(ctx); const b = M.$('#fwGo'); b.disabled = true;
    const w = window.open('', '_blank');
    try {
      const note = M.$('#fwN').value.trim();
      const ref = await F.addDoc(F.collection(db, 'tasks'), { clientNo: c.no, code, clientName: c.name || '', stage, reqNo: reqNo || '', to: to.id, toName: to.name, toPhone: to.phone || '', toDept: to.dept || '', from: me.uid, fromName: from.name, fromPhone: from.phone || '', note, status: 'work', next: '', log: [{ at: Date.now(), by: me.uid, byName: ctx.byName, status: 'work', note: `اتحوّل لـ ${to.name}${note ? ' — ' + note : ''}` }], at: F.serverTimestamp(), upd: F.serverTimestamp() });
      const url = new URL('supervision.html#t/' + ref.id, location.href).href;
      notify(F, db, { to: 'u:' + to.id, kind: 'task', title: `📌 طلب محوّل ليك — ${stage}`, body: `${code} ${c.name} · من ${from.name}`, url: 'supervision.html#t/' + ref.id, by: me.uid });
      const wa = `https://wa.me/${waNo(to.phone)}?text=${encodeURIComponent(msg(url))}`; if (w) w.location.href = wa; else location.href = wa;
      actNote(ctx, SUP, `↪️ ${from.name} حوّل طلب «${stage}» لـ ${to.name}`, `${code} ${c.name}${reqNo ? ' · رقم ' + reqNo : ''}`, 'supervision.html#t/' + ref.id);
      toast('اتحوّل الطلب ✓'); M.close(); ctx.done && ctx.done();
    } catch (e) { if (w) w.close(); toast(F.authMsg ? F.authMsg(e) : String(e), 1); b.disabled = false; }
  };
}
// حالات الطلبات المحوّلة لعميل (للعرض جنب المرحلة)
export async function clientTasks(F, db, no) { try { const s = await F.getDocs(F.query(F.collection(db, 'tasks'), F.where('clientNo', '==', no))); const m = {}; s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ms(a.at) - ms(b.at)).forEach(t => m[t.stage] = t); return m; } catch (e) { return {}; } }
export const taskChip = t => t ? `<a class="tsk" href="#t/${esc(t.id)}" title="${esc(TST[t.status || 'work'][1])}">${TST[t.status || 'work'][0]} ${OPEN(t.status) ? 'مع' : ''} ${esc(t.toName || '')}</a>` : '';

/* ---------- صفحة المهمة ---------- */
export async function vTask(host, id, ctx) {
  const { F, db, toast, me, isOwner } = ctx;
  let t; try { const s = await F.getDoc(F.doc(db, 'tasks', id)); if (!s.exists()) { host.innerHTML = '<p class="empty">الطلب ده مش موجود أو اتمسح.</p>'; return; } t = { id, ...s.data() }; } catch (e) { host.innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const mine = t.to === me.uid, canEdit = mine || ctx.canSup; let st = t.status || 'work';
  host.innerHTML = `<div class="hello"><div><h1>📌 ${esc(t.stage)}</h1><p>طلب رقم <b dir="ltr">${esc(t.reqNo || '—')}</b> · ${esc(t.code || '')} ${esc(t.clientName || '')}</p></div>${ctx.canSup ? `<a class="btn btn-ghost" href="#c/${t.clientNo}">📂 ملف العميل</a>` : ''}</div>
    <div class="grid2"><div class="card"><h3>📋 التحويل</h3><dl class="kv"><dt>مع</dt><dd><b>${esc(t.toName)}</b>${t.toPhone ? ` <a dir="ltr" href="tel:${esc(t.toPhone)}">${esc(t.toPhone)}</a>` : ''}</dd><dt>من</dt><dd>${esc(t.fromName || '')}${t.fromPhone ? ` <a dir="ltr" href="tel:${esc(t.fromPhone)}">${esc(t.fromPhone)}</a>` : ''}</dd>${t.note ? `<dt>المطلوب</dt><dd>${esc(t.note)}</dd>` : ''}<dt>الحالة</dt><dd><b>${TST[st][0]} ${TST[st][1]}</b></dd>${t.next ? `<dt>المتابعة الجاية</dt><dd dir="ltr">${esc(t.next)}</dd>` : ''}</dl>
      ${t.fromPhone ? `<a class="btn btn-ok sm" target="_blank" rel="noopener" href="https://wa.me/${waNo(t.fromPhone)}?text=${encodeURIComponent(`بخصوص طلب ${t.stage} — رقم ${t.reqNo || ''} (${t.code || ''} ${t.clientName || ''})\nالحالة: ${TST[st][1]}`)}">💬 واتساب لـ ${esc(t.fromName || 'المرسل')}</a>` : ''}</div>
    <div class="card"><h3>✏️ تحديث الحالة</h3>${canEdit ? `<div class="tk-st" id="tkS">${Object.entries(TST).map(([k, [i, l]]) => `<button type="button" data-k="${k}" class="${k === st ? 'on' : ''}">${i} ${l}</button>`).join('')}</div>
      <div class="fld" style="margin-top:12px"><label>ملاحظة</label><textarea class="in" id="tkN" rows="3" maxlength="500" placeholder="اكتب اللي حصل…"></textarea></div>
      <div class="fld"><label>📅 المتابعة الجاية (اختياري)</label><input class="in" type="date" id="tkD" value="${esc(t.next || '')}"></div>
      <button class="btn btn-red" id="tkGo">💾 حفظ التحديث</button>` : '<p class="hint">الطلب ده مش محوّل ليك.</p>'}</div></div>
    <h3 class="sec-t">📜 السجل</h3><div class="card"><ul class="tk-log">${(t.log || []).slice().reverse().map(l => `<li><b>${TST[l.status || 'work'] ? TST[l.status || 'work'].join(' ') : ''}</b>${esc(l.note || '')}<br><small>${esc(l.byName || '')} · ${new Date(l.at).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })}${l.next ? ' · متابعة ' + esc(l.next) : ''}</small></li>`).join('') || '<li>لسه مفيش</li>'}</ul></div>`;
  if (!canEdit) return;
  host.querySelector('#tkS').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; st = b.dataset.k; host.querySelectorAll('#tkS button').forEach(x => x.classList.toggle('on', x === b)); };
  host.querySelector('#tkGo').onclick = async () => { const note = host.querySelector('#tkN').value.trim(), next = host.querySelector('#tkD').value; if (st === (t.status || 'work') && !note && next === (t.next || '')) return toast('مفيش تغيير', 1);
    const b = host.querySelector('#tkGo'); b.disabled = true;
    try { const log = [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note, next }].slice(-80);
      await F.updateDoc(F.doc(db, 'tasks', id), { status: st, next, log, upd: F.serverTimestamp(), updBy: ctx.byName });
      if (t.from && t.from !== me.uid) notify(F, db, { to: 'u:' + t.from, kind: 'task', title: `${TST[st][0]} ${TST[st][1]} — ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''} · ${ctx.byName}${note ? ': ' + note : ''}`, url: 'supervision.html#t/' + id, by: me.uid });
      actNote(ctx, SUP, `${TST[st][0]} ${ctx.byName}: ${TST[st][1]} — ${t.stage}`, `${t.code || ''} ${t.clientName || ''}${note ? ' · ' + note : ''}`, 'supervision.html#t/' + id);
      toast('اتحفظ ✓'); vTask(host, id, ctx); } catch (e) { toast(F.authMsg(e), 1); b.disabled = false; } };
}

/* ---------- قايمة الطلبات المحوّلة ---------- */
export async function vTasks(host, ctx) {
  const { F, db, me } = ctx; const all = ctx.canSup || ctx.isOwner || (ctx.emp && ctx.emp.dept === STRUCT);
  host.innerHTML = `<div class="hello"><div><h1>📌 الطلبات المحوّلة</h1><p>${all ? 'كل الطلبات المحوّلة للموظفين وحالتها.' : 'الطلبات المحوّلة ليك.'}</p></div></div><div class="dv-f" id="tkF"><button data-t="open" class="on">المفتوحة</button><button data-t="mine">بتاعتي</button><button data-t="">الكل</button></div><div class="list" id="tkL"><p class="empty">جارٍ التحميل…</p></div>`;
  let L = []; try { const q = all ? F.query(F.collection(db, 'tasks'), F.limit(400)) : F.query(F.collection(db, 'tasks'), F.where('to', '==', me.uid), F.limit(200)); L = (await F.getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at))); } catch (e) { host.querySelector('#tkL').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  let ty = 'open';
  const paint = () => { const R = L.filter(t => ty === 'open' ? OPEN(t.status) : ty === 'mine' ? t.to === me.uid || t.from === me.uid : true); const now = Date.now(), td = today();
    host.querySelector('#tkL').innerHTML = R.length ? R.map(t => { const s = TST[t.status || 'work'], late = OPEN(t.status) && ((t.next && t.next <= td) || now - (ms(t.upd) || ms(t.at)) > REMIND_DAYS * 864e5);
      return `<a class="li" href="#t/${esc(t.id)}"><span class="cno yc">${esc(t.code || '')}</span><div class="main"><b>${esc(t.stage)} · <span dir="ltr">${esc(t.reqNo || '')}</span> ${late ? '<span class="chip warn">⏰ محتاج متابعة</span>' : ''}</b><span>${esc(t.clientName || '')} — مع ${esc(t.toName || '')} · من ${esc(t.fromName || '')}</span></div><span class="chip">${s[0]} ${s[1]}</span></a>`; }).join('') : '<p class="empty">مفيش طلبات هنا.</p>'; };
  host.querySelector('#tkF').onclick = e => { const b = e.target.closest('button'); if (!b) return; ty = b.dataset.t; host.querySelectorAll('#tkF button').forEach(x => x.classList.toggle('on', x === b)); paint(); };
  paint();
}
