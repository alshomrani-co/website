// حساب العميل (جوجل أو إيميل) + «تابع مشروعك»: التقارير والمخططات والتعليقات — بيشوف آخر سنة بس
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
let FB = null; const fb = () => FB || (FB = import('./fb.js?v=19.34'));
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
  docs: ['📄', 'الرخص والمستندات', 'Permits & documents']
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
async function linkForm(host, uid, { skip = false, req = null } = {}) {
  const code = custCode(uid);
  const done = r => `<div class="rg-ok">✓ ${T('اتبعت طلب الربط — المهندس هيراجعه ويربطك بمشروعك، وهيوصلك إشعار.', 'Link request sent — your engineer will review it and link your project.')}${r ? `<small dir="ltr">${esc(r.no)} · ${esc(r.lic)}</small>` : ''}</div>`;
  host.innerHTML = `<h3 class="rg-t">🏗 ${T('اربط حسابك بمشروعك', 'Link your account to your project')}</h3><p class="rg-s">${T('الأرقام دي موجودة في عقدك أو في رسايل المكتب', 'These numbers are in your contract or office messages')}</p>
    ${req ? done(req) : ''}<form class="form" id="lrF"><div class="fld"><label>${T('رقم المشروع', 'Project no.')}</label><input id="lrNo" dir="ltr" inputmode="numeric" maxlength="20" placeholder="2026/171" required value="${esc(req ? req.no : '')}"></div>
    <div class="fld"><label>${T('رقم الرخصة', 'Permit no.')}</label><input id="lrLic" dir="ltr" inputmode="numeric" maxlength="20" placeholder="2088" required value="${esc(req ? req.lic : '')}"></div>
    <button class="btn btn-red" id="lrGo">${req ? T('تحديث الطلب', 'Update request') : T('إرسال طلب الربط ✓', 'Send link request ✓')}</button>${skip ? `<button type="button" class="link-btn" id="lrSk">${T('مش معايا الأرقام دلوقتي — تخطي', "I don't have them now — skip")}</button>` : ''}<p class="err" id="lrE"></p></form>
    <div class="rg-code">${T('أو ابعت الكود ده للمهندس:', 'Or send this code to your engineer:')} <b dir="ltr">${code}</b></div>`;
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
async function forgot() {
  const F = await fb(); const mail = $('#aMail').value.trim(); const er = $('#aErr');
  if (mail && !mail.includes('@')) { er.textContent = T('الحسابات باسم مستخدم: كلّم المكتب واتساب وهيغيّرلك كلمة السر.', 'Username accounts: contact the office to reset your password.'); return; }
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
export function pageMy() {
  return head(T('تابع مشروعك', 'Follow your project'), T('كل اللي يخص مشروعك في مكان واحد.', 'Everything about your project in one place.')) +
  `<section class="sec tight" style="padding-top:10px"><div class="wrap" id="my"><p class="empty">${T('جارٍ التحميل…', 'Loading…')}</p></div></section>`;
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
    const top = `<div class="my-top glass"><span class="my-av">${cu && cu.photo ? `<img src="${cu.photo}" alt="">` : esc(((cu && cu.name) || u.email || '؟').trim().slice(0, 1))}</span><div style="flex:1;min-width:0"><b>${esc((cu && cu.name) || u.displayName || u.email)}</b><small dir="ltr">${esc(u.email && !u.email.endsWith(CDOM) ? u.email : (cu && cu.user ? '👤 ' + cu.user : ''))}</small></div><button class="btn btn-ghost sm" onclick="window.SH_review&&SH_review()">⭐ ${T('قيّم تجربتك', 'Rate us')}</button><button class="btn btn-ghost sm" id="myEdit">✎ ${T('بياناتي', 'My details')}</button><button class="btn btn-ghost sm" id="myOut">${T('خروج', 'Sign out')}</button></div><div id="myProf"></div>`;
    if (!cu || cu.clientNo == null) {
      const code = custCode(u.uid); st('sh.custLinked', '0'); st('sh.custCode', code);
      box.innerHTML = top + `<div class="my-wait glass"><div class="ic">⏳</div><h3>${T('حسابك لسه مش مربوط بمشروع', 'Your account is not linked yet')}</h3><p>${T('المهندس المسؤول هيربط حسابك بملف مشروعك. لو عايز تسرّع، ابعتلنا رقم مشروعك أو اسم المالك مع الكود ده:', 'Our engineer will link your account to your project. To speed it up, send us your project number or owner name with this code:')}</p><div class="code" dir="ltr">${code}</div><p class="code-note">${T('إذا كان لديك مشاريع لدينا احتفظ بالكود وارسله الي المهندس او تواصل مع الدعم الفني من خلال الشات لربطك بالمشروع', 'If you have projects with us, keep this code and send it to your engineer, or contact support via chat.')}</p><a class="btn btn-red" target="_blank" rel="noopener" href="https://wa.me/966570086833?text=${encodeURIComponent(T('السلام عليكم، سجلت حساب في الموقع وعايز أربطه بمشروعي. الكود: ', 'Hello, I created an account and want to link it to my project. Code: ') + code)}">${T('ابعت الكود واتساب', 'Send code on WhatsApp')}</a></div><div class="my-wait glass" id="myLk"></div>`;
      linkForm($('#myLk'), u.uid, { req: cu.linkReq || null }); // v19.17: العميل يطلب الربط بنفسه
      $('#myOut').onclick = () => out(F); $('#myEdit').onclick = () => profile(F, u, cu); return;
    }
    ctx = { F, u, cu, no: cu.clientNo }; st('sh.custLinked', '1');
    box.innerHTML = top + `<div class="year-note">ⓘ ${T('البيانات متاحة هنا لمدة سنة واحدة فقط على الموقع والتطبيق، وتحتفظ الشركة بنسخة كاملة دائمة في أرشيفها.', 'Data is available here for one year only on the website and app; the company keeps a complete permanent copy in its archive.')}</div><div id="myBody"><p class="empty">${T('جارٍ التحميل…', 'Loading…')}</p></div>`;
    $('#myOut').onclick = () => out(F); $('#myEdit').onclick = () => profile(F, u, cu);
    loadMy();
  });
}
async function afterLoginQuiet(F, u) { await F.setDoc(F.doc(F.db, 'customers', u.uid), { email: u.email || '', name: u.displayName || '', phone: '', clientNo: null, at: F.serverTimestamp(), upd: F.serverTimestamp(), via: 'auto' }); }
async function out(F) { await F.signOut(F.auth); st('sh.cust', null); st('sh.custLinked', null); st('sh.custCode', null); location.hash = '#/account'; }
let MY = { client: null, reports: [], files: [], comments: [], tasks: [] }, MY_ST = 'p';
// v19: العميل بيشوف الأقسام اللي ربطته بس (الحسابات القديمة = الإشراف)
const myDepts = () => (ctx && ctx.cu && Array.isArray(ctx.cu.depts)) ? ctx.cu.depts : ['الإشراف'];
const ST_DONE = ['up', 'rep', 'occ', 'iss', 'done'], ST_LBL = { up: '⬆️ تم الرفع', iss: '✅ تم الإصدار', rep: '📄 تم تحرير التقرير الفني', occ: '🏠 تم إصدار شهادة الإشغال', done: '✅ تم الإنجاز' };
async function loadMy() {
  const { F, no } = ctx; const since = Date.now() - YEAR;
  const q = (c) => F.getDocs(F.query(F.collection(F.db, c), F.where('clientNo', '==', no))).then(s => s.docs.map(d => ({ id: d.id, ...d.data() }))).catch(e => { console.warn(c, e); return []; });
  const ms = x => (x && x.toMillis ? x.toMillis() : (+x || 0));
  let client = null; try { const s = await F.getDoc(F.doc(F.db, 'clients', String(no))); client = s.exists() ? s.data() : null; } catch (e) { }
  const D = myDepts(); const [reports, files, comments, tasks] = await Promise.all([D.includes('الإشراف') ? q('reports') : [], q('cfiles'), q('ccomments'), D.includes('الإنشائي') ? q('tasks') : D.includes('المعماري') ? F.getDocs(F.query(F.collection(F.db, 'tasks'), F.where('clientNo', '==', no), F.where('toDept', '==', 'المعماري'))).then(s => s.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []) : []]);
  MY = { client, tasks: tasks.filter(t => !t.archived && (D.includes('المعماري') || t.toDept !== 'المعماري')).sort((a, b) => (ms(b.upd) || ms(b.at)) - (ms(a.upd) || ms(a.at))), reports: reports.filter(r => ms(r.at) >= since || !r.at).sort((a, b) => ms(b.at) - ms(a.at)), files: files.filter(f => !f.hidden && ms(f.at) >= since).sort((a, b) => ms(b.at) - ms(a.at)), comments: comments.sort((a, b) => ms(a.at) - ms(b.at)) };
  paintMy();
}
const fmt = x => { const d = x && x.toDate ? x.toDate() : (x ? new Date(x) : null); return d ? d.toLocaleDateString(EN() ? 'en-GB' : 'ar-SA', { year: 'numeric', month: 'short', day: 'numeric' }) : ''; };
function thread(kind, id, title) {
  const L = MY.comments.filter(c => c.ref === kind + ':' + id);
  return `<details class="cm" data-ref="${kind}:${esc(id)}" data-title="${esc(title)}"><summary>💬 ${T('تعليقات', 'Comments')} ${L.length ? `<b>${L.length}</b>` : ''}${L.some(c => c.from === 's' && !c.seenC) ? `<i class="new">${T('رد جديد', 'new reply')}</i>` : ''}</summary>
    <div class="cm-list">${L.map(c => `<div class="cm-m ${c.from === 's' ? 'staff' : ''}"><b>${esc(c.from === 's' ? (c.byName || T('المهندس', 'Engineer')) : T('أنت', 'You'))}</b>${nl(c.text)}<small>${fmt(c.at)}</small></div>`).join('') || `<p class="empty" style="padding:8px">${T('اكتب ملاحظتك أو سؤالك والمهندس هيرد عليك هنا.', 'Write your note or question; the engineer will reply here.')}</p>`}</div>
    <form class="cm-f"><textarea rows="2" maxlength="1500" placeholder="${T('اكتب تعليقك…', 'Write a comment…')}"></textarea><button class="btn btn-red sm">${T('إرسال', 'Send')}</button></form></details>`;
}
function paintMy() {
  const el = $('#myBody'); if (!el) return; const { client, reports, files } = MY; const DEC = { approved: T('معتمد', 'Approved'), conditional: T('معتمد بشروط', 'Conditional'), rejected: T('مرفوض', 'Rejected') };
  const groups = {}; files.forEach(f => { (groups[f.cat] = groups[f.cat] || []).push(f); });
  const card = (k, inner, n) => { const c = CATS[k] || ['📁', k, k]; return `<section class="my-sec glass" id="cat-${k}"><h3><span class="ic">${c[0]}</span>${EN() ? c[2] : c[1]} <span class="chip">${n}</span></h3>${inner}</section>`; };
  const D = myDepts(), TS = MY.tasks, tDone = TS.filter(t => ST_DONE.includes(t.status)), tPend = TS.filter(t => !ST_DONE.includes(t.status));
  const SX = D.includes('الإنشائي') || D.includes('المعماري'), sxT = D.includes('الإنشائي') ? (D.includes('المعماري') ? T('قسم الإتمام والمعماري', 'Completion & Architecture') : T('قسم الإتمام', 'Completion')) : T('القسم المعماري', 'Architecture');
  const structSec = SX ? `<section class="my-sec glass" id="cat-structx"><h3><span class="ic">🏛</span>${T('معاملاتي', 'My transactions')} — ${sxT}</h3>
    <div class="mx-2"><button type="button" class="mx-b ${MY_ST === 'p' ? 'on' : ''}" data-mx="p"><i>⏳</i>${T('قيد المعالجة', 'In progress')} <b>${tPend.length}</b></button><button type="button" class="mx-b ok ${MY_ST === 'd' ? 'on' : ''}" data-mx="d"><i>✅</i>${T('تم الإنجاز', 'Completed')} <b>${tDone.length}</b></button></div>
    ${(MY_ST === 'p' ? tPend : tDone).map(t => `<div class="my-it mx-it"><div class="row"><b class="ttl">${esc(t.stage || '')}</b><span class="chip ${MY_ST === 'd' ? 'ok' : 'warn'}">${MY_ST === 'd' ? (ST_LBL[t.status] || ST_LBL.done) : '⏳ ' + T('قيد المعالجة', 'In progress')}</span></div><small>${t.reqNo ? T('رقم الطلب', 'Request') + ' <b dir="ltr">' + esc(t.reqNo) + '</b> · ' : ''}${fmt(t.upd || t.at)}</small></div>`).join('') || `<p class="empty">${MY_ST === 'p' ? T('مفيش معاملات قيد المعالجة دلوقتي', 'Nothing in progress') : T('لسه مفيش معاملات خلصت', 'Nothing completed yet')}</p>`}</section>` : '';
  const tabs = [...(SX ? [['structx', TS.length]] : []), ...(D.includes('الإشراف') ? [['supervision', reports.length]] : []), ...Object.keys(CATS).filter(k => k !== 'supervision' && groups[k]).map(k => [k, groups[k].length]), ...Object.keys(groups).filter(k => !CATS[k]).map(k => [k, groups[k].length])];
  el.innerHTML = `<div class="my-hero"><div><small>${T('رقم ملفك', 'File no.')}</small><b>${esc(ctx.no)}</b></div><div><small>${T('المشروع', 'Project')}</small><b>${esc((client && client.name) || ctx.cu.name || '')}</b></div>${client && client.district ? `<div><small>${T('الحي', 'District')}</small><b>${esc(client.district)}</b></div>` : ''}${client && client.service ? `<div><small>${T('الخدمة', 'Service')}</small><b>${esc(client.service)}</b></div>` : ''}</div>
  <nav class="my-tabs">${tabs.map(([k, n]) => k === 'structx' ? `<a href="#cat-structx" data-jump="cat-structx">🏛 ${T('الإتمام', 'Completion')} <b>${n}</b></a>` : `<a href="#cat-${k}" data-jump="cat-${k}">${(CATS[k] || ['📁'])[0]} ${esc(EN() ? (CATS[k] || [0, 0, k])[2] : (CATS[k] || [0, k])[1])} <b>${n}</b></a>`).join('')}</nav>
  ${structSec}${!D.includes('الإشراف') ? '' : card('supervision', reports.length ? reports.map(r => `<div class="my-it"><div class="row"><a class="ttl" href="report/?id=${encodeURIComponent(r.id)}" target="_blank" rel="noopener">${T('تقرير', 'Report')} <b dir="ltr">${esc(r.irNo || '')}</b> — ${esc(r.type || T('زيارة إشراف', 'Site visit'))}</a>${r.decision && DEC[r.decision] ? `<span class="chip ${r.decision === 'approved' ? 'ok' : r.decision === 'rejected' ? 'red' : 'warn'}">${DEC[r.decision]}</span>` : ''}</div><small>${esc(r.date || fmt(r.at))} · ${esc(r.byName || '')}</small>${thread('report', r.id, (r.irNo || '') + ' ' + (r.type || ''))}</div>`).join('') : `<p class="empty">${T('لسه مفيش تقارير إشراف.', 'No supervision reports yet.')}</p>`, reports.length)}
  ${tabs.filter(([k]) => k !== 'supervision' && k !== 'structx').map(([k]) => card(k, groups[k].map(f => `<div class="my-it"><div class="row"><a class="ttl" href="${esc(f.url)}" target="_blank" rel="noopener">${/drive\.google|docs\.google/.test(f.url) ? '🟢 ' : ''}${esc(f.title)}</a><a class="btn btn-ghost sm" href="${esc(f.url)}" target="_blank" rel="noopener">${T('فتح', 'Open')}</a></div>${f.note ? `<p>${nl(f.note)}</p>` : ''}<small>${fmt(f.at)}${f.byName ? ' · ' + esc(f.byName) : ''}</small>${thread('file', f.id, f.title)}</div>`).join(''), groups[k].length)).join('')}
  ${!files.length ? `<p class="empty glass" style="border-radius:18px;padding:22px">${T('المخططات والملفات هتظهر هنا أول ما المهندس يضيفها.', 'Drawings and files will appear here once added by your engineer.')}</p>` : ''}`;
  $$('[data-jump]', el).forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $$('[data-mx]', el).forEach(b => b.onclick = () => { MY_ST = b.dataset.mx; paintMy(); });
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
