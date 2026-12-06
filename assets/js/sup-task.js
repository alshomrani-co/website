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
  phoneGate(ctx);
  const dept = (emp && emp.dept) || ''; const struct = isOwner || dept === STRUCT;
  slot.innerHTML = `<button class="bell" type="button" title="الإشعارات">🔔<i hidden></i></button>`; const btn = slot.querySelector('.bell'), badge = btn.querySelector('i');
  let items = [], first = true; const known = new Set();
  // v17.3: الإشعار بيفضل منوّر (مقري/مش مقري) لحد ما تعمل «تجاهل» — زي الشات
  const day = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), pid = x => x.kind === 'remind' ? x.id + '@' + day() : x.id;
  const store = k => ({ get: () => { try { return JSON.parse(ls(k + me.uid) || '{}'); } catch (e) { return {}; } }, add: ids => { const P = store(k).get(), now = Date.now(); ids.forEach(i => P[i] = now); Object.keys(P).forEach(x => { if (now - P[x] > 30 * 864e5) delete P[x]; }); ls(k + me.uid, JSON.stringify(P)); } });
  const DIS = store('sh.ntDis.'), POP = store('sh.ntPop.'), SNZ = store('sh.ntSnz.'), snzAt = x => +(SNZ.get()[pid(x)] || 0), snoozed = () => false;
  const snooze = (xs, until) => { const P = SNZ.get(); xs.forEach(x => P[pid(x)] = until); ls('sh.ntSnz.' + me.uid, JSON.stringify(P)); };
  const unread = () => { const D = DIS.get(); return items.filter(x => !x.own && !D[pid(x)]); };
  const paintBadge = () => { const n = unread().length; badge.hidden = !n; badge.textContent = n > 9 ? '9+' : n; btn.classList.toggle('ring', !!n); };
  const load = async () => {
    const L = [];
    // كل قسم بيوصله إشعارات قسمه بس — والمالك بيشوف كله · واللي عمل الإجراء مايوصلوش
    try { const tos = ['u:' + me.uid]; if (dept) tos.push('d:' + dept);
      const s = await F.getDocs(isOwner ? F.query(F.collection(db, 'notifs'), F.orderBy('at', 'desc'), F.limit(80)) : F.query(F.collection(db, 'notifs'), F.where('to', 'in', [...new Set(tos)])));
      s.docs.forEach(d => { const x = d.data(); L.push({ id: d.id, ...x, own: !!(x.by && x.by === me.uid), t: ms(x.at) || Date.now() }); }); } catch (e) { console.warn('notifs', e); }
    // 📅 طلبات إشراف جديدة من العملاء ← قسم الإشراف (والمالك)
    if (isOwner || dept === SUP) { try { const s = await F.getDocs(F.query(F.collection(db, 'bookings'), F.where('status', '==', 'new')));
      s.docs.forEach(d => { const b = d.data(); if (b.src === 'staff') return; L.push({ id: 'b' + d.id, kind: 'booking', title: `📅 طلب إشراف جديد — ${b.code || 'عميل جديد'} ${b.name || ''}`, body: `${b.stage || ''} · ${b.date || ''} ${b.slot === 'pm' ? 'مسائي' : 'صباحي'}${b.src === 'new' ? ' · 👤 عميل جديد' : ''}`, url: 'supervision.html#bookings', t: ms(b.at) || Date.now() }); }); } catch (e) { } }
    // v17.8: الدعم والمحادثات (للي معاه صلاحية الدعم) — طلبات خدمة جديدة ورسايل العملاء
    if (ctx.support) { try { const s = await F.getDocs(F.query(F.collection(db, 'tickets'), F.where('status', '==', 'new'), F.limit(30)));
        s.docs.forEach(d => { const t = d.data(); if (t.seen) return; L.push({ id: 'k' + d.id, kind: 'ticket', title: `📩 طلب خدمة جديد${t.dept ? ' — ' + t.dept : ''}`, body: [t.name, t.phone].filter(Boolean).join(' · '), url: 'portal.html#support', t: ms(t.at) || Date.now() }); }); } catch (e) { }
      try { const s = await F.getDocs(F.query(F.collection(db, 'chats'), F.orderBy('upd', 'desc'), F.limit(40)));
        s.docs.forEach(d => { const c = d.data(); if (!(c.unread > 0)) return; const m = (c.msgs || []).filter(x => x.from === 'c').slice(-1)[0] || {}; const at = +m.at || ms(c.upd) || Date.now();
          L.push({ id: 'h' + d.id + '@' + at, kind: 'chat', title: `💬 رسالة من ${c.name || 'عميل'}`, body: m.text || (m.file ? '📎 مرفق' : ''), url: 'portal.html#chats', t: at }); }); } catch (e) { } }
    // ⏰ تذكير: طلب ماتحدّثش من ٣ أيام أو جه ميعاد المتابعة
    try { const q = struct ? F.query(F.collection(db, 'tasks'), F.limit(300)) : F.query(F.collection(db, 'tasks'), F.where('to', '==', me.uid), F.limit(100));
      const s = await F.getDocs(q); const now = Date.now(), td = today();
      s.docs.forEach(d => { const t = { id: d.id, ...d.data() }; if (!OPEN(t.status)) return; if (!struct && t.to !== me.uid) return; const last = ms(t.upd) || ms(t.at); const due = t.next && t.next <= td, old = now - last > REMIND_DAYS * 864e5;
        if (due || old) L.push({ id: 'r' + t.id, kind: 'remind', title: `⏰ ${due ? 'ميعاد متابعة' : `ماتحدّثش من ${Math.floor((now - last) / 864e5)} يوم`} — ${t.stage || ''}`, body: `${t.code || ''} ${t.clientName || ''} · طلب ${t.reqNo || ''} · مع ${t.toName || ''}`, url: `supervision.html#t/${t.id}`, t: due ? Date.parse(t.next) || last : last + REMIND_DAYS * 864e5 }); }); } catch (e) { }
    const seen = new Set(); items = L.filter(x => Date.now() - x.t < 21 * 864e5).sort((a, b) => b.t - a.t).filter(x => { const k = (x.title || '') + '|' + (x.body || ''); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 60);
    const D = DIS.get(), fresh = items.filter(x => !x.own && !known.has(x.id) && !D[pid(x)]); items.forEach(x => known.add(x.id));
    if (!first && fresh.length && !snoozed()) beep(); first = false;
    paintBadge(); const box = document.querySelector('.nt-box'); if (box) paintBox(box); popCheck();
  };
  const go = x => { POP.add([pid(x)]); const full = abs(x.url), [pg, h] = full.split('#'); if (pg === location.href.split('#')[0] && h != null) location.hash = h; else location.href = full; };
  const hm = t => new Date(t).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
  const row = (x, D, pop) => { const on = !x.own && !D[pid(x)], sz = snzAt(x) > Date.now(); return `<div class="nt-it ${on ? 'new' : ''} ${x.own ? 'own' : ''}" data-id="${esc(x.id)}"><div class="nt-tx"><b>${x.own ? '<em class="nt-you">انت</em> ' : ''}${esc(x.title)}</b><span>${esc(x.body || '')}</span><small>${new Date(x.t).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })}${sz ? ` · ⏰ هيرجع ${hm(snzAt(x))}` : ''}</small></div><div class="nt-ac"><button class="btn btn-red sm" data-a="open">فتح</button>${on ? `${pop ? '<button class="btn btn-ghost sm" data-a="snz1" title="فكّرني بالإشعار ده بعدين">⏰</button>' : ''}<button class="btn btn-ghost sm" data-a="dis">✓ تجاهل</button>` : ''}</div></div>`; };
  const SNZ_BAR = (one) => `<div class="nt-snz2"${one ? ' data-one="' + esc(one) + '"' : ''}><span>⏰ فكّرني بعد:</span><button class="btn btn-ghost sm" data-m="5">5 د</button><button class="btn btn-ghost sm" data-m="15">15 د</button><button class="btn btn-ghost sm" data-m="30">30 د</button><button class="btn btn-ghost sm" data-m="60">ساعة</button><button class="btn btn-ghost sm" data-m="T">لبكره 9 الصبح</button><span class="nt-cm"><input type="number" min="1" max="1440" placeholder="…" aria-label="دقايق"><button class="btn btn-ghost sm" data-m="C">دقيقة ✓</button></span></div>`;
  const untilOf = (m, box) => { if (m === 'T') { const d = new Date(Date.now() + 3 * 36e5); d.setUTCDate(d.getUTCDate() + 1); d.setUTCHours(6, 0, 0, 0); return d.getTime(); } if (m === 'C') { const v = +(box.querySelector('.nt-cm input') || {}).value; return v > 0 ? Date.now() + Math.min(1440, v) * 6e4 : 0; } return Date.now() + +m * 6e4; };
  function paintBox(box) { const D = DIS.get(), U = unread(); box.innerHTML = `<div class="nt-hd"><h4>🔔 الإشعارات${U.length ? ` <small>(${U.length} جديد)</small>` : ''}</h4><div class="nt-hb"><a class="btn btn-ghost sm" href="${esc(abs('supervision.html#follow'))}">📋 متابعة الطلبات</a>${U.length ? '<button class="btn btn-ghost sm" data-a="disall">✓ تجاهل الكل</button>' : ''}</div></div>${items.length ? items.map(x => row(x, D)).join('') : '<p class="empty">مفيش إشعارات</p>'}`; }
  const act = (e, box, onDone) => { const b = e.target.closest('[data-a]'); if (!b) return false; const a = b.dataset.a, it = b.closest('[data-id]'), x = it && items.find(y => y.id === it.dataset.id);
    if (a === 'open' && x) { onDone && onDone(); go(x); } else if (a === 'dis' && x) DIS.add([pid(x)]); else if (a === 'disall') DIS.add(unread().map(pid));
    paintBadge(); if (box && document.body.contains(box)) paintBox(box); try { paintDock(); } catch (x) { } return true; };
  btn.onclick = () => { const old = document.querySelector('.nt-box'); if (old) { old.remove(); return; } const box = document.createElement('div'); box.className = 'nt-box'; paintBox(box); document.body.appendChild(box);
    const off = e => { if (!box.contains(e.target) && !btn.contains(e.target)) { box.remove(); removeEventListener('pointerdown', off, true); } }; setTimeout(() => addEventListener('pointerdown', off, true), 0);
    box.onclick = e => act(e, box, () => box.remove()); };
  // v17.8: التنبيه بيظهر في نص الصفحة مرة واحدة — ✕ أو «فتح» ⇒ بيصغر لزرار تحت (زي الشات) بينوّر لحد ما تفتحهم
  const MINK = 'sh.ntMin.' + me.uid, isMin = () => { try { return Date.now() - (+localStorage.getItem(MINK) || 0) < 12 * 36e5; } catch (e) { return false; } };
  const setMin = () => { try { localStorage.setItem(MINK, String(Date.now())); } catch (e) { } };
  const pending = () => { const D = DIS.get(), P = POP.get(), now = Date.now(); return items.filter(x => !x.own && !D[pid(x)] && !P[pid(x)] && snzAt(x) <= now); };
  if (!document.getElementById('ntDockCss')) { const st = document.createElement('style'); st.id = 'ntDockCss'; st.textContent = `
.nt-pop-h{align-items:center;gap:10px}.nt-pop-h .nt-x{margin-inline-start:auto;width:38px;height:38px;border-radius:12px;border:1px solid #e4e0d8;background:#f4f2ee;font:inherit;font-size:17px;font-weight:800;cursor:pointer;color:#333;display:grid;place-items:center}
.nt-dock{position:fixed;bottom:18px;left:18px;z-index:8990;display:flex;flex-direction:column;align-items:flex-start;gap:10px;direction:rtl;font-family:inherit;max-width:calc(100vw - 36px)}
.nt-pill{display:flex;align-items:center;gap:9px;border:0;cursor:pointer;background:#E1262B;color:#fff;border-radius:99px;padding:11px 16px 11px 12px;font:inherit;font-weight:800;font-size:15px;animation:ntGlow 1.8s ease-in-out infinite}
.nt-pill i{background:#fff;color:#E1262B;border-radius:99px;min-width:25px;height:25px;display:grid;place-items:center;font-style:normal;font-size:13.5px;padding:0 6px}
@keyframes ntGlow{0%,100%{box-shadow:0 0 0 4px rgba(225,38,43,.16),0 10px 26px rgba(225,38,43,.3)}50%{box-shadow:0 0 0 9px rgba(225,38,43,.24),0 12px 30px rgba(225,38,43,.42)}}
.nt-panel{width:min(400px,calc(100vw - 36px));max-height:min(62vh,560px);background:#fff;color:#16171A;border-radius:20px;box-shadow:0 22px 60px rgba(0,0,0,.28);padding:12px;display:flex;flex-direction:column;gap:8px;text-align:start}
.nt-panel .nt-ph{display:flex;align-items:center;gap:8px;font-weight:800;color:#E1262B}.nt-panel .nt-ph small{background:#fee2e2;color:#b91c1c;border-radius:99px;padding:1px 8px;font-size:12.5px}
.nt-panel .nt-ph button{margin-inline-start:auto;width:34px;height:34px;border-radius:10px;border:1px solid #e4e0d8;background:#f4f2ee;font:inherit;font-weight:800;cursor:pointer}
.nt-panel .nt-pl{overflow:auto;display:grid;gap:6px;max-height:none}.nt-panel .nt-it{flex-direction:row}.nt-panel .nt-it.done{opacity:.6;background:#fafafa;border-color:#eee}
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
    dock.innerHTML = `${panelOpen ? `<div class="nt-panel"><div class="nt-ph">🔔 تنبيهات <small>${L.length}</small><button type="button" data-d="min" title="صغّرها">–</button></div><div class="nt-pl">${shown.length ? shown.map(x => { const opened = !!P[pid(x)]; return `<div class="nt-it ${opened ? 'done' : 'new'}" data-id="${esc(x.id)}"><div class="nt-tx"><b>${esc(x.title)}</b><span>${esc(x.body || '')}</span><small>${new Date(x.t).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })}${opened ? ' · ✓ اتفتح' : ''}</small></div><div class="nt-ac"><button class="btn btn-red sm" data-a="open">فتح</button>${opened ? '' : '<button class="btn btn-ghost sm" data-a="dis">✓ تجاهل</button>'}</div></div>`; }).join('') : '<p class="empty">مفيش تنبيهات</p>'}</div><div class="nt-pf"><a class="btn btn-ghost sm" href="${esc(abs('supervision.html#follow'))}">📋 متابعة الطلبات</a>${L.length ? '<button class="btn btn-ghost sm" data-d="disall">✓ تجاهل الكل</button>' : ''}</div></div>` : ''}${L.length ? `<button class="nt-pill" type="button" data-d="pill">🔔 تنبيهات <i>${L.length > 99 ? '99+' : L.length}</i></button>` : ''}`;
  }
  addEventListener('hashchange', () => { if (panelOpen) { panelOpen = false; paintDock(); } });
  function popCheck() {
    if (isMin()) { if (!document.querySelector('.nt-pop')) paintDock(); return; }
    if (document.querySelector('.nt-pop') || document.hidden) return; const D = DIS.get(), P = POP.get(), now = Date.now();
    const due = items.filter(x => !x.own && !D[pid(x)] && !P[pid(x)] && now - x.t >= 120e3 && snzAt(x) <= now); if (!due.length) return;
    const box = document.createElement('div'); box.className = 'nt-pop';
    const live = () => { const D2 = DIS.get(), P2 = POP.get(), n2 = Date.now(); return due.filter(x => !D2[pid(x)] && !P2[pid(x)] && snzAt(x) <= n2); };
    const minimize = () => { setMin(); box.remove(); paintBadge(); paintDock(); };
    const paint = (one) => { const L2 = live(); if (!L2.length) { box.remove(); paintBadge(); paintDock(); return; } const D2 = DIS.get();
      box.innerHTML = `<div class="nt-pop-c" role="alertdialog" aria-live="assertive"><div class="nt-pop-h">🔔 تنبيهات <small>${L2.length}</small><button type="button" class="nt-x" data-a="min" title="صغّرها تحت" aria-label="صغّرها">✕</button></div><div class="nt-pl">${L2.map(x => row(x, D2, true) + (one === x.id ? SNZ_BAR(x.id) : '')).join('')}</div>
        ${one ? '' : SNZ_BAR('')}<div class="nt-pop-a"><a class="btn btn-ghost" href="${esc(abs('supervision.html#follow'))}" data-a="tasks">📋 متابعة الطلبات</a><button class="btn btn-ghost" data-a="disall2">✓ تجاهل الكل</button></div></div>`; };
    paint(); document.body.appendChild(box); beep();
    box.onclick = e => { if (e.target === box) { minimize(); return; } const m = e.target.closest('[data-m]'); if (m) { const bar = m.closest('.nt-snz2'), t = untilOf(m.dataset.m, bar); if (!t) { const i = bar.querySelector('input'); if (i) i.focus(); return; }
        const one = bar.dataset.one, L2 = live(); snooze(one ? L2.filter(x => x.id === one) : L2, t); paint(); paintBadge(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, it = b.closest('[data-id]');
      if (a === 'min') return minimize();
      if (a === 'tasks') { setMin(); box.remove(); return; }
      if (a === 'disall2') { DIS.add(live().map(pid)); box.remove(); paintBadge(); paintDock(); return; }
      if (a === 'snz1' && it) return paint(it.dataset.id);
      if (a === 'open') { setMin(); act(e, null, () => box.remove()); paintDock(); return; }
      act(e); paint(); };
  }
  load(); const iv = setInterval(() => { if (!document.body.contains(btn)) return clearInterval(iv); load(); }, 30e3);
  const pc = setInterval(() => { if (!document.body.contains(btn)) return clearInterval(pc); popCheck(); }, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.contains(btn)) load(); });
}
// صوت التنبيه (نغمتين خفاف)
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
function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card bk-box">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) close(); }; return { ov, close, $: s => ov.querySelector(s) }; }
export const reqId = (no, stage) => { let h = 5381; for (const ch of String(stage)) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return 'rq_' + no + '_' + h.toString(36); };
const DEPTS_NOTE = [SUP, STRUCT];
const noteDepts = (ctx, title, body, url) => DEPTS_NOTE.forEach(d => actNote(ctx, d, title, body, url));
const lastLog = t => (t.log || [])[(t.log || []).length - 1] || {};
// بيتنادى لما رقم طلب يتضاف/يتعدّل/يتحذف من صفحة العميل
export async function trackReq(ctx, c, stage, reqNo, date, mode) {
  const { F, db, me } = ctx; const id = reqId(c.no, stage), ref = F.doc(db, 'tasks', id), code = ctx.code || '';
  try { const s = await F.getDoc(ref), ex = s.exists() ? s.data() : null; const ent = { at: Date.now(), by: me.uid, byName: ctx.byName, status: ex ? ex.status || 'work' : 'work' };
    if (mode === 'del') { if (ex) await F.updateDoc(ref, { archived: true, log: [...(ex.log || []), { ...ent, note: `اتحذف رقم الطلب ${ex.reqNo || ''}` }].slice(-80), upd: F.serverTimestamp() }); return id; }
    if (!ex) { await F.setDoc(ref, { clientNo: c.no, code, clientName: c.name || '', stage, reqNo: reqNo || '', date: date || '', to: '', toName: '', toPhone: '', toDept: '', from: me.uid, fromName: ctx.byName, fromPhone: (meP(ctx).phone) || '', note: '', status: 'work', next: '', archived: false, log: [{ ...ent, note: mode === 'open' ? `اتفتحت صفحة المتابعة لطلب رقم ${reqNo || ''}` : `${ctx.byName} رفع الطلب رقم ${reqNo || ''}${date ? ' بتاريخ ' + date : ''}` }], at: F.serverTimestamp(), upd: F.serverTimestamp() }); }
    else if (mode !== 'open') await F.updateDoc(ref, { reqNo: reqNo || '', date: date || ex.date || '', archived: false, log: [...(ex.log || []), { ...ent, note: `اتعدّل رقم الطلب ${ex.reqNo || ''} ← ${reqNo || ''}${date ? ' · ' + date : ''}` }].slice(-80), upd: F.serverTimestamp() });
    if (mode !== 'open') noteDepts(ctx, `📝 ${ctx.byName} ${ex && !ex.archived ? 'عدّل' : 'رفع'} طلب «${stage}» رقم ${reqNo}`, `${code} ${c.name}${date ? ' · ' + date : ''}`, 'supervision.html#t/' + id);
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
  picker(M.$('#fwTo'), { list: P.filter(p => p.id !== me.uid), onPick: p => { to = p; pv(); } });
  const sp = await senderPicker(M.$('#fwFrom'), ctx, p => { from = p; pv(); }); from = sp.get(); M.$('#fwN').oninput = pv; pv();
  M.$('#fwGo').onclick = async () => {
    if (!to) return toast('اختار الموظف اللي هتحوّله الطلب', 1); from = sp.get() || meP(ctx); const b = M.$('#fwGo'); b.disabled = true;
    const w = window.open('', WA_WIN);
    try {
      const note = M.$('#fwN').value.trim(); const id = ctx.taskId || await trackReq(ctx, c, stage, reqNo, '', 'open'); const ref = F.doc(db, 'tasks', id); const s = await F.getDoc(ref), ex = s.exists() ? s.data() : {};
      await F.updateDoc(ref, { to: to.id, toName: to.name, toPhone: to.phone || '', toDept: to.dept || '', from: me.uid, fromName: from.name, fromPhone: from.phone || '', note, ackAt: 0, log: [...(ex.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: ex.status || 'work', note: `اتحوّل لـ ${to.name}${note ? ' — ' + note : ''}` }].slice(-80), upd: F.serverTimestamp() });
      const url = new URL('supervision.html#t/' + id, location.href).href;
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
  const lab = p => p === '*' ? '👥 الكل (الإنشائي والإشراف)' : p ? eng(p.name) : ph;
  host.innerHTML = `<button type="button" class="dd-b in"><span></span><i>▾</i></button><div class="dd-p" hidden><input class="in dd-q" placeholder="🔍 ابحث بالاسم أو القسم أو الرقم" autocomplete="off"><div class="dd-l"></div></div>`;
  const B = host.querySelector('.dd-b'), P = host.querySelector('.dd-p'), Q = host.querySelector('.dd-q'), L = host.querySelector('.dd-l');
  const setB = () => { B.querySelector('span').textContent = lab(cur); B.classList.toggle('ph', !cur); };
  const row = p => `<button type="button" class="dd-i${cur === p ? ' on' : ''}" data-id="${esc(p.id)}"><b>${esc(eng(p.name))}</b><small class="${p.phone ? '' : 'np'}">${p.phone ? esc(p.phone) : '📵 من غير رقم — الواتساب مش هيوصله'}</small></button>`;
  const paint = () => { const q = norm(Q.value); const ok = p => !q || q.split(' ').every(w => norm(`${p.name} ${p.dept || ''} ${p.phone || ''}`).includes(w));
    const G = groups.map(([d, Ls]) => [d, Ls.filter(ok)]).filter(x => x[1].length);
    L.innerHTML = (all && !q ? `<button type="button" class="dd-i dd-all${cur === '*' ? ' on' : ''}" data-id="*"><b>👥 الكل (الإنشائي والإشراف)</b><small>الإشعار يوصل للقسمين، وأول واحد يحدّثه ياخده</small></button>` : '') + (G.length ? G.map(([d, Ls]) => `<div class="dd-g">${esc(d)}</div>${Ls.map(row).join('')}`).join('') : '<p class="dd-e">مفيش موظف بالاسم ده</p>'); };
  const show = v => { open = v; P.hidden = !v; host.classList.toggle('on', v); if (v) { Q.value = ''; paint(); setTimeout(() => Q.focus(), 30); const on = L.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); } };
  B.onclick = () => show(!open); Q.oninput = paint;
  Q.onkeydown = e => { if (e.key === 'Escape') show(false); if (e.key === 'Enter') { e.preventDefault(); const f = L.querySelector('.dd-i'); if (f) f.click(); } };
  L.onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; const id = b.dataset.id; cur = id === '*' ? '*' : groups.flatMap(g => g[1]).find(p => p.id === id) || null; setB(); show(false); onPick && onPick(cur); };
  document.addEventListener('pointerdown', e => { if (open && !host.contains(e.target)) show(false); }, true);
  setB(); return { get: () => cur, focus: () => show(true) };
}
export async function askInline(host, c, ctx, get) {
  const { F, db, me, toast } = ctx; if (!host) return; const P = (await loadPeople(F, db)).filter(p => p.id !== me.uid);
  let G = DEPTS_NOTE.map(d => [d, P.filter(p => p.dept === d)]).filter(x => x[1].length); if (!G.length) G = [['الموظفين', P]];
  host.innerHTML = `<div id="akTo"></div><label class="ak-wa" title="بعد ما الطلب يتبعت تتفتح رسالة واتساب"><input type="checkbox" id="akWa"> 📲 واتساب كمان</label><div id="akWaTo" hidden></div><button type="button" class="btn btn-ghost sm" id="akGo">↪️ اطلب من موظف</button>`;
  const $a = q => host.querySelector(q);
  const sync = () => { $a('#akWaTo').hidden = !($a('#akWa').checked && TO.get() === '*'); };
  const TO = ddPick($a('#akTo'), { groups: G, ph: '👤 اختار الموظف…', all: true, onPick: sync });
  const WT = ddPick($a('#akWaTo'), { groups: G, ph: '📲 الواتساب لمين؟' });
  $a('#akWa').onchange = sync;
  $a('#akGo').onclick = async () => {
    const v = TO.get(); if (!v) { TO.focus(); return toast('اختار الموظف أو «الكل»', 1); }
    const all = v === '*', to = all ? null : v, wa = $a('#akWa').checked, waTo = all ? WT.get() : to;
    if (wa && all && !waTo) { WT.focus(); return toast('اختار الموظف اللي هتبعتله على الواتساب', 1); }
    const { k: stage, n: reqNo, taskId } = get(); const code = ctx.code || '', from = meP(ctx); const b = $a('#akGo'); b.disabled = true; const w = wa ? window.open('', WA_WIN) : null;
    try {
      const id = taskId || await trackReq(ctx, c, stage, reqNo, '', 'open'); const ref = F.doc(db, 'tasks', id); const s = await F.getDoc(ref), ex = s.exists() ? s.data() : {};
      await F.updateDoc(ref, { to: all ? '' : to.id, toName: all ? 'القسم كله' : to.name, toPhone: all ? '' : to.phone || '', toDept: all ? 'الكل' : to.dept || '', from: me.uid, fromName: from.name, fromPhone: from.phone || '', note: '', ackAt: 0, log: [...(ex.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: ex.status || 'work', note: all ? 'اتبعت للقسم كله (الإنشائي والإشراف)' : `اتطلب من ${to.name}` }].slice(-80), upd: F.serverTimestamp() });
      const url = 'supervision.html#t/' + id, title = `📌 طلب جديد${all ? ' للقسم' : ' ليك'} — ${stage}`, body = `${code} ${c.name} · من ${from.name}`;
      if (all) DEPTS_NOTE.forEach(d => notify(F, db, { to: 'd:' + d, kind: 'task', title, body, url, by: me.uid })); else notify(F, db, { to: 'u:' + to.id, kind: 'task', title, body, url, by: me.uid });
      if (w) { const L = `https://wa.me/${waTo && waTo.phone ? waNo(waTo.phone) : ''}?text=${encodeURIComponent(fwMsg(waTo, stage, reqNo, code, c.name, '', new URL(url, ROOT).href, from))}`; w.location.href = L; }
      toast(all ? 'اتبعت للقسم كله ✓' : `اتبعت لـ ${eng(to.name)} ✓`); ctx.done && ctx.done();
    } catch (e) { if (w) w.close(); toast(F.authMsg ? F.authMsg(e) : String(e), 1); b.disabled = false; }
  };
}
// حالة كل طلب لعميل (للعرض جنب الرقم)
export async function clientTasks(F, db, no) { try { const s = await F.getDocs(F.query(F.collection(db, 'tasks'), F.where('clientNo', '==', no))); const m = {}; s.docs.map(d => ({ id: d.id, ...d.data() })).filter(t => !t.archived).sort((a, b) => ms(a.upd || a.at) - ms(b.upd || b.at)).forEach(t => m[t.stage] = t); return m; } catch (e) { return {}; } }
export const taskChip = t => { if (!t) return ''; const s = STL(t); return `<a class="tsk st-${esc(t.status || 'work')}" href="#t/${esc(t.id)}" title="افتح متابعة الطلب">${s[0]} ${t.toName && OPEN(t.status) ? 'مع ' + esc(t.toName) : s[1]}</a>`; };
const ago = t => { const d = Math.floor((Date.now() - (ms(t.upd) || ms(t.at))) / 864e5); return d <= 0 ? 'النهارده' : d === 1 ? 'من يوم' : `من ${d} أيام`; };
const late = t => OPEN(t.status) && ((t.next && t.next <= today()) || Date.now() - (ms(t.upd) || ms(t.at)) > REMIND_DAYS * 864e5);
const canWork = ctx => ctx.canSup || ctx.isOwner || (ctx.emp && [STRUCT, SUP].includes(ctx.emp.dept));

// v17.6: الموظف بيكتب رقم الطلب ⇒ يتسجّل في ملف العميل (رقم + تاريخ بس)
export async function setClientStage(ctx, t, n, date) {
  const { F, db } = ctx; const { stageType } = await import('./sup-xl.js'); const pair = stageType(t.stage) === 2;
  const v = pair && date ? `${n} — ${date}` : n, ref = F.doc(db, 'clients', String(t.clientNo));
  const args = [new F.FieldPath('stages', t.stage), v]; if (!pair) args.push(new F.FieldPath('stageDates', t.stage), date || ''); args.push('stagesBy', ctx.byName, 'stagesAt', F.serverTimestamp());
  await F.updateDoc(ref, ...args);
}
const needConfirm = t => t.status === 'done' && !t.confirmed;
const STL = t => needConfirm(t) ? ['✅', 'خلص — مستني تأكيدك'] : TST[t.status || 'work'];
async function confirmTask(ctx, t, ok, why) { const { F, db, me } = ctx; const st = ok ? 'done' : 'fix';
  await F.updateDoc(F.doc(db, 'tasks', t.id), ok ? { confirmed: true, confirmedAt: F.serverTimestamp(), confirmedBy: ctx.byName, ackAt: Date.now(), log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: 'done', note: '✅ اتأكد واتعتمد' + (why ? ' — ' + why : '') }].slice(-80), upd: F.serverTimestamp() }
    : { status: 'fix', confirmed: false, ackAt: Date.now(), log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: 'fix', note: '🔁 رجع للموظف' + (why ? ': ' + why : '') }].slice(-80), upd: F.serverTimestamp() });
  if (t.to && t.to !== me.uid) notify(F, db, { to: 'u:' + t.to, kind: 'task', title: ok ? `✅ اتأكد طلب ${t.stage}` : `🔁 رجعلك طلب ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''}${why ? ' · ' + why : ''}`, url: 'supervision.html#t/' + t.id, by: me.uid });
  void st; }

/* ---------- صفحة متابعة الطلب ---------- */
export async function vTask(host, id, ctx) {
  const { F, db, toast, me } = ctx;
  let t; try { const s = await F.getDoc(F.doc(db, 'tasks', id)); if (!s.exists()) { host.innerHTML = '<p class="empty">الطلب ده مش موجود أو اتمسح.</p>'; return; } t = { id, ...s.data() }; } catch (e) { host.innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const mine = t.to === me.uid, canEdit = mine || canWork(ctx); let st = t.status || 'work';
  host.innerHTML = `<div class="hello"><div><h1>📌 ${esc(t.stage)}</h1><p>طلب رقم <b dir="ltr">${esc(t.reqNo || '—')}</b>${t.date ? ` · رفع ${esc(t.date)}` : ''} · ${esc(t.code || '')} ${esc(t.clientName || '')}</p></div><div class="row-acts">${ctx.canSup ? `<a class="btn btn-ghost" href="#c/${t.clientNo}">📂 ملف العميل</a><button class="btn btn-ghost" id="tkFw">↪️ ${t.to ? 'تحويل تاني' : 'تحويل لموظف'}</button>` : ''}${needConfirm(t) && ctx.canSup ? '<button class="btn btn-ok" id="tkOk">✅ تأكيد واعتماد</button><button class="btn btn-ghost" id="tkBack">🔁 رجّعه للموظف</button>' : ''}${ctx.canSup && !needConfirm(t) ? `<button class="btn ${st === 'done' ? 'btn-ok' : 'btn-ghost'}" id="tkCl">📤 ${st === 'done' ? (t.sentAt ? 'ابعت للعميل تاني' : 'ابعت للعميل') : 'بلّغ العميل بالحالة'}</button>` : ''}</div></div>
    ${t.archived ? '<p class="err">⚠️ رقم الطلب ده اتحذف من صفحة العميل.</p>' : ''}
    <div class="grid2"><div class="card"><h3>📋 الطلب</h3><dl class="kv"><dt>الحالة</dt><dd><b>${STL(t)[0]} ${STL(t)[1]}</b>${t.confirmed ? ' <span class="chip ok">اتأكد</span>' : ''}${late(t) ? ' <span class="chip warn">⏰ محتاج متابعة</span>' : ''}</dd><dt>مع</dt><dd>${t.to ? `<b>${esc(t.toName)}</b>${t.toPhone ? ` <a dir="ltr" href="tel:${esc(t.toPhone)}">${esc(t.toPhone)}</a>` : ''}` : t.toName ? `<b>👥 ${esc(t.toName)}</b> <small>— أول موظف يحدّثه يبقى باسمه</small>` : 'القسم (مش متحوّل لحد)'}</dd><dt>رفعه</dt><dd>${esc(t.fromName || '')}${t.fromPhone ? ` <a dir="ltr" href="tel:${esc(t.fromPhone)}">${esc(t.fromPhone)}</a>` : ''}</dd>${t.note ? `<dt>المطلوب</dt><dd>${esc(t.note)}</dd>` : ''}${t.next ? `<dt>المتابعة الجاية</dt><dd dir="ltr">${esc(t.next)}</dd>` : ''}<dt>آخر تحديث</dt><dd>${ago(t)}</dd>${t.sentAt ? `<dt>للعميل</dt><dd>✓ اتبعت ${new Date(ms(t.sentAt)).toLocaleDateString('ar-SA')}</dd>` : ''}</dl>
      ${t.fromPhone && t.from !== me.uid ? `<a class="btn btn-ok sm" target="shamrani_wa" rel="noopener" href="https://wa.me/${waNo(t.fromPhone)}?text=${encodeURIComponent(`السلام عليكم ${eng(t.fromName)}\n\nبخصوص طلب: *${t.stage}*${t.reqNo ? `\nرقم الطلب: *${t.reqNo}*` : ''}\nالعميل: *${t.code || ''} ${t.clientName || ''}*\nالحالة: *${TST[st][1]}*\n\n${eng(ctx.byName)}`)}">💬 واتساب لـ ${esc(t.fromName || 'المرسل')}</a>` : ''}</div>
    <div class="card"><h3>✏️ تحديث / رد</h3>${canEdit ? `<div class="tk-st" id="tkS">${Object.entries(TST).map(([k, [i, l]]) => `<button type="button" data-k="${k}" class="${k === st ? 'on' : ''}">${i} ${l}</button>`).join('')}</div>
      <div class="row2" style="margin-top:12px"><div class="fld"><label>رقم الطلب</label><input class="in" id="tkR" dir="ltr" inputmode="numeric" value="${esc(t.reqNo || '')}" placeholder="لسه مافيش رقم"></div><div class="fld"><label>📅 تاريخ الرفع</label><input class="in" type="date" id="tkRD" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? t.date : '')}"></div></div>
      <div class="fld"><label>ملاحظة / رد</label><textarea class="in" id="tkN" rows="3" maxlength="500" placeholder="اكتب اللي حصل أو ردّك…"></textarea></div>
      <div class="fld"><label>📅 المتابعة الجاية (اختياري)</label><input class="in" type="date" id="tkD" value="${esc(t.next || '')}"></div>
      <button class="btn btn-red" id="tkGo">💾 حفظ</button>` : '<p class="hint">الطلب ده مش محوّل ليك.</p>'}</div></div>
    <h3 class="sec-t">📜 السجل</h3><div class="card"><ul class="tk-log">${(t.log || []).slice().reverse().map(l => `<li><b>${TST[l.status || 'work'] ? TST[l.status || 'work'].join(' ') : ''}</b>${esc(l.note || '')}<br><small>${esc(l.byName || '')} · ${new Date(l.at).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })}${l.next ? ' · متابعة ' + esc(l.next) : ''}</small></li>`).join('') || '<li>لسه مفيش</li>'}</ul></div>`;
  const fw = host.querySelector('#tkFw'); if (fw) fw.onclick = () => forwardModal({ no: t.clientNo, name: t.clientName }, t.stage, t.reqNo, { ...ctx, code: t.code, taskId: id, done: () => vTask(host, id, ctx) });
  const cl = host.querySelector('#tkCl'); if (cl) cl.onclick = () => sendClient(t, ctx, () => vTask(host, id, ctx));
  const okB = host.querySelector('#tkOk'); if (okB) okB.onclick = async () => { okB.disabled = true; try { await confirmTask(ctx, t, true); toast('اتأكد ✓ — اتنقل لـ «مكتملة — ابعتها للعميل»'); vTask(host, id, ctx); } catch (e) { toast(F.authMsg(e), 1); okB.disabled = false; } };
  const bk = host.querySelector('#tkBack'); if (bk) bk.onclick = async () => { const why = prompt('ليه راجع؟ (هيوصل للموظف)', '') ; if (why === null) return; try { await confirmTask(ctx, t, false, why.trim()); toast('رجع للموظف ✓'); vTask(host, id, ctx); } catch (e) { toast(F.authMsg(e), 1); } };
  if (!canEdit) return;
  host.querySelector('#tkS').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; st = b.dataset.k; host.querySelectorAll('#tkS button').forEach(x => x.classList.toggle('on', x === b)); };
  host.querySelector('#tkGo').onclick = async () => { const note = host.querySelector('#tkN').value.trim(), next = host.querySelector('#tkD').value, rn = toEn(host.querySelector('#tkR').value).replace(/\s/g, ''), rd = host.querySelector('#tkRD').value; const rqCh = rn !== (t.reqNo || '') || (rn && rd !== (t.date || ''));
    if (st === (t.status || 'work') && !note && next === (t.next || '') && !rqCh) return toast('مفيش تغيير', 1);
    const b = host.querySelector('#tkGo'); b.disabled = true;
    try { if (rqCh && rn) await setClientStage(ctx, t, rn, rd);
      const log = [...(t.log || []), ...(rqCh && rn ? [{ at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note: `${t.reqNo ? 'اتعدّل رقم الطلب ' + t.reqNo + ' ← ' : 'اتكتب رقم الطلب '}${rn}${rd ? ' · ' + rd : ''}` }] : []), ...(note || st !== (t.status || 'work') || next !== (t.next || '') ? [{ at: Date.now(), by: me.uid, byName: ctx.byName, status: st, note, next }] : [])].slice(-80);
      const up = { status: st, next, log, upd: F.serverTimestamp(), updBy: ctx.byName }; if (rqCh && rn) { up.reqNo = rn; up.date = rd; } if (st === 'done' && (t.status || 'work') !== 'done') up.confirmed = false; if (!t.to && ctx.emp && !ctx.isOwner && t.from !== me.uid) { const mp = meP(ctx); Object.assign(up, { to: me.uid, toName: ctx.byName, toPhone: mp.phone || '', toDept: mp.dept || '' }); }
      await F.updateDoc(F.doc(db, 'tasks', id), up);
      if (t.from && t.from !== me.uid) notify(F, db, { to: 'u:' + t.from, kind: 'task', title: st === 'done' ? `✅ ${ctx.byName} خلص طلب ${t.stage} — مستني تأكيدك` : rqCh && rn && st === (t.status || 'work') ? `📝 ${ctx.byName} كتب رقم الطلب ${rn} — ${t.stage}` : `${TST[st][0]} ${TST[st][1]} — ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''} · ${ctx.byName}${note ? ': ' + note : ''}`, url: 'supervision.html#t/' + id, by: me.uid });
      if (t.to && t.to !== me.uid) notify(F, db, { to: 'u:' + t.to, kind: 'task', title: `💬 ${ctx.byName} ردّ على طلب ${t.stage}`, body: `${t.code || ''} ${t.clientName || ''}${note ? ' · ' + note : ''}`, url: 'supervision.html#t/' + id, by: me.uid });
      noteDepts(ctx, `${TST[st][0]} ${ctx.byName}: ${TST[st][1]} — ${t.stage}`, `${t.code || ''} ${t.clientName || ''}${note ? ' · ' + note : ''}`, 'supervision.html#t/' + id);
      toast('اتحفظ ✓'); vTask(host, id, ctx); } catch (e) { toast(F.authMsg(e), 1); b.disabled = false; } };
}
// v17.7: رسالة العميل على حسب حالة الطلب — وبتتعدّل قبل الإرسال
const reqName = s => /^طلب/.test(String(s || '').trim()) ? String(s).trim() : 'طلب ' + String(s || '').trim();
const CLINE = { done: s => `نفيدكم بأنه تم رفع *${s}*`, up: s => `نفيدكم بأنه تم رفع *${s}* وجاري المراجعة`, fix: s => `نفيدكم بورود ملاحظات على *${s}* وجاري التعديل`, docs: s => `نفيدكم بأن *${s}* يحتاج استكمال مستندات`, work: s => `نفيدكم بأنه جاري العمل على *${s}*`, hold: s => `نفيدكم بأن *${s}* معلّق حالياً`, rej: s => `نفيدكم بأن *${s}* تم رفضه وجاري المعالجة` };
export const clientMsg = t => `السلام عليكم ورحمة الله\nالأستاذ/ ${t.clientName || ''}\n\n${(CLINE[t.status || 'work'] || CLINE.done)(reqName(t.stage))}${t.reqNo ? `\nرقم الطلب: *${t.reqNo}*` : ''}\nرقم المشروع: *${t.code || ''}*\n\nلأي استفسار يسعدنا تواصلكم.\n\n*${OFFICE_NAME}*`;
export async function sendClient(t, ctx, done) {
  const { F, db, toast, me } = ctx; let ph = '', had = false; try { const s = await F.getDoc(F.doc(db, 'clients', String(t.clientNo))); ph = s.exists() ? String(s.data().phones || '').split(/[,،\s]+/).find(x => toEn(x).replace(/\D/g, '').length >= 9) || '' : ''; had = !!ph; } catch (e) { }
  const orig = clientMsg(t), st = TST[t.status || 'work'];
  const M = modal(`<h3>📤 رسالة للعميل</h3><p class="hint"><b>${esc(t.stage)}</b>${t.reqNo ? ` · طلب <b dir="ltr">${esc(t.reqNo)}</b>` : ''} · ${esc(t.code || '')} ${esc(t.clientName || '')} · الحالة: ${st[0]} ${esc(st[1])}</p>
    <div class="fld"><label>📱 رقم واتساب العميل${had ? '' : ' (هيتحفظ في ملفه)'}</label><input class="in" id="scP" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(ph)}"></div>
    <div class="fld"><label>✏️ الرسالة — عدّل فيها زي ما تحب</label><textarea class="in sc-msg" id="scM" rows="11" maxlength="1500">${esc(orig)}</textarea></div><p class="err" id="scE"></p>
    <div class="xl-acts"><button class="btn btn-ok" id="scGo">💬 إرسال واتساب</button><button class="btn btn-ghost" id="scR">↺ رجّع النص الأصلي</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
  const T = M.$('#scM'); setTimeout(() => { T.focus(); T.setSelectionRange(0, 0); T.scrollTop = 0; }, 60);
  M.$('#scR').onclick = () => { T.value = orig; T.focus(); };
  M.$('#scGo').onclick = async () => {
    const p = toEn(M.$('#scP').value).replace(/\D/g, ''), txt = T.value.trim(); if (p.length < 9) { M.$('#scE').textContent = 'اكتب رقم واتساب العميل'; return M.$('#scP').focus(); } if (!txt) return T.focus();
    const L = `https://wa.me/${waNo(p)}?text=${encodeURIComponent(txt)}`; const w = window.open(L, WA_WIN); M.close(); if (!w) location.href = L;
    if (!had || toEn(ph).replace(/\D/g, '') !== p) { try { await F.updateDoc(F.doc(db, 'clients', String(t.clientNo)), { phones: had ? `${ph}, ${p}` : p }); } catch (e) { } }
    try { await F.updateDoc(F.doc(db, 'tasks', t.id), { sentAt: F.serverTimestamp(), sentBy: ctx.byName, log: [...(t.log || []), { at: Date.now(), by: me.uid, byName: ctx.byName, status: t.status || 'done', note: `📤 اتبعت للعميل على واتساب${txt !== orig ? ' (رسالة متعدّلة)' : ''} — ${st[1]}` }].slice(-80), upd: F.serverTimestamp() }); toast('اتسجّل إنه اتبعت للعميل ✓'); } catch (e) { toast(F.authMsg(e), 1); }
    done && done();
  };
}

/* ---------- 📋 متابعة الطلبات: اللي عملته · ردود الموظفين · مكتملة ابعتها للعميل ---------- */
async function loadTasks(ctx) { const { F, db, me } = ctx; const all = canWork(ctx); const q = all ? F.query(F.collection(db, 'tasks'), F.limit(600)) : F.query(F.collection(db, 'tasks'), F.where('to', '==', me.uid), F.limit(200));
  return (await F.getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() })).filter(t => !t.archived).sort((a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at))); }
const card = (t, extra = '') => { const s = STL(t), l = lastLog(t); return `<div class="fl-c ${late(t) ? 'late' : ''}" data-id="${esc(t.id)}"><a class="fl-m" href="#t/${esc(t.id)}"><span class="cno yc">${esc(t.code || '')}</span><b>${esc(t.stage)} <span dir="ltr">${esc(t.reqNo || '')}</span>${t.reqNo ? '' : ' <small class="fl-nr">لسه مافيش رقم</small>'}</b><span>${esc(t.clientName || '')}</span>
  <span class="fl-s">${s[0]} ${s[1]}${t.toName ? ' · مع ' + esc(t.toName) : ''} · ${ago(t)}${late(t) ? ' · <em>⏰ متأخر</em>' : ''}</span>${l.note ? `<span class="fl-l">«${esc(String(l.note).slice(0, 90))}» — ${esc(l.byName || '')}</span>` : ''}</a>${extra}</div>`; };
export async function vFollow(host, ctx, tab = 'mine') {
  const { F, db, me, toast } = ctx;
  host.innerHTML = `<div class="hello"><div><h1>📋 متابعة الطلبات</h1><p>${canWork(ctx) ? 'كل الطلبات في مكان واحد: اللي بعته، وردود الموظفين، وكل المفتوح، واللي خلص وجاهز يتبعت للعميل.' : 'الطلبات اللي معاك أو مع قسمك.'}</p></div></div>
    <div class="fl-q"><input class="in" id="flQ" placeholder="🔍 بحث (عميل، رقم طلب، مرحلة، موظف)"></div>
    <div class="fl-tabs" id="flT"><button data-t="mine">📤 اللي عملته <i></i></button><button data-t="rep">📥 ردود الموظفين <i></i></button><button data-t="open">📌 كل المفتوح <i></i></button><button data-t="done">✅ مكتملة — ابعتها للعميل <i></i></button></div>
    <div class="fl-board" id="flB"><p class="empty">جارٍ التحميل…</p></div>`;
  let L = []; try { L = await loadTasks(ctx); } catch (e) { host.querySelector('#flB').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const isRep = t => { if ((t.from === me.uid || ctx.isOwner) && needConfirm(t)) return true; const l = lastLog(t); return (t.from === me.uid || ctx.isOwner) && l.by && l.by !== me.uid && (l.at || 0) > (ms(t.ackAt) || +t.ackAt || 0); };
  const COLS = { mine: { t: '📤 اللي عملته', f: t => t.from === me.uid && OPEN(t.status), x: () => '' },
    rep: { t: '📥 ردود الموظفين', f: isRep, x: t => needConfirm(t) && ctx.canSup ? '<div class="fl-a"><button class="btn btn-ok sm" data-a="ok">✅ تأكيد واعتماد</button><button class="btn btn-ghost sm" data-a="back">🔁 رجّعه</button><a class="btn btn-ghost sm" data-a="rep">💬 رد</a></div>' : '<div class="fl-a"><a class="btn btn-ghost sm" data-a="rep">💬 رد</a><button class="btn btn-ghost sm" data-a="fw">↪️ تحويل تاني</button><button class="btn btn-ghost sm" data-a="ack">✓ تمام</button></div>' },
    open: { t: '📌 كل المفتوح', f: t => OPEN(t.status) || (needConfirm(t) && ctx.canSup), sort: (a, b) => (ms(a.upd) || ms(a.at)) - (ms(b.upd) || ms(b.at)), x: t => needConfirm(t) && ctx.canSup ? '<div class="fl-a"><button class="btn btn-ok sm" data-a="ok">✅ تأكيد واعتماد</button><button class="btn btn-ghost sm" data-a="back">🔁 رجّعه</button></div>' : '' },
    done: { t: '✅ مكتملة — ابعتها للعميل', f: t => t.status === 'done' && t.confirmed && !t.doneHidden && (t.from === me.uid || ctx.canSup), x: t => `<div class="fl-a">${t.sentAt ? `<span class="chip ok">✓ اتبعت للعميل ${new Date(ms(t.sentAt) || +t.sentAt).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long' })}</span>` : ''}<button class="btn btn-ok sm" data-a="send">📤 ${t.sentAt ? 'ابعت تاني' : 'ابعت للعميل'}</button><button class="btn btn-ghost sm" data-a="hide">🗂 إزالة من القايمة</button></div>` } };
  const paint = () => { const q = norm(host.querySelector('#flQ').value); const ok = t => !q || q.split(' ').every(w => norm(`${t.code} ${t.clientName} ${t.stage} ${t.reqNo} ${t.toName} ${t.fromName}`).includes(w));
    host.querySelector('#flB').innerHTML = Object.entries(COLS).map(([k, c]) => { const R = L.filter(c.f).filter(ok); if (c.sort) R.sort(c.sort); host.querySelector(`#flT [data-t="${k}"] i`).textContent = R.length; return `<section class="fl-col ${k === tab ? 'on' : ''}" data-col="${k}"><h3>${c.t} <i>${R.length}</i></h3>${R.length ? R.map(t => card(t, c.x(t))).join('') : '<p class="empty">مفيش</p>'}</section>`; }).join('');
    host.querySelectorAll('#flT button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); };
  host.querySelector('#flT').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; paint(); } };
  host.querySelector('#flQ').oninput = paint;
  host.querySelector('#flB').onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); const id = b.closest('[data-id]').dataset.id, t = L.find(x => x.id === id); if (!t) return;
    if (b.dataset.a === 'rep') return location.hash = '#t/' + id;
    if (b.dataset.a === 'fw') return forwardModal({ no: t.clientNo, name: t.clientName }, t.stage, t.reqNo, { ...ctx, code: t.code, taskId: id, done: () => vFollow(host, ctx, tab) });
    if (b.dataset.a === 'ack') { try { await F.updateDoc(F.doc(db, 'tasks', id), { ackAt: Date.now() }); t.ackAt = Date.now(); const el = b.closest('.fl-c'); el.classList.add('out'); setTimeout(paint, 260); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'send') return sendClient(t, ctx, () => { t.sentAt = Date.now(); paint(); });
    if (b.dataset.a === 'hide') { if (!confirm('تشيل الطلب ده من قايمة «مكتملة»؟ (الطلب نفسه مش هيتمسح)')) return; try { await F.updateDoc(F.doc(db, 'tasks', id), { doneHidden: true }); t.doneHidden = true; const el = b.closest('.fl-c'); el.classList.add('out'); setTimeout(paint, 260); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'ok') { try { await confirmTask(ctx, t, true); t.confirmed = true; t.ackAt = Date.now(); const el = b.closest('.fl-c'); el.classList.add('out'); toast('اتأكد ✓ — اتنقل لـ «مكتملة»'); setTimeout(paint, 260); } catch (x) { toast(F.authMsg(x), 1); } return; }
    if (b.dataset.a === 'back') { const why = prompt('ليه راجع؟ (هيوصل للموظف)', ''); if (why === null) return; try { await confirmTask(ctx, t, false, why.trim()); t.status = 'fix'; t.ackAt = Date.now(); paint(); toast('رجع للموظف ✓'); } catch (x) { toast(F.authMsg(x), 1); } return; } };
  // الموبايل: سحب يمين/شمال بين القوايم
  let sx = null; const B = host.querySelector('#flB'); B.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); B.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) < 70 || innerWidth > 900) return; const ks = Object.keys(COLS), i = ks.indexOf(tab); tab = ks[Math.max(0, Math.min(ks.length - 1, i + (dx > 0 ? 1 : -1)))]; paint(); }, { passive: true });
  paint();
}
/* ---------- 📌 المهام اللي لسه ماخلصتش ---------- */
export async function vOpen(host, ctx) {
  const { F, me } = ctx; host.innerHTML = `<div class="hello"><div><h1>📌 المهام اللي لسه ماخلصتش</h1><p>${canWork(ctx) ? 'كل الطلبات المفتوحة — الأقدم فوق، واللي فات عليها 3 أيام من غير تحديث بالأحمر.' : 'الطلبات اللي معاك.'}</p></div><a class="btn btn-ghost" href="#follow">📋 متابعة الطلبات</a></div><div class="fl-q"><input class="in" id="opQ" placeholder="🔍 بحث"></div><div class="list" id="opL"><p class="empty">جارٍ التحميل…</p></div>`;
  let L = []; try { L = (await loadTasks(ctx)).filter(t => OPEN(t.status) || (needConfirm(t) && ctx.canSup)).sort((a, b) => (ms(a.upd) || ms(a.at)) - (ms(b.upd) || ms(b.at))); } catch (e) { host.querySelector('#opL').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const paint = () => { const q = norm(host.querySelector('#opQ').value), R = L.filter(t => !q || norm(`${t.code} ${t.clientName} ${t.stage} ${t.reqNo} ${t.toName}`).includes(q)); host.querySelector('#opL').innerHTML = R.length ? R.map(t => card(t, needConfirm(t) ? '<div class="fl-a"><a class="btn btn-ok sm" href="#t/' + esc(t.id) + '">✅ افتح وأكّد</a></div>' : '')).join('') : '<p class="empty">مفيش مهام مفتوحة 🎉</p>'; };
  host.querySelector('#opQ').oninput = paint; paint(); void me;
}
// للتوافق: #tasks = متابعة الطلبات
export const vTasks = (host, ctx) => vFollow(host, ctx);
