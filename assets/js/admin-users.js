// v20.1: «👤 المستخدمين» — حسابات العملاء المسجّلة بس (من غير الموظفين)
// العدد · الأحياء · الدول · بحث وفلاتر · تنزيل إكسل · فتح الحساب: البيانات، الأقسام اللي بيشوفها، كلمة سر جديدة، إيقاف، حذف
import * as PR from './pwreset.js?v=20.41';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const ms = x => (x && x.toMillis ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : (+x || 0));
const dt = x => { const t = ms(x); return t ? new Date(t).toLocaleDateString('ar-SA-u-nu-latn', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'; };
const rel = x => { const t = ms(x); if (!t) return '—'; const m = (Date.now() - t) / 6e4; return m < 2 ? 'دلوقتي' : m < 60 ? `من ${Math.round(m)} دقيقة` : m < 1440 ? `من ${Math.round(m / 60)} ساعة` : m < 2880 ? 'امبارح' : dt(t); };
const AR_RG = (() => { try { return new Intl.DisplayNames(['ar'], { type: 'region' }); } catch (e) { return null; } })();
const ccName = k => ({ SA: 'السعودية', AE: 'الإمارات', US: 'أمريكا', GB: 'بريطانيا' })[k] || (k && k.length === 2 && k !== 'XX' && AR_RG ? (AR_RG.of(k.toUpperCase()) || k) : 'غير معروف');
const flag = cc => cc && cc.length === 2 && cc !== 'XX' ? String.fromCodePoint(...[...cc.toUpperCase()].map(ch => 127397 + ch.charCodeAt(0))) : '🌐';
const PH_CC = [['966', 'SA'], ['971', 'AE'], ['965', 'KW'], ['974', 'QA'], ['973', 'BH'], ['968', 'OM'], ['962', 'JO'], ['20', 'EG'], ['963', 'SY'], ['961', 'LB'], ['964', 'IQ'], ['967', 'YE'], ['249', 'SD'], ['92', 'PK'], ['91', 'IN'], ['1', 'US'], ['44', 'GB']];
const ccOfPhone = p => { let d = toEn(p).replace(/\D/g, ''); if (!d) return ''; if (/^05\d{8}$/.test(d) || /^5\d{8}$/.test(d)) return 'SA'; if (/^01[0125]\d{8}$/.test(d)) return 'EG'; d = d.replace(/^00/, ''); const m = PH_CC.find(([k]) => d.startsWith(k) && d.length > k.length + 6); return m ? m[1] : ''; };
const DEPTS = [['الإشراف', '📋 تقارير الإشراف'], ['الإنشائي', '🏛 الإتمام'], ['المعماري', '📐 المعماري']];
const nz = s => toEn(String(s || '')).toLowerCase().replace(/[\s\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const distOf = (c, CL) => { const f = c.clientNo != null && CL[c.clientNo]; let d = (f && f.district) || c.city || ''; d = String(d).replace(/^(حي|الرياض\s*[-–،,]?\s*)\s*/g, '').replace(/[،,\-–]\s*الرياض$/, '').trim(); return d; };

export async function vUsers(mp, ctx) {
  const { F, db, toast } = ctx;
  mp.innerHTML = `<h2>👤 المستخدمين</h2><p class="desc">حسابات العملاء المسجّلة على الموقع (من غير الموظفين) — العدد، الحي، الدولة، والتحكم في كل حساب.</p><div id="usB"><p class="empty">جارٍ التحميل…</p></div>`;
  let L = [], CL = {}, CC = {};
  try {
    const staff = new Set(F.OWNER_UIDS || []);
    const [cs, es, cl, ow] = await Promise.all([F.getDocs(F.collection(db, 'customers')), F.getDocs(F.collection(db, 'employees')).catch(() => ({ docs: [] })), F.getDocs(F.collection(db, 'clients')).catch(() => ({ docs: [] })), F.getDocs(F.collection(db, 'owners')).catch(() => ({ docs: [] }))]);
    es.docs.forEach(d => staff.add(d.id)); ow.docs.forEach(d => staff.add(d.id));
    cl.docs.forEach(d => { const x = d.data(); CL[x.no != null ? x.no : d.id] = x; });
    L = cs.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !staff.has(x.id) && !/@shamrani-basma\.app$/i.test(x.email || ''));
    try { const vs = await F.getDocs(F.query(F.collection(db, 'visitors'), F.where('cust', '>', ''))); vs.docs.forEach(d => { const v = d.data(); if (v.cust && v.cc && !CC[v.cust]) CC[v.cust] = { cc: v.cc, city: v.city || '', dev: v.os || v.dev || '' }; }); } catch (e) { console.warn('vis', e); }
  } catch (e) { $('#usB', mp).innerHTML = `<p class="empty">${esc(F.authMsg ? F.authMsg(e) : e)}</p>`; return; }
  L.forEach(c => { c._d = distOf(c, CL); const g = CC[c.id]; c._cc = (g && g.cc) || ccOfPhone(c.phone); c._gcity = g ? g.city : ''; c._dev = g ? g.dev : ''; c._u = PR.userOf(c); });
  L.sort((a, b) => ms(b.at) - ms(a.at));
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const N = { all: L.length, lk: L.filter(c => c.clientNo != null).length, nl: L.filter(c => c.clientNo == null).length, nw: L.filter(c => ms(c.at) >= +m0).length, off: L.filter(c => c.disabled).length };
  const bars = (M, lab) => { const E = Object.entries(M).sort((a, b) => (a[0] === '' ? 1 : 0) - (b[0] === '' ? 1 : 0) || b[1] - a[1]).slice(0, 10); const mx = Math.max(1, ...E.map(e => e[1]));
    return E.length ? E.map(([k, n]) => `<div class="us-br${k ? '' : ' un'}"><span>${k ? lab(k) : 'غير محدد'}</span><i style="width:${Math.max(3, n / mx * 100)}%"></i><em>${n}</em></div>`).join('') : '<p class="empty">مفيش بيانات</p>'; };
  const DM = {}, CM = {}; L.forEach(c => { DM[c._d] = (DM[c._d] || 0) + 1; CM[c._cc || ''] = (CM[c._cc || ''] || 0) + 1; });
  let ty = 'all';
  $('#usB', mp).innerHTML = `<div class="us-tl"><div class="us-t r"><b>${N.all}</b><span>كل المستخدمين</span></div><div class="us-t"><b>${N.lk}</b><span>🔗 مربوطين بملف</span></div><div class="us-t"><b>${N.nl}</b><span>⏳ مش مربوطين</span></div><div class="us-t"><b>${N.nw}</b><span>🆕 اتسجّلوا الشهر ده</span></div></div>
    <div class="us-g2"><div class="us-cd"><h3>📍 الأحياء</h3>${bars(DM, k => esc(k))}</div><div class="us-cd"><h3>🌍 الدول</h3>${bars(CM, k => flag(k) + ' ' + esc(ccName(k)))}</div></div>
    <div class="us-fl"><input id="usQ" placeholder="🔍 ابحث بالاسم أو اسم المستخدم أو الجوال أو الإيميل أو الحي"><span id="usTy">${[['all', 'الكل', N.all], ['lk', 'مربوطين', N.lk], ['nl', 'مش مربوطين', N.nl], ['nw', 'جداد', N.nw]].concat(N.off ? [['off', 'موقوفين', N.off]] : []).map(([k, t, n]) => `<button type="button" data-ty="${k}" class="${k === ty ? 'on' : ''}">${t} ${n}</button>`).join('')}</span><button type="button" id="usXl">⬇ إكسل</button></div>
    <div class="us-tw"><table class="us-tb"><thead><tr><th>الاسم</th><th>اسم المستخدم / الإيميل</th><th>الجوال</th><th>الحي</th><th>الدولة</th><th>اتسجّل</th><th>آخر دخول</th><th></th></tr></thead><tbody id="usR"></tbody></table></div>`;
  const filt = () => { const t = nz($('#usQ', mp).value); return L.filter(c => (ty === 'all' || (ty === 'lk' ? c.clientNo != null : ty === 'nl' ? c.clientNo == null : ty === 'off' ? c.disabled : ms(c.at) >= +m0)) && (!t || [c.name, c._u, c.phone, c.email, c._d, c.clientNo, c.clientName].some(v => nz(v).includes(t)))); };
  const paint = () => { const R = filt();
    $('#usR', mp).innerHTML = R.length ? R.map(c => `<tr data-u="${esc(c.id)}"${c.disabled ? ' class="off"' : ''}><td><b>${esc(c.name || 'بدون اسم')}</b><small>${c.disabled ? '⏸ موقوف · ' : ''}${c.clientNo != null ? 'ملف ' + esc(c.clientNo) : 'مش مربوط'}</small></td>
      <td dir="ltr">${c._u ? '👤 ' + esc(c._u) : esc(c.email || '—')}${c.via === 'google' ? ' · Google' : ''}</td><td dir="ltr">${esc(c.phone || '—')}</td><td>${esc(c._d || '—')}</td><td title="${esc(ccName(c._cc))}">${flag(c._cc)}</td><td>${dt(c.at)}</td><td>${rel(c.upd)}</td>
      <td class="us-ac"><button type="button" data-k="pw" title="كلمة سر جديدة">🔑</button><button type="button" data-k="v" title="الحساب">👁</button><button type="button" data-k="del" title="حذف">🗑</button></td></tr>`).join('') : '<tr><td colspan="8" class="empty">مفيش نتايج</td></tr>';
    $$('#usR tr[data-u]', mp).forEach(tr => { const c = L.find(x => x.id === tr.dataset.u); tr.querySelectorAll('[data-k]').forEach(b => b.onclick = e => { e.stopPropagation(); act(c, b.dataset.k); }); tr.onclick = () => act(c, 'v'); }); };
  const pctx = { F, db, toast, me: ctx.me ? ctx.me() : F.auth.currentUser, byName: 'المالك' };
  const op = async (c, o) => { const r = await F.addDoc(F.collection(db, 'pwReset'), { by: 'admin', op: o, uid: c.id, byUid: (F.auth.currentUser || {}).uid || '', byName: 'المالك', at: Date.now(), st: 'new' }); return PR.waitDone(F, db, r.id); };
  const act = async (c, k) => {
    if (k === 'pw') return PR.adminSheet(c, pctx);
    if (k === 'del') { if (!confirm(`حذف حساب «${c.name || c._u || ''}» نهائياً؟\nالعميل مش هيقدر يدخل بالحساب ده تاني (ملفات مشروعه وتقاريره مش هتتمسح).`)) return;
      toast('جارٍ الحذف… (سكربت جوجل بيطبّقه خلال دقيقة)'); try { const d = await op(c, 'delete'); if (d.st === 'ok') { L = L.filter(x => x.id !== c.id); paint(); toast('اتحذف الحساب ✓'); $('.pr-ov') && $('.pr-ov').remove(); } else toast(d.st === 'wait' ? 'الطلب اتسجّل بس السكربت لسه ماطبّقهوش — اتأكد إنه متحدّث وشغّال' : PR.msgOf(d.st) + (d.msg ? ' — ' + d.msg : ''), 1); } catch (e) { toast(F.authMsg(e), 1); } return; }
    sheet(c); };
  const sheet = c => { const f = c.clientNo != null ? CL[c.clientNo] : null, nos = (c.clientNos && c.clientNos.length ? c.clientNos : c.clientNo != null ? [c.clientNo] : []), dp = Array.isArray(c.depts) ? c.depts : ['الإشراف'];
    const ov = document.createElement('div'); ov.className = 'pr-ov'; ov.innerHTML = `<div class="pr-sh us-sh"><button type="button" class="pr-x">✕</button><h3>👁 ${esc(c.name || 'بدون اسم')}${c.disabled ? ' <span class="us-tg off">⏸ موقوف</span>' : ''}</h3>
      <dl class="pr-kv"><dt>اسم المستخدم</dt><dd dir="ltr">${c._u ? '👤 ' + esc(c._u) : '—'}</dd>${c.email && !c.email.endsWith(PR.CDOM) ? `<dt>الإيميل</dt><dd dir="ltr">${esc(c.email)}</dd>` : ''}<dt>طريقة الدخول</dt><dd>${c.via === 'google' ? 'Google' : c._u ? 'اسم مستخدم وكلمة سر' : 'إيميل وكلمة سر'}</dd>
        <dt>الجوال</dt><dd dir="ltr">${esc(c.phone || '—')}</dd><dt>الحي</dt><dd>${esc(c._d || '—')}</dd><dt>الدولة</dt><dd>${flag(c._cc)} ${esc(ccName(c._cc))}${c._gcity ? ' · ' + esc(c._gcity) : ''}${c._dev ? ' · ' + esc(c._dev) : ''}</dd>
        <dt>الملفات</dt><dd>${nos.length ? nos.map(n => `ملف ${esc(n)}${CL[n] && CL[n].name ? ' · ' + esc(CL[n].name) : ''}`).join('<br>') : 'مش مربوط'}${c.linkVia ? ` <small>(${c.linkVia === 'id' ? 'برقم الهوية' : 'برقم الرخصة'})</small>` : ''}</dd>
        <dt>اتسجّل</dt><dd>${dt(c.at)}</dd><dt>آخر دخول</dt><dd>${rel(c.upd)}</dd>${c.pwAt ? `<dt>آخر تغيير لكلمة السر</dt><dd>${dt(c.pwAt)} · ${esc(c.pwBy || '')}</dd>` : ''}</dl>
      <b class="us-pt">🛡 الصلاحيات — بيشوف إيه من ملفه</b><div class="us-pm">${DEPTS.map(([k, t]) => { const on = nos.length && dp.includes(k); return `<label class="${on ? 'y' : 'n'}"><input type="checkbox" data-dp="${k}" ${on ? 'checked' : ''} ${nos.length ? '' : 'disabled'}> ${t}</label>`; }).join('')}</div>
      ${nos.length ? '' : '<p class="pr-nt">الحساب مش مربوط بملف — مش بيشوف أي تقارير لحد ما يتربط (من صفحة الإشراف).</p>'}
      <div class="us-bt"><button type="button" class="rd" data-b="pw">🔑 كلمة سر جديدة</button><button type="button" data-b="sv" ${nos.length ? '' : 'disabled'}>🛡 حفظ الصلاحيات</button><button type="button" data-b="dis">${c.disabled ? '▶ تفعيل الحساب' : '⏸ إيقاف الحساب'}</button><button type="button" class="dl" data-b="del">🗑 حذف الحساب</button></div><p class="pr-m" id="usM"></p></div>`;
    document.body.appendChild(ov); const close = () => ov.remove(); ov.querySelector('.pr-x').onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
    $$('[data-dp]', ov).forEach(x => x.onchange = () => x.parentElement.className = x.checked ? 'y' : 'n');
    const m = $('#usM', ov), B = k => ov.querySelector(`[data-b="${k}"]`);
    B('pw').onclick = () => { close(); PR.adminSheet(c, pctx); };
    B('del').onclick = () => act(c, 'del');
    B('sv').onclick = async () => { const d = $$('[data-dp]', ov).filter(x => x.checked).map(x => x.dataset.dp); if (!d.length && !confirm('مفيش ولا قسم متعلّم — العميل مش هيشوف أي حاجة. تكمّل؟')) return;
      try { await F.updateDoc(F.doc(db, 'customers', c.id), { depts: d }); c.depts = d; m.className = 'pr-m ok'; m.textContent = '✓ اتحفظت الصلاحيات'; } catch (e) { m.className = 'pr-m bad'; m.textContent = F.authMsg(e); } };
    B('dis').onclick = async () => { const o = c.disabled ? 'enable' : 'disable'; if (o === 'disable' && !confirm(`إيقاف حساب «${c.name || ''}»؟ مش هيقدر يدخل لحد ما تفعّله تاني.`)) return;
      const b = B('dis'); b.disabled = true; m.className = 'pr-m'; m.textContent = 'جارٍ التطبيق… (خلال دقيقة)';
      try { const d = await op(c, o); if (d.st === 'ok') { c.disabled = o === 'disable'; close(); paint(); toast(c.disabled ? 'اتوقف الحساب ✓' : 'اتفعّل الحساب ✓'); return; } m.className = 'pr-m bad'; m.textContent = d.st === 'wait' ? 'الطلب اتسجّل بس السكربت لسه ماطبّقهوش' : PR.msgOf(d.st) + (d.msg ? ' — ' + d.msg : ''); } catch (e) { m.className = 'pr-m bad'; m.textContent = F.authMsg(e); }
      b.disabled = false; }; };
  $('#usQ', mp).oninput = paint;
  $$('#usTy [data-ty]', mp).forEach(b => b.onclick = () => { ty = b.dataset.ty; $$('#usTy [data-ty]', mp).forEach(x => x.classList.toggle('on', x === b)); paint(); });
  $('#usXl', mp).onclick = () => { const R = filt(), q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['الاسم', 'اسم المستخدم', 'الإيميل', 'الجوال', 'الحي', 'الدولة', 'الملف', 'طريقة الدخول', 'تاريخ التسجيل', 'آخر دخول', 'الحالة']].concat(R.map(c => [c.name, c._u, c.email && !c.email.endsWith(PR.CDOM) ? c.email : '', c.phone, c._d, ccName(c._cc), (c.clientNos && c.clientNos.length ? c.clientNos : c.clientNo != null ? [c.clientNo] : []).join(' / '), c.via === 'google' ? 'Google' : 'كلمة سر', dt(c.at), dt(c.upd), c.disabled ? 'موقوف' : 'نشط']));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = `المستخدمين-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); };
  paint();
}
