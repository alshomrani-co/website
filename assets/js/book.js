// v16.9: صفحة حجز زيارة الإشراف للعميل — بتفتح من الرابط الخاص بيه بس (book.html?t=...)
import * as F from './fb.js';
import { STAGES, SLOTS } from './sup-book.js';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const dayL = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
const t = (new URLSearchParams(location.search).get('t') || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
const box = $('#box');
const siteUrl = () => { try { localStorage.setItem('sh.bookAd', '1'); } catch (e) { } return './?from=book#/'; };
const bad = msg => { box.innerHTML = `<h1>الرابط ده مش شغال</h1><p class="sub">${msg}</p><a class="btn2 b-ink" href="${siteUrl()}">🌐 انتقال إلى موقع الشركة</a>`; };

(async () => {
  if (!t) return bad('افتح الرابط اللي وصلك من المكتب زي ما هو، أو كلّم المكتب يبعتلك رابط جديد.');
  let L; try { const s = await F.getDoc(F.doc(F.db, 'bookLinks', t)); if (!s.exists() || !s.data().active) return bad('الرابط ده اتقفل أو اتغيّر — كلّم المكتب يبعتلك رابط جديد.'); L = s.data(); }
  catch (e) { return bad('تعذّر فتح الحجز دلوقتي — جرّب تاني بعد شوية.'); }
  let slot = 'am';
  box.innerHTML = `<h1>📅 حجز زيارة إشراف</h1><p class="sub">اختار المرحلة واليوم المناسب، والمهندس هيأكد معاك الميعاد.</p>
    <div class="pj"><span class="no">${esc(L.code || '')}</span><div><b>${esc(L.name || '')}</b><span>${esc(L.desc || '')}</span></div></div>
    <form id="f"><label for="st">المرحلة المطلوب زيارتها</label><select id="st">${STAGES.map(s => `<option>${esc(s)}</option>`).join('')}</select>
    <label for="dt">اليوم</label><input type="date" id="dt" min="${today()}" value="${today()}" required>
    <label>الوقت المناسب</label><div class="seg" id="sl">${Object.entries(SLOTS).map(([k, l], i) => `<button type="button" data-v="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>
    <label for="ph">رقم الجوال للتواصل</label><input id="ph" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" maxlength="15">
    <label for="nt">ملاحظة (اختياري)</label><textarea id="nt" maxlength="300" placeholder="مثلاً: الصب يوم الخميس الصبح"></textarea>
    <button class="go" id="go">احجز الزيارة</button><p class="err" id="er"></p></form>`;
  $('#sl').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; slot = b.dataset.v; $('#sl').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#f').onsubmit = async e => {
    e.preventDefault(); const d = $('#dt').value, ph = F.toEn($('#ph').value).replace(/\D/g, '');
    if (!d || d < today()) return $('#er').textContent = 'اختار يوم من النهارده أو بعده';
    if (ph && ph.length < 9) return $('#er').textContent = 'رقم الجوال ناقص';
    $('#go').disabled = true; $('#er').textContent = '';
    try {
      const data = { token: t, clientNo: L.clientNo, code: L.code || '', name: L.name || '', stage: $('#st').value, date: d, slot, notes: $('#nt').value.trim().slice(0, 300), phone: ph, status: 'new', src: 'link', at: F.serverTimestamp() };
      await F.addDoc(F.collection(F.db, 'bookings'), data);
      box.innerHTML = `<div class="ok"><div class="ic">✓</div><h1>اتحجز طلبك</h1><p class="sub">المهندس هيتواصل معاك ويأكد الميعاد.</p>
        <div class="sum">🏗 ${esc(data.stage)}<br>📅 ${esc(dayL(d))}<br>🕘 ${esc(SLOTS[slot])}</div>
        <a class="btn2 b-ink" href="${siteUrl()}">🌐 انتقال إلى موقع الشركة</a><a class="btn2 b-ghost" href="${location.href}">احجز زيارة تانية</a></div>`;
    } catch (x) { $('#go').disabled = false; $('#er').textContent = 'تعذّر الحجز: ' + F.authMsg(x); }
  };
})();
