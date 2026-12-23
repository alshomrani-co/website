// v17.2: «⚠️ رقم مكرر» — مين عليه نفس الرقم + تصليح العملاء اللي اتلزق عليهم رقم/رخصة عميل تاني
import * as CD from './sup-codes.js?v=19.88';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) close(); }; return { ov, close, $: s => ov.querySelector(s) }; }

// خطة التصليح: الرقم اللي متسجّل أساسي (أول رقم) عند عميل، وإضافي عند عميل تاني ⇒ يتشال من التاني ومعاه الرخص المشتركة
export function repairPlan(L) {
  const by = {}; L.forEach(c => CD.codesOf(c).forEach((k, i) => (by[k] = by[k] || []).push({ c, first: i === 0 })));
  const fix = new Map(), manual = [];
  Object.entries(by).forEach(([k, arr]) => {
    if (arr.length < 2) return; const owners = arr.filter(x => x.first), others = arr.filter(x => !x.first);
    if (owners.length !== 1 || !others.length) { manual.push({ k, list: arr.map(x => x.c) }); return; }
    const own = owners[0].c, [Y, N] = k.split('/'), ownLic = new Set((own.licenses || []).map(l => l.no));
    others.forEach(({ c }) => { const f = fix.get(c.no) || { c, codes: CD.codesOf(c), refs: [...(c.refs || [])], lic: [...(c.licenses || [])], xl: { ...(c.xlRows || {}) }, drop: [], dropLic: [], from: [] };
      f.codes = f.codes.filter(x => x !== k); f.refs = f.refs.filter(r => r !== `${Y}#${N}`);
      const gone = f.lic.filter(l => ownLic.has(l.no)); f.lic = f.lic.filter(l => !ownLic.has(l.no)); f.dropLic.push(...gone.map(l => l.no));
      if (f.xl[Y] && own.xlRows && own.xlRows[Y] && String(f.xl[Y]) === String(own.xlRows[Y])) delete f.xl[Y];
      f.drop.push(k); f.from.push(own); fix.set(c.no, f); });
  });
  return { fix: [...fix.values()].filter(f => f.codes.length), manual };
}
export async function repairModal(ctx) {
  const { F, db, toast } = ctx; const L = await ctx.loadClients(true); const P = repairPlan(L);
  const M = modal(`<h3>🔧 تصليح الأرقام المكررة</h3>
    ${P.fix.length ? `<p class="hint">العملاء دول اتلزق عليهم رقم عميل تاني وقت سحب الشيت (غالباً بسبب رخصة متكررة). هيتشال الرقم الغلط ومعاه الرخص المشتركة، ويفضل مع صاحبه:</p>
    <ul class="dp-l">${P.fix.map(f => `<li><b>${esc(f.c.name)}</b> <span dir="ltr">${esc(f.codes.join('، '))}</span><br><small>هيتشال: <b dir="ltr">${esc(f.drop.join('، '))}</b> (ده رقم «${esc(f.from.map(x => x.name).join('، '))}»)${f.dropLic.length ? ` · والرخص <span dir="ltr">${esc([...new Set(f.dropLic)].join('، '))}</span> — راجع رخصته الصح في الشيت` : ''}</small></li>`).join('')}</ul>` : '<p class="hint">مفيش عملاء اتلزق عليهم رقم عميل تاني ✓</p>'}
    ${P.manual.length ? `<p class="hint" style="margin-top:10px">⚠️ أرقام متكررة محتاجة تتعدّل باليد (الرقم أساسي عند الاتنين) — افتح العميل ودوس «✏️ تعديل الرقم»:</p><ul class="dp-l">${P.manual.map(m => `<li><b dir="ltr">${esc(m.k)}</b>: ${m.list.map(c => `<a href="#c/${c.no}" data-close>${esc(c.name)}</a>`).join(' · ')}</li>`).join('')}</ul>` : ''}
    <div class="xl-acts">${P.fix.length ? '<button class="btn btn-red" id="dpGo">🔧 تصليح</button>' : ''}<button class="btn btn-ghost" data-close>قفل</button></div>`);
  const go = M.$('#dpGo'); if (go) go.onclick = async () => { go.disabled = true;
    try { const wb = F.writeBatch(db); P.fix.forEach(f => { const c = f.c; wb.update(F.doc(db, 'clients', String(c.no)), { codes: f.codes, refs: f.refs, licenses: f.lic, xlRows: f.xl, search: [c.no, ...f.codes, String(c.name || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase(), ...f.lic.map(l => l.no)].join(' '), fixedAt: F.serverTimestamp() }); });
      await wb.commit(); ctx.dropCache && ctx.dropCache(); toast(`اتصلّح ${P.fix.length} عميل ✓`); M.close(); ctx.done && ctx.done(); } catch (e) { toast(F.authMsg(e), 1); go.disabled = false; } };
}
// «⚠️ رقم مكرر» ⇒ مين عليه نفس الرقم
export async function dupModal(c, ctx) {
  const L = await ctx.loadClients(); const ks = CD.codesOf(c); const rows = ks.map(k => ({ k, list: L.filter(x => CD.codesOf(x).includes(k)) })).filter(r => r.list.length > 1);
  const M = modal(`<h3>⚠️ رقم مكرر</h3>${rows.map(r => `<p class="hint">الرقم <b dir="ltr">${esc(r.k)}</b> متسجّل على ${r.list.length} عملاء:</p><div class="list">${r.list.map(x => `<a class="li" href="#c/${x.no}" data-close><span class="cno yc">${esc(CD.label(x))}</span><div class="main"><b>${esc(x.name)}</b><span>${esc([x.type, x.district, (x.licenses || []).map(l => 'رخصة ' + l.no).join('، ')].filter(Boolean).join(' · '))}</span></div></a>`).join('')}</div>`).join('')}
    <div class="xl-acts">${ctx.canFix ? '<button class="btn btn-red" id="dpFix">🔧 تصليح الأرقام المكررة</button>' : ''}<button class="btn btn-ghost" data-close>قفل</button></div>`);
  const f = M.$('#dpFix'); if (f) f.onclick = () => { M.close(); repairModal(ctx); };
}
