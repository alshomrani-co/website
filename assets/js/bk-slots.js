// v20.89: مواعيد حجز الإشراف بالساعة — من 9 الصبح لـ 4 العصر (9–10 · 10–11 · 11–12 · 12–1 · 1–2 · 2–4) ومفيش بعد كده
// الحجوزات القديمة (صباحي / مسائي) بتفضل تتعرض زي ما هي
export const HSLOTS = { h9: ['9 – 10 ص', '9 – 10 AM'], h10: ['10 – 11 ص', '10 – 11 AM'], h11: ['11 ص – 12 م', '11 AM – 12 PM'], h12: ['12 – 1 م', '12 – 1 PM'], h13: ['1 – 2 م', '1 – 2 PM'], h14: ['2 – 4 م', '2 – 4 PM'] };
const END = { h9: 10, h10: 11, h11: 12, h12: 13, h13: 14, h14: 16 };
export const isH = k => Object.prototype.hasOwnProperty.call(HSLOTS, k);
export const half = k => isH(k) ? (+k.slice(1) < 12 ? 'am' : 'pm') : k;
export const label = (k, en) => isH(k) ? HSLOTS[k][en ? 1 : 0] : '';
const nowKsa = () => { const d = new Date(Date.now() + 3 * 36e5); return { day: d.toISOString().slice(0, 10), h: d.getUTCHours() + d.getUTCMinutes() / 60 }; };
// الساعة اللي خلصت النهارده مش بتتحجز
export const passed = (k, date) => { const n = nowKsa(); return date === n.day && n.h >= END[k]; };
const CSS = `.hs-g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.hs-g button{font:inherit;font-weight:800;font-size:14px;padding:12px 4px;border-radius:12px;border:1.5px solid #E7E2DA;background:#fff;color:#16171A;cursor:pointer;line-height:1.3;direction:rtl}
.hs-g button i{display:block;font-style:normal;font-size:11px;font-weight:700;color:#8a8c94;margin-top:2px}.hs-g button.on{background:#16171A;color:#fff;border-color:#16171A}.hs-g button.on i{color:#cfd0d4}
.hs-g button:disabled{opacity:.38;cursor:not-allowed;text-decoration:line-through}@media (max-width:360px){.hs-g{grid-template-columns:repeat(2,1fr)}}`;
const css = () => { if (document.getElementById('hsCss')) return; const s = document.createElement('style'); s.id = 'hsCss'; s.textContent = CSS; document.head.appendChild(s); };
export const html = (id, en) => { css(); return `<div class="hs-g" id="${id}" role="radiogroup">${Object.keys(HSLOTS).map(k => `<button type="button" data-v="${k}" role="radio" aria-checked="false">${label(k, en)}<i>${k === 'h14' ? (en ? '2 hours' : 'ساعتين') : (en ? '1 hour' : 'ساعة')}</i></button>`).join('')}</div>`; };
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
