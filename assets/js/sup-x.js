// الإشراف v5: ربط حساب العميل بملفه، ملفات المشروع (لينكات جوجل درايف)، وتعليقات العميل والرد عليها
import * as F from './fb.js?v=20.61';
import { ownerGuard } from './sup-task.js?v=20.61';
import * as CD from './sup-codes.js?v=20.61';
const { db } = F;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const fmt = ts => { const d = ts && ts.toDate ? ts.toDate() : (ts ? new Date(ts) : null); return d ? d.toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : ''; };
const ms = x => (x && x.toMillis ? x.toMillis() : (+x || 0));
export const CATS = { arch: '🏛 المخططات المعمارية', struct: '🧱 المخططات الإنشائية', mep: '⚡ الكهروميكانيك', survey: '📐 المساحة', safety: '🧯 السلامة والدفاع المدني', '3d': '🧊 تصاميم 3D', docs: '📄 الرخص والمستندات' };
const norm = s => F.toEn(String(s || '')).replace(/\D/g, '').replace(/^966/, '0');
// v19.17: طلب الربط اللي العميل كتبه بنفسه (رقم المشروع + الرخصة) — مطابق للملف ولا لأ
const licN = s => F.toEn(String(s || '')).replace(/\D/g, '').replace(/^0+/, '');
export const reqMatch = (r, c) => { if (!r || !c) return null; const q = CD.parseNo(r.no), pOk = !!q && (q.y || q.internal != null) && CD.matchNo(c, q), l = licN(r.lic), lOk = !!l && (c.licenses || []).some(x => licN(x.no) === l); return { pOk, lOk, ok: pOk && lOk }; };
const reqTxt = (r, m) => !r ? '' : `<span class="lk-rq ${m ? (m.ok ? 'ok' : 'bad') : ''}">العميل كتب: مشروع <b dir="ltr">${esc(r.no || '—')}</b> · رخصة <b dir="ltr">${esc(r.lic || '—')}</b>${m ? (m.ok ? ' — ✓ مطابقين' : ` — ⚠️ مش مطابق${m.pOk ? ' (الرخصة)' : m.lOk ? ' (رقم المشروع)' : ''}`) : ''}</span>`;
// قسم الموظف اللي بيربط (المالك بيعلّم كل الأقسام)
export const DPS = [['الإشراف', '📋'], ['الإنشائي', '🏛'], ['المعماري', '📐']];
export const DN = d => d === 'الإنشائي' ? 'الإتمام' : d;
export const myDeptOf = (isOwner, emp) => { if (isOwner) return ''; const M = (emp && emp.mods) || [], d = emp && (emp.mgr || emp.dept); if (d === 'المعماري' || (M.includes('arch') && !M.includes('report') && !M.includes('reports'))) return 'المعماري'; if (d === 'الإنشائي' || (M.includes('struct') && !M.includes('report') && !M.includes('reports'))) return 'الإنشائي'; return 'الإشراف'; };
const cdLabel = c => CD.label(c);

/* الصفحة الرئيسية للإشراف: حسابات مستنية ربط + تعليقات جديدة */
export async function homeExtras(host, toast, ctx = {}) {
  host.insertAdjacentHTML('beforeend', `<div class="grid2" id="hxG" style="margin-top:18px"><div class="card cx" id="hxP" hidden><h3>👤 حسابات عملاء مستنية ربط <span class="chip" id="pc">…</span></h3><div id="pend"><p class="empty">جارٍ التحميل…</p></div></div><div class="card cx" id="hxC" hidden><h3>💬 تعليقات العملاء الجديدة <span class="chip red" id="cc">…</span></h3><div id="ncm"><p class="empty">جارٍ التحميل…</p></div></div></div>`);
  try {
    const s = await F.getDocs(F.query(F.collection(db, 'customers'), F.where('clientNo', '==', null)));
    const L = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.at) - ms(a.at));
    $('#pc').textContent = L.length; $('#hxP').hidden = !L.length; // v17.4: الخانة بتختفي لو فاضية
    const staff = new Set(F.OWNER_UIDS || []); try { (await F.getDocs(F.collection(db, 'employees'))).docs.forEach(d => staff.add(d.id)); } catch (e) { }
    const P = L.filter(x => !staff.has(x.id) && !/@shamrani-basma\.app$/i.test(x.email || '')).sort((a, b) => (b.linkReq ? 1 : 0) - (a.linkReq ? 1 : 0));
    $('#pc').textContent = P.length; $('#hxP').hidden = !P.length;
    $('#pend').innerHTML = P.length ? P.map(c => `<div class="li"><div class="main"><b>${c.linkReq ? '🔗 ' : ''}${esc(c.name || 'بدون اسم')} <small style="color:var(--mut)">· كود SH-${esc(c.id.slice(0, 6).toUpperCase())}</small></b><span dir="ltr" style="text-align:right">${esc(c.email && !/@clients\.shamrani\.app$/i.test(c.email) ? c.email : (c.user ? '👤 ' + c.user : ''))} ${c.phone ? '· ' + esc(c.phone) : ''}</span>${reqTxt(c.linkReq)}</div><button type="button" class="btn btn-ink sm" data-lk="${esc(c.id)}">🔗 اربطه بملف</button></div>`).join('') : '<p class="empty" style="padding:10px">مفيش حسابات مستنية</p>';
    $$('[data-lk]', host).forEach(b => b.onclick = () => linkPicker(P.find(x => x.id === b.dataset.lk), { ...ctx, toast }, () => b.closest('.li').remove()));
  } catch (e) { $('#pend').innerHTML = `<p class="empty" style="padding:10px">${esc(F.authMsg(e))}</p>`; $('#pc').textContent = '—'; }
  // v19.50: حسابات اتربطت أوتوماتيك (برقم الهوية/الرخصة) — للمراجعة: ✓ تمام أو ✕ فك الربط (والعميل مايقدرش يربط نفسه تاني)
  try {
    const s = await F.getDocs(F.query(F.collection(db, 'customers'), F.where('linkVia', 'in', ['id', 'lic'])));
    const A = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !x.linkSeen && !x.linkBlock && x.clientNo != null).sort((a, b) => (b.linkAt || 0) - (a.linkAt || 0));
    if (A.length) {
      $('#hxG').insertAdjacentHTML('afterbegin', `<div class="card cx" id="hxA"><h3>⚡ اتربطوا أوتوماتيك <span class="chip" id="ac">${A.length}</span></h3><div id="alk">${A.map(c => `<div class="li"><div class="main"><b>${esc(c.name || 'بدون اسم')} <small style="color:var(--mut)">· ${c.linkVia === 'id' ? '🪪 برقم الهوية' : '📄 برقم الرخصة'}</small></b><span>${(c.clientNos || [c.clientNo]).map(n => `<a href="#c/${n}">ملف ${esc(n)}</a>`).join(' · ')}${c.phone ? ' · <span dir="ltr">' + esc(c.phone) + '</span>' : ''}${c.linkAt ? ' · ' + new Date(c.linkAt).toLocaleDateString('ar-EG') : ''}</span></div><button type="button" class="btn btn-ghost sm" data-aok="${esc(c.id)}">✓ تمام</button><button type="button" class="btn btn-ghost sm" data-aun="${esc(c.id)}" style="color:#c62828">✕ فك الربط</button></div>`).join('')}</div></div>`);
      const left = b => { b.closest('.li').remove(); const n = $$('#alk .li', host).length; $('#ac').textContent = n; if (!n) $('#hxA').remove(); };
      $$('[data-aok]', host).forEach(b => b.onclick = async () => { b.disabled = true; try { await F.updateDoc(F.doc(db, 'customers', b.dataset.aok), { linkSeen: true }); left(b); } catch (e) { b.disabled = false; toast(F.authMsg(e), 1); } });
      $$('[data-aun]', host).forEach(b => b.onclick = async () => { const c = A.find(x => x.id === b.dataset.aun); if (!confirm(`فك ربط حساب «${c.name || ''}» من ملفاته؟\nالعميل مش هيقدر يربط نفسه أوتوماتيك تاني — هيستنى ربط من المكتب.`)) return; b.disabled = true;
        try { await F.updateDoc(F.doc(db, 'customers', c.id), { clientNo: null, clientNos: [], linkKey: '', linkSeen: true, linkBlock: true, unlinkAt: Date.now(), unlinkBy: (F.auth.currentUser || {}).uid || '' }); left(b); toast('اتفك الربط ✓'); } catch (e) { b.disabled = false; toast(F.authMsg(e), 1); } });
    }
  } catch (e) { console.warn('autolinks', e); }
  try {
    const s = await F.getDocs(F.query(F.collection(db, 'ccomments'), F.where('seen', '==', false)));
    const L = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.from === 'c').sort((a, b) => ms(b.at) - ms(a.at));
    $('#cc').textContent = L.length; $('#hxC').hidden = !L.length;
    $('#ncm').innerHTML = L.length ? L.map(c => `<a class="li" href="#c/${c.clientNo}"><span class="dot-new"></span><div class="main"><b>${esc(c.byName || 'عميل')} · ملف ${esc(c.clientNo)}</b><span>${esc(c.refTitle || '')} — ${esc(c.text.slice(0, 70))}</span></div></a>`).join('') : '<p class="empty" style="padding:10px">مفيش تعليقات جديدة</p>';
  } catch (e) { $('#ncm').innerHTML = `<p class="empty" style="padding:10px">${esc(F.authMsg(e))}</p>`; $('#cc').textContent = '—'; }
  // v20.0: حسابات العملاء — البيانات + كلمة سر جديدة
  try { const PR = await import('./pwreset.js?v=20.61'); const pctx = { F, db, toast, me: ctx.me || F.auth.currentUser, byName: ctx.byName || (ctx.emp && ctx.emp.name) || '' };
    await PR.accountsCard($('#hxG'), pctx);
    $$('#pend .li, #alk .li', host).forEach(li => { const b = li.querySelector('[data-lk],[data-aok]'); if (!b) return; const id = b.dataset.lk || b.dataset.aok; const k = document.createElement('button'); k.type = 'button'; k.className = 'btn'; k.textContent = '🔑'; k.title = 'الحساب وكلمة السر';
      k.onclick = async () => { try { const s = await F.getDoc(F.doc(db, 'customers', id)); if (s.exists()) PR.adminSheet({ id, ...s.data() }, pctx); } catch (e) { toast(F.authMsg(e), 1); } }; b.parentNode.insertBefore(k, b); }); } catch (e) { console.warn('pr', e); }
  const g = $('#hxG'); if (g) { const vis = [$('#hxA'), $('#hxP'), $('#hxC'), $('#prCard')].filter(x => x && !x.hidden).length; g.hidden = !vis; g.style.gridTemplateColumns = vis === 1 ? '1fr' : ''; }
}

/* v19.17: «🔗 اربطه بملف» — اختيار ملف العميل من البحث (طلب العميل المطابق بيظهر فوق) */
async function linkPicker(x, ctx, done) {
  const { toast } = ctx; let C = []; try { C = ctx.loadClients ? await ctx.loadClients() : (await F.getDocs(F.collection(db, 'clients'))).docs.map(d => ({ no: +d.id, ...d.data() })); } catch (e) { return toast(F.authMsg(e), 1); }
  const myD = myDeptOf(ctx.isOwner, ctx.emp); let pick = null, dep = myD ? [myD] : ['الإشراف'];
  const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card bk-box"><h3>🔗 ربط حساب ${esc(x.name || 'العميل')} بملفه</h3>${reqTxt(x.linkReq)}
    <div class="fld"><label>🔍 ابحث عن الملف (الرقم أو الاسم أو الجوال)</label><input class="in" id="lpQ" autocomplete="off" placeholder="مثلاً 2026/171 أو القرني"></div><div class="list sb-res" id="lpR"></div>
    <div class="fld"><label>👁 العميل يشوف قسم</label><div class="acc-dp" id="lpD">${DPS.map(([d, ic]) => `<button type="button" class="dp-c" data-d="${d}" ${ctx.isOwner || d === myD ? '' : 'disabled title="قسم تاني — بيعلّمه موظف القسم ده"'}>${ic} ${DN(d)}</button>`).join('')}</div></div>
    <p class="err" id="lpE"></p><div class="xl-acts"><button class="btn btn-red" id="lpGo" disabled>🔗 ربط</button><button class="btn btn-ghost" data-close>إلغاء</button></div></div>`;
  document.body.appendChild(ov); const $o = s => ov.querySelector(s); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) ov.remove(); };
  const nn = s => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  const paintD = () => ov.querySelectorAll('#lpD [data-d]').forEach(b => b.classList.toggle('on', dep.includes(b.dataset.d)));
  const row = c => { const m = reqMatch(x.linkReq, c); return `<button type="button" class="li ${pick === c ? 'on' : ''}" data-no="${c.no}"><span class="cno yc">${esc(cdLabel(c))}</span><div class="main"><b>${m && m.ok ? '⭐ ' : ''}${esc(c.name || '')}</b><span>${esc([c.type, c.district].filter(Boolean).join(' · '))}${m ? (m.ok ? ' · ✓ مطابق لطلب العميل' : '') : ''}</span></div></button>`; };
  const paint = () => { const v = $o('#lpQ').value.trim(), q = CD.parseNo(v), ph = norm(v);
    let L = !v ? C.filter(c => { const m = reqMatch(x.linkReq, c); return m && (m.pOk || m.lOk); }) : C.filter(c => (q && (q.y || q.internal != null) ? CD.matchNo(c, q) : nn(c.name).includes(nn(v)) || (ph.length >= 6 && norm(c.phones).includes(ph)) || CD.matchNo(c, q)));
    L = L.sort((a, b) => ((reqMatch(x.linkReq, b) || {}).ok ? 1 : 0) - ((reqMatch(x.linkReq, a) || {}).ok ? 1 : 0)).slice(0, 10);
    $o('#lpR').innerHTML = L.map(row).join('') || `<p class="empty" style="padding:8px">${v ? 'مفيش ملف بالبحث ده' : 'اكتب رقم المشروع أو اسم العميل'}</p>`; };
  $o('#lpQ').oninput = paint; $o('#lpR').onclick = e => { const b = e.target.closest('[data-no]'); if (!b) return; pick = C.find(c => c.no === +b.dataset.no); $o('#lpGo').disabled = false; paint(); };
  $o('#lpD').onclick = e => { const b = e.target.closest('[data-d]:not([disabled])'); if (!b) return; const d = b.dataset.d; dep = dep.includes(d) ? dep.filter(y => y !== d) : [...dep, d]; paintD(); };
  $o('#lpGo').onclick = async () => { if (!pick) return; if (!dep.length) return $o('#lpE').textContent = 'علّم قسم واحد على الأقل'; const m = reqMatch(x.linkReq, pick);
    if (m && !m.ok && !confirm('⚠️ اللي العميل كتبه مش مطابق للملف ده. تربطه برضه؟')) return;
    try { await F.updateDoc(F.doc(db, 'customers', x.id), { clientNo: pick.no, clientName: pick.name || '', linkedBy: ctx.me ? ctx.me.uid : '', linkedAt: F.serverTimestamp(), depts: dep }); toast(`اتربط بملف ${cdLabel(pick)} ✓`); ov.remove(); done && done(); } catch (e) { toast(F.authMsg(e), 1); } };
  paintD(); paint(); setTimeout(() => $o('#lpQ').focus(), 50);
}

/* صفحة العميل: الحسابات + الملفات + التعليقات */
export async function clientExtras(host, c, ctx) {
  const { me, isOwner, emp, toast } = ctx; const myName = isOwner ? 'الإدارة' : ((emp && emp.name) || 'المهندس');
  host.insertAdjacentHTML('beforeend', `
  <h3 class="sec-t">👤 حساب العميل على الموقع</h3><div class="card cx" id="accs"><p class="empty">جارٍ التحميل…</p></div>
  <h3 class="sec-t">📁 ملفات المشروع (تظهر للعميل في «تابع مشروعك»)</h3>
  <div class="card cx"><form id="fAdd" class="cx"><div class="row2"><select id="fCat" class="in">${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input id="fTitle" class="in" placeholder="اسم الملف — مثلاً: المخطط المعماري النهائي" maxlength="120"></div>
    <input id="fUrl" class="in" dir="ltr" placeholder="لينك جوجل درايف (Share ← Anyone with the link)"><textarea id="fNote" class="in" rows="2" placeholder="ملاحظة للعميل (اختياري)" maxlength="600"></textarea>
    <p class="hint" style="color:var(--mut);font-size:12.5px">ارفع الملف على Google Drive، واضغط Share ← خلّي الوصول «Anyone with the link» ← Copy link، والزقه هنا.</p><button class="btn btn-red sm" style="justify-self:start">➕ إضافة الملف</button></form></div>
  <div class="list" id="fl"></div>
  <h3 class="sec-t">💬 تعليقات العميل <span class="chip" id="cmc">…</span></h3><div class="cx" id="cms"><p class="empty">جارٍ التحميل…</p></div>`);
  $$('.in', host).forEach(i => i.style.cssText += ';padding:10px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--paper);width:100%;font:inherit');

  /* الحسابات — v19: كل قسم بيربط العميل بقسمه، والعميل بيشوف الأقسام اللي ربطته بس */
  const { isOwner: OWN, emp: EMP } = ctx || {}; const MODS = (EMP && EMP.mods) || [];
  const myD = myDeptOf(OWN, EMP); void MODS;
  const dOf = x => Array.isArray(x.depts) ? x.depts : ['الإشراف'];
  const setD = async (id, depts, extra = {}) => { await F.updateDoc(F.doc(db, 'customers', id), depts.length ? { depts, ...extra } : { clientNo: null, depts: [] }); };
  const paintAccs = async () => {
    let linked = [], cands = [];
    try { linked = (await F.getDocs(F.query(F.collection(db, 'customers'), F.where('clientNo', '==', c.no)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { $('#accs').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
    try { cands = (await F.getDocs(F.query(F.collection(db, 'customers'), F.where('clientNo', '==', null)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { }
    // استبعاد حسابات المالك والموظفين (والمربوط بعميل تاني مستبعد أصلاً)
    let staff = new Set(F.OWNER_UIDS); try { (await F.getDocs(F.collection(db, 'employees'))).docs.forEach(d => staff.add(d.id)); } catch (e) { } try { (await F.getDocs(F.collection(db, 'owners'))).docs.forEach(d => staff.add(d.id)); } catch (e) { }
    cands = cands.filter(x => !staff.has(x.id) && !/@shamrani-basma\.app$/i.test(x.email || ''));
    const phones = String(c.phones || '').split(/[^\d٠-٩]+/).map(norm).filter(x => x.length >= 9);
    const nm = String(c.name || '').trim().split(/\s+/)[0] || '';
    cands.forEach(x => { const m = reqMatch(x.linkReq, c); x.m = m; x.score = (m && m.ok ? 5 : m && (m.pOk || m.lOk) ? 3 : 0) + (phones.includes(norm(x.phone)) ? 2 : 0) + (nm && (x.name || '').includes(nm) ? 1 : 0); });
    cands.sort((a, b) => b.score - a.score);
    $('#accs').innerHTML = `${linked.length ? linked.map(x => `<div class="li"><span class="cno" style="background:#1f9d55">✓</span><div class="main"><b>${esc(x.name || 'بدون اسم')}</b><span dir="ltr" style="text-align:right">${esc(x.email || '')} ${x.phone ? '· ' + esc(x.phone) : ''}</span><span class="acc-dp">${DPS.map(([d, ic]) => { const on = dOf(x).includes(d), can = OWN || d === myD; return `<button type="button" class="dp-c ${on ? 'on' : ''}" ${can ? `data-dt="${esc(x.id)}" data-d="${d}"` : 'disabled'} title="${can ? (on ? 'فك الربط من ' : 'ربط بـ') + DN(d) : ''}">${ic} ${DN(d)} ${on ? '✓' : '＋'}</button>`; }).join('')}</span></div>${OWN || dOf(x).includes(myD) ? `<button class="btn btn-ghost sm" data-unlink="${esc(x.id)}" style="color:var(--red)">فك الربط${OWN ? '' : ' من ' + DN(myD)}</button>` : ''}</div>`).join('') : '<p class="empty" style="padding:6px">مفيش حساب مربوط بالملف ده لسه.</p>'}
      <div class="fld"><label>🔍 ربط حساب عميل — ابحث بالاسم أو الإيميل أو الكود</label><input id="aQ" class="in" placeholder="مثلاً: محمد، أو gmail، أو كود SH-7F3K2A" autocomplete="off"><div class="acc-res" id="aRes"></div><span class="hint" style="color:var(--mut);font-size:12px">كل الحسابات اللي مستنية بتظهر هنا (حتى من غير اسم أو جوال). ⭐ = رقم الجوال أو الاسم أو طلب الربط شبه بيانات العميل ده — وبيظهروا فوق. حسابات المالك والموظفين والمربوطة بعميل تاني مش بتظهر.</span></div>`;
    $$('.in', $('#accs')).forEach(i => i.style.cssText += ';padding:10px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--paper)');
    const q = s => String(s || '').toLowerCase();
    const paintRes = () => { const v = q($('#aQ').value.trim()); const L = cands.filter(x => !v ? true : (q(x.name) + ' ' + q(x.email) + ' ' + x.id.slice(0, 6).toLowerCase() + ' ' + norm(x.phone)).includes(v.replace(/^كود\s*/, '').replace(/^sh-?/, ''))).slice(0, v ? 12 : 30);
      $('#aRes').innerHTML = L.length ? L.map(x => `<div class="li"><span class="cno">${x.score ? '⭐' : '👤'}</span><div class="main"><b>${esc(x.name || 'بدون اسم')} <small style="color:var(--mut)">· كود SH-${esc(x.id.slice(0, 6).toUpperCase())}</small></b><span dir="ltr" style="text-align:right">${esc(x.email || '')} ${x.phone ? '· ' + esc(x.phone) : ''}</span>${x.linkReq && x.m && (x.m.pOk || x.m.lOk) ? reqTxt(x.linkReq, x.m) : ''}</div>${OWN ? DPS.map(([d, ic]) => `<span class="btn btn-ink sm" data-pick="${esc(x.id)}" data-d="${d}">🔗 ${ic} ${DN(d)}</span>`).join('') : `<span class="btn btn-ink sm" data-pick="${esc(x.id)}" data-d="${myD}">🔗 ربط بـ${DN(myD)}</span>`}</div>`).join('') : `<p class="empty" style="padding:8px">${v ? 'مفيش حساب بالبحث ده' : 'مفيش حسابات مستنية ربط'}</p>`;
      $$('[data-pick]', $('#aRes')).forEach(r => r.onclick = () => link(r.dataset.pick, r.dataset.d)); };
    $('#aQ').oninput = paintRes; paintRes();
    const link = async (id, d) => { const x = cands.find(y => y.id === id);
      if (!confirm(`تربط حساب «${x.name || x.email}» بملف ${c.no} — ${c.name} في قسم ${d}؟\nالعميل هيشوف بيانات ${d} للمشروع ده بس.`)) return;
      try { await F.updateDoc(F.doc(db, 'customers', id), { clientNo: c.no, clientName: c.name, linkedBy: me.uid, linkedAt: F.serverTimestamp(), depts: [d] }); toast('اتربط ✓'); paintAccs(); } catch (e) { toast(F.authMsg(e), 1); } };
    $$('[data-dt]', host).forEach(b => b.onclick = async () => { const x = linked.find(y => y.id === b.dataset.dt), d = b.dataset.d, cur = dOf(x), nx = cur.includes(d) ? cur.filter(y => y !== d) : [...cur, d];
      if (!nx.length && !confirm('ده آخر قسم — الحساب هيتفك من الملف خالص. تكمّل؟')) return; try { await setD(x.id, nx, { linkedBy: me.uid, linkedAt: F.serverTimestamp() }); toast(cur.includes(d) ? `اتفك من ${d} ✓` : `اتربط بـ${d} ✓`); paintAccs(); } catch (e) { toast(F.authMsg(e), 1); } });
    $$('[data-unlink]', host).forEach(b => b.onclick = async () => { const x = linked.find(y => y.id === b.dataset.unlink); if (!confirm(OWN ? 'فك ربط الحساب ده من الملف؟' : `فك ربط الحساب من ${myD}؟`)) return; try { await setD(x.id, OWN ? [] : dOf(x).filter(y => y !== myD)); toast('اتفك ✓'); paintAccs(); } catch (e) { toast(F.authMsg(e), 1); } });
  };
  paintAccs();

  /* الملفات */
  let files = [];
  const paintFiles = () => {
    $('#fl').innerHTML = files.length ? files.map(f => `<div class="li" data-sid="${esc(f.id)}" style="cursor:default;${f.hidden ? 'opacity:.5' : ''}"><div class="main"><b>${esc(CATS[f.cat] || f.cat)} — ${esc(f.title)}</b><span>${f.note ? esc(f.note.slice(0, 80)) + ' · ' : ''}${fmt(f.at)} ${f.byName ? '· ' + esc(f.byName) : ''}${f.at && Date.now() - ms(f.at) > 365 * 864e5 ? ' · <b style="color:var(--red)">أكتر من سنة (مش ظاهر للعميل)</b>' : ''}</span></div><a class="btn btn-ghost sm" href="${esc(f.url)}" target="_blank" rel="noopener">فتح</a><button class="btn btn-ghost sm" data-hide="${esc(f.id)}" title="إخفاء/إظهار للعميل">${f.hidden ? '🙈' : '👁'}</button>${isOwner || f.by === me.uid ? `<button class="btn btn-ghost sm" data-del="${esc(f.id)}" style="color:var(--red)">حذف</button>` : ''}</div>`).join('') : '<p class="empty">مفيش ملفات لسه</p>';
    $$('[data-del]', $('#fl')).forEach(b => b.onclick = async () => { if (!await ownerGuard({ F, toast, isOwner }, 'حذف الملف من صفحة العميل (الملف نفسه على درايف مش هيتمسح)')) return; try { await F.deleteDoc(F.doc(db, 'cfiles', b.dataset.del)); files = files.filter(f => f.id !== b.dataset.del); paintFiles(); } catch (e) { toast(F.authMsg(e), 1); } });
    $$('[data-hide]', $('#fl')).forEach(b => b.onclick = async () => { const f = files.find(x => x.id === b.dataset.hide); try { await F.updateDoc(F.doc(db, 'cfiles', f.id), { hidden: !f.hidden }); f.hidden = !f.hidden; paintFiles(); } catch (e) { toast(F.authMsg(e), 1); } });
  };
  try { files = (await F.getDocs(F.query(F.collection(db, 'cfiles'), F.where('clientNo', '==', c.no)))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.at) - ms(a.at)); } catch (e) { $('#fl').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; }
  paintFiles();
  // v19.21: «☑️ تحديد» الملفات + حذف (المالك)
  if (isOwner && ctx.SM && ctx.delDocs) ctx.SM.attach({ list: $('#fl'), noun: 'ملف متعلّم', actions: [{ l: '🗑 حذف', cls: 'd', run: async ids => { const ok = await ctx.delDocs('cfiles', ids, `حذف ${ids.length} ملف من صفحة العميل (الملفات نفسها على درايف مش هتتمسح): ${files.filter(f => ids.includes(f.id)).slice(0, 8).map(f => f.title).join('، ')}`); if (ok) { files = files.filter(f => !ids.includes(f.id)); paintFiles(); } return ok; } }] });
  $('#fAdd').onsubmit = async e => {
    e.preventDefault(); const url = $('#fUrl').value.trim(), title = $('#fTitle').value.trim();
    if (!/^https:\/\//.test(url)) return toast('حط لينك يبدأ بـ https://', 1); if (title.length < 2) return toast('اكتب اسم الملف', 1);
    const d = { clientNo: c.no, cat: $('#fCat').value, title, url: url.slice(0, 600), note: $('#fNote').value.trim().slice(0, 600), by: me.uid, byName: myName.slice(0, 60), at: F.serverTimestamp(), hidden: false };
    try { const r = await F.addDoc(F.collection(db, 'cfiles'), d); files.unshift({ id: r.id, ...d, at: Date.now() }); e.target.reset(); paintFiles(); toast('اتضاف ✓ — العميل يشوفه دلوقتي'); } catch (x) { toast(F.authMsg(x), 1); }
  };

  /* التعليقات */
  let cms = [];
  const load = async () => { try { cms = (await F.getDocs(F.query(F.collection(db, 'ccomments'), F.where('clientNo', '==', c.no)))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ms(a.at) - ms(b.at)); } catch (e) { $('#cms').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; } paintCm(); };
  const paintCm = () => {
    const byRef = {}; cms.forEach(m => { (byRef[m.ref] = byRef[m.ref] || []).push(m); });
    const refs = Object.keys(byRef).sort((a, b) => ms(byRef[b].slice(-1)[0].at) - ms(byRef[a].slice(-1)[0].at));
    $('#cmc').textContent = cms.length;
    $('#cms').innerHTML = refs.length ? refs.map(r => { const L = byRef[r], t = (L.find(x => x.refTitle) || {}).refTitle || r, unseen = L.some(x => x.from === 'c' && !x.seen);
      return `<div class="cm-th" data-ref="${esc(r)}" data-title="${esc(t)}"><b>${unseen ? '<span class="dot-new"></span> ' : ''}${r.startsWith('report:') ? '📋 تقرير' : '📁 ملف'} ${esc(t)}</b>${L.map(m => `<div class="m ${m.from === 's' ? 's' : ''}"><b>${esc(m.from === 's' ? (m.byName || 'الفريق') : (m.byName || 'العميل'))}</b>${nl(m.text)}<small>${fmt(m.at)}${m.from === 's' ? (m.seenC ? ' · ✓✓ العميل شافه' : ' · ✓ اتبعت') : ''}</small></div>`).join('')}<form><textarea rows="2" maxlength="1500" placeholder="اكتب ردك… بيظهر للعميل في صفحته"></textarea><button class="btn btn-red sm">رد</button></form></div>`; }).join('') : '<p class="empty">العميل لسه مكتبش تعليقات.</p>';
    $$('.cm-th', $('#cms')).forEach(th => $('form', th).onsubmit = async e => {
      e.preventDefault(); const ta = $('textarea', th), v = ta.value.trim(); if (!v) return;
      const d = { clientNo: c.no, uid: me.uid, ref: th.dataset.ref, refTitle: th.dataset.title.slice(0, 120), from: 's', text: v.slice(0, 1500), byName: myName.slice(0, 60), at: F.serverTimestamp(), seen: true, seenC: false };
      try { await F.addDoc(F.collection(db, 'ccomments'), d); ta.value = ''; toast('اتبعت ✓'); load(); } catch (x) { toast(F.authMsg(x), 1); }
    });
    cms.filter(m => m.from === 'c' && !m.seen).forEach(m => { m.seen = true; F.updateDoc(F.doc(db, 'ccomments', m.id), { seen: true }).catch(() => { }); });
  };
  load();
}
