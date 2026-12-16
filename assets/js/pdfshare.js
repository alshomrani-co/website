// v17.1: صفحة A4 ← صورة / ملف PDF (نفس الشكل على كل الأجهزة) + مشاركة واتساب
const LIB = { h2i: 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js', pdf: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js' };
const loaded = {};
export function loadScript(u) { return loaded[u] || (loaded[u] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = () => { delete loaded[u]; rej(new Error('تعذّر تحميل أداة الـ PDF — اتأكد من النت')); }; document.head.appendChild(s); })); }
export const isTouch = () => matchMedia('(hover:none) and (pointer:coarse)').matches;
export const waNo = p => { const d = String(p || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''); return d ? '966' + d.replace(/^966/, '').replace(/^0/, '') : ''; };

// صورة للصفحة بمقاسها الحقيقي (من غير التصغير اللي على الموبايل)
export async function pageImage(el, { ratio = 2.2, quality = .9, type = 'jpeg' } = {}) {
  await loadScript(LIB.h2i); const H = window.htmlToImage; const w = el.offsetWidth, h = el.offsetHeight;
  const opt = { width: w, height: h, pixelRatio: ratio, quality, backgroundColor: '#fff', cacheBust: false, style: { transform: 'none', zoom: '1', margin: '0', boxShadow: 'none' } };
  try { return type === 'png' ? await H.toPng(el, opt) : await H.toJpeg(el, opt); }
  catch (e) { return type === 'png' ? H.toPng(el, { ...opt, skipFonts: true }) : H.toJpeg(el, { ...opt, skipFonts: true }); } // لو الخطوط ماتحمّلتش
}
// ملف PDF من صورة (A4 بالعرض أو بالطول)
export async function pdfFromImage(dataUrl, landscape = true) {
  await loadScript(LIB.pdf); const { PDFDocument } = window.PDFLib; const doc = await PDFDocument.create();
  const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0)); const img = /^data:image\/png/.test(dataUrl) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  const W = landscape ? 841.89 : 595.28, Hh = landscape ? 595.28 : 841.89, pg = doc.addPage([W, Hh]); const k = Math.min(W / img.width, Hh / img.height);
  pg.drawImage(img, { x: (W - img.width * k) / 2, y: (Hh - img.height * k) / 2, width: img.width * k, height: img.height * k });
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
export async function makePdf(el, landscape = true) { return pdfFromImage(await pageImage(el), landscape); }
// صورة صغيرة كفاية تتحفظ في قاعدة البيانات (< 900KB)
export async function smallImage(el) { for (const [r, q] of [[1.8, .82], [1.5, .75], [1.25, .7], [1, .65]]) { const d = await pageImage(el, { ratio: r, quality: q }); if (d.length < 900000) return d; } return pageImage(el, { ratio: .9, quality: .6 }); }

export function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
// مشاركة الملف (الموبايل: قايمة المشاركة ← واتساب) وإلا تنزيل
export async function shareFile(blob, name, text) {
  const f = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text, title: name }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
  download(blob, name); return 'downloaded';
}
// فتح ملف PDF على الموبايل (للطباعة أو الحفظ)
export function openPdf(blob, name) { const u = URL.createObjectURL(blob); const w = window.open(u, '_blank'); if (!w) download(blob, name); setTimeout(() => URL.revokeObjectURL(u), 60000); }
export function waOpen(phone, text) { const u = `https://wa.me/${waNo(phone)}?text=${encodeURIComponent(text)}`; const w = window.open(u, 'shamrani_wa'); if (!w) location.href = u; }
export const tok = (n = 16) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); };
// v19.13: PDF A4 بالطول من كذا صفحة (صورة لكل صفحة) — هوامش 10مم جنب و8مم فوق
export async function pdfFromPages(urls) {
  await loadScript(LIB.pdf); const { PDFDocument } = window.PDFLib; const doc = await PDFDocument.create(); const W = 595.28, H = 841.89, mx = 28.35, my = 22.68;
  for (const u of urls) { const img = await doc.embedJpg(Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0))); const pg = doc.addPage([W, H]); const k = Math.min((W - 2 * mx) / img.width, (H - 2 * my) / img.height);
    pg.drawImage(img, { x: (W - img.width * k) / 2, y: H - my - img.height * k, width: img.width * k, height: img.height * k }); }
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
