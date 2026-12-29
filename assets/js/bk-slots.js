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
// بيرجّع get() — الساعة المختارة أو '' · dateEl بيقفل الساعات اللي عدّت النهارده
export function bind(host, dateEl) {
  let v = ''; const B = () => [...host.querySelectorAll('[data-v]')];
  const paint = () => B().forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-checked', b.dataset.v === v); });
  const fix = () => { const d = dateEl ? dateEl.value : ''; B().forEach(b => { b.disabled = passed(b.dataset.v, d); }); if (v && passed(v, d)) v = ''; if (!v) { const f = B().find(b => !b.disabled); v = f ? f.dataset.v : ''; } paint(); };
  host.onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.disabled) return; v = b.dataset.v; paint(); };
  if (dateEl) dateEl.addEventListener('change', fix); fix();
  // مواعيد النهارده خلصت ⇒ اليوم بيتنقل لبكره لوحده
  if (dateEl && !B().some(b => !b.disabled)) { const n = nowKsa(); if (!dateEl.value || dateEl.value <= n.day) { dateEl.value = new Date(Date.parse(n.day + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); fix(); } }
  return { get: () => v, none: () => !B().some(b => !b.disabled) };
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
