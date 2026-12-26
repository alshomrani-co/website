// v19.21: الحذف الجماعي من «☑️ تحديد» — للمالك بس وبكلمة السر
import { ownerGuard } from './sup-task.js?v=20.64';
import * as CD from './sup-codes.js?v=20.64';
import { licN } from './sup-reset.js?v=20.64';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const names = (L, n = 8) => L.slice(0, n).join('، ') + (L.length > n ? ` … و${L.length - n} كمان` : '');
async function batched(F, db, ops) { for (let i = 0; i < ops.length; i += 400) { const wb = F.writeBatch(db); ops.slice(i, i + 400).forEach(o => o(wb)); await wb.commit(); } }
function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card bk-box">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) close(); }; return { ov, close, $: s => ov.querySelector(s) }; }

// تقارير: التقرير + صوره — عداد العميل مش بيرجع لورا (علشان الأرقام متتكررش)
export async function delReports(ctx, R) {
  const { F, db, toast } = ctx; if (!R.length) return false;
  if (!await ownerGuard(ctx, `حذف ${R.length} تقرير نهائي بالصور: ${names(R.map(r => r.irNo || r.clientName || '—'))}. عداد العميل مش هيرجع لورا علشان الأرقام متتكررش.`)) return false;
  try { const ops = []; R.forEach(r => { ops.push(wb => wb.delete(F.doc(db, 'reports', r.id))); for (let i = 0; i < (r.mediaCount || 0); i++) ops.push(wb => wb.delete(F.doc(db, 'rmedia', r.id + '_' + i))); });
    await batched(F, db, ops); toast(`اتمسح ${R.length} تقرير ✓`); return true; } catch (e) { toast(F.authMsg(e), 1); return false; }
}

// عملاء: التقارير بتفضل (وبترجع لو العميل اتضاف تاني من الإكسل بنفس الاسم والرخصة) إلا لو علّمت «امسح تقاريرهم»
export async function delClients(ctx, C) {
  const { F, db, toast } = ctx; if (!C.length) return false;
  const withR = await new Promise(res => { const M = modal(`<h3>🗑 حذف ${C.length} عميل؟</h3><p class="hint">${esc(names(C.map(c => `${CD.label(c)} ${c.name || ''}`)))}</p>
      <label class="rs-ck"><input type="checkbox" id="dcR"><div><b>امسح تقاريرهم كمان</b><small>⚠️ نهائي بالصور. لو سيبتها، التقارير بتفضل وترجع للعميل لو اتضاف تاني من الإكسل (نفس الاسم + الرخصة).</small></div></label>
      <div class="xl-acts"><button class="btn btn-red" id="dcGo">متابعة</button><button class="btn btn-ghost" data-close>إلغاء</button></div>`);
    let done = false; const fin = v => { if (done) return; done = true; M.close(); res(v); };
    M.ov.addEventListener('click', e => { if (e.target === M.ov || e.target.closest('[data-close]')) fin(null); }); M.$('#dcGo').onclick = () => fin(M.$('#dcR').checked); });
  if (withR == null) return false;
  if (!await ownerGuard(ctx, `حذف ${C.length} عميل${withR ? ' وكل تقاريرهم نهائي' : ' (التقارير بتفضل)'}.`)) return false;
  try {
    const reps = {}; for (const c of C) { const s = await F.getDocs(F.query(F.collection(db, 'reports'), F.where('clientNo', '==', c.no))); reps[c.no] = s.docs.map(d => ({ id: d.id, mc: d.data().mediaCount || 0 })); }
    if (!withR) { const keep = C.filter(c => reps[c.no].length || c.reportsCount); if (keep.length) {
      let old = []; try { const s = await F.getDoc(F.doc(db, 'meta', 'relink')); if (s.exists()) old = s.data().list || []; } catch (e) { }
      const by = {}; old.forEach(x => by[x.no] = x); keep.forEach(c => by[c.no] = { no: c.no, name: c.name || '', code: CD.label(c), lic: [...new Set((c.licenses || []).map(l => licN(l.no)).filter(Boolean))], rc: c.reportsCount || 0, n: reps[c.no].length });
      await F.setDoc(F.doc(db, 'meta', 'relink'), { list: Object.values(by), at: F.serverTimestamp() }); } }
    const ops = C.map(c => wb => wb.delete(F.doc(db, 'clients', String(c.no))));
    if (withR) C.forEach(c => reps[c.no].forEach(r => { ops.push(wb => wb.delete(F.doc(db, 'reports', r.id))); for (let i = 0; i < r.mc; i++) ops.push(wb => wb.delete(F.doc(db, 'rmedia', r.id + '_' + i))); }));
    await batched(F, db, ops); const nr = C.reduce((s, c) => s + reps[c.no].length, 0);
    toast(`اتمسح ${C.length} عميل ✓${nr ? withR ? ` · و${nr} تقرير` : ` · ${nr} تقرير اتحفظ` : ''}`); ctx.dropCache && ctx.dropCache(); return true;
  } catch (e) { toast(F.authMsg(e), 1); return false; }
}

// أي مجموعة تانية (الحجوزات · ملفات العميل · تعليقاته)
export async function delDocs(ctx, col, ids, what) {
  const { F, db, toast } = ctx; if (!ids.length) return false;
  if (!await ownerGuard(ctx, what)) return false;
  try { await batched(F, db, ids.map(id => wb => wb.delete(F.doc(db, col, id)))); toast(`اتمسح ${ids.length} ✓`); return true; } catch (e) { toast(F.authMsg(e), 1); return false; }
}
