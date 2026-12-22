// v19.56: 🏢 تقرير فحص باسم شركة تانية — بيانات الشركة + اللوجو بتتحفظ مرة واحدة وتتختار بعد كده
// التخزين: fmeta/co_<id> = { ar, en, cr, mob, addr, email, gm, logo(dataURL), by, byName, at, upd }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tok = () => Math.random().toString(36).slice(2, 10);
export const FIELDS = [['ar', 'اسم الشركة (عربي)', 'مثال: شركة النخبة للاستشارات الهندسية', ''], ['en', 'اسم الشركة (إنجليزي)', 'Company name', 'ltr'], ['cr', 'السجل التجاري', '10xxxxxxxx', 'ltr'],
  ['mob', 'الجوال / الواتساب', '05xxxxxxxx', 'ltr'], ['addr', 'العنوان', 'المدينة — الحي — الشارع', ''], ['email', 'الإيميل (اختياري)', 'info@…', 'ltr'], ['gm', 'المدير العام', 'م/ …', '']];
export const TXT = co => ({ id: co.id, ar: co.ar || '', en: co.en || '', cr: co.cr || '', mob: co.mob || '', addr: co.addr || '', email: co.email || '', gm: co.gm || '' });
let COS = null;
export async function load(F, db, force) { if (COS && !force) return COS; COS = {};
  try { const s = await F.getDocs(F.collection(db, 'fmeta')); s.docs.forEach(d => { if (d.id.startsWith('co_')) COS[d.id] = { id: d.id, ...d.data() }; }); } catch (e) { }
  return COS; }
export const get = id => (COS || {})[id] || null;
export const logoOf = co => (co && co.id && get(co.id) && get(co.id).logo) || '';

// اللوجو: بيتصغّر لحد 420px ويفضل PNG (عشان الشفافية) — ولو كبير بيتحوّل JPEG بخلفية بيضا
function logoData(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onerror = () => rej(new Error('تعذّر قراءة الصورة')); r.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('الملف ده مش صورة'));
  im.onload = () => { const k = Math.min(1, 420 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    let u = c.toDataURL('image/png'); if (u.length > 380000) { const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const y = c2.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, w, h); y.drawImage(im, 0, 0, w, h); u = c2.toDataURL('image/jpeg', .86); } res(u); }; im.src = r.result; }; r.readAsDataURL(file); }); }

function ov(html) { const o = document.createElement('div'); o.className = 'fco-ov'; o.innerHTML = `<div class="fco-box" role="dialog">${html}</div>`; document.body.appendChild(o);
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-x]')) o.remove(); }); o.$ = s => o.querySelector(s); o.$$ = s => [...o.querySelectorAll(s)]; return o; }

// النافذة: اختار شركة محفوظة أو ضيف جديدة → onPick(co) (co = null يعني شركتنا)
export async function picker(ctx, { onPick, current, title = '🏢 تقرير فحص باسم شركة تانية' } = {}) {
  const { F, db, toast, me, isOwner, myName } = ctx; await load(F, db);
  const o = ov(`<button class="fco-x" data-x type="button" aria-label="إغلاق">✕</button><h3>${title}</h3><p class="hint">اختار شركة اتسجلت قبل كده، أو ضيف شركة جديدة باللوجو وبياناتها — التقرير والـ PDF بيطلعوا باسمها، وبياناتها بتتحفظ لو احتجتها تاني.</p>
    <div class="fco-l" id="coL"></div><button class="btn btn-red" id="coN" type="button">＋ شركة جديدة</button>`);
  const paint = () => { const L = Object.values(COS).sort((a, b) => (b.upd || b.at || 0) - (a.upd || a.at || 0));
    o.$('#coL').innerHTML = `${current !== undefined ? `<div class="fco-i ${!current ? 'on' : ''}" data-pk=""><img src="assets/img/mark.png" alt=""><div><b>شركتنا (سعد مفرح الشمراني)</b><small>الافتراضي</small></div></div>` : ''}${L.map(c => `<div class="fco-i ${current === c.id ? 'on' : ''}" data-pk="${esc(c.id)}">${c.logo ? `<img src="${c.logo}" alt="">` : '<span class="fco-nl">🏢</span>'}<div><b>${esc(c.ar || c.en || 'شركة')}</b><small>${esc([c.cr && 'س.ت ' + c.cr, c.mob].filter(Boolean).join(' · ') || '—')}</small></div><button type="button" class="fco-e" data-ed="${esc(c.id)}" title="تعديل">✎</button></div>`).join('')}`
      + (L.length || current !== undefined ? '' : '<p class="empty">لسه مفيش شركات — دوس «＋ شركة جديدة».</p>'); };
  paint();
  o.$('#coL').onclick = e => { const ed = e.target.closest('[data-ed]'); if (ed) return form(ed.dataset.ed); const p = e.target.closest('[data-pk]'); if (!p) return; o.remove(); onPick(p.dataset.pk ? COS[p.dataset.pk] : null); };
  o.$('#coN').onclick = () => form(null);
  function form(id) { const c = id ? COS[id] : {}; let logo = c.logo || '';
    o.querySelector('.fco-box').innerHTML = `<button class="fco-x" data-x type="button" aria-label="إغلاق">✕</button><h3>${id ? '✎ تعديل بيانات الشركة' : '＋ شركة جديدة'}</h3>
      <label class="fco-lg" id="coLg">${logo ? `<img src="${logo}" alt="">` : '<span>🖼<b>ارفع لوجو الشركة</b><small>PNG أو JPG — بيظهر في رأس التقرير</small></span>'}<input type="file" accept="image/*" id="coF" hidden></label>
      <div class="fco-g">${FIELDS.map(([k, l, ph, d]) => `<div class="fld ${k === 'addr' ? 'wide' : ''}"><label>${l}</label><input class="in" data-k="${k}" value="${esc(c[k] || '')}" placeholder="${esc(ph)}" ${d ? `dir="${d}"` : ''}></div>`).join('')}</div>
      <p class="err" id="coE"></p><div class="fco-a"><button class="btn btn-red" id="coS" type="button">${id ? '💾 حفظ التعديل' : '✓ حفظ وابدأ التقرير'}</button><button class="btn btn-ghost" id="coB" type="button">رجوع</button>${id && (isOwner || c.by === me.uid) ? '<button class="btn btn-ghost" id="coD" type="button" style="color:#c8102e">🗑 حذف</button>' : ''}</div>`;
    const onLogo = async e => { const f = e.target.files[0]; if (!f) return; try { logo = await logoData(f); o.$('#coLg').innerHTML = `<img src="${logo}" alt=""><input type="file" accept="image/*" id="coF" hidden><em>✎ تغيير اللوجو</em>`; o.$('#coF').onchange = onLogo; } catch (x) { o.$('#coE').textContent = x.message; } };
    o.$('#coF').onchange = onLogo;
    o.$('#coB').onclick = () => { o.remove(); picker(ctx, { onPick, current, title }); };
    const del = o.$('#coD'); if (del) del.onclick = async () => { if (!confirm(`تحذف «${c.ar || c.en}»؟ (التقارير اللي اتعملت باسمها مش هتتمسح، بس اللوجو مش هيظهر فيها)`)) return; try { await F.deleteDoc(F.doc(db, 'fmeta', id)); delete COS[id]; toast('اتحذفت ✓'); o.remove(); picker(ctx, { onPick, current, title }); } catch (x) { o.$('#coE').textContent = F.authMsg(x); } };
    o.$('#coS').onclick = async () => { const d = {}; o.$$('[data-k]').forEach(i => d[i.dataset.k] = i.value.trim().slice(0, 160)); if (!d.ar && !d.en) { o.$('#coE').textContent = 'اكتب اسم الشركة'; return; }
      const b = o.$('#coS'); b.disabled = true; b.textContent = '⏳ جارٍ الحفظ…'; const nid = id || 'co_' + tok();
      const data = { ...d, logo, upd: Date.now(), ...(id ? {} : { by: me.uid, byName: myName(), at: Date.now() }) };
      try { await F.setDoc(F.doc(db, 'fmeta', nid), data, { merge: true }); COS[nid] = { ...(COS[nid] || {}), id: nid, ...data }; toast(id ? 'اتحفظ ✓' : `اتحفظت «${d.ar || d.en}» ✓`);
        if (id) { o.remove(); picker(ctx, { onPick, current, title }); } else { o.remove(); onPick(COS[nid]); } }
      catch (x) { b.disabled = false; b.textContent = 'حاول تاني'; o.$('#coE').textContent = F.authMsg(x); } };
  }
}
