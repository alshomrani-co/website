// v17.1: صفحة عامة لعرض تقرير اتبعت للعميل على واتساب (view.html?k=...) + تنزيل PDF
import * as F from './fb.js';
import { pdfFromImage, download } from './pdfshare.js';
const box = document.getElementById('box');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const k = (new URLSearchParams(location.search).get('k') || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
const bad = t => box.innerHTML = `<div class="msg"><h1>التقرير مش متاح</h1><p class="sub">${t}</p><a class="b b-gh" href="./">🌐 موقع الشركة</a></div>`;
(async () => {
  if (!k) return bad('افتح اللينك اللي وصلك زي ما هو.');
  let d; try { const s = await F.getDoc(F.doc(F.db, 'pubDocs', k)); if (!s.exists() || !s.data().active) return bad('اللينك ده اتوقف — كلّم المكتب يبعتلك واحد جديد.'); d = s.data(); } catch (e) { return bad('تعذّر فتح التقرير دلوقتي — جرّب تاني بعد شوية.'); }
  document.title = (d.title || 'تقرير') + ' — شركة سعد الشمراني';
  box.innerHTML = `<h1>${esc(d.title || 'تقرير')}</h1><p class="sub">${esc(d.sub || '')}</p><div class="acts"><button class="b b-red" id="dl">⬇ تنزيل PDF</button><a class="b b-gh" href="./">🌐 موقع الشركة</a></div><div class="pg"><img src="${d.img}" alt=""></div>`;
  document.getElementById('dl').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = '⏳ جارٍ التجهيز…'; try { download(await pdfFromImage(d.img, d.land !== false), d.file || 'تقرير.pdf'); } catch (x) { alert(x.message || 'تعذّر التنزيل'); } b.disabled = false; b.textContent = '⬇ تنزيل PDF'; };
})();
