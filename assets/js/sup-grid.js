// v19: «📊 افتح في شيت» — المهام اللي اتعلّم عليها بتتحط في شيت بيتعدّل جوه الأبلكيشن
// تكتب في أي خانة، تزوّد صفوف وأعمدة، وبعدها 🖨 PDF بلوجو الشركة أو ⬇ Excel أو 💾 حفظ على الجهاز
import * as PS from './pdfshare.js?v=19.85';
import { xlsx } from './xlsx.js?v=19.85';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TY = { sup: '#dbeafe', pour: '#ffedd5', exec: '#ccfbf1', hand: '#dcfce7', occ: '#ede9fe' };
const KEY = uid => 'sh.grids.' + uid;

export function vGrid(host, ctx) {
  const { me, toast } = ctx; let G = null;
  try { G = JSON.parse(sessionStorage.getItem('sh.grid') || 'null'); } catch (e) { }
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY(me.uid)) || '[]'); } catch (e) { return []; } };
  if (!G) G = { title: 'كشف المعاملات', head: ['المعاملة', 'العميل', 'الجوال', 'الملف', 'رقم الطلب', 'الحالة', 'التاريخ', 'ملاحظات'], rows: [], types: [] };
  if (!G.rows.length) G.rows.push(G.head.map(() => ''));
  let selR = -1;
  const today = () => new Date().toLocaleDateString('en-GB');
  const paint = () => {
    const S = saved();
    host.innerHTML = `<a class="glass-back" href="${esc(G.back || '#follow')}">→ ${/^#(follow|struct|sfollow)/.test(G.back || '#follow') ? 'متابعة الطلبات' : 'رجوع'}</a>
    <div class="hello"><div><h1>📊 <span contenteditable="true" id="gT" class="gr-t">${esc(G.title)}</span></h1><p>اكتب في أي خانة · ➕ صف أو عمود · وبعدها اطبعه PDF أو نزّله Excel.</p></div></div>
    <div class="gr-bar"><button class="btn btn-ghost sm" data-g="row">➕ صف</button><button class="btn btn-ghost sm" data-g="col">➕ عمود</button><button class="btn btn-ghost sm" data-g="del">🗑 حذف الصف المحدد</button><span style="flex:1"></span>
      <button class="btn btn-red" data-g="pdf">🖨 PDF</button><button class="btn btn-ok" data-g="xl">⬇ Excel</button><button class="btn btn-ink" data-g="save">💾 حفظ</button></div>
    <div class="gr-wrap"><table class="gr" id="gr"><thead><tr><th class="gr-n">#</th>${G.head.map((h, i) => `<th contenteditable="true" data-h="${i}">${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${G.rows.map((r, ri) => `<tr data-r="${ri}" class="${ri === selR ? 'sel' : ''}"><td class="gr-n">${ri + 1}</td>${G.head.map((_, ci) => `<td contenteditable="true" data-c="${ci}" style="${ci === 0 && TY[G.types[ri]] ? 'background:' + TY[G.types[ri]] + ';font-weight:800' : ''}">${esc(r[ci] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${S.length ? `<h3 class="sec-t">💾 شيتات محفوظة على الجهاز ده</h3><div class="list">${S.map((x, i) => `<div class="li"><div class="main"><b>${esc(x.title)}</b><span>${x.rows.length} صف · ${esc(x.at || '')}</span></div><button class="btn btn-ghost sm" data-open="${i}">فتح</button><button class="btn btn-ghost sm" data-rm="${i}" style="color:var(--red)">مسح</button></div>`).join('')}</div>` : ''}`;
  };
  const sync = () => { const t = host.querySelector('#gT'); if (t) G.title = t.textContent.trim() || 'كشف'; host.querySelectorAll('[data-h]').forEach(th => G.head[+th.dataset.h] = th.textContent.trim());
    host.querySelectorAll('tbody tr').forEach(tr => { const ri = +tr.dataset.r; tr.querySelectorAll('[data-c]').forEach(td => { (G.rows[ri] = G.rows[ri] || [])[+td.dataset.c] = td.textContent.trim(); }); });
    try { sessionStorage.setItem('sh.grid', JSON.stringify(G)); } catch (e) { } };
  const sheetEl = () => { const el = document.createElement('div'); el.className = 'gr-print'; el.innerHTML = `<div class="gp-h"><img src="assets/img/logo-word.png" alt=""><div><b>شركة سعد مفرح الشمراني للاستشارات الهندسية</b><small>Saad M. Al-Shamrani Engineering Consultancy</small></div></div>
    <h2>${esc(G.title)}</h2><p class="gp-d">${today()}</p><table><thead><tr><th>#</th>${G.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${G.rows.filter(r => r.some(Boolean)).map((r, i) => `<tr><td>${i + 1}</td>${G.head.map((_, ci) => `<td style="${ci === 0 && TY[G.types[i]] ? 'background:' + TY[G.types[i]] + ';font-weight:800' : ''}">${esc(r[ci] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const w = document.createElement('div'); w.className = 'lt-off'; w.appendChild(el); document.body.appendChild(w); return [el, w]; };
  host.oninput = () => sync();
  host.onfocusin = e => { const tr = e.target.closest('tbody tr'); if (tr) { selR = +tr.dataset.r; host.querySelectorAll('tbody tr').forEach(x => x.classList.toggle('sel', x === tr)); } };
  host.onclick = async e => {
    const o = e.target.closest('[data-open]'), rm = e.target.closest('[data-rm]');
    if (o) { G = JSON.parse(JSON.stringify(saved()[+o.dataset.open])); selR = -1; sync(); paint(); return; }
    if (rm) { if (!confirm('تمسح الشيت ده من الجهاز؟')) return; const S = saved(); S.splice(+rm.dataset.rm, 1); localStorage.setItem(KEY(me.uid), JSON.stringify(S)); paint(); return; }
    const b = e.target.closest('[data-g]'); if (!b) return; sync(); const g = b.dataset.g;
    if (g === 'row') { G.rows.push(G.head.map(() => '')); paint(); const tds = host.querySelectorAll('tbody tr:last-child [data-c]'); if (tds[0]) tds[0].focus(); }
    else if (g === 'col') { const n = prompt('اسم العمود الجديد', 'عمود جديد'); if (n === null) return; G.head.push(n.trim() || 'عمود'); G.rows.forEach(r => r.push('')); paint(); }
    else if (g === 'del') { if (selR < 0 || !G.rows[selR]) return toast('اضغط على صف الأول', 1); G.rows.splice(selR, 1); G.types.splice(selR, 1); selR = -1; if (!G.rows.length) G.rows.push(G.head.map(() => '')); paint(); }
    else if (g === 'xl') { const rows = [G.head, ...G.rows.filter(r => r.some(Boolean))]; PS.download(xlsx(rows, { sheet: G.title.slice(0, 31), widths: G.head.map((h, i) => i === 0 ? 30 : i === 1 ? 28 : 16) }), `${G.title} ${today().replace(/\//g, '-')}.xlsx`); toast('اتنزّل ملف Excel ✓'); }
    else if (g === 'pdf') { b.disabled = true; b.textContent = '⏳ …'; const [el, w] = sheetEl(); try { const blob = await PS.makePdf(el, G.head.length > 6); PS.download(blob, `${G.title} ${today().replace(/\//g, '-')}.pdf`); toast('اتعمل الـ PDF ✓'); } catch (x) { toast(x.message || 'تعذّر عمل الـ PDF', 1); } w.remove(); b.disabled = false; b.textContent = '🖨 PDF'; }
    else if (g === 'save') { const S = saved(); S.unshift({ ...JSON.parse(JSON.stringify(G)), at: new Date().toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) }); localStorage.setItem(KEY(me.uid), JSON.stringify(S.slice(0, 20))); toast('اتحفظ على الجهاز ✓'); paint(); }
  };
  paint();
}
