// v19.12: «📜 سجل النشاط» — كل واحد عمل إيه (إضافة · حذف · تعديل · مهام · تقارير · ربط) — للمالك بس
const ACT = { add: ['➕', 'إضافة'], del: ['🗑', 'حذف / مسح'], edit: ['✏️', 'تعديل'], task: ['📌', 'مهام'], rep: ['📋', 'تقارير'], link: ['🔗', 'ربط حساب'] };
const ms = x => (x && x.toMillis ? x.toMillis() : x && x.__ts ? x.__ts : (+x || 0));
export async function vActLog(mp, c) {
  const { F, db, esc } = c;
  mp.innerHTML = `<div class="al-h"><h2>📜 سجل النشاط</h2><p class="hint">كل حاجة أي حد عملها — إنت بس اللي بتشوف السجل ده، ومحدش يقدر يعدّل فيه أو يمسحه.</p></div>
  <div class="al-f"><input class="in" id="alQ" placeholder="🔍 بحث (عميل، رقم، كلام)"><select class="in" id="alP"><option value="">👤 كل الناس</option></select><select class="in" id="alA"><option value="">🗂 كل الإجراءات</option>${Object.entries(ACT).map(([k, [i, t]]) => `<option value="${k}">${i} ${t}</option>`).join('')}</select>
  <select class="in" id="alD"><option value="1">النهارده</option><option value="7" selected>آخر 7 أيام</option><option value="30">آخر 30 يوم</option><option value="0">الكل</option></select></div><div id="alL" class="al-l"><p class="empty">جارٍ التحميل…</p></div>`;
  let L = [], P = {};
  try { const s = await F.getDocs(F.query(F.collection(db, 'actlog'), F.orderBy('at', 'desc'), F.limit(1500))); L = s.docs.map(d => ({ id: d.id, ...d.data(), t: ms(d.data().at) })); } catch (e) { mp.querySelector('#alL').innerHTML = `<p class="empty">${esc(F.authMsg(e))} — اتأكد إن قواعد Firestore الجديدة اتنشرت.</p>`; return; }
  try { (await F.getDocs(F.collection(db, 'employees'))).docs.forEach(d => P[d.id] = d.data()); } catch (e) { }
  const who = [...new Map(L.map(x => [x.by, x.byName || (P[x.by] || {}).name || 'غير معروف'])).entries()];
  mp.querySelector('#alP').insertAdjacentHTML('beforeend', who.map(([u, n]) => `<option value="${esc(u)}">${esc(n)}</option>`).join(''));
  const day = t => new Date(t).toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }), hm = t => new Date(t).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
  const paint = () => { const q = mp.querySelector('#alQ').value.trim(), p = mp.querySelector('#alP').value, a = mp.querySelector('#alA').value, dd = +mp.querySelector('#alD').value, from = dd ? new Date(new Date().setHours(0, 0, 0, 0) - (dd - 1) * 864e5).getTime() : 0;
    const R = L.filter(x => (!p || x.by === p) && (!a || x.act === a) && (!from || x.t >= from) && (!q || `${x.txt} ${x.sub} ${x.byName}`.includes(q)));
    let lastD = ''; mp.querySelector('#alL').innerHTML = R.length ? `<p class="hint">${R.length} إجراء</p>` + R.slice(0, 400).map(x => { const d = day(x.t || Date.now()), e = P[x.by] || {}, ph = e.photoSm || e.photo || '', A = ACT[x.act] || ACT.task;
      const hd = d !== lastD ? `<h4 class="al-d">${esc(d)}</h4>` : ''; lastD = d;
      return hd + `<a class="al-i al-${esc(x.act || 'task')}" href="${esc(x.url || '#')}">${ph ? `<img src="${esc(ph)}" alt="">` : '<i>👤</i>'}<span><b>${esc(x.byName || e.name || '')}</b><em>${A[0]} ${esc(x.txt || '')}</em>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span><time>${esc(hm(x.t || Date.now()))}</time></a>`; }).join('') : '<p class="empty">مفيش إجراءات بالفلتر ده.</p>'; };
  mp.querySelectorAll('#alQ,#alP,#alA,#alD').forEach(x => x.oninput = x.onchange = paint); paint();
}
