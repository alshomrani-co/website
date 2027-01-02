// v16.9: صفحة حجز زيارة الإشراف للعميل — بتفتح من الرابط الخاص بيه بس (book.html?t=...)
import * as F from './fb.js?v=20.95';
import * as DP from './datepick.js?v=20.95';
import * as LP from './locpick.js?v=20.95';
import * as HS from './bk-slots.js?v=20.95';
import { stagesFor, SLOTS, setStages, STG_DOC } from './sup-book.js?v=20.95';
// v19.17: بنود الإشراف المتعدّلة من المكتب (لو مش موجودة ⇒ القايمة الأصلية)
const loadStg = async () => { try { const s = await F.getDoc(F.doc(F.db, 'bookLinks', STG_DOC)); if (s.exists()) setStages(s.data()); } catch (e) { } };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const dayL = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
const t = (new URLSearchParams(location.search).get('t') || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
const box = $('#box'); HS.howBind(box);
const siteUrl = () => { try { localStorage.setItem('sh.bookAd', '1'); } catch (e) { } return './?from=book#/'; };
// v19.11: شاشة صغيرة فيها الموقع بيتحرك + «اضغط للانتقال للموقع»
const OFFICE_WA = '966570086833';
const siteCard = () => `<a class="site-card" href="${siteUrl()}" aria-label="زيارة موقع الشركة"><div class="sc-frame"><div class="sc-bar"><i></i><i></i><i></i><span>موقع شركة الشمراني</span></div><div class="sc-scr"><video muted loop playsinline preload="none" poster="assets/video/hero-poster-m.jpg" data-src="assets/video/hero-mobile.mp4"></video><img class="sc-logo" src="assets/img/mark.png" alt=""><span class="sc-tap">🌐 اضغط للانتقال للموقع</span></div></div><b class="sc-go">زيارة موقع الشركة ←</b></a>`;
const wakeVideo = () => { const v = box.querySelector('.site-card video'); if (!v || v.src) return; const go = () => { v.src = v.dataset.src; v.play().catch(() => { }); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }); io.observe(v); } else go(); };
const paint = html => { box.innerHTML = html; wakeVideo(); };
const bad = msg => paint(`<h1>الرابط ده مش شغال</h1><p class="sub">${msg}</p><a class="btn2 b-ok" target="_blank" rel="noopener" href="https://wa.me/${OFFICE_WA}?text=${encodeURIComponent('السلام عليكم، محتاج رابط حجز زيارة إشراف جديد')}">💬 كلّم المكتب واتساب</a>${siteCard()}`);

const n = (new URLSearchParams(location.search).get('n') || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
const TYPES = ['فيلا سكنية', 'دوبلكس', 'فلل متلاصقة', 'عمارة سكنية', 'مجمع تجاري سكني', 'مبنى تجاري', 'استراحة', 'أخرى'];
// v17: رابط عميل جديد — بيسجّل بياناته ويحجز (مرة واحدة)
async function newClient() {
  await loadStg(); let L; try { const s = await F.getDoc(F.doc(F.db, 'newLinks', n)); if (s.exists() && !s.data().active && s.data().bookT) { location.replace('book.html?t=' + encodeURIComponent(s.data().bookT)); return; } // v19.11: العميل اتسجّل ⇒ الرابط بيفضل شغال ويفتح حجز مشروعه
    if (!s.exists() || !s.data().active) return bad('الرابط ده اتسجّل بيه قبل كده — ابعت للمكتب واتساب يبعتلك رابط الحجز الخاص بمشروعك.'); L = s.data(); }
  catch (e) { return bad('تعذّر فتح الرابط دلوقتي — جرّب تاني بعد شوية.'); }
  paint(`<h1>📝 تسجيل عميل وحجز زيارة إشراف</h1><p class="sub">املا بياناتك واختار ميعاد الزيارة، والمهندس هيأكد معاك.</p>${HS.howBtn()}
    ${L.engPhone ? `<div class="pj"><span class="no">👷</span><div><b>للتواصل مع المهندس ${esc(L.engName || '')}</b><span dir="ltr">${esc(L.engPhone)}</span></div></div>` : ''}
    <form id="f"><label for="nm">الاسم / اسم المشروع *</label><input id="nm" maxlength="120" required autocomplete="name">
    <label for="ph">رقم الواتساب *</label><input id="ph" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" maxlength="15" required value="${esc(L.to || '')}">
    <label for="ty">نوع المشروع</label><select id="ty">${TYPES.map(x => `<option>${x}</option>`).join('')}</select>
    <label for="ds">الحي</label><input id="ds" maxlength="60">
    <label for="ln">رقم الرخصة (اختياري)</label><input id="ln" inputmode="numeric" dir="ltr" maxlength="20">
    <label for="ld">تاريخ الرخصة (اختياري)</label><input id="ld" data-dp="h" dir="ltr" maxlength="10" placeholder="1446/05/12">
    <hr style="border:0;border-top:1px dashed var(--line);margin:18px 0 4px">
    <label for="st">المرحلة المطلوب زيارتها</label><select id="st">${stagesFor(L.sup).map(s => `<option>${esc(s)}</option>`).join('')}</select>
    <label for="dt">اليوم</label><input type="date" id="dt" min="${today()}" value="${today()}" required>
    <label>🕘 الساعة المناسبة *</label>${HS.html('sl')}
    <label>📍 موقع المشروع على الخريطة * <small style="font-weight:600;color:var(--mut)">(إجباري)</small></label><div id="lc"></div>
    <label for="nt">ملاحظة (اختياري)</label><textarea id="nt" maxlength="300"></textarea>
    <button class="go" id="go">تسجيل وحجز</button><p class="err" id="er"></p></form>${siteCard()}`);
  const G = LP.locField($('#lc'));
  DP.enhance(box); // v19.17: تقويم هجري/ميلادي لتاريخ الرخصة
  const HG = HS.bind($('#sl'), $('#dt'), { rules: true });
  $('#f').onsubmit = async e => {
    e.preventDefault(); const nm = $('#nm').value.trim(), ph = F.toEn($('#ph').value).replace(/\D/g, ''), d = $('#dt').value;
    if (nm.length < 2) return $('#er').textContent = 'اكتب الاسم'; if (ph.length < 9) return $('#er').textContent = 'اكتب رقم الواتساب صح';
    if (!d || d < today()) return $('#er').textContent = 'اختار يوم من النهارده أو بعده';
    const slot = HG.get(); if (!slot) { $('#er').textContent = HG.why() || (HG.none() ? 'مواعيد اليوم ده خلصت — اختار يوم تاني' : '🕘 اختار الساعة المناسبة'); return; }
    if (!G.get()) { $('#er').textContent = '📍 لازم تحدد موقع المشروع على الخريطة — دوس «اختار من الخريطة» أو «الصق لينك»'; $('#lc').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    $('#go').disabled = true; $('#er').textContent = '';
    try {
      const data = { token: n, src: 'new', status: 'new', name: nm.slice(0, 120), phone: ph.slice(0, 15), ctype: $('#ty').value, district: $('#ds').value.trim().slice(0, 60), licNo: F.toEn($('#ln').value).replace(/\s/g, '').slice(0, 20), licDate: F.toEn($('#ld').value).trim().slice(0, 10), stage: $('#st').value, date: d, slot, notes: $('#nt').value.trim().slice(0, 300), engName: String(L.engName || '').slice(0, 60), engPhone: String(L.engPhone || '').slice(0, 15), at: F.serverTimestamp() };
      if (G.get()) data.geo = G.get();
      await HS.save(x => F.setDoc(F.doc(F.db, 'bookings', n), x), data);
      paint(`<div class="ok"><div class="ic">✓</div><h1>اتسجّلت واتحجز طلبك</h1><p class="sub">المهندس${L.engName ? ' ' + esc(L.engName) : ''} هيتواصل معاك ويأكد الميعاد.</p>
        <div class="sum">👤 ${esc(nm)}<br>🏗 ${esc(data.stage)}<br>📅 ${esc(dayL(d))}<br>🕘 ${esc(SLOTS[slot])}</div>
        ${L.engPhone ? `<a class="btn2 b-ghost" href="https://wa.me/966${esc(F.toEn(L.engPhone).replace(/\D/g, '').replace(/^966/, '').replace(/^0/, ''))}">💬 واتساب المهندس</a>` : ''}</div>${siteCard()}`);
    } catch (x) { $('#go').disabled = false; $('#er').textContent = /permission|insufficient/i.test(String(x && (x.code || x.message))) ? 'الرابط ده اتستخدم قبل كده — كلّم المكتب يبعتلك رابط جديد.' : 'تعذّر التسجيل: ' + F.authMsg(x); }
  };
}

(async () => {
  if (n) return newClient();
  if (!t || t === STG_DOC) return bad('افتح الرابط اللي وصلك من المكتب زي ما هو، أو كلّم المكتب يبعتلك رابط جديد.');
  const stg = loadStg();
  let L; try { const s = await F.getDoc(F.doc(F.db, 'bookLinks', t)); if (!s.exists() || !s.data().active) return bad('الرابط ده اتقفل أو اتغيّر — كلّم المكتب يبعتلك رابط جديد.'); L = s.data(); }
  catch (e) { return bad('تعذّر فتح الحجز دلوقتي — جرّب تاني بعد شوية.'); }
  // v19.14: الحجز موقوف يدوي من المكتب (ملفات ناقصة)
  if (L.hold === true) return paint(`<h1>⛔ الحجز غير متاح حاليًا</h1>
    <div class="pj"><span class="no">${esc(L.code || '')}</span><div><b>${esc(L.name || '')}</b><span>${esc(L.desc || '')}</span></div></div>
    <p class="hold-msg">لا يمكن الحجز نظرًا لوجود ملفات ناقصة للمشروع، يجب توفيرها استكمالًا للحجز.</p>
    ${Array.isArray(L.miss) && L.miss.length ? `<div class="hold-miss"><b>📄 المستندات المطلوبة:</b><ul>${L.miss.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <a class="btn2 b-ok" target="_blank" rel="noopener" href="https://wa.me/${OFFICE_WA}?text=${encodeURIComponent(`السلام عليكم، بخصوص الملفات الناقصة لمشروع ${L.code || ''} — ${L.name || ''}`)}">📞 تواصل مع المكتب</a>${siteCard()}`);
  await stg;
  paint(`<h1>📅 حجز زيارة إشراف</h1><p class="sub">اختار المرحلة واليوم المناسب، والمهندس هيأكد معاك الميعاد.</p>${HS.howBtn()}
    <div class="pj"><span class="no">${esc(L.code || '')}</span><div><b>${esc(L.name || '')}</b><span>${esc(L.desc || '')}</span></div></div>
    <form id="f"><label for="st">المرحلة المطلوب زيارتها</label><select id="st">${stagesFor(L.sup).map(s => `<option>${esc(s)}</option>`).join('')}</select>
    <label for="dt">اليوم</label><input type="date" id="dt" min="${today()}" value="${today()}" required>
    <label>🕘 الساعة المناسبة *</label>${HS.html('sl')}
    <label for="ph">رقم الجوال للتواصل</label><input id="ph" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" maxlength="15">
    <label>📍 موقع المشروع على الخريطة * <small style="font-weight:600;color:var(--mut)">(إجباري)</small></label><div id="lc"></div>
    <label for="nt">ملاحظة (اختياري)</label><textarea id="nt" maxlength="300" placeholder="مثلاً: الصب يوم الخميس الصبح"></textarea>
    <button class="go" id="go">احجز الزيارة</button><p class="err" id="er"></p></form>${siteCard()}`);
  const G = LP.locField($('#lc'), { value: L.geo });
  const HG = HS.bind($('#sl'), $('#dt'), { rules: true });
  $('#f').onsubmit = async e => {
    e.preventDefault(); const d = $('#dt').value, ph = F.toEn($('#ph').value).replace(/\D/g, '');
    if (!d || d < today()) return $('#er').textContent = 'اختار يوم من النهارده أو بعده';
    if (ph && ph.length < 9) return $('#er').textContent = 'رقم الجوال ناقص';
    const slot = HG.get(); if (!slot) { $('#er').textContent = HG.why() || (HG.none() ? 'مواعيد اليوم ده خلصت — اختار يوم تاني' : '🕘 اختار الساعة المناسبة'); return; }
    if (!G.get()) { $('#er').textContent = '📍 لازم تحدد موقع المشروع على الخريطة — دوس «اختار من الخريطة» أو «الصق لينك»'; $('#lc').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    $('#go').disabled = true; $('#er').textContent = '';
    try {
      const data = { token: t, clientNo: L.clientNo, code: L.code || '', name: L.name || '', stage: $('#st').value, date: d, slot, notes: $('#nt').value.trim().slice(0, 300), phone: ph, status: 'new', src: 'link', at: F.serverTimestamp() }; if (G.get()) data.geo = G.get();
      await HS.save(x => F.addDoc(F.collection(F.db, 'bookings'), x), data);
      paint(`<div class="ok"><div class="ic">✓</div><h1>اتحجز طلبك</h1><p class="sub">المهندس هيتواصل معاك ويأكد الميعاد.</p>
        <div class="sum">🏗 ${esc(data.stage)}<br>📅 ${esc(dayL(d))}<br>🕘 ${esc(SLOTS[slot])}</div>
        <a class="btn2 b-ghost" href="${location.href}">احجز زيارة تانية</a></div>${siteCard()}`);
    } catch (x) { $('#go').disabled = false; $('#er').textContent = 'تعذّر الحجز: ' + F.authMsg(x); }
  };
})();

// v20.95: زرار «🏠 رجوع للبوابة» — بيظهر للموظف (أو المالك) الداخل بحسابه بس، والعميل مابيشوفوش
(() => {
  let hint = ''; try { hint = localStorage.getItem('sh.staff') || ''; } catch (e) { }
  const show = () => { if (document.getElementById('bkPortal')) return; const w = document.querySelector('.w'), card = document.querySelector('.card'); if (!w || !card) return;
    if (!document.getElementById('bkPortalCss')) { const s = document.createElement('style'); s.id = 'bkPortalCss'; s.textContent = '.bk-portal{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#16171A;color:#fff;border-radius:14px;padding:10px 12px;margin:0 0 14px}.bk-portal a{display:flex;align-items:center;gap:6px;background:#E1262B;color:#fff;text-decoration:none;font-weight:800;padding:9px 14px;border-radius:999px;font-size:14px;white-space:nowrap}.bk-portal span{font-size:12.5px;color:#cfd0d4;font-weight:700}'; document.head.appendChild(s); }
    card.insertAdjacentHTML('beforebegin', '<div class="bk-portal" id="bkPortal"><span>👷 إنت داخل كموظف</span><a href="portal.html">🏠 رجوع للبوابة</a></div>'); };
  try { F.onAuthStateChanged(F.auth, async u => { if (!u) return;
    if (F.isOwnerUid(u.uid)) return show();
    if (hint !== '1') return; // حساب عميل ⇒ مفيش قراءة زيادة
    try { const s = await F.getDoc(F.doc(F.db, 'employees', u.uid)); if (s.exists()) show(); } catch (e) { } }); } catch (e) { }
})();
