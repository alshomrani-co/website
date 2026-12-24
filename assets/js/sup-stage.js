// v17.6: «📊 حسب المرحلة» — اختار مرحلة وشوف مين خلص · مين شغال · مين لسه
import * as SXL from './sup-xl.js?v=20.56';
import * as CD from './sup-codes.js?v=20.56';
import * as TK from './sup-task.js?v=20.56';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
const STAGES = SXL.STAGE_COLS.map(([, k]) => k);
// المجموعات: «قبل صب سقف الدور …» و«نهاية العظم — …» إلخ
const famOf = k => /^قبل صب سقف/.test(k) ? 'قبل صب السقف' : k.includes(' — ') ? k.split(' — ')[0] : '';
const FAMS = [...new Set(STAGES.map(famOf).filter(Boolean))];
const keysOf = (c, k) => Object.keys(c.stages || {}).filter(x => x === k || x.startsWith(k + ' (رخصة'));
const GRP = { done: ['✅', 'تم الإنجاز'], work: ['⏳', 'قيد التنفيذ'], none: ['⬜', 'لم يبدأ'] };

export async function vByStage(host, ctx) {
  const { F, db, toast } = ctx; let sel = localStorage.getItem('sh.byStage') || 'مرحلة الإشغال / الشهادة', tab = 'work', yr = '', dist = '', q = '', showNone = false;
  host.innerHTML = `<div class="hello"><div><h1>📊 المتابعة حسب المرحلة</h1><p>اختر مرحلةً لعرض العملاء الذين أنجزوها، والجاري العمل عليها، والتي لم تبدأ بعد. تعرض الصفحة الأعمال المسجّلة من خلال التطبيق فقط.</p></div><button class="btn btn-ghost" id="bsXl">⬇ تنزيل ملف Excel</button></div>
    <div class="bs-f card"><div class="fld"><label>المرحلة</label><select class="in" id="bsS">${STAGES.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}<optgroup label="كل الأدوار">${FAMS.map(f => `<option value="g:${esc(f)}">${esc(f)} — كل الأدوار</option>`).join('')}</optgroup></select></div>
      <div class="fld"><label>السنة</label><select class="in" id="bsY"><option value="">الكل</option></select></div><div class="fld"><label>الحي</label><select class="in" id="bsD"><option value="">الكل</option></select></div><div class="fld"><label>البحث</label><input class="in" id="bsQ" placeholder="ابحث بالاسم أو الرقم"></div></div>
    <div class="bs-sum" id="bsSum"></div><div class="fl-tabs bs-tabs" id="bsT"></div><div class="fl-board" id="bsB"><p class="empty">جارٍ التحميل…</p></div>
    <p style="text-align:center;margin-top:12px"><button class="btn btn-ghost" id="bsNone">إظهار العملاء الذين لم يبدأ العمل عليهم</button></p>`;
  const $ = s => host.querySelector(s); $('#bsS').value = sel; if ($('#bsS').value !== sel) { sel = STAGES[0]; $('#bsS').value = sel; }
  let C = [], T = {}; try { C = await ctx.loadClients(); } catch (e) { $('#bsB').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  try { (await F.getDocs(F.query(F.collection(db, 'tasks'), F.limit(1500)))).docs.forEach(d => { const t = { id: d.id, ...d.data() }; if (t.archived) return; (T[t.clientNo] = T[t.clientNo] || {})[t.stage] = t; }); } catch (e) { }
  const yrs = [...new Set(C.map(c => CD.yearOf ? CD.yearOf(c) : String(CD.label(c)).split('/')[0]).filter(Boolean))].sort().reverse(); $('#bsY').innerHTML += yrs.map(y => `<option>${esc(y)}</option>`).join('');
  const ds = [...new Set(C.map(c => (c.district || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')); $('#bsD').innerHTML += ds.map(d => `<option>${esc(d)}</option>`).join('');
  // حالة مرحلة واحدة لعميل
  const one = (c, k) => { const t = (T[c.no] || {})[k], vs = keysOf(c, k).map(x => c.stages[x]).filter(v => v != null && v !== ''), col = (c.stageColors || {})[k];
    // v18: الصفحة بتتملي من شغل التطبيق بس (طلبات متابعة) — أرقام الإكسل القديمة بتفضل في ملف العميل ومابتتحسبش هنا
    if (t) return { g: TK.isDone(t.status) ? 'done' : 'work', t, v: t.reqNo || '' };
    void vs; void col; return { g: 'none' }; };
  const stOf = c => { if (!sel.startsWith('g:')) return one(c, sel); const f = sel.slice(2), ks = STAGES.filter(k => famOf(k) === f), R = ks.map(k => ({ k, ...one(c, k) }));
    const has = R.filter(r => r.g !== 'none'); if (!has.length) return { g: 'none' }; return { g: has.some(r => r.g === 'work') ? 'work' : 'done', v: has.map(r => `${r.k.split(' — ')[1] || r.k.replace('قبل صب سقف ', '')}: ${r.v || ''}`).join(' · '), t: (has.find(r => r.t) || {}).t }; };
  let rows = [];
  const paint = () => {
    rows = C.filter(c => (!yr || String(CD.label(c)).startsWith(yr + '/') || CD.codesOf(c).some(k => k.startsWith(yr + '/'))) && (!dist || (c.district || '').trim() === dist) && (!q || norm(`${CD.codesOf(c).join(' ')} ${c.name}`).includes(norm(q)))).map(c => ({ c, s: stOf(c) }));
    const G = { done: [], work: [], none: [] }; rows.forEach(r => G[r.s.g].push(r));
    $('#bsSum').innerHTML = `<b>${esc(sel.replace(/^g:/, '') + (sel.startsWith('g:') ? ' — كل الأدوار' : ''))}:</b> ${Object.entries(GRP).map(([k, [i, l]]) => `<span>${i} ${l} <i>${G[k].length}</i></span>`).join(' · ')}`;
    const GV = Object.fromEntries(Object.entries(GRP).filter(([k]) => k !== 'none' || showNone)); if (!GV[tab]) tab = 'work'; if (!G[tab].length && tab !== 'none') tab = G.work.length ? 'work' : G.done.length ? 'done' : tab;
    $('#bsNone').textContent = showNone ? 'إخفاء العملاء الذين لم يبدأ العمل عليهم' : 'إظهار العملاء الذين لم يبدأ العمل عليهم';
    $('#bsT').innerHTML = Object.entries(GV).map(([k, [i, l]]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${i} ${l} <i>${G[k].length}</i></button>`).join('');
    const card = ({ c, s }, g) => `<div class="fl-c" data-no="${c.no}"><a class="fl-m" href="#c/${c.no}"><span class="cno yc">${esc(CD.label(c))}</span><b>${esc(c.name)}</b><span>${esc([c.type, c.district].filter(Boolean).join(' · '))}</span>${s.v ? `<span class="fl-s">رقم الطلب: <b dir="ltr">${esc(s.v)}</b></span>` : ''}${s.t ? `<span class="fl-s">${TK.stOf(s.t)[0]} ${TK.stOf(s.t)[1]}${s.t.toName ? ' · مع ' + esc(s.t.toName) : ''}</span>` : ''}</a>${g === 'none' && !sel.startsWith('g:') ? '<div class="fl-a"><button class="btn btn-ghost sm" data-ask>↪️ إسناد إلى موظف</button></div>' : ''}</div>`;
    $('#bsB').innerHTML = Object.entries(GV).map(([k, [i, l]]) => { const L = G[k].slice(0, 300); return `<section class="fl-col ${k === tab ? 'on' : ''}"><h3>${i} ${l} <i>${G[k].length}</i></h3>${L.length ? L.map(r => card(r, k)).join('') + (G[k].length > 300 ? `<p class="hint">… و${G[k].length - 300} آخرون — استخدم البحث أو التصفية</p>` : '') : `<p class="empty">${k === 'none' ? 'لا يوجد عملاء' : 'لا توجد أعمال مسجّلة في هذه المرحلة حتى الآن'}</p>`}</section>`; }).join('');
  };
  $('#bsS').onchange = e => { sel = e.target.value; try { localStorage.setItem('sh.byStage', sel); } catch (x) { } paint(); };
  $('#bsY').onchange = e => { yr = e.target.value; paint(); }; $('#bsD').onchange = e => { dist = e.target.value; paint(); }; $('#bsQ').oninput = e => { q = e.target.value.trim(); paint(); };
  $('#bsNone').onclick = () => { showNone = !showNone; if (showNone) tab = 'none'; paint(); };
  $('#bsT').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; paint(); } };
  $('#bsB').onclick = e => { const b = e.target.closest('[data-ask]'); if (!b) return; e.preventDefault(); const c = C.find(x => x.no === +b.closest('[data-no]').dataset.no); if (c) TK.forwardModal(c, sel, '', { ...ctx, code: CD.label(c), done: () => vByStage(host, ctx) }); };
  $('#bsXl').onclick = async () => { const { xlsx, download } = await import('./xlsx.js?v=20.56'); const data = [['الحالة', 'رقم العميل', 'الاسم', 'النوع', 'الحي', 'رقم الطلب', 'الموظف']]; rows.forEach(({ c, s }) => data.push([GRP[s.g][1], CD.label(c), c.name || '', c.type || '', c.district || '', s.v || '', (s.t && s.t.toName) || ''])); download(await xlsx(data, { sheet: 'المرحلة' }), `حسب-المرحلة-${sel.replace(/^g:/, '').replace(/[\\/:*?"<>|]/g, '-')}.xlsx`); toast('تم التنزيل ✓'); };
  paint();
}
