// v20.89: مواعيد حجز الإشراف بالساعة — من 9 الصبح لـ 4 العصر (9–10 · 10–11 · 11–12 · 12–1 · 1–2 · 2–4) ومفيش بعد كده
// الحجوزات القديمة (صباحي / مسائي) بتفضل تتعرض زي ما هي
// v20.93: كل ساعتين (9–11 · 11–1 · 1–3 · 3–4) — مفاتيح b9…b15 · مفاتيح الساعة القديمة h9…h14 بتتعرض بس للحجوزات اللي اتعملت قبل كده
export const HSLOTS = { b9: ['9 – 11 ص', '9 – 11 AM'], b11: ['11 ص – 1 م', '11 AM – 1 PM'], b13: ['1 – 3 م', '1 – 3 PM'], b15: ['3 – 4 م', '3 – 4 PM'],
  h9: ['9 – 10 ص', '9 – 10 AM'], h10: ['10 – 11 ص', '10 – 11 AM'], h11: ['11 ص – 12 م', '11 AM – 12 PM'], h12: ['12 – 1 م', '12 – 1 PM'], h13: ['1 – 2 م', '1 – 2 PM'], h14: ['2 – 4 م', '2 – 4 PM'] };
const GRID = ['b9', 'b11', 'b13', 'b15'];
const END = { b9: 11, b11: 13, b13: 15, b15: 16, h9: 10, h10: 11, h11: 12, h12: 13, h13: 14, h14: 16 };
export const isH = k => Object.prototype.hasOwnProperty.call(HSLOTS, k);
export const half = k => isH(k) ? (+k.slice(1) < 12 ? 'am' : 'pm') : k;
export const label = (k, en) => isH(k) ? HSLOTS[k][en ? 1 : 0] : '';
const nowKsa = () => { const d = new Date(Date.now() + 3 * 36e5); return { day: d.toISOString().slice(0, 10), h: d.getUTCHours() + d.getUTCMinutes() / 60 }; };
// الساعة اللي خلصت النهارده مش بتتحجز
export const passed = (k, date) => { const n = nowKsa(); return date === n.day && n.h >= END[k]; };
const CSS = `.hs-g{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.hs-g button{font:inherit;font-weight:800;font-size:14px;padding:12px 4px;border-radius:12px;border:1.5px solid #E7E2DA;background:#fff;color:#16171A;cursor:pointer;line-height:1.3;direction:rtl}
.hs-g button i{display:block;font-style:normal;font-size:11px;font-weight:700;color:#8a8c94;margin-top:2px}.hs-g button.on{background:#16171A;color:#fff;border-color:#16171A}.hs-g button.on i{color:#cfd0d4}
.hs-g button:disabled{opacity:.38;cursor:not-allowed;text-decoration:line-through}@media (min-width:520px){.hs-g{grid-template-columns:repeat(4,1fr)}}`;
const css = () => { if (document.getElementById('hsCss')) return; const s = document.createElement('style'); s.id = 'hsCss'; s.textContent = CSS; document.head.appendChild(s); };
export const html = (id, en) => { css(); return `<div class="hs-g" id="${id}" role="radiogroup">${GRID.map(k => `<button type="button" data-v="${k}" role="radio" aria-checked="false">${label(k, en)}<i>${END[k] - +k.slice(1) === 2 ? (en ? '2 hours' : 'ساعتين') : (en ? '1 hour' : 'ساعة')}</i></button>`).join('')}</div>`; };
// v20.95: الجمعة إجازة · الخميس الحجز لحد 2 الضهر بس (9–11 و11–1) · تقويم صغير تحت خانة اليوم (للعميل)
const wd = d => d ? new Date(d + 'T12:00:00Z').getUTCDay() : -1; // 4 = الخميس · 5 = الجمعة
export const isOff = d => wd(d) === 5;
export const thuClosed = (k, d) => wd(d) === 4 && (END[k] || 0) > 14;
const addD = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const DN = { ar: ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const dLbl = (d, en) => `${DN[en ? 'en' : 'ar'][wd(d)]} ${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const RCSS = `.hs-off{background:#fdecec;border:1.5px solid #f3b4b4;color:#9b1c1c;border-radius:14px;padding:13px;font-weight:800;text-align:center;line-height:1.8}.hs-off small{display:block;font-weight:600;color:#7f1d1d}.hs-off button{font:inherit;font-weight:800;color:#b91c1c;background:#fff;border:1.5px solid #f3b4b4;border-radius:999px;padding:5px 14px;margin-top:6px;cursor:pointer}
.hs-note{background:#fff8e6;border:1.5px solid #f0d08a;color:#7a4d00;border-radius:12px;padding:9px 12px;font-weight:700;font-size:13px;line-height:1.7;margin-top:8px}
.hs-g button.cl{opacity:1;text-decoration:none;background:#f3f1ed;color:#a1a3aa;border-style:dashed}.hs-g button.cl i{color:#b91c1c}
.hs-cal{background:#fff;border:1px solid #E7E2DA;border-radius:16px;padding:10px;margin-top:8px;direction:rtl;color:#16171A}
.hs-cal .hd{display:flex;align-items:center;justify-content:space-between;font-weight:800;font-size:14px;margin-bottom:6px}.hs-cal .hd button{font:inherit;border:0;background:#f3f1ed;border-radius:10px;width:34px;height:30px;cursor:pointer;color:#16171A}
.hs-cal .g{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;font-size:13px}.hs-cal .g b{font-size:11px;color:#8a8c94;padding:2px 0}
.hs-cal .g button{font:inherit;font-weight:700;border:0;background:none;border-radius:10px;padding:7px 0;cursor:pointer;color:#16171A}.hs-cal .g button:disabled{color:#c7c8cc;cursor:default}
.hs-cal .g button.fr{background:#fdecec;color:#b91c1c;font-size:10.5px;line-height:1.25;padding:3px 0}.hs-cal .g button.on{background:#16171A;color:#fff}`;
const rcss = () => { if (document.getElementById('hsRCss')) return; const s = document.createElement('style'); s.id = 'hsRCss'; s.textContent = RCSS; document.head.appendChild(s); };
const MN = { ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
// بيرجّع get() — الساعة المختارة أو '' · dateEl بيقفل الساعات اللي عدّت النهارده
// o.rules: قواعد العميل (الجمعة إجازة + الخميس لحد 2 + التقويم) · o.en: إنجليزي
export function bind(host, dateEl, o = {}) {
  const R = !!o.rules, en = !!o.en; if (R) rcss();
  let v = ''; const B = () => [...host.querySelectorAll('[data-v]')];
  const off = document.createElement('div'); off.className = 'hs-off'; off.hidden = true; host.after(off);
  const note = document.createElement('div'); note.className = 'hs-note'; note.hidden = true; off.after(note);
  let moved = '';
  const shut = (k, d) => passed(k, d) || (R && (isOff(d) || thuClosed(k, d)));
  const openDay = d => !(R && isOff(d)) && B().some(b => !shut(b.dataset.v, d));
  const nextOpen = d => { for (let i = 1; i < 14; i++) { const x = addD(d, i); if (openDay(x)) return x; } return ''; };
  const paint = () => B().forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-checked', b.dataset.v === v); });
  const lab = b => { const i = b.querySelector('i'); if (!i) return; if (!b.dataset.i0) b.dataset.i0 = i.textContent; i.textContent = b.classList.contains('cl') ? (en ? '🔒 closed Thu after 2 PM' : '🔒 مقفول الخميس بعد 2') : b.dataset.i0; };
  const fix = () => { const d = dateEl ? dateEl.value : ''; const fr = R && isOff(d);
    B().forEach(b => { b.disabled = shut(b.dataset.v, d); b.classList.toggle('cl', R && !passed(b.dataset.v, d) && thuClosed(b.dataset.v, d)); lab(b); });
    host.hidden = fr; off.hidden = !fr;
    if (fr) { const nx = nextOpen(d); off.innerHTML = `🚫 ${en ? 'Friday is a day off' : 'يوم الجمعة إجازة'}<small>${en ? 'Pick another day' : 'اختار يوم تاني'}${nx ? (en ? ' — next open day: ' : ' — أقرب يوم متاح: ') + dLbl(nx, en) : ''}</small>${nx ? `<button type="button" data-go="${nx}">${en ? 'Book ' : 'احجز '}${dLbl(nx, en)}</button>` : ''}`; }
    const thu = R && wd(d) === 4 && !fr;
    note.hidden = !(moved || thu); note.textContent = moved ? moved : (en ? '⏰ On Thursday, bookings are until 2 PM only — after that the next day is Saturday' : '⏰ يوم الخميس الحجز لحد الساعة 2 الضهر بس — بعد كده أقرب يوم السبت');
    if (v && shut(v, d)) v = ''; if (!v && !fr) { const f = B().find(b => !b.disabled); v = f ? f.dataset.v : ''; } if (fr) v = ''; paint(); if (cal) cal.paint(); };
  off.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && dateEl) { dateEl.value = g.dataset.go; moved = ''; fix(); } });
  host.onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.disabled) return; v = b.dataset.v; paint(); };
  let cal = null;
  if (R && dateEl) cal = calendar(dateEl, en, d => { dateEl.value = d; moved = ''; fix(); });
  if (dateEl) dateEl.addEventListener('change', () => { moved = ''; fix(); });
  fix();
  // مواعيد اليوم ده خلصت (أو جمعة) ⇒ اليوم بيتنقل لأقرب يوم متاح لوحده
  if (dateEl && !openDay(dateEl.value || nowKsa().day)) { const n = nowKsa(), d0 = dateEl.value && dateEl.value > n.day ? dateEl.value : n.day;
    if (!dateEl.value || dateEl.value <= addD(n.day, 1)) { const nx = R ? nextOpen(d0) : addD(n.day, 1); if (nx) { if (R && d0 === n.day) moved = wd(n.day) === 4 ? (en ? '⏰ Thursday slots are over and Friday is off — moved to the next day: ' : '⏰ مواعيد الخميس خلصت والجمعة إجازة — اتنقل الحجز لأقرب يوم: ') + dLbl(nx, en) : (en ? '⏰ No slots left today — moved to: ' : '⏰ مواعيد النهارده خلصت — اتنقل الحجز لأقرب يوم: ') + dLbl(nx, en); dateEl.value = nx; fix(); } } }
  return { get: () => v, none: () => !B().some(b => !b.disabled) || (R && isOff(dateEl && dateEl.value)), why: () => R && dateEl && isOff(dateEl.value) ? (en ? 'Friday is a day off — pick another day' : 'يوم الجمعة إجازة — اختار يوم تاني') : '' };
}
// تقويم صغير: الجمعة مكتوب عليها «إجازة» ومابتتحجزش · الأيام اللي فاتت مقفولة
function calendar(dateEl, en, pick) {
  const w = document.createElement('div'); w.className = 'hs-cal'; dateEl.after(w);
  const t0 = nowKsa().day; let ym = (dateEl.value || t0).slice(0, 7);
  const paint = () => { const [y, m] = ym.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), sel = dateEl.value;
    let h = DN[en ? 'en' : 'ar'].map(x => `<b>${en ? x : x.replace('ال', '')}</b>`).join('') + '<span></span>'.repeat(first.getUTCDay());
    for (let d = 1; d <= days; d++) { const k = `${ym}-${String(d).padStart(2, '0')}`, fr = isOff(k), past = k < t0;
      h += `<button type="button" data-d="${k}" class="${fr ? 'fr' : ''}${k === sel ? ' on' : ''}" ${fr || past ? 'disabled' : ''}>${d}${fr ? `<br>${en ? 'Off' : 'إجازة'}` : ''}</button>`; }
    const canPrev = ym > t0.slice(0, 7);
    w.innerHTML = `<div class="hd"><button type="button" data-m="-1" ${canPrev ? '' : 'disabled'} aria-label="${en ? 'Previous month' : 'الشهر اللي فات'}">›</button><span>${MN[en ? 'en' : 'ar'][m - 1]} ${y}</span><button type="button" data-m="1" aria-label="${en ? 'Next month' : 'الشهر الجاي'}">‹</button></div><div class="g">${h}</div>`; };
  w.addEventListener('click', e => { const mb = e.target.closest('[data-m]'); if (mb && !mb.disabled) { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + +mb.dataset.m, 1)); ym = d.toISOString().slice(0, 7); paint(); return; }
    const b = e.target.closest('[data-d]'); if (b && !b.disabled) pick(b.dataset.d); });
  paint(); return { paint: () => { if (dateEl.value && dateEl.value.slice(0, 7) !== ym) ym = dateEl.value.slice(0, 7); paint(); } };
}
// لو قواعد Firebase لسه بتقبل «صباحي/مسائي» بس ⇒ الحجز بيتسجل بالفترة والساعة بتتكتب في الملاحظة (مفيش حجز بيضيع)
export async function save(write, data) {
  try { return await write(data); } catch (x) {
    if (!isH(data.slot) || !/permission|insufficient/i.test(String(x && (x.code || x.message)))) throw x;
    const d2 = { ...data, slot: half(data.slot), notes: (`🕘 الساعة: ${label(data.slot)}` + (data.notes ? ' · ' + data.notes : '')).slice(0, 300) };
    return await write(d2);
  }
}
// v20.91: زرار بينوّر «▶ شرح طريقة الحجز» ⇒ فيديو صغير في نافذة صغيرة · v20.93: بتعليق صوتي (فهد) — 53 ثانية · 0.6 ميجا
const HCSS = `.hw-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0 0 14px;font:inherit;font-weight:800;font-size:15px;padding:12px 14px;border-radius:14px;border:2px solid #E1262B;background:#fff6f6;color:#B91C1C;cursor:pointer;animation:hwG 1.8s ease-in-out infinite}
.hw-b i{font-style:normal;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#E1262B;color:#fff;font-size:13px}
@keyframes hwG{0%,100%{box-shadow:0 0 0 0 rgba(225,38,43,.55)}60%{box-shadow:0 0 0 10px rgba(225,38,43,0)}}@media (prefers-reduced-motion:reduce){.hw-b{animation:none}}
.hw-ov{position:fixed;inset:0;z-index:100001;background:rgba(15,16,20,.72);display:grid;place-items:center;padding:14px;direction:rtl}
.hw-box{position:relative;background:#16171A;border-radius:20px;padding:10px;width:min(330px,100%);box-shadow:0 30px 70px -20px rgba(0,0,0,.7)}
.hw-box video{display:block;width:100%;aspect-ratio:9/16;max-height:calc(100vh - 110px);border-radius:14px;background:#F4F2EE;object-fit:contain}
.hw-x{position:absolute;top:-12px;left:-12px;width:38px;height:38px;border-radius:50%;border:0;background:#fff;color:#16171A;font:800 18px/1 sans-serif;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.35)}
.hw-t{color:#fff;font-weight:800;font-size:14px;text-align:center;margin:8px 0 2px}`;
const hcss = () => { if (document.getElementById('hwCss')) return; const s = document.createElement('style'); s.id = 'hwCss'; s.textContent = HCSS; document.head.appendChild(s); };
export const howBtn = en => { hcss(); return `<button type="button" class="hw-b" data-how><i>▶</i>${en ? 'How to book (short video)' : 'شرح طريقة الحجز'}</button>`; };
export function howOpen(en) {
  hcss(); const ov = document.createElement('div'); ov.className = 'hw-ov';
  ov.innerHTML = `<div class="hw-box" role="dialog" aria-modal="true"><button type="button" class="hw-x" aria-label="${en ? 'Close' : 'قفل'}">✕</button><video src="assets/video/book-howto.mp4?v=2" poster="assets/video/book-howto.jpg?v=2" controls playsinline preload="auto"></video><p class="hw-t">${en ? 'Booking a supervision visit in 6 steps' : 'حجز زيارة الإشراف في 6 خطوات'}</p></div>`;
  document.body.appendChild(ov); const v = ov.querySelector('video'); const done = () => { try { v.pause(); } catch (e) { } ov.remove(); };
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.hw-x')) done(); }); try { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { v.muted = true; v.play().catch(() => { }); }); } catch (e) { } // بالصوت · لو المتصفح منع ⇒ يشتغل صامت وزرار الصوت ظاهر
}
// زرار الشرح جوه أي صفحة حجز (مرة واحدة لكل صفحة)
export const howBind = (root, en) => { if (!root || root._hw) return; root._hw = 1; root.addEventListener('click', e => { if (e.target.closest('[data-how]')) { e.preventDefault(); howOpen(en); } }); };
