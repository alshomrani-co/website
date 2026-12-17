// v19.17: 📅 تقويم هجري (أم القرى) / ميلادي — بيتركّب على أي خانة تاريخ نصية <input data-dp="h|g">
// الكتابة باليد لسه شغالة · الهجري بيطلع 1446/05/12 · الميلادي 2026-12-17
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const DAY = 864e5;
let HF = null; try { HF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); } catch (e) { HF = null; }
export const hp = t => { const o = {}; HF.formatToParts(new Date(t)).forEach(p => { if (p.type === 'day' || p.type === 'month' || p.type === 'year') o[p.type] = parseInt(p.value, 10); }); return { y: o.year, m: o.month, d: o.day }; };
const gp = t => { const d = new Date(t); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const G0 = (y, m, d) => { const x = new Date(Date.UTC(2000, 0, 1)); x.setUTCFullYear(y, m - 1, d); return x.getTime(); };
// هجري ⇐ ميلادي (تقريب وبعدين تصحيح بأم القرى)
export function h2g(y, m, d) { if (!HF) return null; let t = G0(622, 7, 16) + Math.round((y - 1) * 354.36667 + (m - 1) * 29.5306 + (d - 1)) * DAY;
  for (let i = 0; i < 8; i++) { const p = hp(t); const diff = (y - p.y) * 354 + (m - p.m) * 29.5 + (d - p.d); if (!diff) return t; t += Math.round(diff) * DAY; }
  for (let k = -3; k <= 3; k++) { const p = hp(t + k * DAY); if (p.y === y && p.m === m && p.d === d) return t + k * DAY; } return null; }
const pad = n => String(n).padStart(2, '0');
export const fmtH = t => { const p = hp(t); return `${p.y}/${pad(p.m)}/${pad(p.d)}`; };
export const fmtG = t => { const p = gp(t); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
// قراية اللي مكتوب: 1446/05/12 · 12/05/1446 · 2026-12-17 · 17/12/2026
export function parse(v) { v = toEn(v).trim(); let m = /^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/.exec(v), y, mo, d; if (m) [y, mo, d] = [+m[1], +m[2], +m[3]]; else if ((m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(v))) [d, mo, y] = [+m[1], +m[2], +m[3]]; else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null; if (y < 1700) { const t = h2g(y, mo, d); return t == null ? null : { t, h: true }; } return { t: G0(y, mo, d), h: false }; }
const todayT = () => { const p = gp(Date.now() + 3 * 36e5); return G0(p.y, p.m, p.d); };
const HM = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
const GM = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WD = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const CSS = `.dp-w{position:relative;display:flex;min-width:0}.dp-w>input{flex:1;min-width:0;padding-inline-end:40px!important}.dp-b{position:absolute;inset-inline-end:4px;top:50%;transform:translateY(-50%);width:32px;height:32px;border:0;border-radius:9px;background:transparent;font-size:17px;cursor:pointer;line-height:1}.dp-b:hover{background:rgba(0,0,0,.06)}
.dp-ov{position:fixed;inset:0;z-index:100000;background:rgba(15,16,20,.45);display:grid;place-items:center;padding:12px;direction:rtl}
.dp-x{background:#fff;color:#16171A;border-radius:18px;width:min(360px,100%);padding:14px;box-shadow:0 30px 70px -30px rgba(0,0,0,.6);display:grid;gap:10px;font-family:inherit}
.dp-md{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#f1efe9;border-radius:12px;padding:4px}.dp-md button{font:inherit;font-weight:800;font-size:13.5px;border:0;border-radius:9px;padding:8px;background:none;color:#6B6C72;cursor:pointer}.dp-md button.on{background:#fff;color:#16171A;box-shadow:0 1px 4px rgba(0,0,0,.1)}
.dp-h{display:grid;grid-template-columns:38px 1fr 38px;align-items:center;text-align:center}.dp-h b{font-size:15.5px}.dp-h small{display:block;color:#6B6C72;font-size:11.5px;font-weight:600}.dp-h button{font:inherit;font-size:20px;border:0;background:#f4f2ee;border-radius:10px;height:36px;cursor:pointer}
.dp-g{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center}.dp-g i{font-style:normal;font-size:11px;color:#6B6C72;font-weight:700;padding:2px 0}
.dp-g button{font:inherit;border:0;background:none;border-radius:10px;padding:5px 0 4px;cursor:pointer;display:grid;line-height:1.15;color:inherit}.dp-g button b{font-size:15px}.dp-g button small{font-size:9.5px;color:#8a8b90}
.dp-g button:hover{background:#f4f2ee}.dp-g button.td{box-shadow:inset 0 0 0 1.5px #E1262B}.dp-g button.on{background:#E1262B;color:#fff}.dp-g button.on small{color:#ffe1e1}
.dp-f{display:flex;gap:6px;justify-content:space-between}.dp-f button{font:inherit;font-weight:700;font-size:13px;border:1.5px solid #E4E0D8;background:#fff;border-radius:10px;padding:7px 12px;cursor:pointer;color:#16171A}
.dp-v{font-size:12.5px;color:#6B6C72;text-align:center;min-height:18px}
html[data-theme=dark] .dp-x{background:#1d2026;color:#eee}html[data-theme=dark] .dp-md,html[data-theme=dark] .dp-h button{background:#2a2e35}html[data-theme=dark] .dp-md button.on{background:#3a3f48;color:#fff}html[data-theme=dark] .dp-g button:hover{background:#2a2e35}html[data-theme=dark] .dp-f button{background:#262a31;color:#eee;border-color:#3a3f48}`;
const css = () => { if (document.getElementById('dpCss')) return; const s = document.createElement('style'); s.id = 'dpCss'; s.textContent = CSS; document.head.appendChild(s); };

export function open(inp) {
  css(); const pref = inp.dataset.dp === 'g' || !HF ? 'g' : 'h'; const cur = parse(inp.value); let mode = cur ? (cur.h && HF ? 'h' : 'g') : pref, sel = cur ? cur.t : null, focus = sel || todayT();
  const ov = document.createElement('div'); ov.className = 'dp-ov'; ov.innerHTML = '<div class="dp-x" role="dialog" aria-label="اختيار التاريخ"></div>'; document.body.appendChild(ov); const X = ov.firstChild;
  const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); inp.focus(); };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } }; document.addEventListener('keydown', key, true);
  const monthDays = () => { if (mode === 'g') { const p = gp(focus), a = G0(p.y, p.m, 1), n = gp(G0(p.y, p.m + 1, 0)).d; return { a, n, t: `${GM[p.m - 1]} ${p.y}`, s: (() => { const x = hp(a), y = hp(a + (n - 1) * DAY); return HF ? `${HM[x.m - 1]}${x.m !== y.m ? ' – ' + HM[y.m - 1] : ''} ${y.y}هـ` : ''; })() }; }
    const p = hp(focus); let a = focus - (p.d - 1) * DAY; while (hp(a - DAY).m === p.m) a -= DAY; while (hp(a).m !== p.m) a += DAY; let n = 29; while (hp(a + n * DAY).m === p.m) n++;
    const x = gp(a), y = gp(a + (n - 1) * DAY); return { a, n, t: `${HM[p.m - 1]} ${p.y}هـ`, s: `${GM[x.m - 1]}${x.m !== y.m ? ' – ' + GM[y.m - 1] : ''} ${y.y}` }; };
  const paint = () => { const M = monthDays(), lead = new Date(M.a).getUTCDay(), td = todayT(); let g = WD.map(w => `<i>${w}</i>`).join('') + '<span></span>'.repeat(lead);
    for (let i = 0; i < M.n; i++) { const t = M.a + i * DAY, big = mode === 'h' ? hp(t).d : gp(t).d, sm = mode === 'h' ? gp(t).d : (HF ? hp(t).d : ''); g += `<button type="button" data-t="${t}" class="${t === sel ? 'on' : ''}${t === td ? ' td' : ''}"><b>${big}</b><small>${sm}</small></button>`; }
    X.innerHTML = `${HF ? `<div class="dp-md"><button type="button" data-md="h" class="${mode === 'h' ? 'on' : ''}">🌙 هجري</button><button type="button" data-md="g" class="${mode === 'g' ? 'on' : ''}">☀️ ميلادي</button></div>` : ''}
      <div class="dp-h"><button type="button" data-nv="-1" aria-label="الشهر اللي فات">›</button><div><b>${M.t}</b><small>${M.s}</small></div><button type="button" data-nv="1" aria-label="الشهر الجاي">‹</button></div>
      <div class="dp-g">${g}</div><div class="dp-v">${sel ? `${HF ? fmtH(sel) + ' هـ · ' : ''}${fmtG(sel)} م` : 'اختار يوم'}</div>
      <div class="dp-f"><button type="button" data-a="today">📍 النهارده</button><button type="button" data-a="clear">🧹 مسح</button><button type="button" data-a="x">قفل</button></div>`; };
  const put = t => { inp.value = t == null ? '' : mode === 'h' ? fmtH(t) : fmtG(t); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  ov.onclick = e => { if (e.target === ov) return close(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.md) { mode = b.dataset.md; if (sel) put(sel); return paint(); }
    if (b.dataset.nv) { const M = monthDays(); focus = +b.dataset.nv > 0 ? M.a + (M.n + 1) * DAY : M.a - 2 * DAY; return paint(); }
    if (b.dataset.t) { sel = +b.dataset.t; put(sel); return close(); }
    if (b.dataset.a === 'today') { sel = focus = todayT(); put(sel); return close(); }
    if (b.dataset.a === 'clear') { sel = null; put(null); return close(); }
    if (b.dataset.a === 'x') close(); };
  paint();
}
// بيركّب زرار 📅 جنب كل <input data-dp> جوه root (مرة واحدة لكل خانة)
export function enhance(root) { if (!root) return; css(); root.querySelectorAll('input[data-dp]:not([data-dpw])').forEach(inp => { inp.dataset.dpw = '1'; const w = document.createElement('span'); w.className = 'dp-w'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'dp-b'; b.title = 'اختار من التقويم'; b.setAttribute('aria-label', 'اختار من التقويم'); b.textContent = '📅'; b.onclick = e => { e.preventDefault(); e.stopPropagation(); open(inp); }; w.appendChild(b); }); }
