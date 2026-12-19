// v17.1: صفحة A4 ← صورة / ملف PDF (نفس الشكل على كل الأجهزة) + مشاركة واتساب
// v19.27: أدوات الـ PDF بقت على الموقع نفسه (أسرع ومابتتحجبش) — والـ CDN احتياطي
const LIB = { h2i: [new URL('../vendor/html-to-image-1.11.13.js', import.meta.url).href, 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js'], pdf: [new URL('../vendor/pdf-lib-1.17.1.min.js', import.meta.url).href, 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'] };
const loaded = {};
const load1 = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('تعذّر تحميل أداة الـ PDF — اتأكد من النت')); }; document.head.appendChild(s); });
export function loadScript(u) { const L = Array.isArray(u) ? u : [u], k = L[0]; return loaded[k] || (loaded[k] = (async () => { let err; for (const x of L) { try { return await load1(x); } catch (e) { err = e; } } delete loaded[k]; throw err; })()); }
export const isTouch = () => matchMedia('(hover:none) and (pointer:coarse)').matches;
export const waNo = p => { const d = String(p || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''); return d ? '966' + d.replace(/^966/, '').replace(/^0/, '') : ''; };

// صورة للصفحة بمقاسها الحقيقي (من غير التصغير اللي على الموبايل)
export async function pageImage(el, { ratio = 2.2, quality = .9, type = 'jpeg' } = {}) {
  await loadScript(LIB.h2i); const H = window.htmlToImage; const w = el.offsetWidth, h = el.offsetHeight;
  const opt = { width: w, height: h, pixelRatio: ratio, quality, _type: type, backgroundColor: '#fff', cacheBust: false, style: { transform: 'none', zoom: '1', margin: '0', boxShadow: 'none' } };
  // v19.27: الصور مابتظهرش في أول رسمة على الآيفون/سفاري (مشكلة معروفة في html-to-image) ⇒ رسمة تسخين صغيرة الأول وبعدين الحقيقية
  const own = !el._fz, unfz = freezeForms(el);
  try { return await draw(H, el, opt); } finally { if (own) unfz(); }
}
async function draw(H, el, opt0) { const opt = { ...opt0, width: el.offsetWidth, height: el.offsetHeight }, type = opt0._type;
  await imgsReady(el);
  if (el.querySelector('img')) { const n = isSafari() ? 2 : 1; for (let i = 0; i < n; i++) { try { await H.toJpeg(el, { ...opt, pixelRatio: .25, quality: .3 }); } catch (e) { } } }
  try { return type === 'png' ? await H.toPng(el, opt) : await H.toJpeg(el, opt); }
  catch (e) { return type === 'png' ? H.toPng(el, { ...opt, skipFonts: true }) : H.toJpeg(el, { ...opt, skipFonts: true }); } // لو الخطوط ماتحمّلتش
}
// v19.27: الخانات في الـ PDF ⇒ نص ثابت بكل اللي مكتوب (القوايم كانت بتطلع «— اختار —» والكلام الطويل بيتقص)
const FZ_IN = /^(text|tel|search|email|number|url|date|time|datetime-local|month|)$/;
const fmtV = el => { if (el.tagName === 'SELECT') { const o = el.options[el.selectedIndex]; return o && o.value !== '' ? o.text : (o ? o.text : ''); } const v = el.value || ''; if (el.type === 'date' && /^\d{4}-\d\d-\d\d$/.test(v)) { const [y, m, d] = v.split('-'); return `${d}/${m}/${y}`; } return v; };
export function freezeForms(el) {
  if (el._fz) return el._fz; const done = [];
  el.querySelectorAll('input,textarea,select').forEach(f => { if (f.tagName === 'INPUT' && !FZ_IN.test(f.type || '')) return; if (f.offsetParent === null) return;
    const cs = getComputedStyle(f), d = document.createElement('div'); d.className = f.className + ' pdf-fz'; d.textContent = fmtV(f) || '\u00a0';
    ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'borderRadius', 'textAlign', 'direction', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'letterSpacing', 'boxSizing'].forEach(k => d.style[k] = cs[k]);
    Object.assign(d.style, { display: cs.display === 'inline' ? 'inline-block' : (cs.display === 'none' ? 'block' : cs.display.replace('inline-flex', 'inline-block').replace(/^flex$/, 'block')), width: f.offsetWidth + 'px', maxWidth: '100%', minHeight: f.offsetHeight + 'px', height: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'break-word', overflow: 'visible', appearance: 'none' });
    if (f.tagName !== 'TEXTAREA' && f.tagName !== 'SELECT' && cs.display !== 'none') d.style.width = f.offsetWidth + 'px';
    f.parentNode.insertBefore(d, f); const pd = f.style.display; f.style.display = 'none'; done.push(() => { d.remove(); f.style.display = pd; }); });
  const off = () => { done.forEach(x => x()); delete el._fz; }; el._fz = off; return off;
}
const isSafari = () => /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) || /iP(hone|ad|od)/.test(navigator.userAgent);
// كل الصور تكون اتحمّلت واتفكّت قبل الرسم (وأي صورة lazy تتحمّل)
async function imgsReady(el) { const I = [...el.querySelectorAll('img')]; I.forEach(i => { if (i.loading === 'lazy') i.loading = 'eager'; });
  await Promise.race([Promise.all(I.map(i => (i.complete && i.naturalWidth ? Promise.resolve() : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); })).then(() => i.decode ? i.decode().catch(() => { }) : 0))), new Promise(r => setTimeout(r, 4000))]); }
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
// v19.27: واتساب على الآيفون (وخصوصاً Business) بيفشل «Couldn't send message» لو الملف والنص اتبعتوا مع بعض
// ⇒ بنبعت الملف لوحده، والرسالة بتتنسخ تلصقها تحت الملف (أو تتبعت لوحدها بعده)
export async function copyText(t) { if (!t) return false; try { await navigator.clipboard.writeText(t); return true; } catch (e) { try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (x) { return false; } } }
function note(msg) { let e = document.getElementById('psNote'); if (!e) { e = document.createElement('div'); e.id = 'psNote'; e.style.cssText = 'position:fixed;inset-inline:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:100000;background:#16171A;color:#fff;border-radius:14px;padding:12px 14px;font:600 14px/1.6 system-ui,sans-serif;direction:rtl;text-align:center;box-shadow:0 10px 30px #0006;max-width:520px;margin:0 auto'; document.body.appendChild(e); } e.textContent = msg; clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 6000); }
function copyBtn(text) { note('✓ الملف اتبعت — دوس هنا تنسخ الرسالة وتلصقها في المحادثة'); const e = document.getElementById('psNote'); e.style.cursor = 'pointer'; clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 15000);
  e.onclick = async () => { const ok = await copyText(text); e.onclick = null; e.textContent = ok ? '📋 اتنسخت — الصقها في محادثة العميل' : 'ماقدرتش أنسخ — اكتبها يدوي'; clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 4000); }; }
export async function shareFile(blob, name, text) {
  const f = new File([blob], name, { type: blob.type || 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    const cp = await copyText(text); // لازم قبل المشاركة (لسه جوه ضغطة الزرار)
    if (cp) note('📋 الرسالة اتنسخت — بعد ما تختار العميل وتبعت الملف، الصقها في المحادثة');
    try { await navigator.share({ files: [f] }); if (!cp && text) copyBtn(text); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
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
