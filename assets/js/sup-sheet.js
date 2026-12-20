// v16.9: «➕ إضافة عملاء (إكسل)» — جدول زي الإكسل جوه الإشراف: تكتب أو تلصق من الإكسل، وتحفظ العملاء مرة واحدة
import * as CD from './sup-codes.js?v=19.44';

const COLS = [
  ['code', 'السنة/الرقم', 92, 'ltr'], ['name', 'اسم المشروع *', 240], ['type', 'وصف المشروع', 120], ['district', 'الحي', 110],
  ['lic', 'رقم الرخصة', 105, 'ltr'], ['licDate', 'تاريخ الرخصة', 92, 'ltr'], ['service', 'رقم الخدمة', 100, 'ltr'], ['superReq', 'طلب الإشراف', 100, 'ltr'],
  ['phones', 'أرقام التواصل', 130, 'ltr'], ['notes', 'ملاحظات', 200]];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const norm = s => toEn(String(s || '')).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();

export async function vSheet(host, ctx) {
  const { F, db, toast, loadClients, dropCache, me, byName, canUpload, onUpload } = ctx;
  const Y = CD.nowYear(); let L = []; try { L = await loadClients(true); } catch (e) { }
  let rows = Array.from({ length: 8 }, () => ({}));
  host.innerHTML = `<div class="hello"><div><h1>➕ إضافة عملاء (إكسل)</h1><p>اكتب العملاء صف صف، أو انسخ صفوف من الإكسل والصقها هنا (Ctrl+V). خانة «السنة/الرقم» بتتملى لوحدها لو سيبتها فاضية.</p></div>
    <div class="sh-acts">${canUpload ? '<label class="btn btn-ghost sm">⬆ رفع ملف إكسل كامل<input type="file" accept=".xlsx" hidden id="shUp"></label>' : ''}</div></div>
    <div class="card sh-card"><div class="sh-wrap"><table class="sh-t" id="shT"><thead><tr><th>#</th>${COLS.map(c => `<th style="min-width:${c[2]}px">${c[1]}</th>`).join('')}<th></th></tr></thead><tbody></tbody></table></div>
    <div class="sh-foot"><button class="btn btn-ghost sm" id="shAdd">➕ صف</button><span class="hint" id="shInfo"></span><span style="flex:1"></span><button class="btn btn-red" id="shSave">💾 حفظ العملاء</button></div></div>`;
  const up = host.querySelector('#shUp'); if (up) up.onchange = () => { const f = up.files[0]; up.value = ''; if (f) onUpload(f); };
  const tb = host.querySelector('#shT tbody');
  const nextCodes = () => { let n = CD.maxInYear(L, Y); const out = []; rows.forEach(r => { if (!r.name || !String(r.name).trim()) { out.push(''); return; } const q0 = r.code && CD.parseNo(r.code), q = q0 && q0.n != null && !q0.y && q0.internal == null ? { y: Y, n: q0.n } : q0; if (q && q.y && q.n != null) { out.push(`${q.y}/${q.n}`); if (q.y === Y) n = Math.max(n, q.n); return; } out.push(null); }); return out.map(x => x === null ? `${Y}/${++n}` : x); };
  const dupOf = r => { const lic = toEn(r.lic || '').replace(/\s/g, ''); return L.find(c => (lic && (c.licenses || []).some(l => l.no === lic)) || (r.name && norm(c.name) === norm(r.name))); };
  const paint = () => {
    const codes = nextCodes();
    tb.innerHTML = rows.map((r, i) => { const d = r.name ? dupOf(r) : null; return `<tr data-i="${i}" class="${d ? 'dup' : ''}"><td class="rn">${i + 1}</td>${COLS.map(([k, , , dir], j) => `<td><input data-k="${k}" data-c="${j}" value="${esc(r[k] || '')}" ${dir ? `dir="${dir}"` : ''} placeholder="${k === 'code' && codes[i] ? codes[i] : ''}" autocomplete="off"></td>`).join('')}<td>${d ? `<span class="dupw" title="${esc(d.name)}">⚠️ موجود ${esc(CD.label(d))}</span>` : ''}<button type="button" class="sh-x" data-x="${i}" title="مسح الصف">✕</button></td></tr>`; }).join('');
    const n = rows.filter(r => r.name && r.name.trim()).length; host.querySelector('#shInfo').textContent = n ? `${n} عميل جاهز للحفظ` : '';
  };
  const focus = (i, j) => { const x = tb.querySelector(`tr[data-i="${i}"] input[data-c="${j}"]`); if (x) { x.focus(); x.select(); } };
  tb.addEventListener('input', e => { const x = e.target; if (!x.dataset.k) return; const i = +x.closest('tr').dataset.i; rows[i][x.dataset.k] = x.value;
    if (i === rows.length - 1 && x.value) { rows.push({}); const j = x.dataset.c; const pos = x.selectionStart; paint(); focus(i, j); const y = tb.querySelector(`tr[data-i="${i}"] input[data-c="${j}"]`); if (y) y.setSelectionRange(pos, pos); return; }
    if (x.dataset.k === 'name' || x.dataset.k === 'lic' || x.dataset.k === 'code') { clearTimeout(paint._t); paint._t = setTimeout(() => { const a = document.activeElement, ai = a && a.closest && a.closest('tr') ? a.closest('tr').dataset.i : null, aj = a && a.dataset ? a.dataset.c : null, pos = a && a.selectionStart; paint(); if (ai != null) { focus(ai, aj); const y = tb.querySelector(`tr[data-i="${ai}"] input[data-c="${aj}"]`); if (y && pos != null) y.setSelectionRange(pos, pos); } }, 450); } });
  tb.addEventListener('keydown', e => { const x = e.target; if (!x.dataset.c) return; const i = +x.closest('tr').dataset.i, j = +x.dataset.c;
    if (e.key === 'Enter') { e.preventDefault(); if (i === rows.length - 1) { rows.push({}); paint(); } focus(i + 1, j); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (i < rows.length - 1) focus(i + 1, j); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) focus(i - 1, j); } });
  // لصق من الإكسل: صفوف بالتاب
  tb.addEventListener('paste', e => { const x = e.target; if (!x.dataset.c) return; const t = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(t)) return; e.preventDefault();
    const i0 = +x.closest('tr').dataset.i; let j0 = +x.dataset.c; if (j0 === 1 && /^\s*\d+(\s*\/\s*\d+)?\t/.test(t)) j0 = 0; /* نسخت من عمود «رقم المشروع» */ const lines = t.replace(/\r/g, '').split('\n'); if (lines[lines.length - 1] === '') lines.pop();
    lines.forEach((ln, a) => { const i = i0 + a; while (rows.length <= i + 1) rows.push({}); ln.split('\t').forEach((v, b) => { const c = COLS[j0 + b]; if (c) rows[i][c[0]] = v.trim(); }); });
    paint(); focus(i0 + lines.length, j0); toast(`اتلصق ${lines.length} صف`); });
  tb.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; rows.splice(+b.dataset.x, 1); if (!rows.length) rows.push({}); paint(); });
  host.querySelector('#shAdd').onclick = () => { rows.push({}); paint(); focus(rows.length - 1, 1); };
  host.querySelector('#shSave').onclick = async () => {
    const R = rows.map((r, i) => ({ ...r, i })).filter(r => r.name && r.name.trim()); if (!R.length) return toast('اكتب اسم عميل واحد على الأقل', 1);
    const dups = R.filter(dupOf); if (dups.length && !confirm(`${dups.length} من دول شكلهم موجودين قبل كده (نفس الاسم أو رقم الرخصة).\nتضيفهم برضه؟`)) return;
    const codes = nextCodes(); const b = host.querySelector('#shSave'); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
    try {
      const [base] = await F.runTransaction(db, async tx => { const mref = F.doc(db, 'meta', 'counters'); const m = await tx.get(mref); const md = m.exists() ? m.data() : {};
        const cmax = Math.max(md.clientNo || 0, ...L.map(c => c.no || 0)); const ymax = Math.max(md['y' + Y] || 0, ...R.map(r => codes[r.i]).filter(k => +k.split('/')[0] === Y).map(k => +k.split('/')[1]));
        tx.set(mref, { clientNo: cmax + R.length, ['y' + Y]: ymax }, { merge: true }); return [cmax]; });
      for (let a = 0; a < R.length; a += 400) { const wb = F.writeBatch(db);
        R.slice(a, a + 400).forEach((r, k) => { const no = base + a + k + 1, code = codes[r.i], y = +code.split('/')[0], lic = toEn(r.lic || '').replace(/\s/g, ''), sup = toEn(r.superReq || '').trim();
          const c = { no, codes: [code], year: y, name: r.name.trim(), type: (r.type || '').trim(), district: (r.district || '').trim(), licenses: lic ? [{ no: lic, date: toEn(r.licDate || '').trim() }] : [], service: toEn(r.service || '').trim(), serviceYear: '', phones: toEn(r.phones || '').trim(), notes: (r.notes || '').trim(), occupancy: '', stages: sup ? { 'طلب إشراف': sup } : {}, refs: [], reportsCount: 0, createdAt: F.serverTimestamp(), createdBy: me.uid, createdByName: byName + ' (شيت الإشراف)' };
          c.search = [no, code, norm(c.name), lic].join(' '); wb.set(F.doc(db, 'clients', String(no)), c); });
        await wb.commit(); }
      if (ctx.onAdded) ctx.onAdded(R.map(r => r.name.trim()));
      dropCache(); toast(`اتضاف ${R.length} عميل ✓ — وهيطلعوا في شيت الإكسل لما تنزّله`); rows = Array.from({ length: 8 }, () => ({})); L = await loadClients(true); paint();
    } catch (e) { toast(F.authMsg(e), 1); }
    b.disabled = false; b.textContent = '💾 حفظ العملاء';
  };
  paint(); const f0 = tb.querySelector('tr[data-i="0"] input[data-c="1"]'); if (f0) f0.focus({ preventScroll: true });
}
