// حساب العميل (جوجل أو إيميل) + «تابع مشروعك»: التقارير والمخططات والتعليقات — بيشوف آخر سنة بس
import * as HS from './bk-slots.js?v=20.95'; // v20.89: مواعيد الحجز بالساعة
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
let FB = null; const fb = () => FB || (FB = import('./fb.js?v=20.95'));
const EN = () => document.documentElement.lang === 'en';
const T = (ar, en) => EN() ? en : ar;
const st = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
export const signedIn = () => !!st('sh.cust');
export const custCode = uid => 'SH-' + String(uid || '').slice(0, 6).toUpperCase();
// شاشة الكود بعد التسجيل: نسخ ← يرجع للرئيسية
function showCode(uid) {
  const el = $('#acc'); const code = custCode(uid); st('sh.custCode', code); st('sh.custLinked', '0');
  if (!el) { location.hash = '#/'; return; }
  el.innerHTML = `<div class="code-done"><div class="ic">🎉</div><h3>${T('اتسجل حسابك بنجاح', 'Your account is ready')}</h3><p>${T('كود العميل بتاعك:', 'Your customer code:')}</p><div class="code" dir="ltr">${code}</div><button type="button" class="btn btn-red" id="cpCode">📋 ${T('نسخ', 'Copy')}</button><p class="code-note">${T('إذا كان لديك مشاريع لدينا احتفظ بالكود وارسله الي المهندس او تواصل مع الدعم الفني من خلال الشات لربطك بالمشروع', 'If you have projects with us, keep this code and send it to your engineer, or contact support via chat to link you to your project.')}</p><a href="#/" class="btn btn-ghost sm">${T('الرئيسية', 'Home')}</a></div>`;
  $('#cpCode').onclick = async () => { try { await navigator.clipboard.writeText(code); } catch (e) { const t = document.createElement('textarea'); t.value = code; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) { } t.remove(); }
    toast(T('اتنسخ الكود ✓', 'Code copied ✓')); setTimeout(() => { location.hash = '#/'; }, 1200); };
}
const YEAR = 365 * 864e5;

export const CATS = {
  supervision: ['📋', 'تقارير الإشراف', 'Supervision reports'],
  arch: ['🏛', 'المخططات المعمارية', 'Architectural drawings'],
  struct: ['🧱', 'المخططات الإنشائية', 'Structural drawings'],
  mep: ['⚡', 'الكهروميكانيك', 'MEP (electro-mechanical)'],
  survey: ['📐', 'المساحة', 'Surveying'],
  safety: ['🧯', 'السلامة والدفاع المدني', 'Safety & civil defence'],
  '3d': ['🧊', 'تصاميم 3D', '3D designs'],
  docs: ['📄', 'الرخص والمستندات', 'Permits & documents'],
  plans: ['📐', 'المخططات', 'Drawings']
};

function toast(x) { const el = $('#toast'); if (!el) return; el.textContent = x; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2600); }
function errMsg(F, e) {
  const c = (e && e.code) || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found') || c.includes('invalid-login')) return T('الإيميل / اسم المستخدم أو كلمة السر غير صحيحة', 'Wrong email/username or password');
  if (c.includes('invalid-email')) return T('الإيميل مكتوب غلط', 'Invalid email');
  return F.authMsg(e);
}
const head = (ttl, lead) => `<section class="phead"><div class="wrap"><div class="crumbs"><a href="#/">${T('الرئيسية', 'Home')}</a><span>/</span><span>${esc(ttl)}</span></div><h1>${esc(ttl)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
const G_IC = '<svg viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

/* ---------- الدخول والتسجيل ---------- */
let mode = 'in', gUser = null; // gUser = حساب جوجل لسه مش مسجل عندنا
// v19.17: التسجيل ٣ خطوات — ① جيميل أو اسم مستخدم وكلمة سر (من غير إيميل) ② الاسم والجوال ③ رقم المشروع والرخصة (أو تخطي)
let step = 1, reg = {};
const CDOM = '@clients.shamrani.app';
const toCMail = u => String(u || '').trim().toLowerCase() + CDOM;
const idMail = v => String(v || '').includes('@') ? String(v).trim() : toCMail(v);
const USER_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/i;
const bar = n => `<div class="rg-bar">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
export function pageAccount() {
  return head(T('حسابي', 'My account'), T('سجّل بحسابك علشان تتابع مشروعك: تقارير الإشراف والمخططات، وتكتب تعليقك للمهندس مباشرة.', 'Sign in to follow your project: supervision reports, drawings, and comments to your engineer.')) +
  `<section class="sec tight" style="padding-top:10px"><div class="wrap" style="max-width:520px"><div class="form-card glass acc" id="acc"></div></div></section>`;
}
function paintAcc() {
  const el = $('#acc'); if (!el) return;
  if (gUser) { mode = 'up'; if (step === 1) step = 2; }
  const tabs = `<div class="seg acc-tabs"><button data-m="in" class="${mode === 'in' ? 'on' : ''}">${T('تسجيل الدخول', 'Sign in')}</button><button data-m="up" class="${mode === 'up' ? 'on' : ''}">${T('حساب جديد', 'Create account')}</button></div>`;
  const gBtn = `<button class="btn g-btn" id="gIn" type="button">${G_IC} ${T('المتابعة بحساب جيميل', 'Continue with Google')}</button>`;
  if (mode === 'in') el.innerHTML = `${tabs}${gBtn}<div class="or"><span>${T('أو بالإيميل / اسم المستخدم', 'or with email / username')}</span></div>
  <form class="form" id="accF"><div class="fld"><label>${T('الإيميل أو اسم المستخدم', 'Email or username')}</label><input id="aMail" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" required></div>
    <div class="fld"><label>${T('كلمة السر', 'Password')}</label><input id="aPw" type="password" dir="ltr" minlength="6" autocomplete="current-password" required></div>
    <label class="remember"><input type="checkbox" id="aRem" ${st('sh.rem') === '0' ? '' : 'checked'}> ${T('تذكرني على الجهاز ده', 'Remember me on this device')}</label>
    <button class="btn btn-red" id="aGo">${T('دخول', 'Sign in')}</button><button type="button" class="link-btn" id="aForgot">${T('نسيت كلمة السر؟', 'Forgot password?')}</button><p class="err" id="aErr"></p></form>
  <p class="acc-note">${T('🔒 بياناتك محفوظة ومش بتتشارك مع حد.', '🔒 Your data is private.')}</p>`;
  else if (step === 1) el.innerHTML = `${bar(1)}<h3 class="rg-t">📋 ${T('حساب جديد', 'New account')}</h3><p class="rg-s">${T('سجّل علشان تتابع مشروعك', 'Sign up to follow your project')}</p>${tabs}${gBtn}<div class="or"><span>${T('أو باسم مستخدم', 'or with a username')}</span></div>
  <form class="form" id="accF"><div class="fld"><label>${T('اسم المستخدم', 'Username')}</label><input id="aUser" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="30" required value="${esc(reg.user || '')}"><span class="hint">${T('حروف إنجليزي وأرقام — من غير إيميل', 'English letters and numbers — no email needed')}</span></div>
    <div class="fld"><label>${T('كلمة السر', 'Password')}</label><input id="aPw" type="password" dir="ltr" minlength="6" autocomplete="new-password" required value="${esc(reg.pw || '')}"></div>
    <button class="btn btn-red" id="aGo">${T('التالي ←', 'Next →')}</button><p class="err" id="aErr">${esc(reg.err || '')}</p></form>`;
  else if (step === 2) el.innerHTML = `${bar(2)}<h3 class="rg-t">👤 ${T('بياناتك', 'Your details')}</h3><p class="rg-s">${T('علشان المهندس يعرفك', 'So your engineer knows you')}</p>
  <form class="form" id="accF"><div class="fld"><label>${T('الاسم', 'Name')} *</label><input id="aName" maxlength="60" autocomplete="name" required value="${esc(reg.name || (gUser && gUser.displayName) || '')}"></div>
    <div class="fld"><label>${T('رقم الجوال', 'Mobile')} <small>(${T('اختياري', 'optional')})</small></label><input id="aPhone" inputmode="tel" dir="ltr" maxlength="15" placeholder="05xxxxxxxx" autocomplete="tel" value="${esc(reg.phone || '')}"></div>
    <button class="btn btn-red" id="aGo">${T('التالي ←', 'Next →')}</button>${gUser ? '' : `<button type="button" class="link-btn" id="aBack">${T('→ رجوع', '← Back')}</button>`}${gUser ? `<button type="button" class="link-btn" id="gCancel">${T('إلغاء', 'Cancel')}</button>` : ''}<p class="err" id="aErr"></p></form>`;
  else { el.innerHTML = `${bar(3)}<div id="rgL"></div>`; linkForm($('#rgL'), reg.uid, { skip: true }); return; }
  $$('[data-m]', el).forEach(b => b.onclick = () => { mode = b.dataset.m; step = 1; reg = {}; paintAcc(); });
  const g = $('#gIn'); if (g) g.onclick = google;
  const gc = $('#gCancel'); if (gc) gc.onclick = async () => { const F = await fb(); gUser = null; mode = 'in'; step = 1; reg = {}; await F.signOut(F.auth); paintAcc(); };
  const bk = $('#aBack'); if (bk) bk.onclick = () => { reg.name = $('#aName').value; reg.phone = $('#aPhone').value; step = 1; paintAcc(); };
  $('#accF').onsubmit = submit;
  const fg = $('#aForgot'); if (fg) fg.onclick = forgot;
}
// ③ ربط الحساب بالمشروع — العميل بيكتب رقم المشروع والرخصة ⇒ بيظهر عند الموظف «✓ مطابقين» أو «⚠️ مش مطابق» والموظف بيأكد
// v19.50: ربط أوتوماتيك برقم الهوية المسجّل بالرخصة أو برقم الرخصة — وتحتها طلب الربط/الكود زي الأول
let CK = null; const ck = () => CK || (CK = import('./ckeys.js?v=20.95'));
function autoForm(host, uid, onLinked) {
  const box = document.createElement('div'); box.className = 'al-w'; host.prepend(box); let kind = '';
  const paint = () => {
    box.innerHTML = `<h3 class="rg-t">⚡ ${T('اربط مشاريعك في ثانية', 'Link your projects instantly')}</h3><p class="rg-s">${T('اختار طريقة — وهنربطك أوتوماتيك بكل مشاريعك المسجّلة عندنا', 'Pick a way — we will link all your registered projects automatically')}</p>
      <div class="al-b"><button type="button" class="btn ${kind === 'i' ? 'btn-red' : 'btn-ghost'}" data-k="i">🪪 ${T('ادخل برقم الهوية المسجّل بالرخصة', 'Use the ID number on the permit')}</button><button type="button" class="btn ${kind === 'l' ? 'btn-red' : 'btn-ghost'}" data-k="l">📄 ${T('ادخل برقم الرخصة', 'Use the permit number')}</button></div>
      ${kind ? `<form class="form al-f" id="alF"><div class="fld"><label>${kind === 'i' ? T('رقم الهوية (زي ما هو مكتوب في الرخصة)', 'ID number (as written on the permit)') : T('رقم رخصة البناء', 'Building permit number')}</label><input id="alV" dir="ltr" inputmode="numeric" maxlength="20" autocomplete="off" placeholder="${kind === 'i' ? '1xxxxxxxxx' : '4xxxxxxx'}" required></div><button class="btn btn-red" id="alGo">${T('اربطني ✓', 'Link me ✓')}</button><p class="err" id="alE"></p></form>` : ''}
      <div class="al-or"><span>${T('أو', 'or')}</span></div>`;
    $$('[data-k]', box).forEach(b => b.onclick = () => { kind = b.dataset.k; paint(); const i = $('#alV', box); if (i) i.focus(); });
    const f = $('#alF', box); if (!f) return;
    f.onsubmit = async e => { e.preventDefault(); const v = $('#alV', box).value, er = $('#alE', box), b = $('#alGo', box); er.textContent = ''; b.disabled = true;
      const w = document.createElement('div'); w.className = 'al-wait'; w.innerHTML = `<i></i><b>⏳ ${T('جاري ربطك بمشاريعك…', 'Linking your projects…')}</b>`; f.after(w);
      try { const [F, K] = await Promise.all([fb(), ck()]); const r = await K.autoLink(F, uid, kind, v);
        if (r.err) { w.remove(); b.disabled = false; er.textContent = r.err === 'bad' ? (kind === 'i' ? T('رقم الهوية لازم يكون 10 أرقام', 'Enter a valid ID number') : T('اكتب رقم الرخصة صح', 'Enter a valid permit number')) : T('مالقيناش الرقم ده في ملفاتنا — اتأكد منه أو ابعت طلب ربط للمهندس تحت 👇', 'Not found — check it or send a link request below 👇'); return; }
        w.innerHTML = `<b>✓ ${T('اتربطت بـ', 'Linked to')} ${r.nos.length} ${r.nos.length > 1 ? T('مشاريع', 'projects') : T('مشروع', 'project')}</b>`; st('sh.custLinked', '1'); toast(T('اتربط حسابك بمشاريعك ✓', 'Your projects are linked ✓'));
        setTimeout(() => onLinked && onLinked(r), 700);
      } catch (x) { w.remove(); b.disabled = false; const F = await fb(); er.textContent = /permission/i.test(String(x && (x.code || x.message))) ? T('الربط الأوتوماتيك مقفول للحساب ده — ابعت طلب للمهندس تحت', 'Auto-link is blocked for this account — send a request below') : F.authMsg(x); } };
  };
  paint();
}
async function linkForm(host, uid, { skip = false, req = null, onLinked = null } = {}) {
  const code = custCode(uid);
  const done = r => `<div class="rg-ok">✓ ${T('اتبعت طلب الربط — المهندس هيراجعه ويربطك بمشروعك، وهيوصلك إشعار.', 'Link request sent — your engineer will review it and link your project.')}${r ? `<small dir="ltr">${esc(r.no)} · ${esc(r.lic)}</small>` : ''}</div>`;
  host.innerHTML = `<h3 class="rg-t">🏗 ${T('اربط حسابك بمشروعك', 'Link your account to your project')}</h3><p class="rg-s">${T('الأرقام دي موجودة في عقدك أو في رسايل المكتب', 'These numbers are in your contract or office messages')}</p>
    ${req ? done(req) : ''}<form class="form" id="lrF"><div class="fld"><label>${T('رقم المشروع', 'Project no.')}</label><input id="lrNo" dir="ltr" inputmode="numeric" maxlength="20" placeholder="2026/171" required value="${esc(req ? req.no : '')}"></div>
    <div class="fld"><label>${T('رقم الرخصة', 'Permit no.')}</label><input id="lrLic" dir="ltr" inputmode="numeric" maxlength="20" placeholder="2088" required value="${esc(req ? req.lic : '')}"></div>
    <button class="btn btn-red" id="lrGo">${req ? T('تحديث الطلب', 'Update request') : T('إرسال طلب الربط ✓', 'Send link request ✓')}</button>${skip ? `<button type="button" class="link-btn" id="lrSk">${T('مش معايا الأرقام دلوقتي — تخطي', "I don't have them now — skip")}</button>` : ''}<p class="err" id="lrE"></p></form>
    <div class="rg-code">${T('أو ابعت الكود ده للمهندس:', 'Or send this code to your engineer:')} <b dir="ltr">${code}</b></div>`;
  autoForm(host, uid, onLinked || (() => { location.hash = '#/my'; }));
  const sk = $('#lrSk', host); if (sk) sk.onclick = () => showCode(uid);
  $('#lrF', host).onsubmit = async e => { e.preventDefault(); const F = await fb(); const no = F.toEn($('#lrNo', host).value).trim().slice(0, 20), lic = F.toEn($('#lrLic', host).value).replace(/\s/g, '').slice(0, 20), b = $('#lrGo', host);
    if (!/\d/.test(no)) return $('#lrE', host).textContent = T('اكتب رقم المشروع', 'Enter the project number'); if (!/\d/.test(lic)) return $('#lrE', host).textContent = T('اكتب رقم الرخصة', 'Enter the permit number');
    b.disabled = true; try { const r = { no, lic, at: Date.now() }; await F.updateDoc(F.doc(F.db, 'customers', uid), { linkReq: r, upd: F.serverTimestamp() }); $('#lrF', host).outerHTML = done(r); toast(T('اتبعت الطلب ✓', 'Request sent ✓')); }
    catch (x) { b.disabled = false; $('#lrE', host).textContent = F.authMsg(x); } };
}
async function afterLogin(F, u, extra) {
  const ref = F.doc(F.db, 'customers', u.uid); let s = null; try { s = await F.getDoc(ref); } catch (e) { }
  const base = { email: u.email || '', name: (extra && extra.name) || u.displayName || '', upd: F.serverTimestamp() };
  const isNew = !s || !s.exists();
  if (isNew) await F.setDoc(ref, { ...base, phone: (extra && extra.phone) || '', clientNo: null, code: custCode(u.uid), at: F.serverTimestamp(), via: (extra && extra.via) || 'email', ...(extra && extra.user ? { user: extra.user } : {}) });
  else await F.updateDoc(ref, { upd: F.serverTimestamp(), ...(extra && extra.phone ? { phone: extra.phone } : {}), ...(base.name && !s.data().name ? { name: base.name } : {}) });
  st('sh.cust', u.uid); st('sh.custName', base.name || ''); if (extra && extra.phone) st('sh.custPhone', extra.phone); gUser = null;
  const linked = !isNew && s.data().clientNo != null; st('sh.custLinked', linked ? '1' : '0'); st('sh.custCode', custCode(u.uid));
  if (isNew) { mode = 'up'; step = 3; reg = { uid: u.uid }; return paintAcc(); }
  location.hash = linked ? '#/my' : '#/';
}
async function persist(F) { const rem = !$('#aRem') || $('#aRem').checked; st('sh.rem', rem ? '1' : '0'); try { await F.setPersistence(F.auth, rem ? F.indexedDBLocalPersistence : F.browserSessionPersistence); } catch (e) { } }
async function google() {
  const F = await fb(); const p = new F.GoogleAuthProvider(); $('#aErr').textContent = '';
  await persist(F);
  try { const r = await F.signInWithPopup(F.auth, p); await googleDone(F, r.user); }
  catch (e) {
    if ((e.code || '').includes('popup-blocked') || (e.code || '').includes('operation-not-supported')) { try { st('sh.gr', '1'); await F.signInWithRedirect(F.auth, p); return; } catch (x) { e = x; } }
    $('#aErr').textContent = errMsg(F, e);
  }
}
// جوجل: لو العميل مسجل يدخل، لو لأ يكمّل التسجيل الأول (الإيميل متملي)
async function googleDone(F, u) {
  let s = null; try { s = await F.getDoc(F.doc(F.db, 'customers', u.uid)); } catch (e) { }
  if (s && s.exists()) return afterLogin(F, u, { via: 'google' });
  gUser = u; mode = 'up'; step = 2; paintAcc(); toast(T('كمّل بياناتك علشان نسجّل حسابك', 'Complete your details to register'));
}
async function submit(e) {
  e.preventDefault(); const F = await fb(); const er = $('#aErr'); er.textContent = ''; const b = $('#aGo'); b.disabled = true;
  try {
    if (mode === 'in') { await persist(F); const r = await F.signInWithEmailAndPassword(F.auth, idMail($('#aMail').value), $('#aPw').value); await afterLogin(F, r.user); }
    else if (step === 1) { const user = $('#aUser').value.trim(), pw = $('#aPw').value; reg.err = '';
      if (!USER_RE.test(user)) throw { msg: T('اسم المستخدم: ٣ حروف على الأقل — إنجليزي وأرقام بس (ممكن . أو _)', 'Username: at least 3 English letters/numbers') };
      if (pw.length < 6) throw { msg: T('كلمة السر لازم ٦ حروف أو أرقام على الأقل', 'Password must be at least 6 characters') };
      reg.user = user.toLowerCase(); reg.pw = pw; step = 2; return paintAcc(); }
    else { const name = $('#aName').value.trim(), phone = F.toEn($('#aPhone').value).replace(/\D/g, ''); reg.name = name; reg.phone = phone;
      if (name.length < 2) throw { msg: T('اكتب اسمك', 'Enter your name') }; if (phone && phone.length < 9) throw { msg: T('رقم الجوال ناقص', 'Mobile number is incomplete') };
      if (gUser) { try { await F.updateProfile(gUser, { displayName: name }); } catch (x) { } return await afterLogin(F, gUser, { name, phone, via: 'google' }); }
      await persist(F); let r;
      try { r = await F.createUserWithEmailAndPassword(F.auth, toCMail(reg.user), reg.pw); }
      catch (x) { if (String(x.code || '').includes('email-already-in-use')) { step = 1; reg.err = T('اسم المستخدم ده متسجّل قبل كده — اختار اسم تاني (أو ادخل من «تسجيل الدخول»)', 'That username is taken'); return paintAcc(); } throw x; }
      try { await F.updateProfile(r.user, { displayName: name }); } catch (x) { }
      await afterLogin(F, r.user, { name, phone, via: 'user', user: reg.user }); }
  } catch (x) { if ($('#aErr')) $('#aErr').textContent = x.msg || errMsg(F, x); }
  if (b.isConnected) b.disabled = false;
}
async function selfReset(F, user0) { const el = $('#acc'); if (!el) return; const PR = await import('./pwreset.js?v=20.95');
  PR.selfForm(el, { F, db: F.db, T, toast, user0, onDone: r => { mode = 'in'; paintAcc(); if (r) { const m = $('#aMail'), p = $('#aPw'); if (m) m.value = r.user; if (p) { p.value = r.pw; p.focus(); } } } }); }
async function forgot() {
  const F = await fb(); const mail = $('#aMail').value.trim(); const er = $('#aErr');
  if (mail && !mail.includes('@')) return selfReset(F, mail); // v20.0: الحساب باسم مستخدم ⇒ يثبت إنه صاحبه برقم الرخصة أو الهوية
  if (!mail) return selfReset(F, '');
  if (!/.+@.+\..+/.test(mail)) { er.textContent = T('اكتب إيميلك فوق الأول، وبعدين اضغط «نسيت كلمة السر»', 'Type your email above first'); $('#aMail').focus(); return; }
  try { F.auth.languageCode = EN() ? 'en' : 'ar'; await F.sendPasswordResetEmail(F.auth, mail); er.style.color = '#1f9d55'; er.textContent = T('بعتنالك إيميل فيه لينك تغيير كلمة السر ✓ (بص في الـ Spam لو ملقتهوش)', 'We sent you a reset link ✓ (check spam)'); }
  catch (x) { er.textContent = errMsg(F, x); }
}
export async function wireAccount() {
  paintAcc();
  const F = await fb();
  if (st('sh.gr')) { st('sh.gr', null); try { const r = await F.getRedirectResult(F.auth); if (r && r.user) return googleDone(F, r.user); } catch (e) { $('#aErr').textContent = errMsg(F, e); } }
  const un = F.onAuthStateChanged(F.auth, u => { un(); if (u && st('sh.cust') === u.uid) location.hash = '#/my'; });
}

/* ---------- تابع مشروعك ---------- */
// v19.44: صفحة مركّزة على معاملات العميل — من غير قوايم الموقع ولا «من نحن» · التواصل من الشات بس
export function pageMy() {
  return `<section class="cp" id="cpRoot"><div class="cp-w" id="my"><p class="empty">${T('جارٍ التحميل…', 'Loading…')}</p></div></section>`;
}
const cpTop = (u, cu) => `<header class="cp-top"><a href="#/" class="cp-lg" title="${T('الموقع', 'Website')}"><img src="assets/img/mark.png" alt=""></a><b class="cp-tt">${T('تابع مشروعك', 'Follow your project')}<small>${T('شركة سعد الشمراني للاستشارات الهندسية', 'Saad Al-Shamrani Engineering Consultancy')}</small></b>
  <button type="button" class="cp-av" id="cpAv" aria-label="${T('حسابي', 'My account')}">${cu && cu.photo ? `<img src="${cu.photo}" alt="">` : esc(((cu && cu.name) || u.email || '؟').trim().slice(0, 1))}</button>
  <div class="cp-menu" id="cpMenu" hidden><div class="cp-me"><b>${esc((cu && cu.name) || u.displayName || u.email)}</b><small dir="ltr">${esc(u.email && !u.email.endsWith(CDOM) ? u.email : (cu && cu.user ? '👤 ' + cu.user : ''))}</small></div><button type="button" id="myEdit">✎ ${T('بياناتي', 'My details')}</button><button type="button" id="myPw">🔑 ${T('تغيير كلمة السر', 'Change password')}</button><button type="button" onclick="window.SH_review&&SH_review()">⭐ ${T('قيّم تجربتك', 'Rate us')}</button><a href="#/">🏠 ${T('الموقع', 'Website')}</a><button type="button" id="myOut" class="out">↩ ${T('خروج', 'Sign out')}</button></div></header><div id="myProf"></div>`;
const wireTop = (F, u, cu) => { const av = $('#cpAv'), m = $('#cpMenu'); if (av) av.onclick = e => { e.stopPropagation(); m.hidden = !m.hidden; };
  document.addEventListener('click', e => { if (m && !m.hidden && !m.contains(e.target)) m.hidden = true; }, { once: false });
  $('#myOut').onclick = () => out(F); $('#myPw').onclick = () => { m.hidden = true; changePw(F, u); }; $('#myEdit').onclick = () => { m.hidden = true; profile(F, u, cu); }; };
// v20.52: العميل يغيّر كلمة السر بنفسه (لازم كلمة السر الحالية) — حسابات جوجل مالهاش كلمة سر
function changePw(F, u) {
  const g = (u.providerData || []).some(p => p.providerId === 'google.com') && !(u.providerData || []).some(p => p.providerId === 'password');
  const ov = document.createElement('div'); ov.className = 'pr-ov'; ov.innerHTML = `<div class="pr-sh" role="dialog"><button type="button" class="pr-x" aria-label="${T('إغلاق', 'Close')}">✕</button><h3>🔑 ${T('تغيير كلمة السر', 'Change password')}</h3>
  ${g ? `<p class="pr-nt">${T('حسابك بيدخل بجوجل — مالوش كلمة سر عندنا.', 'You sign in with Google — no password here.')}</p>` : `<form class="pr-f cpw"><label>${T('كلمة السر الحالية', 'Current password')}</label><input id="pw0" type="password" dir="ltr" autocomplete="current-password" required>
  <label>${T('كلمة السر الجديدة', 'New password')}</label><input id="pw1" type="password" dir="ltr" autocomplete="new-password" minlength="6" required>
  <label>${T('اكتبها تاني', 'Repeat it')}</label><input id="pw2" type="password" dir="ltr" autocomplete="new-password" minlength="6" required>
  <label class="cpw-sh"><input type="checkbox" id="pwSh"> ${T('إظهار', 'Show')}</label>
  <button class="btn btn-red" id="pwGo">${T('غيّر كلمة السر ✓', 'Change password ✓')}</button><p class="pr-m" id="pwM"></p>
  <p class="pr-nt">${T('نسيت كلمة السر الحالية؟ اخرج ودوس «نسيت كلمة السر» في صفحة الدخول.', 'Forgot it? Sign out and use “Forgot password”.')}</p></form>`}</div>`;
  document.body.appendChild(ov); const q = s => ov.querySelector(s), close = () => ov.remove();
  q('.pr-x').onclick = close; ov.onclick = e => { if (e.target === ov) close(); }; const f = q('.cpw'); if (!f) return;
  q('#pwSh').onchange = e => ['#pw0', '#pw1', '#pw2'].forEach(k => q(k).type = e.target.checked ? 'text' : 'password');
  f.onsubmit = async e => { e.preventDefault(); const m = q('#pwM'), b = q('#pwGo'), p0 = q('#pw0').value, p1 = q('#pw1').value.trim(), bad = (k, t) => { ov.querySelectorAll('.pr-bad').forEach(x => x.classList.remove('pr-bad')); if (k) { void q(k).offsetWidth; q(k).classList.add('pr-bad'); } m.className = 'pr-m bad'; m.textContent = t; };
    if (p1.length < 6) return bad('#pw1', T('كلمة السر الجديدة ٦ حروف/أرقام على الأقل', 'At least 6 characters'));
    if (p1 !== q('#pw2').value.trim()) return bad('#pw2', T('الكلمتين مش زي بعض', 'Passwords don’t match'));
    if (p1 === p0) return bad('#pw1', T('دي نفس كلمة السر الحالية', 'Same as the current one'));
    b.disabled = true; m.className = 'pr-m'; m.textContent = T('جارٍ التغيير…', 'Changing…');
    try { await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, p0)); await F.updatePassword(u, p1);
      m.className = 'pr-m ok'; m.textContent = T('✓ اتغيّرت كلمة السر — استخدم الجديدة المرة الجاية', '✓ Password changed'); setTimeout(close, 1800); }
    catch (x) { const c = x && x.code || ''; b.disabled = false;
      if (/wrong-password|invalid-credential|invalid-login/.test(c)) bad('#pw0', T('كلمة السر الحالية غلط', 'Current password is wrong'));
      else if (/too-many/.test(c)) bad('#pw0', T('محاولات كتير — استنى شوية وجرّب تاني', 'Too many attempts — try later'));
      else if (/weak-password/.test(c)) bad('#pw1', T('كلمة السر ضعيفة — خليها ٦ على الأقل', 'Too weak'));
      else bad('', F.authMsg ? F.authMsg(x) : String(x)); } };
}
let ctx = null;
export async function wireMy() {
  const F = await fb(); const box = $('#my');
  const un = F.onAuthStateChanged(F.auth, async u => {
    un();
    if (!u) { st('sh.cust', null); location.hash = '#/account'; return; }
    let cu = null; try { const s = await F.getDoc(F.doc(F.db, 'customers', u.uid)); cu = s.exists() ? s.data() : null; } catch (e) { }
    if (!cu) { gUser = u; mode = 'up'; location.hash = '#/account'; return; }
    st('sh.custName', cu.name || ''); if (cu.phone) st('sh.custPhone', cu.phone);
    st('sh.cust', u.uid);
    const top = cpTop(u, cu), _old = `<div class="my-top glass"><span class="my-av">${cu && cu.photo ? `<img src="${cu.photo}" alt="">` : esc(((cu && cu.name) || u.email || '؟').trim().slice(0, 1))}</span><div style="flex:1;min-width:0"><b>${esc((cu && cu.name) || u.displayName || u.email)}</b><small dir="ltr">${esc(u.email && !u.email.endsWith(CDOM) ? u.email : (cu && cu.user ? '👤 ' + cu.user : ''))}</small></div><button class="btn btn-ghost sm" onclick="window.SH_review&&SH_review()">⭐ ${T('قيّم تجربتك', 'Rate us')}</button><button class="btn btn-ghost sm" id="myEdit">✎ ${T('بياناتي', 'My details')}</button><button class="btn btn-ghost sm" id="myOut">${T('خروج', 'Sign out')}</button></div><div id="myProf"></div>`;
    if (!cu || cu.clientNo == null) {
      const code = custCode(u.uid); st('sh.custLinked', '0'); st('sh.custCode', code);
      box.innerHTML = top + `<div class="cp-b"><div class="my-wait cp-card"><div class="ic">⏳</div><h3>${T('حسابك لسه مش مربوط بمشروع', 'Your account is not linked yet')}</h3><p>${T('المهندس المسؤول هيربط حسابك بملف مشروعك. لو عايز تسرّع، ابعتلنا رقم مشروعك أو اسم المالك مع الكود ده:', 'Our engineer will link your account to your project. To speed it up, send us your project number or owner name with this code:')}</p><div class="code" dir="ltr">${code}</div><p class="code-note">${T('احتفظ بالكود وابعته للدعم الفني من الشات لربطك بالمشروع', 'Keep this code and send it to support via chat to link your project.')}</p><button type="button" class="btn btn-red" id="cpCodeChat">💬 ${T('ابعت الكود في الشات', 'Send the code in chat')}</button></div><div class="my-wait cp-card" id="myLk"></div></div>`;
      linkForm($('#myLk'), u.uid, { req: cu.linkReq || null, onLinked: () => wireMy() }); // v19.17: العميل يطلب الربط بنفسه
      $('#cpCodeChat').onclick = () => window.SH_clientChat && SH_clientChat({ text: T('السلام عليكم، سجلت حساب في الموقع وعايز أربطه بمشروعي. الكود: ', 'Hello, I want to link my account to my project. Code: ') + code });
      wireTop(F, u, cu); return;
    }
    ctx = { F, u, cu, no: cu.clientNo }; st('sh.custLinked', '1');
    box.innerHTML = top + `<div class="cp-b" id="myBody"><p class="empty">${T('جارٍ التحميل…', 'Loading…')}</p></div>`;
    wireTop(F, u, cu); void _old;
    loadMy();
  });
}
async function afterLoginQuiet(F, u) { await F.setDoc(F.doc(F.db, 'customers', u.uid), { email: u.email || '', name: u.displayName || '', phone: '', clientNo: null, at: F.serverTimestamp(), upd: F.serverTimestamp(), via: 'auto' }); }
async function out(F) { await F.signOut(F.auth); st('sh.cust', null); st('sh.custLinked', null); st('sh.custCode', null); location.hash = '#/account'; }
let MY = { client: null, reports: [], files: [], comments: [], tasks: [] }, MY_ST = 'p';
// v19: العميل بيشوف الأقسام اللي ربطته بس (الحسابات القديمة = الإشراف)
const myDepts = () => (ctx && ctx.cu && Array.isArray(ctx.cu.depts)) ? ctx.cu.depts : ['الإشراف'];
const ST_DONE = ['up', 'rep', 'occ', 'iss', 'done', 'arc'], ST_LBL = { up: '⬆️ تم الرفع', iss: '✅ تم الإصدار', rep: '📄 تم تحرير التقرير الفني', occ: '🏠 تم إصدار شهادة الإشغال', done: '✅ تم الإنجاز', arc: '✅ تم الإنجاز' };
async function loadMy() {
  const { F, no } = ctx; const since = Date.now() - YEAR;
  const q = (c) => F.getDocs(F.query(F.collection(F.db, c), F.where('clientNo', '==', no))).then(s => s.docs.map(d => ({ id: d.id, ...d.data() }))).catch(e => { console.warn(c, e); return []; });
  const ms = x => (x && x.toMillis ? x.toMillis() : (+x || 0));
  let client = null; try { const s = await F.getDoc(F.doc(F.db, 'clients', String(no))); client = s.exists() ? s.data() : null; } catch (e) { }
  const D = myDepts(); const [reports, files, comments, books, tasks] = await Promise.all([D.includes('الإشراف') ? q('reports') : [], q('cfiles'), q('ccomments'), D.includes('الإشراف') ? q('bookings') : [], D.includes('الإنشائي') ? q('tasks') : D.includes('المعماري') ? F.getDocs(F.query(F.collection(F.db, 'tasks'), F.where('clientNo', '==', no), F.where('toDept', '==', 'المعماري'))).then(s => s.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []) : []]);
  MY = { client, tasks: tasks.filter(t => !t.archived && (D.includes('المعماري') || t.toDept !== 'المعماري')).sort((a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at))), reports: reports.sort((a, b) => repMs(b) - repMs(a)), books: books.sort((a, b) => ms(b.at) - ms(a.at)), files: files.filter(f => !f.hidden && ms(f.at) >= since).sort((a, b) => ms(b.at) - ms(a.at)), comments: comments.sort((a, b) => ms(a.at) - ms(b.at)) };
  paintMy();
}
const fmt = x => { const d = x && x.toDate ? x.toDate() : (x ? new Date(x) : null); return d ? d.toLocaleDateString(EN() ? 'en-GB' : 'ar-SA', { year: 'numeric', month: 'short', day: 'numeric' }) : ''; };
function thread(kind, id, title) {
  const L = MY.comments.filter(c => c.ref === kind + ':' + id);
  return `<details class="cm" data-ref="${kind}:${esc(id)}" data-title="${esc(title)}"><summary>💬 ${T('تعليقات', 'Comments')} ${L.length ? `<b>${L.length}</b>` : ''}${L.some(c => c.from === 's' && !c.seenC) ? `<i class="new">${T('رد جديد', 'new reply')}</i>` : ''}</summary>
    <div class="cm-list">${L.map(c => `<div class="cm-m ${c.from === 's' ? 'staff' : ''}"><b>${esc(c.from === 's' ? (c.byName || T('المهندس', 'Engineer')) : T('أنت', 'You'))}</b>${nl(c.text)}<small>${fmt(c.at)}</small></div>`).join('') || `<p class="empty" style="padding:8px">${T('اكتب ملاحظتك أو سؤالك والمهندس هيرد عليك هنا.', 'Write your note or question; the engineer will reply here.')}</p>`}</div>
    <form class="cm-f"><textarea rows="2" maxlength="1500" placeholder="${T('اكتب تعليقك…', 'Write a comment…')}"></textarea><button class="btn btn-red sm">${T('إرسال', 'Send')}</button></form></details>`;
}
const ST_PEND = { bone: '🧱 ' + 'استكمال مراحل العظم', fin: '🎨 ' + 'استكمال مراحل التشطيب', docs: '📄 ' + 'ناقص مستندات', att: '📎 ' + 'استكمال المرفقات', mun: '🏛 ' + 'بانتظار رد البلدية', visit: '🚧 ' + 'بانتظار زيارة الموقع' };
const TY_IC = st => { const s = String(st || ''); return /إشغال|اشغال|شهاد/.test(s) ? '🏠' : /تسليم/.test(s) ? '🔑' : /صب/.test(s) ? '🏗' : /نهاية|بلاط|واجه|تمديد|عظم|عزل|نوافذ/.test(s) ? '🧱' : '📋'; };
let CP_TAB = '', RP_F = 'all', RP_Y = 0;
const msOf = x => (x && x.toMillis ? x.toMillis() : (+x || 0));
// تاريخ التقرير: «at» أو التاريخ المكتوب (dd/mm/yyyy)
const repMs = r => { const m = msOf(r.at); if (m) return m; const d = String(r.date || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return d ? new Date(+d[3], d[2] - 1, +d[1], 12).getTime() : 0; };
const repYear = r => { const m = repMs(r); return m ? new Date(m).getFullYear() : 0; };
const day0 = (o = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - o * 864e5; };
const RP_FS = [['all', T('الكل', 'All')], ['d0', T('النهارده', 'Today')], ['d1', T('امبارح', 'Yesterday')], ['d7', T('آخر ٧ أيام', 'Last 7 days')], ['d30', T('آخر شهر', 'Last month')]];
const repIn = r => { const m = repMs(r); if (RP_Y && repYear(r) !== RP_Y) return false; if (RP_F === 'all') return true; if (!m) return false;
  return RP_F === 'd0' ? m >= day0() : RP_F === 'd1' ? m >= day0(1) && m < day0() : RP_F === 'd7' ? m >= day0(6) : m >= day0(29); };
const relDay = r => { const m = repMs(r); if (!m) return ''; const n = Math.round((day0() - new Date(m).setHours(0, 0, 0, 0)) / 864e5);
  return n <= 0 ? T('النهارده', 'Today') : n === 1 ? T('امبارح', 'Yesterday') : n < 7 ? T(`من ${n} أيام`, `${n} days ago`) : n < 30 ? T(`من ${Math.round(n / 7) < 2 ? 'أسبوع' : Math.round(n / 7) + ' أسابيع'}`, `${Math.round(n / 7)} wk ago`) : n < 365 ? T(`من ${Math.round(n / 30) < 2 ? 'شهر' : Math.round(n / 30) + ' شهور'}`, `${Math.round(n / 30)} mo ago`) : T(`من ${Math.round(n / 365) < 2 ? 'سنة' : Math.round(n / 365) + ' سنين'}`, `${Math.round(n / 365)} yr ago`); };

/* v19.50: «📅 طلب حجز إشراف» من جوه حساب العميل — نفس بنود الحجز اللي في الرابط (ونوع الإشراف مش بيظهر) */
let BK = null; const bkMod = () => BK || (BK = import('./sup-book.js?v=20.95').then(async M => { try { const F = await fb(); const s = await F.getDoc(F.doc(F.db, 'bookLinks', M.STG_DOC)); if (s.exists()) M.setStages(s.data()); } catch (e) { } return M; }));
const BST = { new: ['🆕 ' + T('مستني تأكيد', 'Pending'), 'warn'], ok: ['✓ ' + T('اتأكد الميعاد', 'Confirmed'), 'ok'], done: ['✔ ' + T('تمت الزيارة', 'Done'), 'ok'], cancel: ['✕ ' + T('اتلغى', 'Cancelled'), 'red'] };
const ymd = (o = 0) => new Date(Date.now() + 3 * 36e5 + o * 864e5).toISOString().slice(0, 10);
const dayLbl = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString(EN() ? 'en-GB' : 'ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return d; } };
// v19.78: «🗓 حجوزاتي» — كل حجوزات الإشراف اللي العميل عملها (القادمة الأول، وبعدين اللي فاتت)
function myBooksPane() { const B = MY.books || [], td = ymd(), up = B.filter(b => (b.date || '') >= td && b.status !== 'cancel' && b.status !== 'done').sort((a, b) => (a.date || '').localeCompare(b.date || '')), old = B.filter(b => !up.includes(b));
  const row = b => { const s = BST[b.status || 'new'] || BST.new; return `<div class="cp-it"><span class="cp-ic">📅</span><div class="cp-m"><b>${esc(b.stage || '')}</b><small>${esc(dayLbl(b.date))} · ${HS && HS.isH(b.slot) ? esc(HS.label(b.slot, T('', '1') === '1')) : b.slot === 'pm' ? T('مسائي', 'PM') : T('صباحي', 'AM')}${b.note ? ' · ' + esc(b.note) : ''}</small></div><span class="cp-ch ${s[1]}">${s[0]}</span></div>`; };
  if (!B.length) return `<div class="cp-card cp-empty"><h3>🗓 ${T('مفيش حجوزات لسه', 'No bookings yet')}</h3><p>${T('أي زيارة إشراف تحجزها هتظهر هنا بحالتها.', 'Visits you book will appear here with their status.')}</p><button type="button" class="btn btn-red" data-kp="bk">📅 ${T('احجز إشراف', 'Book a visit')}</button></div>`;
  return `${up.length ? `<div class="cp-lbl">⏭ ${T('الحجوزات الجاية', 'Upcoming')} <i>${up.length}</i></div><div class="cp-card">${up.map(row).join('')}</div>` : ''}${old.length ? `<div class="cp-lbl">🕘 ${T('حجوزات سابقة', 'Past')} <i>${old.length}</i></div><div class="cp-card">${old.slice(0, 40).map(row).join('')}</div>` : ''}`; }
function bookPane(c) {
  c = c || {}; const B = MY.books || [];
  const hist = B.length ? `<div class="cp-lbl">🗓 ${T('حجوزاتك', 'Your bookings')} <i>${B.length}</i></div><div class="cp-card">${B.slice(0, 20).map(b => { const s = BST[b.status || 'new'] || BST.new; return `<div class="cp-it"><span class="cp-ic">📅</span><div class="cp-m"><b>${esc(b.stage || '')}</b><small>${esc(dayLbl(b.date))} · ${HS && HS.isH(b.slot) ? esc(HS.label(b.slot, T('', '1') === '1')) : b.slot === 'pm' ? T('مسائي', 'PM') : T('صباحي', 'AM')}</small></div><span class="cp-ch ${s[1]}">${s[0]}</span></div>`; }).join('')}</div>` : '';
  if (c.bookHold) return `<div class="cp-card cp-bk cp-hold"><h3>⛔ ${T('الحجز غير متاح حاليًا', 'Booking is on hold')}</h3><p>${T('لا يمكن الحجز نظرًا لوجود ملفات ناقصة للمشروع، يجب توفيرها استكمالًا للحجز.', 'Missing project documents must be provided first.')}</p>${(c.missDocs || []).length ? `<ul>${c.missDocs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>${hist}`;
  return `<form class="cp-card cp-bk form" id="cpBk"><h3>📅 ${T('طلب حجز زيارة إشراف', 'Book a supervision visit')}</h3><p>${T('اختار المرحلة واليوم، والمهندس هيأكد معاك الميعاد.', 'Pick the stage and day; your engineer will confirm.')}</p>${HS.howBtn(EN())}
    <div class="fld"><label>${T('المرحلة المطلوب زيارتها', 'Stage')}</label><select id="bkS"><option>${T('جارٍ التحميل…', 'Loading…')}</option></select></div>
    <div class="fld"><label>${T('اليوم', 'Day')}</label><input type="date" id="bkD" min="${ymd()}" value="${ymd(1)}" required></div>
    <div class="fld"><label>🕘 ${T('الساعة المناسبة *', 'Time *')}</label><div id="bkTw"><p class="hint">${T('جارٍ التحميل…', 'Loading…')}</p></div></div>
    <div class="fld"><label>${T('رقم الجوال للتواصل', 'Contact mobile')}</label><input id="bkP" inputmode="tel" dir="ltr" maxlength="15" placeholder="05xxxxxxxx" value="${esc(ctx.cu.phone || String(c.phones || '').split(/[\/\s،,]+/)[0] || '')}"></div>
    <div class="fld"><label>📍 ${T('موقع المشروع على الخريطة * (إجباري)', 'Project location on the map * (required)')}</label><div id="bkL"></div></div>
    <div class="fld"><label>${T('ملاحظة (اختياري)', 'Note (optional)')}</label><textarea id="bkN" rows="2" maxlength="300" placeholder="${T('مثلاً: الصب يوم الخميس الصبح', 'e.g. pouring on Thursday morning')}"></textarea></div>
    <button class="btn btn-red" id="bkGo">${T('احجز الزيارة ✓', 'Book the visit ✓')}</button><p class="err" id="bkE"></p></form>${hist}`;
}
async function wireBook(el, c) {
  const f = $('#cpBk', el); if (!f) return; HS.howBind(f, EN()); c = c || {}; let G = { get: () => null }, HG = { get: () => '', none: () => false, why: () => '' };
  Promise.resolve(HS).then(M => { const w = $('#bkTw', f); if (!w) return; w.innerHTML = M.html('bkT', T('', '1') === '1'); HG = M.bind($('#bkT', f), $('#bkD', f), { rules: true, en: EN() }); }).catch(() => { });
  import('./locpick.js?v=20.95').then(LP => { const h = $('#bkL', f); if (h) G = LP.locField(h, { value: c.geo, note: T('حدد مكان المشروع عشان المهندس يوصلك على طول', 'Pin your project so the engineer finds it') }); }).catch(() => { });
  bkMod().then(M => { const sel = $('#bkS', f); if (sel) sel.innerHTML = M.stagesFor(c.supType).map(x => `<option>${esc(x)}</option>`).join(''); }).catch(() => { const sel = $('#bkS', f); if (sel) sel.innerHTML = `<option>${T('زيارة إشراف', 'Supervision visit')}</option>`; });
  f.onsubmit = async e => { e.preventDefault(); const { F, u, no } = ctx, er = $('#bkE', f), b = $('#bkGo', f); const d = $('#bkD', f).value, ph = F.toEn($('#bkP', f).value).replace(/\D/g, '');
    if (!d || d < ymd()) return er.textContent = T('اختار يوم من النهارده أو بعده', 'Pick today or later'); if (ph && ph.length < 9) return er.textContent = T('رقم الجوال ناقص', 'Mobile number is incomplete');
    const slot = HG.get(); if (!slot) return er.textContent = HG.why() || (HG.none() ? T('مواعيد اليوم ده خلصت — اختار يوم تاني', 'No times left that day — pick another day') : T('🕘 اختار الساعة المناسبة', '🕘 Pick a time'));
    if (!G.get()) { er.textContent = T('📍 لازم تحدد موقع المشروع على الخريطة', '📍 Please pin your project on the map'); const h = $('#bkL', f); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    b.disabled = true; er.textContent = '';
    try { const data = { clientNo: no, code: String((c.codes || [])[0] || no).slice(0, 20), name: String(c.name || ctx.cu.name || '').slice(0, 160), stage: $('#bkS', f).value.slice(0, 80), date: d, slot, notes: $('#bkN', f).value.trim().slice(0, 300), phone: ph.slice(0, 15), status: 'new', src: 'cust', uid: u.uid, at: F.serverTimestamp() };
      if (G.get()) data.geo = G.get();
      const r = await (HS ? HS.save(x => F.addDoc(F.collection(F.db, 'bookings'), x), data) : F.addDoc(F.collection(F.db, 'bookings'), data)); MY.books = [{ id: r.id, ...data, at: Date.now() }, ...(MY.books || [])];
      toast(T('اتبعت طلب الحجز ✓ المهندس هيأكد معاك', 'Booking sent ✓')); paintMy(); }
    catch (x) { b.disabled = false; er.textContent = F.authMsg ? F.authMsg(x) : String(x); } };
}
// v19.50: العميل اللي ليه أكتر من مشروع (اتربط بالهوية) بيختار المشروع من فوق
const fileLbl = (no, c) => { if (!c) return no; const v = String((c.codes || [])[0] || no) + (c.district ? ' · ' + c.district : ''); try { localStorage.setItem('sh.pj' + no, v); } catch (e) { } return (c.codes || [])[0] || no; };
const projSw = () => { const L = (ctx.cu && ctx.cu.clientNos) || []; if (L.length < 2 || !L.includes(ctx.no)) return '';
  return `<div class="cp-pj"><small>🏗 ${T('مشاريعك', 'Your projects')} (${L.length})</small>${L.map((n, i) => { let v = ''; try { v = localStorage.getItem('sh.pj' + n) || ''; } catch (e) { } return `<button type="button" data-pj="${n}" class="${n === ctx.no ? 'on' : ''}">${esc(v || T('مشروع', 'Project') + ' ' + (i + 1))}</button>`; }).join('')}</div>`; };
function paintMy() {
  const el = $('#myBody'); if (!el) return; const { client, reports, files } = MY; const DEC = { approved: T('معتمد', 'Approved'), conditional: T('معتمد بشروط', 'Conditional'), rejected: T('مرفوض', 'Rejected') };
  const D = myDepts(), TS = MY.tasks, tDone = TS.filter(t => ST_DONE.includes(t.status)), tPend = TS.filter(t => !ST_DONE.includes(t.status));
  const SX = D.includes('الإنشائي') || D.includes('المعماري'), SUPV = D.includes('الإشراف');
  const TABS = [...(SX ? [['tx', '🏛 ' + T('معاملاتي', 'My transactions')]] : []), ...(SUPV ? [['rp', '📋 ' + T('التقارير', 'Reports')], ['bk', '📅 ' + T('طلب حجز إشراف', 'Book a visit')], ['bm', '🗓 ' + T('حجوزاتي', 'My bookings')]] : []), ['me', '🗂 ' + T('ملفي', 'My file')]];
  if (!TABS.some(x => x[0] === CP_TAB)) CP_TAB = TABS[0][0];
  const nm = String((client && client.name) || ctx.cu.name || '').trim(), first = nm.split(/\s+/)[0] || '';
  const row = (ic, ttl, sub, chip, cls, extra = '') => `<div class="cp-it"><span class="cp-ic">${ic}</span><div class="cp-m"><b>${ttl}</b><small>${sub}</small>${extra}</div>${chip ? `<span class="cp-ch ${cls || ''}">${chip}</span>` : ''}</div>`;
  const tRow = (t, done) => row(TY_IC(t.stage), esc(t.stage || ''), `${t.reqNo ? T('رقم الطلب', 'Request') + ' <b dir="ltr">' + esc(t.reqNo) + '</b> · ' : ''}${fmt(t.upd || t.at)}`, done ? (ST_LBL[t.status] || ST_LBL.done) : (ST_PEND[t.status] || '⏳ ' + T('قيد المعالجة', 'In progress')), done ? 'ok' : 'warn');
  const empty = m => `<p class="cp-empty">${m}</p>`;
  const tx = () => `<div class="cp-lbl">⏳ ${T('قيد المعالجة', 'In progress')} <i>${tPend.length}</i></div><div class="cp-card">${tPend.map(t => tRow(t)).join('') || empty(T('مفيش معاملات قيد المعالجة دلوقتي', 'Nothing in progress'))}</div>
    <div class="cp-lbl">✅ ${T('تم الإنجاز', 'Completed')} <i>${tDone.length}</i></div><div class="cp-card">${tDone.map(t => tRow(t, 1)).join('') || empty(T('لسه مفيش معاملات خلصت', 'Nothing completed yet'))}</div>`;
  const RY = [...new Set(reports.map(r => repYear(r)).filter(Boolean))].sort((a, b) => b - a);
  if (RP_Y && !RY.includes(RP_Y)) RP_Y = 0;
  const RL = reports.filter(r => repIn(r));
  const rp = () => `<div class="cp-rf">${RP_FS.map(([k, l]) => `<button type="button" data-rf="${k}" class="${RP_F === k ? 'on' : ''}">${l}</button>`).join('')}${RY.length ? `<select id="cpRy" aria-label="${T('السنة', 'Year')}"><option value="0">${T('كل السنين', 'All years')}</option>${RY.map(y => `<option value="${y}" ${RP_Y === y ? 'selected' : ''}>${y}</option>`).join('')}</select>` : ''}</div>
    <div class="cp-lbl">📋 ${T('التقارير', 'Reports')} <i>${RL.length}</i></div><div class="cp-card">${RL.map(r => row('📋', `<a href="report/?id=${encodeURIComponent(r.id)}" target="_blank" rel="noopener">${T('تقرير', 'Report')} <span dir="ltr">${esc(r.irNo || '')}</span> — ${esc(r.type || T('زيارة إشراف', 'Site visit'))}</a>`, `<em class="cp-rel">${relDay(r)}</em> ${esc(r.date || fmt(r.at))}${r.byName ? ' · ' + esc(r.byName) : ''}`, '', '', (r.decision && DEC[r.decision] ? `<span class="cp-dec ${r.decision}">${{ approved: '✅', conditional: '⚠️', rejected: '❌' }[r.decision]} ${T('حالة التقرير:', 'Status:')} <b>${DEC[r.decision]}</b></span>` + (r.decision === 'conditional' || r.decision === 'rejected' ? `<span class="cp-act">⚠️ ${T('مطلوب تعديل الملاحظات', 'Remarks need fixing')}</span>` : '') : '')
      + `<a class="cp-open" href="report/?id=${encodeURIComponent(r.id)}" target="_blank" rel="noopener">📄 ${T('افتح التقرير', 'Open report')} <i>‹</i></a>` + thread('report', r.id, (r.irNo || '') + ' ' + (r.type || '')))).join('') || empty(reports.length ? T('مفيش تقارير في الفترة دي', 'No reports in this period') : T('لسه مفيش تقارير إشراف.', 'No supervision reports yet.'))}</div>`;
  const groups = {}; files.forEach(f => { (groups[f.cat] = groups[f.cat] || []).push(f); });
  const fl = () => Object.keys(groups).length ? Object.keys(groups).map(k => { const c = CATS[k] || ['📁', k, k]; return `<div class="cp-lbl">${c[0]} ${esc(EN() ? c[2] : c[1])} <i>${groups[k].length}</i></div><div class="cp-card">${groups[k].map(f => row(/drive\.google|docs\.google/.test(f.url) ? '🟢' : c[0], `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.title)}</a>`, `${fmt(f.at)}${f.byName ? ' · ' + esc(f.byName) : ''}`, `<a href="${esc(f.url)}" target="_blank" rel="noopener">${T('فتح', 'Open')}</a>`, 'open', (f.note ? `<p class="cp-note">${nl(f.note)}</p>` : '') + thread('file', f.id, f.title))).join('')}</div>`; }).join('') : `<div class="cp-card">${empty(T('المخططات والملفات هتظهر هنا أول ما المهندس يضيفها.', 'Drawings and files will appear here once added by your engineer.'))}</div>`;
  const me = () => { const c = client || {}, L = (c.licenses || []).filter(l => l && l.no), dd = (ic, l, v, ltr) => v ? `<div class="cp-kv"><span>${ic} ${l}</span><b ${ltr ? 'dir="ltr"' : ''}>${esc(v)}</b></div>` : '';
    return `<div class="cp-lbl">🗂 ${T('بيانات ملفك', 'Your file')}</div><div class="cp-card cp-kvs">${dd('👤', T('المالك', 'Owner'), c.name || ctx.cu.name)}${dd('📁', T('رقم الملف', 'File no.'), (c.codes || []).join(' · ') || String(ctx.no), 1)}${L.map(l => dd('📄', T('رقم الرخصة', 'Permit no.'), l.no + (l.date ? ' · ' + l.date : ''), 1)).join('')}${dd('🪪', T('رقم الهوية', 'ID no.'), c.idNo, 1)}${dd('📞', T('الجوال', 'Mobile'), c.phones, 1)}${dd('📍', T('الحي', 'District'), c.district)}${dd('🏙', T('المدينة', 'City'), c.city)}${dd('🏠', T('نوع المشروع', 'Project type'), c.ptype || c.type)}${dd('🧭', T('رقم القطعة', 'Plot'), c.plot, 1)}${dd('🗺', T('رقم المخطط', 'Plan'), c.plan, 1)}</div>
    <p class="cp-yr">${T('لو في بيانات محتاجة تتعدّل كلّمنا من الشات تحت', 'Need a correction? Tell us in the chat below')}</p>
    <div class="cp-lbl" style="margin-top:10px">📐 ${T('المخططات والملفات', 'Drawings & files')} <i>${files.length}</i></div>${fl()}`; };
  const bk = () => bookPane(client);
  const K = [...(SX ? [['tx', tPend.length, '⏳ ' + T('قيد المعالجة', 'In progress')], ['txd', tDone.length, '✅ ' + T('تم الإنجاز', 'Completed')]] : []), ...(SUPV ? [['rp', reports.length, '📋 ' + T('تقارير', 'Reports')], ['bk', '📅', T('احجز إشراف', 'Book a visit')], ['bm', (MY.books || []).length, '🗓 ' + T('حجوزاتي', 'My bookings')]] : []), ['me', '🗂', T('ملفي', 'My file')]];
  const HOLD = !!(SUPV && client && client.bookHold); // v19.78: الحجز موقوف → تنبيه بيتوهّج فوق
  el.innerHTML = `<div class="cp-hero"><h1>${T('أهلاً', 'Hi')} ${esc(first || '')} 👋</h1><p>${T('كل اللي يخص مشروعك في مكان واحد', 'Everything about your project in one place')}</p><div class="cp-chips"><span>📁 ${T('ملف رقم', 'File')} ${esc(fileLbl(ctx.no, client))}</span>${client && client.district ? `<span>📍 ${esc(client.district)}</span>` : ''}${client && client.type ? `<span>🏠 ${esc(client.type)}</span>` : ''}</div></div>
  ${HOLD ? `<button type="button" class="cp-holdb" data-kp="bk"><span class="i">⛔</span><span><b>${T('الحجز موقوف — ملفات ناقصة', 'Booking on hold — missing documents')}</b><small>${T('لازم تكمّل الورق الناقص علشان نقدر نحجزلك الإشراف', 'Please provide the missing documents to book')}${(client.missDocs || []).length ? ': ' + esc(client.missDocs.join('، ')) : ''}</small></span><em>${T('اعرف المطلوب', 'See what’s needed')} ‹</em></button>` : ''}
  ${projSw()}<div class="cp-kpi">${K.map(([k, n, l]) => `<button type="button" data-kp="${k}" class="${(k === 'txd' ? 'tx' : k) === CP_TAB ? 'on' : ''}${k === 'bk' && HOLD ? ' hold' : ''}"><b>${n}</b><span>${l}</span></button>`).join('')}</div>
  ${TABS.length > 1 ? `<nav class="cp-tabs">${TABS.map(([k, l]) => `<button type="button" data-tb="${k}" class="${k === CP_TAB ? 'on' : ''}${k === 'bk' && HOLD ? ' hold' : ''}">${l}</button>`).join('')}</nav>` : ''}
  <div class="cp-pane">${CP_TAB === 'tx' ? tx() : CP_TAB === 'rp' ? rp() : CP_TAB === 'bk' ? bk() : CP_TAB === 'bm' ? myBooksPane() : me()}</div>
  <button type="button" class="cp-chat" id="cpChat"><i>💬</i><span><b>${T('اسأل عن معاملاتك', 'Ask about your transactions')}</b><small>${T('شات جوه الموقع، والرد بيوصلك هنا', 'In-site chat — replies arrive here')}</small></span><em>‹</em></button>
  <p class="cp-yr">ⓘ ${T('المخططات والملفات متاحة هنا لمدة سنة، والشركة محتفظة بنسخة كاملة في أرشيفها.', 'Files are shown here for one year; the company keeps a full copy in its archive.')}</p>`;
  $$('[data-tb]', el).forEach(b => b.onclick = () => { CP_TAB = b.dataset.tb; paintMy(); });
  $$('[data-kp]', el).forEach(b => b.onclick = () => { const k = b.dataset.kp; CP_TAB = k === 'txd' ? 'tx' : k; paintMy(); if (k === 'txd') setTimeout(() => { const L = $$('.cp-lbl', el)[1]; if (L) L.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); });
  $('#cpChat', el).onclick = () => cpAsk();
  $$('[data-rf]', el).forEach(b => b.onclick = () => { RP_F = b.dataset.rf; paintMy(); });
  const ry = $('#cpRy', el); if (ry) ry.onchange = () => { RP_Y = +ry.value; paintMy(); };
  if (CP_TAB === 'bk') wireBook(el, client);
  $$('[data-pj]', el).forEach(b => b.onclick = async () => { const n = +b.dataset.pj; if (n === ctx.no) return; const { F, u } = ctx; b.disabled = true;
    try { await F.updateDoc(F.doc(F.db, 'customers', u.uid), { clientNo: n, upd: F.serverTimestamp() }); ctx.no = n; ctx.cu.clientNo = n; CP_TAB = ''; $('#myBody').innerHTML = `<p class="empty">${T('جارٍ التحميل…', 'Loading…')}</p>`; loadMy(); }
    catch (x) { b.disabled = false; toast(F.authMsg ? F.authMsg(x) : String(x)); } });
  $$('details.cm', el).forEach(d => {
    d.addEventListener('toggle', () => { if (!d.open) return; const L = MY.comments.filter(c => c.ref === d.dataset.ref && c.from === 's' && !c.seenC); L.forEach(c => { c.seenC = true; ctx.F.updateDoc(ctx.F.doc(ctx.F.db, 'ccomments', c.id), { seenC: true }).catch(() => { }); }); const n = $('.new', d); if (n) n.remove(); });
    $('form', d).onsubmit = async e => {
      e.preventDefault(); const ta = $('textarea', d), v = ta.value.trim(); if (!v) return; const { F, u, cu, no } = ctx; ta.disabled = true;
      try {
        const doc = { clientNo: no, uid: u.uid, ref: d.dataset.ref, refTitle: d.dataset.title.slice(0, 120), from: 'c', text: v.slice(0, 1500), byName: (cu.name || u.displayName || '').slice(0, 60), at: F.serverTimestamp(), seen: false };
        const r = await F.addDoc(F.collection(F.db, 'ccomments'), doc); MY.comments.push({ id: r.id, ...doc, at: Date.now() }); ta.value = ''; toast(T('اتبعت ✓ المهندس هيرد عليك هنا', 'Sent ✓')); paintMy();
        const nd = $(`details.cm[data-ref="${CSS.escape(d.dataset.ref)}"]`); if (nd) nd.open = true;
      } catch (x) { toast(errMsg(F, x)); }
      ta.disabled = false;
    };
  });
}

/* v19.44: «💬 اسأل عن معاملاتك» — مساعد صغير: حالة المعاملات · التقارير · «معاملتي متأخرة» ⇒ شات مع الموظف المسؤول */
const LATE_RE = /متاخر|متأخر|اتاخر|اتأخر|تاخير|تأخير|تأخرت|تاخرت|فين معاملتي|ليه لسه|لسه ما|late|delay/i;
function cpAsk() {
  const old = $('#cpSheet'); if (old) old.remove(); const TS = MY.tasks, pend = TS.filter(t => !ST_DONE.includes(t.status)), done = TS.length - pend.length;
  const sh = document.createElement('div'); sh.className = 'cp-sheet'; sh.id = 'cpSheet';
  sh.innerHTML = `<div class="cp-sbox" role="dialog" aria-label="${T('مساعد الشمراني', 'Assistant')}"><div class="cp-sh"><span>🤖</span><b>${T('مساعد الشمراني', 'Al-Shamrani assistant')}</b><small>${T('ملف', 'File')} ${esc((MY.client && (MY.client.codes || [])[0]) || ctx.no)}</small><button type="button" class="cp-sx" aria-label="✕">✕</button></div>
    <div class="cp-msgs" id="cpMsgs"></div><form class="cp-in" id="cpIn"><input placeholder="${T('اكتب سؤالك…', 'Type your question…')}" maxlength="500" autocomplete="off"><button class="btn btn-red sm">${T('إرسال', 'Send')}</button></form></div>`;
  document.body.appendChild(sh); const M = $('#cpMsgs', sh);
  const say = (html, me) => { const d = document.createElement('div'); d.className = 'cp-bm ' + (me ? 'me' : 'bt'); d.innerHTML = html; M.appendChild(d); M.scrollTop = 1e6; return d; };
  const chips = L => `<div class="cp-q">${L.map(([k, l]) => `<button type="button" data-q="${esc(k)}">${l}</button>`).join('')}</div>`;
  const menu = () => say(`${T('تحب تسأل عن إيه؟', 'What would you like to ask?')}${chips([['st', '📋 ' + T('حالة معاملاتي', 'My transactions status')], ['late', '⏰ ' + T('معاملتي متأخرة', 'My transaction is late')], ['rep', '📄 ' + T('التقارير', 'Reports')], ['team', '👷 ' + T('كلّم فريق المتابعة', 'Talk to the team')]])}`);
  const close = () => sh.remove();
  const go = R => { close(); const cu = ctx.cu || {}; if (cu.name) st('sh.custName', String(cu.name).slice(0, 60)); if (cu.phone) st('sh.custPhone', String(cu.phone).slice(0, 15)); if (window.SH_clientChat) window.SH_clientChat({ cno: ctx.no, ...R }); else toast(T('الشات مش متاح دلوقتي', 'Chat unavailable')); };
  const late = () => { const L = pend.length ? pend : TS; if (!L.length) { say(T('مفيش معاملات مسجلة على ملفك لسه — هوصلك بفريق المتابعة.', 'No transactions on your file yet — connecting you to the team.')); return setTimeout(() => go({ late: true, text: '⏰ ' + T('عندي معاملة متأخرة', 'I have a late transaction') }), 700); }
    say(`${T('أي معاملة؟', 'Which transaction?')}<div class="cp-q">${L.slice(0, 12).map(t => `<button type="button" data-t="${esc(t.id)}">${TY_IC(t.stage)} ${esc(t.stage || '')}${t.reqNo ? ' · <span dir="ltr">' + esc(t.reqNo) + '</span>' : ''}</button>`).join('')}</div>`); };
  sh.onclick = e => { if (e.target === sh || e.target.closest('.cp-sx')) return close();
    const t = e.target.closest('[data-t]'); if (t) { const x = TS.find(y => y.id === t.dataset.t); if (!x) return; say(esc(t.textContent), 1); const who = x.to && x.toName ? x.toName : '';
      say(who ? `👷 ${T('هحوّلك لـ', 'Connecting you to')} م. ${esc(who)} ${T('المسؤول عن المعاملة دي…', 'who handles this transaction…')}` : `👷 ${T('هحوّلك لفريق المتابعة…', 'Connecting you to the team…')}`);
      setTimeout(() => go({ late: true, eng: x.to || '', engName: who, task: { id: x.id, stage: x.stage || '', reqNo: x.reqNo || '' }, text: `⏰ ${T('معاملتي متأخرة', 'My transaction is late')}: ${x.stage || ''}${x.reqNo ? ' — ' + T('طلب', 'request') + ' ' + x.reqNo : ''}` }), 900); return; }
    const q = e.target.closest('[data-q]'); if (!q) return; const k = q.dataset.q; say(esc(q.textContent), 1);
    if (k === 'st') { say(pend.length ? `${T('عندك', 'You have')} <b>${pend.length}</b> ${T('قيد المعالجة', 'in progress')}${done ? ` · <b>${done}</b> ${T('تم إنجازها', 'completed')}` : ''}:<ul class="cp-ul">${pend.slice(0, 10).map(t => `<li>${TY_IC(t.stage)} <b>${esc(t.stage || '')}</b> — ${ST_PEND[t.status] || '⏳ ' + T('قيد المعالجة', 'In progress')}</li>`).join('')}</ul>` : (done ? `✅ ${T('كل معاملاتك خلصت', 'All your transactions are completed')} (${done})` : T('لسه مفيش معاملات مسجلة على ملفك.', 'No transactions on your file yet.'))); setTimeout(menu, 500); }
    else if (k === 'late') late();
    else if (k === 'rep') { close(); CP_TAB = MY.client && myDepts().includes('الإشراف') ? 'rp' : 'me'; paintMy(); }
    else if (k === 'team') go({ text: '' }); };
  $('#cpIn', sh).onsubmit = e => { e.preventDefault(); const i = $('input', e.target), v = i.value.trim(); if (!v) return; i.value = ''; say(esc(v), 1);
    if (LATE_RE.test(v)) return late();
    say(`👷 ${T('هبعت سؤالك لفريق المتابعة، والرد هيوصلك في الشات…', 'Sending your question to the team; the reply will arrive in chat…')}`); setTimeout(() => go({ text: v }), 800); };
  say(`${T('أهلاً', 'Hi')} ${esc(String((MY.client && MY.client.name) || ctx.cu.name || '').trim().split(/\s+/)[0] || '')} 👋`); menu(); setTimeout(() => { const i = $('#cpIn input', sh); if (i && matchMedia('(hover:hover)').matches) i.focus(); }, 100);
}
/* بياناتي: صورة + بيانات اختيارية */
function profile(F, u, cu) {
  const box = $('#myProf'); if (!box) return; if (box.innerHTML) { box.innerHTML = ''; return; } cu = cu || {};
  let photo = cu.photo || '';
  box.innerHTML = `<form class="form-card glass my-prof" id="pf"><h3>${T('بياناتي', 'My details')}</h3>
    <div class="pf-ph"><span class="my-av big" id="pfAv">${photo ? `<img src="${photo}" alt="">` : '👤'}</span><label class="btn btn-ghost sm">${T('صورة شخصية', 'Profile photo')}<input type="file" accept="image/*" hidden id="pfF"></label>${photo ? `<button type="button" class="link-btn" id="pfX">${T('إزالة', 'Remove')}</button>` : ''}</div>
    <div class="row2"><div class="fld"><label>${T('الاسم', 'Name')}</label><input id="pfN" maxlength="60" value="${esc(cu.name || '')}" required></div><div class="fld"><label>${T('الجوال', 'Mobile')}</label><input id="pfP" dir="ltr" inputmode="tel" maxlength="15" value="${esc(cu.phone || '')}"></div></div>
    <div class="row2"><div class="fld"><label>${T('المدينة / الحي', 'City / district')} <small>(${T('اختياري', 'optional')})</small></label><input id="pfC" maxlength="80" value="${esc(cu.city || '')}"></div><div class="fld"><label>${T('رقم الهوية أو السجل التجاري', 'ID or CR number')} <small>(${T('اختياري', 'optional')})</small></label><input id="pfI" dir="ltr" maxlength="20" value="${esc(cu.idNo || '')}"></div></div>
    <button class="btn btn-red">${T('حفظ', 'Save')}</button><p class="err" id="pfE"></p></form>`;
  $('#pfF').onchange = async e => { const f = e.target.files[0]; if (!f) return; photo = await new Promise(res => { const im = new Image(), ur = URL.createObjectURL(f); im.onload = () => { const k = 256 / Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const w = im.width * k, h = im.height * k; g.drawImage(im, (256 - w) / 2, (256 - h) / 2, w, h); URL.revokeObjectURL(ur); res(c.toDataURL('image/jpeg', .82)); }; im.src = ur; }); $('#pfAv').innerHTML = `<img src="${photo}" alt="">`; };
  const x = $('#pfX'); if (x) x.onclick = () => { photo = ''; $('#pfAv').innerHTML = '👤'; };
  $('#pf').onsubmit = async e => { e.preventDefault(); const d = { name: $('#pfN').value.trim().slice(0, 60), phone: F.toEn($('#pfP').value).replace(/\D/g, '').slice(0, 15), city: $('#pfC').value.trim().slice(0, 80), idNo: F.toEn($('#pfI').value).replace(/[^\dA-Za-z]/g, '').slice(0, 20), photo, upd: F.serverTimestamp() };
    if (d.name.length < 2) { $('#pfE').textContent = T('اكتب اسمك', 'Enter your name'); return; }
    try { await F.updateDoc(F.doc(F.db, 'customers', u.uid), d); st('sh.custName', d.name); if (d.phone) st('sh.custPhone', d.phone); toast(T('اتحفظت ✓', 'Saved ✓')); Object.assign(cu, d); box.innerHTML = ''; wireMy(); } catch (x) { $('#pfE').textContent = errMsg(F, x); } };
}
