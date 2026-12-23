// v19.20: «🔄 ريستارت الإشراف» (المالك بس + كلمة السر) — بيمسح العملاء/نسخة الإكسل/تقارير بتختارها
// والتقارير اللي متمسحتش بترجع أوتوماتيك لنفس العميل (الاسم + رقم الرخصة) أول ما الإكسل الجديد يترفع
import { ownerGuard, actNote, SUP } from './sup-task.js?v=19.79';
import * as CD from './sup-codes.js?v=19.79';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
export const licN = s => toEn(s).replace(/\D/g, '').replace(/^0+/, '');
const nName = s => toEn(String(s || '')).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\u0600-\u06FFa-z0-9 ]/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const sameName = (a, b) => { a = nName(a); b = nName(b); if (!a || !b) return false; if (a === b || a.includes(b) || b.includes(a)) return true; const w = a.split(' ').slice(0, 2).join(' '); return w.length > 4 && b.startsWith(w); };
const ms = x => (x && x.toMillis ? x.toMillis() : (+x || 0));
const RL = 'relink'; // meta/relink: العملاء القدام (رقم · اسم · رخص · عدد التقارير) علشان تقاريرهم ترجع

function modal(html) { const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card rs-box">${html}</div>`; document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) close(); }; return { ov, close, $: s => ov.querySelector(s), $$: s => [...ov.querySelectorAll(s)] }; }
async function batched(F, db, ops, onP) { for (let i = 0; i < ops.length; i += 400) { const wb = F.writeBatch(db); ops.slice(i, i + 400).forEach(o => o(wb)); await wb.commit(); onP && onP(Math.min(ops.length, i + 400), ops.length); } }

/* ================= الريستارت ================= */
export async function restartModal(ctx) {
  const { F, db, toast } = ctx;
  if (!ctx.isOwner) return toast('الريستارت للمالك بس 🔒', 1);
  const M = modal(`<h3>🔄 ريستارت الإشراف <small class="hint">يبدأ من جديد</small></h3><div id="rsB"><p class="empty">جارٍ التحميل…</p></div>`);
  let clients = [], reps = [], tpl = false;
  try {
    const [cl, rs, tp] = await Promise.all([ctx.loadClients(true), F.getDocs(F.collection(db, 'reports')), F.getDoc(F.doc(db, 'meta', 'xlTpl')).catch(() => null)]);
    clients = cl; tpl = !!(tp && tp.exists());
    reps = rs.docs.map(d => { const x = d.data(); return { id: d.id, irNo: x.irNo || '', name: x.clientName || x.project || '', type: x.type || '', date: x.date || '', clientNo: x.clientNo ?? null, mc: x.mediaCount || 0, at: ms(x.at), draft: !!x.draft }; }).sort((a, b) => b.at - a.at);
  } catch (e) { M.$('#rsB').innerHTML = `<p class="err">${esc(F.authMsg(e))}</p><button class="btn btn-ghost" data-close>قفل</button>`; return; }
  const SEL = new Set(); let q = '';
  M.$('#rsB').innerHTML = `<p class="hint">اختار هيتمسح إيه:</p>
    <label class="rs-ck"><input type="checkbox" id="rsC" checked><div><b>العملاء (${clients.length})</b><small>كل العملاء ومراحلهم — بيرجعوا لما ترفع الإكسل الجديد. أرقام السنين بتبدأ من الشيت.</small></div></label>
    <label class="rs-ck"><input type="checkbox" id="rsT" ${tpl ? 'checked' : 'disabled'}><div><b>نسخة الإكسل المحفوظة</b><small>${tpl ? 'علشان ترفع شيت جديد بتنسيقه' : 'مفيش نسخة محفوظة'}</small></div></label>
    <div class="rs-ck rs-rp"><div style="flex:1;min-width:0"><b>التقارير (${reps.length}) — اختار اللي هيتمسح</b><small>⚠️ التقرير اللي تعلّمه بيتمسح نهائي بصوره. اللي مش متعلّم بيفضل ويرجع لعميله مع الإكسل.</small>
      <div class="rs-bar"><input class="in" id="rsQ" placeholder="🔍 بحث (رقم التقرير، الاسم، النوع)"><button type="button" class="btn btn-ghost sm" id="rsAll">☑️ تحديد الظاهر</button><button type="button" class="btn btn-ghost sm" id="rsNone">مسح الاختيار</button></div>
      <div class="rs-l" id="rsL"></div></div></div>
    <div class="rs-ok" id="rsI"></div>
    <p class="err" id="rsE"></p>
    <div class="xl-acts"><button class="btn btn-red" id="rsGo">تأكيد الريستارت</button><button class="btn btn-ghost" data-close>إلغاء</button><span class="hint" id="rsP"></span></div>`;
  const vis = () => { const n = nName(q); return n ? reps.filter(r => nName([r.irNo, r.name, r.type, r.date].join(' ')).includes(n)) : reps; };
  const info = () => { const c = M.$('#rsC').checked, keep = reps.length - SEL.size;
    M.$('#rsI').className = SEL.size ? 'rs-warn' : 'rs-ok';
    M.$('#rsI').innerHTML = [SEL.size ? `🗑 <b>${SEL.size}</b> تقرير هيتمسح نهائي.` : '', keep ? (c ? `📋 <b>${keep}</b> تقرير مش هيتمسح — هيرجع أوتوماتيك لنفس العميل (الاسم + رقم الرخصة) أول ما ترفع الإكسل.` : `📋 <b>${keep}</b> تقرير زي ما هو.`) : ''].filter(Boolean).join('<br>');
    M.$('#rsGo').disabled = !c && !(M.$('#rsT').checked && tpl) && !SEL.size; };
  const paint = () => { const L = vis().slice(0, 300); M.$('#rsL').innerHTML = L.length ? L.map(r => `<label class="rs-r${SEL.has(r.id) ? ' on' : ''}"><input type="checkbox" data-id="${r.id}" ${SEL.has(r.id) ? 'checked' : ''}><b dir="ltr">${esc(r.irNo || '—')}</b><span>${esc(r.name)}${r.type ? ' · ' + esc(r.type) : ''}${r.draft ? ' · <em>مسودة</em>' : ''}</span><small>${esc(r.date)}</small></label>`).join('') + (vis().length > 300 ? `<p class="hint">… ${vis().length - 300} كمان — استخدم البحث</p>` : '') : '<p class="empty">مفيش تقارير</p>'; info(); };
  M.$('#rsL').onchange = e => { const i = e.target.closest('[data-id]'); if (!i) return; i.checked ? SEL.add(i.dataset.id) : SEL.delete(i.dataset.id); i.closest('.rs-r').classList.toggle('on', i.checked); info(); };
  M.$('#rsQ').oninput = e => { q = e.target.value; paint(); };
  M.$('#rsAll').onclick = () => { vis().forEach(r => SEL.add(r.id)); paint(); };
  M.$('#rsNone').onclick = () => { SEL.clear(); paint(); };
  M.$('#rsC').onchange = info; M.$('#rsT').onchange = info;
  paint();
  M.$('#rsGo').onclick = async () => {
    const doC = M.$('#rsC').checked, doT = tpl && M.$('#rsT').checked, D = reps.filter(r => SEL.has(r.id));
    const what = [doC ? `${clients.length} عميل` : '', doT ? 'نسخة الإكسل' : '', D.length ? `${D.length} تقرير نهائي` : ''].filter(Boolean).join(' · ');
    if (!await ownerGuard(ctx, `ريستارت الإشراف — هيتمسح: ${what}. ${reps.length - D.length ? `التقارير التانية (${reps.length - D.length}) مش هتتمسح.` : ''}`)) return;
    const go = M.$('#rsGo'), P = M.$('#rsP'), E = M.$('#rsE'); go.disabled = true; E.textContent = '';
    try {
      if (doC) { // نحفظ العملاء القدام الأول — من غيرهم التقارير مش هتعرف ترجع
        P.textContent = 'جارٍ حفظ بيانات الربط…';
        let old = []; try { const s = await F.getDoc(F.doc(db, 'meta', RL)); if (s.exists()) old = s.data().list || []; } catch (e) { }
        const cnt = {}; reps.filter(r => !SEL.has(r.id) && r.clientNo != null).forEach(r => cnt[r.clientNo] = (cnt[r.clientNo] || 0) + 1);
        const L = clients.map(c => ({ no: c.no, name: c.name || '', code: CD.label(c), lic: [...new Set((c.licenses || []).map(l => licN(l.no)).filter(Boolean))], rc: c.reportsCount || 0, n: cnt[c.no] || 0 }));
        const by = {}; [...old, ...L].forEach(x => by[x.no] = x);
        await F.setDoc(F.doc(db, 'meta', RL), { list: Object.values(by).filter(x => x.n || x.rc).slice(0, 4000), at: F.serverTimestamp(), by: ctx.byName || 'المالك' });
      }
      if (D.length) { const ops = []; D.forEach(r => { ops.push(wb => wb.delete(F.doc(db, 'reports', r.id))); for (let i = 0; i < r.mc; i++) ops.push(wb => wb.delete(F.doc(db, 'rmedia', r.id + '_' + i))); });
        await batched(F, db, ops, (a, b) => P.textContent = `مسح التقارير… ${a}/${b}`); }
      if (doC) {
        await batched(F, db, clients.map(c => wb => wb.delete(F.doc(db, 'clients', String(c.no)))), (a, b) => P.textContent = `مسح العملاء… ${a}/${b}`);
        // أرقام السنين بتبدأ من جديد (من الشيت) — الرقم الداخلي بيكمّل علشان ميتلخبطش مع الحجوزات والتعليقات القديمة
        const m = await F.getDoc(F.doc(db, 'meta', 'counters')); if (m.exists()) { const u = {}; Object.keys(m.data()).filter(k => /^y\d{4}$/.test(k)).forEach(k => u[k] = 0); if (Object.keys(u).length) await F.updateDoc(F.doc(db, 'meta', 'counters'), u); }
      }
      if (doT) { P.textContent = 'مسح نسخة الإكسل…'; const s = await F.getDoc(F.doc(db, 'meta', 'xlTpl')); const n = +((s.exists() && s.data().parts) || 0); for (let i = 0; i < n; i++) await F.deleteDoc(F.doc(db, 'meta', 'xlTpl_' + i)); await F.deleteDoc(F.doc(db, 'meta', 'xlTpl')); }
      try { actNote(ctx, SUP, `🔄 ${ctx.byName || 'المالك'} عمل ريستارت للإشراف`, what, 'supervision.html#sheet'); } catch (e) { }
      M.close(); toast('تم الريستارت ✓ — ارفع الإكسل الجديد والتقارير هترجع لعملائها'); ctx.done && ctx.done();
    } catch (e) { console.error(e); E.textContent = 'وقف في النص: ' + (F.authMsg ? F.authMsg(e) : e.message) + ' — دوس تأكيد تاني يكمّل'; go.disabled = false; P.textContent = ''; }
  };
}

/* ================= رجوع التقارير وقت الاستيراد ================= */
// بيطابق العملاء الجداد (من الشيت) بالعملاء القدام: نفس رقم الرخصة + اسم شبهه — ولازم يكون مطابق واحد بس
export async function relinkPlan(F, db, adds, clients) {
  let list = []; try { const s = await F.getDoc(F.doc(db, 'meta', RL)); if (s.exists()) list = s.data().list || []; } catch (e) { return null; }
  // v19.48: كمان أي تقارير إشراف قديمة عميلها مش موجود (اتمسح أو من غير رقم) ⇒ بترجع لنفس العميل في الشيت الجديد
  if (clients) { try { const have = new Set(clients.map(c => +c.no)), inList = new Set(list.map(o => String(o.no))), G = {};
    const r = await F.getDocs(F.collection(db, 'reports'));
    r.docs.forEach(d => { const x = d.data(), no = x.clientNo; if (no != null && no !== '' && have.has(+no)) return; if (no != null && no !== '' && inList.has(String(no))) return;
      const name = x.clientName || x.project || ''; if (!name) return; const k = no != null && no !== '' ? 'n' + no : 'm' + nName(name);
      const m = typeof x.state === 'string' && x.state.match(/"INPUT:رقم رخصة البناء:field-license-no#1":"([^"]*)"/), lic = m ? m[1].split(/[\/،,]+/).map(licN).filter(l => l.length >= 4) : [];
      const g = G[k] || (G[k] = { no: no != null && no !== '' ? no : null, name, code: x.clientCode || '', lic: [], n: 0, ids: [], orphan: 1 }); g.n++; g.ids.push(d.id); lic.forEach(l => { if (!g.lic.includes(l)) g.lic.push(l); }); });
    Object.values(G).forEach((g, i) => { if (g.no == null) g.no = 'x' + i; list.push(g); }); } catch (e) { console.warn('orphans', e); } }
  if (!list.length) return null;
  const byLic = {}; list.forEach(o => (o.lic || []).forEach(l => (byLic[l] = byLic[l] || []).push(o)));
  const taken = new Set(), match = [];
  adds.forEach(a => { const lic = [...new Set((a.nc.licenses || []).map(l => licN(l.no)).filter(Boolean))], nm = a.nc.name || a.p.name;
    let C = lic.length ? [...new Set(lic.flatMap(l => byLic[l] || []))].filter(o => !taken.has(o.no) && sameName(o.name, nm)) : [];
    // من غير رخصة في التقرير القديم ⇒ نفس الاسم بالظبط ولازم يكون واحد بس من الناحيتين
    if (!C.length) { const N = nName(nm); const X = list.filter(o => !taken.has(o.no) && !(o.lic || []).length && N && nName(o.name) === N); if (X.length === 1 && adds.filter(b => nName(b.nc.name || b.p.name) === N).length === 1) C = X; }
    if (C.length !== 1) return; taken.add(C[0].no); a.rel = C[0]; match.push(a); });
  const miss = list.filter(o => !taken.has(o.no) && o.n);
  return { list, match, miss, reps: match.reduce((s, a) => s + (a.rel.n || 0), 0) };
}
// بعد ما العملاء الجداد يتحفظوا: كل حاجة كانت على الرقم القديم تتنقل للجديد
export async function applyRelink(F, db, R, onP) {
  if (!R || !R.match.length) return 0; let done = 0, n = 0;
  const COLS = [['reports', a => ({ clientNo: a.no, clientCode: a.code, clientName: a.nc.name || '', relinkAt: Date.now() })], ['ccomments', a => ({ clientNo: a.no })], ['cfiles', a => ({ clientNo: a.no })],
    ['customers', a => ({ clientNo: a.no, clientName: a.nc.name || '' })], ['tasks', a => ({ clientNo: a.no, code: a.code, clientName: a.nc.name || '' })], ['bookLinks', a => ({ clientNo: a.no, code: a.code, name: a.nc.name || '' })], ['bookings', a => ({ clientNo: a.no, code: a.code })]];
  for (const a of R.match) {
    const old = a.rel.no;
    if (a.rel.orphan && a.rel.ids) { const [, mk] = COLS[0]; await batched(F, db, a.rel.ids.map(id => wb => wb.update(F.doc(db, 'reports', id), mk(a)))); n += a.rel.ids.length; if (typeof old === 'string') { onP && onP(++done, R.match.length); continue; } }
    for (const [col, mk] of COLS) { if (col === 'reports' && a.rel.orphan) continue; try { const s = await F.getDocs(F.query(F.collection(db, col), F.where('clientNo', '==', old))); const ops = s.docs.map(d => wb => wb.update(d.ref, mk(a))); if (ops.length) await batched(F, db, ops); if (col === 'reports') n += ops.length; } catch (e) { console.warn('relink', col, e); } }
    try { const s = await F.getDoc(F.doc(db, 'sites', String(old))); if (s.exists()) { await F.setDoc(F.doc(db, 'sites', String(a.no)), { ...s.data(), clientNo: a.no, code: a.code, name: a.nc.name || '' }); await F.deleteDoc(s.ref).catch(() => { }); } } catch (e) { }
    onP && onP(++done, R.match.length);
  }
  try { const T = new Set(R.match.map(a => a.rel.no)); await F.setDoc(F.doc(db, 'meta', RL), { list: R.list.filter(o => !T.has(o.no) && !o.orphan), at: F.serverTimestamp() }); } catch (e) { }
  return n;
}
