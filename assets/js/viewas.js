// v19.3: «👁 شوف كموظف» — المالك بيفتح الموقع زي ما الموظف شايفه (عرض فقط) + «📜 آخر نشاط»
import * as F from './fb.js?v=19.30';
import { stOf } from './sup-task.js?v=19.30';
const { db } = F;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ms = x => (x && x.toMillis ? x.toMillis() : x && x.__ts ? x.__ts : (+x || 0));
const vaName = () => { try { return sessionStorage.getItem('sh.viewAsN') || 'الموظف'; } catch (e) { return 'الموظف'; } };
export const active = () => F.viewAs();

export function start(uid, name) { try { sessionStorage.setItem('sh.viewAs', uid); sessionStorage.setItem('sh.viewAsN', name || ''); } catch (e) { } location.href = 'portal.html'; }
export function stop() { try { sessionStorage.removeItem('sh.viewAs'); sessionStorage.removeItem('sh.viewAsN'); } catch (e) { } location.href = 'portal.html'; }

const sheet = (html) => { const w = document.createElement('div'); w.className = 'va-ov'; w.innerHTML = `<div class="va-sh" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(w);
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-x]')) w.remove(); }); return w; };

// اختيار الموظف
export async function pick() {
  const w = sheet(`<div class="va-hd"><b>👁 شوف كموظف</b><button type="button" class="btn btn-ghost sm" data-x>✕</button></div><p class="va-sub">اختار الموظف — هتشوف الموقع زي ما هو شايفه بالظبط (عرض فقط، مفيش حاجة هتتحفظ).</p><input class="in" id="vaQ" placeholder="🔍 ابحث بالاسم أو القسم"><div class="va-l" id="vaL"><p class="empty">جارٍ التحميل…</p></div>`);
  let L = []; try { L = (await F.getDocs(F.collection(db, 'employees'))).docs.map(d => ({ id: d.id, ...d.data() })).filter(e => e.active !== false).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar')); } catch (e) { w.querySelector('#vaL').innerHTML = `<p class="empty">${esc(F.authMsg(e))}</p>`; return; }
  const paint = () => { const q = w.querySelector('#vaQ').value.trim(); const V = L.filter(e => !q || `${e.name} ${e.dept} ${e.jobTitle || ''}`.includes(q));
    w.querySelector('#vaL').innerHTML = V.map(e => `<button type="button" class="va-e" data-va="${esc(e.id)}" data-n="${esc(e.name || '')}">${e.photoSm || e.photo ? `<img src="${esc(e.photoSm || e.photo)}" alt="">` : '<i>👤</i>'}<span><b>${esc(e.name || 'بدون اسم')}</b><small>${esc([e.dept, e.mgr ? '👔 مدير ' + e.mgr : '', e.jobTitle].filter(Boolean).join(' · '))}</small></span><em>👁</em></button>`).join('') || '<p class="empty">مفيش موظفين</p>'; };
  w.querySelector('#vaQ').oninput = paint; paint(); w.querySelector('#vaQ').focus();
  w.querySelector('#vaL').onclick = e => { const b = e.target.closest('[data-va]'); if (b) start(b.dataset.va, b.dataset.n); };
}

// آخر نشاط: من سجل الطلبات + تقارير الإشراف
export async function activity(uid, name) {
  const w = sheet(`<div class="va-hd"><b>📜 آخر نشاط — ${esc(name)}</b><button type="button" class="btn btn-ghost sm" data-x>✕</button></div><div class="va-l" id="vaA"><p class="empty">جارٍ التحميل…</p></div>`);
  const A = [];
  try { (await F.getDocs(F.query(F.collection(db, 'tasks'), F.limit(800)))).docs.forEach(d => { const t = d.data(); (t.log || []).forEach(l => { if (l.by !== uid) return; const st = l.status ? stOf({ status: l.status }) : null;
      A.push({ at: +l.at || 0, ic: st ? st[0] : '📝', tx: l.note ? l.note : st ? `غيّر الحالة ← ${st[1]}` : 'حدّث الطلب', sub: `${t.stage || ''}${t.reqNo ? ' ' + t.reqNo : ''} — ${t.clientName || ''} ${t.code || ''}`, url: 'supervision.html#t/' + d.id }); }); }); } catch (e) { }
  try { (await F.getDocs(F.query(F.collection(db, 'reports'), F.where('by', '==', uid)))).docs.forEach(d => { const r = d.data(); A.push({ at: ms(r.at) || ms(r.upd), ic: '📋', tx: `${r.draft ? 'بدأ' : 'عمل'} تقرير إشراف ${r.irNo || ''}`, sub: `${r.clientName || r.project || ''}${r.type ? ' · ' + r.type : ''}`, url: 'report/?id=' + d.id }); }); } catch (e) { }
  A.sort((a, b) => b.at - a.at);
  const when = t => t ? new Date(t).toLocaleString('ar-SA', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  w.querySelector('#vaA').innerHTML = A.slice(0, 50).map(a => `<a class="va-a" href="${esc(a.url)}"><i>${a.ic}</i><span><b>${esc(a.tx)}</b><small>${esc(a.sub)}</small></span><time>${esc(when(a.at))}</time></a>`).join('') || '<p class="empty">لسه مفيش نشاط مسجّل للموظف ده.</p>';
}

// الشريط الأصفر فوق
export function banner() { const uid = active(); if (!uid || document.getElementById('vaBar')) return; const n = vaName();
  const b = document.createElement('div'); b.id = 'vaBar'; b.className = 'va-bar'; b.innerHTML = `<b>👁 بتشوف كـ ${esc(n)} — عرض فقط</b><span style="flex:1"></span><button type="button" class="btn btn-ghost sm" id="vaAct">📜 آخر نشاط</button><button type="button" class="btn btn-ink sm" id="vaOut">⬅ رجوع لحسابي</button>`;
  document.body.prepend(b); document.body.classList.add('va-on');
  b.querySelector('#vaAct').onclick = () => activity(uid, n); b.querySelector('#vaOut').onclick = stop;
  // أي زرار بيكتب هيترفض — نوضّحها بتنبيه بدل الخطأ
  window.addEventListener('unhandledrejection', e => { if (e.reason && e.reason.code === 'view-only') { e.preventDefault(); toastRO(); } });
}
let tro = 0; export function toastRO() { if (Date.now() - tro < 1500) return; tro = Date.now(); let t = document.getElementById('vaT'); if (!t) { t = document.createElement('div'); t.id = 'vaT'; t.className = 'va-t'; document.body.appendChild(t); } t.textContent = '👁 وضع المراقبة — عرض فقط'; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1800); }

// بيتنادى من صفحة الموظف: لو المالك في وضع المراقبة ⇒ نرجّع بيانات الموظف بدل المالك
export async function resolve(u, isOwner) { const uid = active(); if (!isOwner || !uid) { if (uid && !isOwner) { try { sessionStorage.removeItem('sh.viewAs'); } catch (e) { } } return null; }
  try { const s = await F.getDoc(F.doc(db, 'employees', uid)); if (!s.exists()) return null; const emp = { id: s.id, ...s.data() };
    return { emp, me: { uid, email: emp.email || '', displayName: emp.name || '', photoURL: '', real: u } }; } catch (e) { return null; } }
