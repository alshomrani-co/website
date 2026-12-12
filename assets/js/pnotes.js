// v19.5: «📝 نوتتي» — نوتة خاصة لكل حساب (محدش يشوفها غير صاحبها) تسجّل فيها الشغل اللي هتعمله بعدين
// ⭐ مهم · 📅 تاريخ · 🔗 عميل · ☐ اتعملت · ✏️ تعديل · 🗑 مسح — ومحفوظة على الحساب (موبايل وكمبيوتر)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ms = x => (x && x.toMillis ? x.toMillis() : x && x.__ts ? x.__ts : (+x || 0));
const clientsCache = () => { try { const c = JSON.parse(localStorage.getItem('sh.clients2') || 'null'); return (c && c.list) || []; } catch (e) { return []; } };
const cLabel = c => { const k = (c.codes && c.codes[0]) || (c.year && c.n != null ? `${c.year}/${c.n}` : '') || ''; return `${k ? k + ' — ' : ''}${c.name || ''}`.trim(); };
const ROOT = new URL('../../', import.meta.url).href;
const dayTxt = d => { if (!d) return ''; const t = today(); if (d === t) return 'النهارده'; const x = new Date(d + 'T00:00'), n = new Date(t + 'T00:00'), df = Math.round((x - n) / 864e5); return df === 1 ? 'بكرة' : df === -1 ? 'امبارح' : df < 0 ? `فات ${-df} يوم` : x.toLocaleDateString('ar-SA', { weekday: 'short', day: 'numeric', month: 'short' }); };

export function mountNotes(anchor, ctx) {
  if (!anchor || !ctx || !ctx.me) return; const { F, db, me } = ctx; const host = anchor.parentElement; if (!host || host.querySelector('.pn-btn')) return;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pn-btn'; btn.title = 'نوتتي — الشغل اللي هتعمله بعدين'; btn.setAttribute('aria-label', 'نوتتي'); btn.innerHTML = '📝<i hidden></i>'; anchor.before(btn);
  let L = [], ok = true;
  const col = () => F.collection(db, 'pnotes');
  const load = async () => { try { const s = await F.getDocs(F.query(col(), F.where('uid', '==', me.uid))); L = s.docs.map(d => ({ id: d.id, ...d.data() })); ok = true; } catch (e) { ok = false; L = []; } badge(); return L; };
  const open = () => L.filter(n => !n.done), late = () => open().filter(n => n.due && n.due <= today());
  const badge = () => { const n = open().length, i = btn.querySelector('i'); i.hidden = !n; i.textContent = n > 99 ? '99+' : n; btn.classList.toggle('late', late().length > 0); };
  const sort = A => A.sort((a, b) => (b.imp ? 1 : 0) - (a.imp ? 1 : 0) || ((a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0) || ms(b.at) - ms(a.at));
  const row = n => { const lt = !n.done && n.due && n.due <= today(); return `<div class="pn-it ${n.done ? 'done' : ''} ${n.imp ? 'imp' : ''} ${lt ? 'late' : ''}" data-id="${esc(n.id)}">
    <label class="pn-ck"><input type="checkbox" data-a="done" ${n.done ? 'checked' : ''} aria-label="اتعملت"></label>
    <div class="pn-tx"><b>${n.imp ? '⭐ ' : ''}${esc(n.text)}</b><small>${n.due ? `<span class="pn-d">📅 ${esc(dayTxt(n.due))}</span>` : ''}${n.clientNo != null ? `<a class="pn-c" href="${ROOT}supervision.html#c/${encodeURIComponent(n.clientNo)}">🔗 ${esc(n.clientLabel || 'ملف العميل')}</a>` : n.clientLabel ? `<span class="pn-c">🔗 ${esc(n.clientLabel)}</span>` : ''}</small></div>
    <span class="pn-ac"><button type="button" data-a="imp" title="مهم">${n.imp ? '⭐' : '☆'}</button><button type="button" data-a="ed" title="تعديل">✏️</button><button type="button" data-a="del" title="مسح">🗑</button></span></div>`; };
  const form = (n = {}) => `<form class="pn-f" data-edit="${esc(n.id || '')}"><textarea class="in" name="t" rows="2" maxlength="500" placeholder="اكتب اللي عايز تعمله…" required>${esc(n.text || '')}</textarea>
    <div class="pn-opts"><label class="pn-o"><input type="checkbox" name="imp" ${n.imp ? 'checked' : ''}> ⭐ مهم</label><label class="pn-o">📅 <input type="date" name="due" value="${esc(n.due || '')}"></label><label class="pn-o pn-cl">🔗 <input name="cl" list="pnCL" placeholder="عميل (اختياري)" value="${esc(n.clientLabel || '')}"></label>
    <button class="btn btn-red sm" type="submit">${n.id ? '💾 حفظ' : '➕ إضافة'}</button>${n.id ? '<button class="btn btn-ghost sm" type="button" data-a="cx">إلغاء</button>' : ''}</div></form>`;
  const sheet = () => { document.querySelector('.pn-ov') && document.querySelector('.pn-ov').remove(); const w = document.createElement('div'); w.className = 'pn-ov';
    const CL = clientsCache(); w.innerHTML = `<div class="pn-sh" role="dialog" aria-modal="true" aria-label="نوتتي"><div class="pn-hd"><b>📝 نوتتي</b><small>ليك إنت بس — محدش تاني بيشوفها</small><button type="button" class="btn btn-ghost sm" data-x>✕</button></div>
      ${form()}<datalist id="pnCL">${CL.slice(0, 3000).map(c => `<option value="${esc(cLabel(c))}">`).join('')}</datalist><div id="pnL"></div></div>`;
    document.body.appendChild(w); const paint = () => { const O = sort(open()), D = L.filter(n => n.done).sort((a, b) => ms(b.upd) - ms(a.upd));
      w.querySelector('#pnL').innerHTML = !ok ? '<p class="empty">النوتة مش متاحة دلوقتي — اتأكد إن قواعد Firestore الجديدة اتنشرت.</p>' : `${late().length ? `<p class="pn-warn">⏰ عندك ${late().length} ${late().length === 1 ? 'مهمة' : 'مهام'} النهارده أو فات ميعادها</p>` : ''}<h4>📌 لسه <i>${O.length}</i></h4>${O.map(row).join('') || '<p class="empty">مفيش حاجة — اكتب أول حاجة فوق ✍️</p>'}${D.length ? `<h4 class="pn-dh">✅ اتعملت <i>${D.length}</i> <button type="button" class="btn btn-ghost sm" data-a="clr">🗑 امسح اللي اتعملت</button></h4>${D.map(row).join('')}` : ''}`; badge(); };
    const resolveC = v => { v = String(v || '').trim(); if (!v) return { clientNo: null, clientLabel: '' }; const c = CL.find(x => cLabel(x) === v) || CL.find(x => (x.codes || []).includes(v)); return c ? { clientNo: c.no, clientLabel: cLabel(c) } : { clientNo: null, clientLabel: v.slice(0, 80) }; };
    w.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, t = f.t.value.trim(); if (!t) return; const b = f.querySelector('[type=submit]'); b.disabled = true;
      const data = { text: t.slice(0, 500), imp: f.imp.checked, due: f.due.value || '', ...resolveC(f.cl.value), upd: F.serverTimestamp() };
      try { if (f.dataset.edit) await F.updateDoc(F.doc(db, 'pnotes', f.dataset.edit), data); else await F.addDoc(col(), { ...data, uid: me.uid, done: false, at: F.serverTimestamp() }); await load(); if (!f.dataset.edit) { f.reset(); f.t.focus(); } else f.replaceWith(Object.assign(document.createElement('div'), { innerHTML: form() }).firstChild); paint(); }
      catch (x) { alert(F.authMsg ? F.authMsg(x) : String(x)); } b.disabled = false; });
    w.addEventListener('click', async e => { if (e.target === w || e.target.closest('[data-x]')) { w.remove(); return; }
      const a = e.target.closest('[data-a]'); if (!a || a.tagName === 'INPUT') return; const it = a.closest('[data-id]'), n = it && L.find(x => x.id === it.dataset.id);
      if (a.dataset.a === 'cx') { a.closest('form').replaceWith(Object.assign(document.createElement('div'), { innerHTML: form() }).firstChild); return; }
      if (a.dataset.a === 'clr') { const D = L.filter(x => x.done); if (!D.length || !confirm(`تمسح ${D.length} ${D.length === 1 ? 'مهمة اتعملت' : 'مهام اتعملت'}؟`)) return; for (const x of D) { try { await F.deleteDoc(F.doc(db, 'pnotes', x.id)); } catch (er) { } } await load(); paint(); return; }
      if (!n) return;
      if (a.dataset.a === 'imp') { try { await F.updateDoc(F.doc(db, 'pnotes', n.id), { imp: !n.imp, upd: F.serverTimestamp() }); n.imp = !n.imp; paint(); } catch (x) { alert(F.authMsg(x)); } }
      if (a.dataset.a === 'ed') { w.querySelector('.pn-f').replaceWith(Object.assign(document.createElement('div'), { innerHTML: form(n) }).firstChild); w.querySelector('.pn-f textarea').focus(); w.querySelector('.pn-sh').scrollTop = 0; }
      if (a.dataset.a === 'del') { if (!confirm('تمسح المهمة دي؟')) return; try { await F.deleteDoc(F.doc(db, 'pnotes', n.id)); L = L.filter(x => x !== n); paint(); } catch (x) { alert(F.authMsg(x)); } } });
    w.addEventListener('change', async e => { const c = e.target.closest('[data-a="done"]'); if (!c) return; const n = L.find(x => x.id === c.closest('[data-id]').dataset.id); if (!n) return;
      try { await F.updateDoc(F.doc(db, 'pnotes', n.id), { done: c.checked, upd: F.serverTimestamp() }); n.done = c.checked; n.upd = Date.now(); paint(); } catch (x) { c.checked = !c.checked; alert(F.authMsg(x)); } });
    paint(); setTimeout(() => { const t = w.querySelector('.pn-f textarea'); if (t && matchMedia('(min-width:700px)').matches) t.focus(); }, 50); };
  btn.onclick = async () => { await load(); sheet(); };
  // تذكير مرة في اليوم: إشعار في الجرس لو فيه مهام النهارده أو فات ميعادها
  load().then(() => { const n = late().length, k = `sh.pnRem.${me.uid}.${today()}`; let done = false; try { done = !!localStorage.getItem(k); } catch (e) { }
    if (n && !done && !F.viewAs?.()) { try { localStorage.setItem(k, '1'); } catch (e) { } F.addDoc(F.collection(db, 'notifs'), { to: 'u:' + me.uid, kind: 'remind', title: `⏰ عندك ${n} ${n === 1 ? 'مهمة' : 'مهام'} النهارده في نوتتك`, body: sort(late()).slice(0, 3).map(x => x.text.slice(0, 60)).join(' · ').slice(0, 290), url: 'portal.html?notes=1', by: me.uid, at: F.serverTimestamp() }).catch(() => { }); } });
  try { if (new URLSearchParams(location.search).get('notes') === '1') { history.replaceState(history.state, '', location.pathname + location.hash); setTimeout(() => btn.click(), 600); } } catch (e) { }
}
