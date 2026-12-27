// v20.0: إعادة تعيين كلمة السر لحسابات العملاء (اسم المستخدم)
// المكتب: يحط كلمة سر جديدة للعميل · العميل: يغيّرها بنفسه بعد ما يثبت إنه صاحب الحساب برقم الرخصة أو الهوية
// الطلب بيتكتب في pwReset/{id} وسكربت جوجل (worker/archive-push.gs) بيغيّر كلمة السر فعلياً خلال دقيقة ويمسحها من الطلب
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const CDOM = '@clients.shamrani.app';
export const userOf = c => (c && c.user) || (c && c.email && c.email.endsWith(CDOM) ? c.email.slice(0, -CDOM.length) : '');
export const genPw = () => String(Math.floor(100000 + Math.random() * 900000));
const MSG = {
  ok: ['✓ اتغيّرت كلمة السر', 'Password changed ✓'],
  bad: ['الرقم ده مش مطابق لرقم الرخصة ولا رقم الهوية المسجّلين في ملف مشروعك', 'This number matches neither the permit nor the ID in your project file'],
  nouser: ['اسم المستخدم ده مش موجود — اتأكد من الكتابة (نفس الاسم اللي سجّلت بيه)', 'This username does not exist — check the spelling'],
  staff: ['ده حساب موظف — كلمة السر بتتغيّر من لوحة التحكم مش من هنا', 'This is a staff account — reset it from the control panel'],
  nolink: ['حسابك لسه مش مربوط بملف مشروع، فمش هنقدر نتأكد منك — كلّم المكتب وهيغيّرهالك', 'Your account is not linked to a project file yet — contact the office'],
  locked: ['محاولات كتير — جرّب بعد ساعة أو كلّم المكتب', 'Too many attempts — try again in an hour or contact the office'],
  old: ['الطلب اتأخر — جرّب تاني', 'The request expired — try again'],
  err: ['حصلت مشكلة — جرّب تاني أو كلّم المكتب', 'Something went wrong — try again or contact the office'],
  wait: ['الطلب اتسجّل، بس لسه ماتنفّذش — جرّب تدخل بعد دقيقتين، أو كلّم المكتب', 'Request saved but not applied yet — try signing in in 2 minutes']
};
export const msgOf = (st, en) => (MSG[st] || MSG.err)[en ? 1 : 0];
// بيستنى السكربت يخلّص الطلب (بيلف كل دقيقة)
const HOOK0 = 'https://script.google.com/macros/s/AKfycby9hftNBfPcO2-YOZ2f_54wdyUbdLxbsh0OQ7c65LGx-A-AwYYuCSaksPYD7rAiKCsZ/exec'; // رابط تشغيل بس، مش سر
let HOOK = null;
async function kick(F, db) {
  try { if (HOOK == null) { const s = await F.getDoc(F.doc(db, 'pub', 'hook')); HOOK = (s.exists() && s.data().pw) || HOOK0; }
    if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(HOOK)) fetch(HOOK + '?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).catch(() => { }); } catch (e) { HOOK = HOOK0; fetch(HOOK0 + '?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).catch(() => { }); }
}
export async function waitDone(F, db, id, onTick, maxMs = 150000) {
  const t0 = Date.now(); kick(F, db); let i = 0;
  while (Date.now() - t0 < maxMs) {
    await new Promise(r => setTimeout(r, i++ < 20 ? 700 : 2500)); if (i === 8) kick(F, db);
    try { const s = await F.getDoc(F.doc(db, 'pwReset', id)); const d = s.exists() ? s.data() : null; if (d && d.st && d.st !== 'new') return d; } catch (e) { }
    onTick && onTick(Math.round((Date.now() - t0) / 1000));
  }
  return { st: 'wait' };
}
async function keyOf(kind, v) { if (!v) return '';
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`shmr-ck|${kind}|${v}`));
  return kind + Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('').slice(0, 40); }
const normId = s => { const d = toEn(s).replace(/\D/g, ''); return d.length >= 8 && d.length <= 12 ? d : ''; };
const normLic = s => { const d = toEn(s).replace(/\D/g, '').replace(/^0+/, ''); return d.length >= 3 ? d : ''; };

/* ---------- العميل: «نسيت كلمة السر» ---------- */
export function selfForm(host, { F, db, T, toast, user0 = '', onDone }) {
  const en = T('', '1') === '1';
  host.innerHTML = `<h3 class="rg-t">🔑 ${T('تغيير كلمة السر', 'Reset your password')}</h3>
  <p class="rg-s">${T('علشان نتأكد إنك صاحب الحساب: اكتب رقم الرخصة أو رقم الهوية الوطنية المسجّل في ملف مشروعك', 'To confirm it is your account, enter the permit number or national ID registered on your project')}</p>
  <form class="form" id="prF"><div class="fld"><label>${T('اسم المستخدم', 'Username')}</label><input id="prU" dir="ltr" autocapitalize="off" spellcheck="false" autocomplete="username" required value="${esc(user0)}"></div>
  <div class="fld"><label>${T('رقم الرخصة أو الهوية الوطنية', 'Permit no. or national ID')}</label><input id="prK" dir="ltr" inputmode="numeric" maxlength="20" required></div>
  <div class="fld"><label>${T('كلمة السر الجديدة', 'New password')}</label><input id="prP" type="password" dir="ltr" autocomplete="new-password" minlength="6" required></div>
  <div class="fld"><label>${T('اكتبها تاني', 'Repeat it')}</label><input id="prP2" type="password" dir="ltr" autocomplete="new-password" minlength="6" required></div>
  <button class="btn btn-red" id="prGo">${T('غيّر كلمة السر ✓', 'Change password ✓')}</button><button type="button" class="link-btn" id="prBk">${T('رجوع لتسجيل الدخول', 'Back to sign in')}</button><p class="err" id="prE"></p></form>`;
  const q = s => host.querySelector(s), er = q('#prE');
  q('#prBk').onclick = () => onDone && onDone(null);
  q('#prF').onsubmit = async e => { e.preventDefault(); er.style.color = ''; er.textContent = '';
    const user = String(q('#prU').value || '').trim().toLowerCase(), raw = q('#prK').value, pw = q('#prP').value, b = q('#prGo');
    if (user.includes('@')) return er.textContent = T('الحساب بالإيميل: ارجع واضغط «نسيت كلمة السر» وهيوصلك لينك على إيميلك', 'Email accounts: go back and use «Forgot password» to get a reset link');
    if (!/^[a-z0-9._]{3,30}$/.test(user)) return er.textContent = T('اكتب اسم المستخدم صح', 'Enter your username');
    const ki = await keyOf('i', normId(raw)), kl = await keyOf('l', normLic(raw));
    if (!ki && !kl) return er.textContent = T('اكتب رقم الرخصة أو الهوية', 'Enter the permit or ID number');
    if (pw.length < 6) return er.textContent = T('كلمة السر لازم ٦ حروف أو أرقام على الأقل', 'Password must be at least 6 characters');
    if (pw !== q('#prP2').value) return er.textContent = T('كلمتين السر مش زي بعض', 'Passwords do not match');
    b.disabled = true; b.textContent = T('جارٍ التأكد…', 'Checking…');
    try {
      const r = await F.addDoc(F.collection(db, 'pwReset'), { by: 'self', user, ki, kl, pw, at: Date.now(), st: 'new' });
      const d = await waitDone(F, db, r.id, s => { b.textContent = T(`جارٍ التأكد… ${s} ث`, `Checking… ${s}s`); });
      if (d.st === 'ok') { er.style.color = '#1f9d55'; er.textContent = msgOf('ok', en); toast && toast(msgOf('ok', en)); setTimeout(() => onDone && onDone({ user, pw }), 900); return; }
      er.textContent = msgOf(d.st, en) + (d.st === 'bad' && d.msg !== '' && d.msg != null ? T(` — باقي ${d.msg} محاولات`, ` — ${d.msg} attempts left`) : '');
      const fu = { nouser: '#prU', staff: '#prU', bad: '#prK', nolink: '#prK', locked: '#prK' }[d.st]; if (fu) { const x = q(fu); x.classList.add('pr-bad'); x.focus(); x.addEventListener('input', () => x.classList.remove('pr-bad'), { once: true }); }
    } catch (x) { er.textContent = F.authMsg ? F.authMsg(x) : String(x); }
    b.disabled = false; b.textContent = T('غيّر كلمة السر ✓', 'Change password ✓'); };
}

/* ---------- المكتب: بيانات حساب العميل + كلمة سر جديدة ---------- */
export function adminSheet(c, { F, db, toast, me, byName }) {
  const u = userOf(c), fmt = x => { const d = x && x.toDate ? x.toDate() : (x ? new Date(x) : null); return d && !isNaN(d) ? d.toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; };
  const ov = document.createElement('div'); ov.className = 'pr-ov'; ov.innerHTML = `<div class="pr-sh" role="dialog"><button type="button" class="pr-x" aria-label="إغلاق">✕</button>
    <h3>🔑 حساب العميل</h3>
    <dl class="pr-kv"><dt>الاسم</dt><dd>${esc(c.name || '—')}</dd><dt>اسم المستخدم</dt><dd dir="ltr">${u ? '👤 ' + esc(u) : '—'}</dd>
      ${c.email && !c.email.endsWith(CDOM) ? `<dt>الإيميل</dt><dd dir="ltr">${esc(c.email)}</dd>` : ''}<dt>الجوال</dt><dd dir="ltr">${esc(c.phone || '—')}</dd>
      <dt>الملف</dt><dd>${c.clientNo != null ? 'ملف ' + esc(c.clientNo) + (c.clientName ? ' · ' + esc(c.clientName) : '') : 'مش مربوط'}</dd><dt>اتسجّل</dt><dd>${fmt(c.at)}</dd>
      ${c.pwAt ? `<dt>آخر تغيير لكلمة السر</dt><dd>${fmt(c.pwAt)} · ${esc(c.pwBy || '')}</dd>` : ''}</dl>
    <p class="pr-nt">كلمة السر القديمة مش بتتشاف (بتتحفظ مشفّرة) — اعمل له كلمة سر جديدة وابعتهاله.</p>
    ${c.via === 'google' ? '<p class="pr-nt">الحساب ده بيدخل بجوجل — مش محتاج كلمة سر.</p>' : `<form class="pr-f"><label>كلمة السر الجديدة</label><div class="pr-row"><input id="prN" dir="ltr" value="${genPw()}" minlength="6" maxlength="40" required><button type="button" class="btn" id="prR" title="توليد">🎲</button></div>
    <button class="btn btn-red" id="prS">🔑 غيّر كلمة السر</button><p class="pr-m" id="prM"></p></form>`}</div>`;
  document.body.appendChild(ov); const q = s => ov.querySelector(s), close = () => ov.remove();
  q('.pr-x').onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
  const f = q('.pr-f'); if (!f) return ov;
  q('#prR').onclick = () => { q('#prN').value = genPw(); };
  f.onsubmit = async e => { e.preventDefault(); const pw = q('#prN').value.trim(), b = q('#prS'), m = q('#prM'); m.className = 'pr-m';
    if (pw.length < 6) { m.textContent = 'كلمة السر ٦ حروف/أرقام على الأقل'; return; }
    if (!confirm(`تغيير كلمة سر «${c.name || u}»؟\nكلمة السر القديمة هتبطل.`)) return;
    b.disabled = true; m.textContent = 'جارٍ التغيير… (سكربت جوجل بيطبّقه خلال دقيقة)';
    try {
      const r = await F.addDoc(F.collection(db, 'pwReset'), { by: 'admin', uid: c.id, pw, byUid: me && me.uid || '', byName: byName || '', at: Date.now(), st: 'new' });
      const d = await waitDone(F, db, r.id, s => { m.textContent = `جارٍ التغيير… ${s} ث`; });
      if (d.st === 'ok') {
        const ph = String(toEn(c.phone || '')).replace(/\D/g, '').replace(/^0/, '966'), txt = `أهلاً ${c.name || ''}\nبيانات دخولك على بوابة شركة سعد الشمراني للاستشارات الهندسية:\nاسم المستخدم: ${u}\nكلمة السر الجديدة: ${pw}\nhttps://alshomrani-co.github.io/website/#/account`;
        m.className = 'pr-m ok'; m.innerHTML = `✓ اتغيّرت — اسم المستخدم <b dir="ltr">${esc(u)}</b> · كلمة السر <b dir="ltr">${esc(pw)}</b><br><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(txt)}">📲 ابعتهاله واتساب</a> <button type="button" class="btn" id="prC">📋 نسخ</button>`;
        q('#prC').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast && toast('اتنسخ ✓')); };
        c.pwAt = Date.now(); c.pwBy = byName || 'المكتب'; toast && toast('اتغيّرت كلمة السر ✓'); b.disabled = false; return;
      }
      m.className = 'pr-m bad'; m.textContent = d.st === 'wait' ? 'الطلب اتسجّل بس سكربت جوجل لسه ماطبّقهوش — اتأكد إن السكربت متحدّث وشغّال (لوحة التحكم ← مركز الأرشفة)' : msgOf(d.st) + (d.msg ? ' — ' + d.msg : '');
    } catch (x) { m.className = 'pr-m bad'; m.textContent = F.authMsg ? F.authMsg(x) : String(x); }
    b.disabled = false; };
  return ov;
}

/* ---------- المكتب: بحث في حسابات العملاء ---------- */
export async function accountsCard(host, ctx) {
  const { F, db, toast } = ctx; let L = null, ALL = false; // v20.67: «👥 عرض الكل»
  host.insertAdjacentHTML('beforeend', `<div class="card cx pr-card" id="prCard"><h3>🔑 حسابات العملاء <span class="chip" id="prCn">…</span></h3>
    <div class="pr-qr"><input id="prQ" class="pr-q" placeholder="ابحث بالاسم أو اسم المستخدم أو الجوال أو رقم الملف"><button type="button" class="btn" id="prAll">👥 عرض الكل</button></div><div id="prL"><p class="empty" style="padding:10px">اكتب للبحث أو دوس «👥 عرض الكل»</p></div></div>`);
  const q = s => host.querySelector(s), staff = new Set(F.OWNER_UIDS || []);
  const load = async () => { if (L) return L; try { (await F.getDocs(F.collection(db, 'employees'))).docs.forEach(d => staff.add(d.id)); } catch (e) { }
    const s = await F.getDocs(F.collection(db, 'customers')); L = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !staff.has(x.id) && !/@shamrani-basma\.app$/i.test(x.email || '')); q('#prCn').textContent = L.length; return L; };
  const nz = s => toEn(String(s || '')).toLowerCase().replace(/[\s\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const row = c => `<div class="li pr-li" data-pr="${esc(c.id)}" role="button" tabindex="0"><div class="main"><b>${esc(c.name || 'بدون اسم')}${userOf(c) ? ` <small dir="ltr" style="color:var(--mut)">· 👤 ${esc(userOf(c))}</small>` : ''}</b><span dir="ltr" style="text-align:right">${esc(c.phone || '')}${c.clientNo != null ? ` · ملف ${esc(c.clientNo)}` : ' · مش مربوط'}${c.via === 'google' ? ' · Google' : ''}</span></div><span class="btn">🔑 الحساب</span></div>`;
  const paint = () => { const t = nz(q('#prQ').value); q('#prAll').classList.toggle('on', ALL); q('#prAll').textContent = ALL ? '✕ إخفاء الكل' : '👥 عرض الكل'; if (!t && !ALL) { q('#prL').innerHTML = '<p class="empty" style="padding:10px">اكتب للبحث أو دوس «👥 عرض الكل»</p>'; return; }
    const R = L.filter(c => !t || [c.name, userOf(c), c.phone, c.email, c.clientNo, c.clientName].some(v => nz(v).includes(t))).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar')).slice(0, t ? 60 : 500);
    q('#prL').innerHTML = R.length ? R.map(row).join('') : '<p class="empty" style="padding:10px">مفيش نتايج</p>';
    q('#prL').querySelectorAll('.pr-li').forEach(b => { const op = () => adminSheet(L.find(x => x.id === b.dataset.pr), ctx); b.onclick = op; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); op(); } }; }); }; // v20.77: الدوس في أي مكان في كارت العميل بيفتح الحساب
  try { await load(); } catch (e) { q('#prL').innerHTML = `<p class="empty" style="padding:10px">${esc(F.authMsg ? F.authMsg(e) : e)}</p>`; q('#prCn').textContent = '—'; return; }
  q('#prQ').oninput = paint; q('#prAll').onclick = () => { ALL = !ALL; paint(); };
}
