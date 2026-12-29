// v17.1: صفحة A4 ← صورة / ملف PDF (نفس الشكل على كل الأجهزة) + مشاركة واتساب
// v19.27: أدوات الـ PDF بقت على الموقع نفسه (أسرع ومابتتحجبش) — والـ CDN احتياطي
const LIB = { h2i: [new URL('../vendor/html-to-image-1.11.13.js', import.meta.url).href, 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js'], pdf: [new URL('../vendor/pdf-lib-1.17.1.min.js', import.meta.url).href, 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'] };
const loaded = {};
const load1 = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('تعذّر تحميل أداة الـ PDF — اتأكد من النت')); }; document.head.appendChild(s); });
export function loadScript(u) { const L = Array.isArray(u) ? u : [u], k = L[0]; return loaded[k] || (loaded[k] = (async () => { let err; for (const x of L) { try { return await load1(x); } catch (e) { err = e; } } delete loaded[k]; throw err; })()); }
// v19.37: الكمبيوتر كمان (كروم/إيدج على ويندوز) بيقدر يبعت الملف لواتساب ديسكتوب من شاشة المشاركة ⇒ من غير تنزيل
export const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } };
export const isTouch = () => matchMedia('(hover:none) and (pointer:coarse)').matches || !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()); // v19.36: جوه التطبيق دايماً قايمة المشاركة
export const waNo = p => { const d = String(p || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''); return d ? '966' + d.replace(/^966/, '').replace(/^0/, '') : ''; };

// صورة للصفحة بمقاسها الحقيقي (من غير التصغير اللي على الموبايل)
// v19.40: «حجم الصفحة» (zoom على الصفحة كلها) كان بيلخبط أماكن الصور وقطع الصفحات في الـ PDF ⇒ بيتشال وقت الرسم ويرجع بعده
export function noZoom() { const d = document.documentElement, z = d.style.zoom; if (!z || z === '1') return () => { }; d.style.zoom = ''; return () => { d.style.zoom = z; }; }
export async function pageImage(el, o = {}) { const rz = noZoom(); try { return await pageImage0(el, o); } finally { rz(); } }
async function pageImage0(el, { ratio = 2.2, quality = .9, type = 'jpeg' } = {}) {
  await loadScript(LIB.h2i); const H = window.htmlToImage; const w = el.offsetWidth, h = el.offsetHeight;
  const opt = { width: w, height: h, pixelRatio: ratio, quality, _type: type, backgroundColor: '#fff', cacheBust: false, style: { transform: 'none', zoom: '1', margin: '0', boxShadow: 'none' } };
  // v19.27: الصور مابتظهرش في أول رسمة على الآيفون/سفاري (مشكلة معروفة في html-to-image) ⇒ رسمة تسخين صغيرة الأول وبعدين الحقيقية
  // v19.28: الخانات الأصلية مابتدخلش الرسمة خالص (كانت بتتكرر وقيمها بتتلخبط على الآيفون) — النسخة الثابتة بس
  opt.filter = n => !((n.tagName === 'IMG' && !n.getAttribute('src')) || (n.id === 'bellS' || (n.classList && (n.classList.contains('bell-fl') || n.classList.contains('bell') || n.classList.contains('no-pdf') || n.classList.contains('live-bar') || n.classList.contains('upd-bar')))) || n.tagName === 'SELECT' || n.tagName === 'TEXTAREA' || (n.tagName === 'INPUT' && (FZ_IN.test(n.type || '') || n.type === 'file' || n.type === 'hidden')));
  const own = !el._fz, unfz = freezeForms(el), unimg = hideImgs(el);
  try { const url = await draw(H, el, opt); return unimg.L.length ? await paintImgs(url, unimg.L, w, type === 'png' ? 'image/png' : 'image/jpeg', quality) : url; } finally { unimg(); if (own) unfz(); }
}
// v19.28: سفاري/الآيفون بيسقط الصور جوه html-to-image ⇒ بنخفي الصور وقت الرسم، وبعدين نرسمها بنفسنا على الصورة النهائية في مكانها بالظبط
function hideImgs(el) { const r0 = el.getBoundingClientRect(), L = [], zz = el.offsetWidth ? r0.width / el.offsetWidth || 1 : 1;
  el.querySelectorAll('img').forEach(i => { const src = i.currentSrc || i.src; if (!src || !i.complete || !i.naturalWidth || i.offsetParent === null) return; if (!/^(data:|blob:)/.test(src) && new URL(src, location.href).origin !== location.origin) return;
    const cs = getComputedStyle(i); if (cs.visibility === 'hidden' || +cs.opacity === 0) return; const r = i.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    let c = { x: r.left, y: r.top, r: r.right, b: r.bottom }; for (let p = i.parentElement; p && p !== el.parentElement; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflow !== 'visible' || ps.overflowX !== 'visible') { const q = p.getBoundingClientRect(); c = { x: Math.max(c.x, q.left), y: Math.max(c.y, q.top), r: Math.min(c.r, q.right), b: Math.min(c.b, q.bottom) }; } }
    const bl = parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), bt = parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop), br = parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight), bb = parseFloat(cs.borderBottomWidth) + parseFloat(cs.paddingBottom);
    L.push({ i, x: (r.left - r0.left) / zz + bl, y: (r.top - r0.top) / zz + bt, w: r.width / zz - bl - br, h: r.height / zz - bt - bb, fit: cs.objectFit, pos: cs.objectPosition, rad: parseFloat(cs.borderTopLeftRadius) || 0, clip: { x: (c.x - r0.left) / zz, y: (c.y - r0.top) / zz, w: (c.r - c.x) / zz, h: (c.b - c.y) / zz }, v: i.style.visibility });
    i.style.visibility = 'hidden'; });
  const off = () => L.forEach(o => o.i.style.visibility = o.v); off.L = L; return off; }
async function paintImgs(url, L, W, mime, q) { const base = new Image(); await new Promise((res, rej) => { base.onload = res; base.onerror = rej; base.src = url; });
  const k = base.width / W, cv = document.createElement('canvas'); cv.width = base.width; cv.height = base.height; const g = cv.getContext('2d'); g.drawImage(base, 0, 0);
  for (const o of L) { try { const nw = o.i.naturalWidth, nh = o.i.naturalHeight; if (o.w <= 0 || o.h <= 0 || o.clip.w <= 0 || o.clip.h <= 0) continue; let dw = o.w, dh = o.h;
    if (o.fit === 'cover' || o.fit === 'contain' || o.fit === 'scale-down') { const s = o.fit === 'cover' ? Math.max(o.w / nw, o.h / nh) : Math.min(o.w / nw, o.h / nh, o.fit === 'scale-down' ? 1 : Infinity); dw = nw * s; dh = nh * s; } else if (o.fit === 'none') { dw = nw; dh = nh; }
    const pp = String(o.pos || '50% 50%').split(' '), pc = (v, free) => /%$/.test(v) ? parseFloat(v) / 100 * free : (/px$/.test(v) ? parseFloat(v) : free / 2);
    const dx = o.x + pc(pp[0] || '50%', o.w - dw), dy = o.y + pc(pp[1] || pp[0] || '50%', o.h - dh);
    g.save(); g.beginPath(); const cx = Math.max(o.clip.x, o.x), cy = Math.max(o.clip.y, o.y), cr = Math.min(o.clip.x + o.clip.w, o.x + o.w), cb = Math.min(o.clip.y + o.clip.h, o.y + o.h);
    if (g.roundRect && o.rad) g.roundRect(cx * k, cy * k, (cr - cx) * k, (cb - cy) * k, o.rad * k); else g.rect(cx * k, cy * k, (cr - cx) * k, (cb - cy) * k); g.clip();
    g.drawImage(o.i, dx * k, dy * k, dw * k, dh * k); g.restore(); } catch (e) { } }
  try { return cv.toDataURL(mime, q); } catch (e) { return url; } }
let FONTCSS = null;
async function draw(H, el, opt0) { const opt = { ...opt0, width: el.offsetWidth, height: el.offsetHeight }, type = opt0._type;
  await imgsReady(el);
  // v19.64: الخطوط بتتجهز مرة واحدة وبتتعاد في كل الصفحات (كانت بتتحمّل من الأول مع كل صفحة ⇒ بطء جامد)
  if (!opt0.skipFonts && FONTCSS == null) { try { FONTCSS = await H.getFontEmbedCSS(el); } catch (e) { FONTCSS = ''; } }
  if (FONTCSS) opt.fontEmbedCSS = FONTCSS;
  // رسمة التسخين بس لو فيه صور هترسم جوه html-to-image (الصور العادية بنرسمها إحنا بعدين)
  const live = [...el.querySelectorAll('img')].some(i => i.style.visibility !== 'hidden' && i.offsetParent !== null);
  if (live) { const n = isSafari() ? 2 : 1; for (let i = 0; i < n; i++) { try { await H.toJpeg(el, { ...opt, pixelRatio: .25, quality: .3 }); } catch (e) { } } }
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
    { // v20.55: الآيفون بيقيس الخانات قبل ما الصفحة تتفرد على عرض A4 ⇒ خانة بعرض أبوها كله تبقى 100%، وخانة السطر الواحد ارتفاعها ثابت (خانات التاريخ على الآيفون أطول)
      const pa = f.parentElement, pcs = pa && getComputedStyle(pa), inner = pa ? pa.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight) : 0;
      if (pa && inner > 0 && f.offsetWidth >= inner - 3 && (pcs.display === 'block' || pcs.display === 'grid' || pcs.display === 'flow-root' || (/flex/.test(pcs.display) && /column/.test(pcs.flexDirection)))) { d.style.width = '100%'; d.style.boxSizing = 'border-box'; }
      if (f.tagName === 'INPUT' && /^(date|time|datetime-local|month)$/.test(f.type)) { const sib = el.querySelector('input[type=text]:not([style*="display: none"])'), fs = parseFloat(cs.fontSize) || 14, lh = parseFloat(cs.lineHeight) || fs * 1.35; d.style.minHeight = (sib && sib.offsetHeight ? sib.offsetHeight : Math.ceil(lh + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth))) + 'px'; } }
    f.parentNode.insertBefore(d, f); const pd = f.style.getPropertyValue('display'), pp = f.style.getPropertyPriority('display'); f.style.setProperty('display', 'none', 'important'); done.push(() => { d.remove(); f.style.setProperty('display', pd, pp); }); });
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
// v19.42: قطع الصفحات — أقرب مكان لآخر الصفحة مايقطعش صورة أو سطر أو صف ⇒ مفيش فراغات بيضا كبيرة
// العنوان مايفضلش لوحده آخر الصفحة، والصورة/الصف/السطر مايتقسمش. PH = طول الصفحة بنفس وحدة العرض
const ATOM = '.fi-fld,.field-group,.form-group,img,svg,canvas,figure,tr,button,input,textarea,select,.pdf-fz,h1,h2,h3,h4,h5,h6,p,li,label,figcaption,.photo-slot,.radio-btn,.sig-field,.site-photo-fixed,.decision-card,.fi-sco,.fi-vt';
export function pageCuts(el, PH, { heads = '.section-header,.fi-sec', min = .35, keep = [], from = 0, to = null } = {}) { // v20.86: from/to = قطع جزء من الصفحة بس
  const top0 = el.getBoundingClientRect().top, H = to == null ? el.scrollHeight : to, R = [];
  const add = e => { if (!e.offsetParent && e.tagName !== 'TR') return; const r = e.getBoundingClientRect(); if (r.height < 1 || r.width < 1) return; R.push([Math.round(r.top - top0), Math.round(r.bottom - top0)]); };
  el.querySelectorAll(ATOM).forEach(add); el.querySelectorAll('*').forEach(e => { if (!e.firstElementChild && e.textContent.trim() && !e.closest(ATOM)) add(e); });
  const hs = [...el.querySelectorAll(heads)].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top - top0), Math.round(r.bottom - top0)]; });
  keep.forEach(k => R.push(k)); // v19.79: مجموعات لازم تفضل مع بعض (عنوان الملاحظة + نصها + أول صف صور)
  R.sort((a, b) => a[0] - b[0]);
  const safe = y => !R.some(([a, b]) => a < y - 1 && b > y + 1);
  const cand = [...new Set(R.flatMap(([a, b]) => [a - 4, b + 4]).concat(hs.map(([a]) => a - 4)))].filter(y => y > from && y < H).sort((a, b) => b - a);
  const FB = [...el.querySelectorAll('.pv-brk')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().top - top0) - 4).filter(f => f > 20).sort((a, b) => a - b); // v20.60: «↧ صفحة جديدة»
  const cuts = [from]; let y = from;
  while (H - y > PH || FB.some(f => f > y + 20)) { const fb = FB.find(f => f > y + 20 && f <= y + PH); if (fb != null) { cuts.push(fb); y = fb; continue; } if (H - y <= PH) break; const lim = y + PH; let c = 0;
    for (const t of cand) { if (t > lim) continue; if (t <= y + PH * min) break; if (safe(t)) { c = t; break; } }
    if (!c) c = lim; // مفيش مكان آمن (عنصر أطول من صفحة) ⇒ قطع عادي
    // عنوان قسم قريب من آخر الصفحة ومحتواه في الصفحة اللي بعدها ⇒ العنوان ينزل معاه
    const h = hs.find(([a, b]) => a < c && b > c - 150 && a > y + PH * .25 && c - b < 60 && !hs.some(([a2]) => a2 > b && a2 < c)); if (h && safe(h[0] - 4)) c = h[0] - 4;
    cuts.push(c); y = c; }
  cuts.push(H); return cuts; }
// صورة صغيرة كفاية تتحفظ في قاعدة البيانات (< 900KB)
export async function smallImage(el) { for (const [r, q] of [[1.8, .82], [1.5, .75], [1.25, .7], [1, .65]]) { const d = await pageImage(el, { ratio: r, quality: q }); if (d.length < 900000) return d; } return pageImage(el, { ratio: .9, quality: .6 }); }

// v19.36: جوه تطبيق الأندرويد (Capacitor) الـ WebView مابيعرفش يشارك ملف ولا ينزّله ⇒ بنستخدم أدوات الجهاز (Filesystem + Share)
const CAP = () => { const C = window.Capacitor; return C && typeof C.isNativePlatform === 'function' && C.isNativePlatform() ? C : null; };
const NP = () => { const C = CAP(), P = (C && C.Plugins) || {}; return P.Filesystem && P.Share ? P : null; };
export const APK_URL = 'https://github.com/alshomrani-co/website/releases/latest/download/shamrani-app.apk';
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
const safeName = n => String(n || 'report.pdf').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120);
function appOld() { note('⚠️ نسخة التطبيق دي قديمة ومابتعرفش تحفظ أو تبعت ملفات — دوس هنا تنزّل النسخة الجديدة وثبّتها فوق القديمة'); const e = document.getElementById('psNote'); if (!e) return; e.style.cursor = 'pointer'; clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 20000); e.onclick = () => { try { window.open(APK_URL, '_system'); } catch (x) { location.href = APK_URL; } }; }
async function nativeShare(P, blob, name, text) { const w = await P.Filesystem.writeFile({ path: safeName(name), data: await b64(blob), directory: 'CACHE' });
  try { await P.Share.share({ title: name, text: text || undefined, files: [w.uri], dialogTitle: 'إرسال التقرير' }); return 'shared'; } catch (e) { if (/cancel/i.test(String(e && (e.message || e)))) return 'cancel'; throw e; } }
async function nativeSave(P, blob, name) { const data = await b64(blob);
  try { await P.Filesystem.writeFile({ path: 'Shamrani/' + safeName(name), data, directory: 'DOCUMENTS', recursive: true }); note('✓ الملف اتحفظ في الموبايل: Documents ← Shamrani'); return 'saved'; }
  catch (e) { return nativeShare(P, blob, name, ''); } } // لو الحفظ اتمنع ⇒ قايمة المشاركة (حفظ في الملفات / Drive)
export function download(blob, name) { if (CAP()) { const P = NP(); if (!P) { appOld(); return 'old'; } nativeSave(P, blob, name).catch(e => alert('تعذّر حفظ الملف: ' + (e && e.message || e))); return 'saved'; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
// مشاركة الملف (الموبايل: قايمة المشاركة ← واتساب) وإلا تنزيل
// v19.27: واتساب على الآيفون (وخصوصاً Business) بيفشل «Couldn't send message» لو الملف والنص اتبعتوا مع بعض
// ⇒ بنبعت الملف لوحده، والرسالة بتتنسخ تلصقها تحت الملف (أو تتبعت لوحدها بعده)
export async function copyText(t) { if (!t) return false; try { await navigator.clipboard.writeText(t); return true; } catch (e) { try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (x) { return false; } } }
function note(msg) { let e = document.getElementById('psNote'); if (!e) { e = document.createElement('div'); e.id = 'psNote'; e.style.cssText = 'position:fixed;inset-inline:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:100000;background:#16171A;color:#fff;border-radius:14px;padding:12px 14px;font:600 14px/1.6 system-ui,sans-serif;direction:rtl;text-align:center;box-shadow:0 10px 30px #0006;max-width:520px;margin:0 auto'; document.body.appendChild(e); } e.textContent = msg; clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 6000); }
function copyBtn(text) { note('✓ الملف اتبعت — دوس هنا تنسخ الرسالة وتلصقها في المحادثة'); const e = document.getElementById('psNote'); e.style.cursor = 'pointer'; clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 15000);
  e.onclick = async () => { const ok = await copyText(text); e.onclick = null; e.textContent = ok ? '📋 اتنسخت — الصقها في محادثة العميل' : 'ماقدرتش أنسخ — اكتبها يدوي'; clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 4000); }; }
// v19.38: الأيفون — واتساب بيرفض الملف لو اتبعت بعد تجهيز طويل أو باسم عربي ⇒ نجهّز الأول وبعدين دوسة إرسال
export const isIOS = () => !CAP() && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
export const READY = '✅ الملف جاهز — دوس هنا للإرسال';
// v19.41: واتساب على الأيفون بيرفض الملف لو اسمه عربي («Couldn't send message») ⇒ على الأيفون بس الاسم بالإنجليزي
// v20.54: الآيفون (واتساب) بيرفض الأسماء العربي ⇒ اسم العميل بالحروف اللاتيني
const NM = { 'محمد': 'Mohammed', 'احمد': 'Ahmed', 'أحمد': 'Ahmed', 'عبدالله': 'Abdullah', 'عبدالرحمن': 'Abdulrahman', 'عبدالعزيز': 'Abdulaziz', 'عبدالمجيد': 'Abdulmajeed', 'سعد': 'Saad', 'سعود': 'Saud', 'علي': 'Ali', 'خالد': 'Khaled', 'فهد': 'Fahad', 'ابراهيم': 'Ibrahim', 'إبراهيم': 'Ibrahim', 'سلمان': 'Salman', 'ناصر': 'Nasser', 'صالح': 'Saleh', 'يوسف': 'Yousef', 'عمر': 'Omar', 'سليمان': 'Sulaiman', 'فيصل': 'Faisal', 'تركي': 'Turki', 'نايف': 'Naif', 'بندر': 'Bandar', 'ماجد': 'Majed', 'منصور': 'Mansour', 'المنصور': 'Almansour', 'الشمراني': 'Alshamrani', 'حسن': 'Hassan', 'حسين': 'Hussein', 'مشعل': 'Mishal', 'سلطان': 'Sultan', 'شركة': 'Co', 'مؤسسة': 'Est' };
const TR = { 'ا': 'a', 'أ': 'a', 'إ': 'e', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'o', 'ي': 'i', 'ى': 'a', 'ة': 'a', 'ئ': 'e', 'ؤ': 'o', 'ء': '' };
export const latin = w => { if (NM[w]) return NM[w]; let o = [...w].map((c, i) => i === 0 && c === 'و' ? 'w' : i === 0 && c === 'ي' ? 'y' : (TR[c] ?? c)).join('').replace(/[^A-Za-z0-9]/g, ''); if (/^al/.test(o) && NM[w.slice(2)]) o = 'Al' + NM[w.slice(2)].toLowerCase(); return o ? o[0].toUpperCase() + o.slice(1) : ''; };
// v20.60: واتساب على الآيفون رفض الاسم العربي تاني («Couldn't send message») ⇒ رجعنا للاسم اللاتيني (رقم التقرير + اسم العميل بحروف إنجليزي)
const asciiName = (n, pre = 'Shamrani') => { const s = String(n || '').replace(/\.pdf$/i, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^تقرير\s*/, ''); const p = s.split(/[\s\-_]+/).map(w => /[\u0600-\u06FF]/.test(w) ? latin(w) : (w.match(/[A-Za-z0-9]+/g) || []).join('-')).filter(Boolean); return (pre + (p.length ? '-' + p.join('-') : '-report')).slice(0, 90) + '.pdf'; };
export async function shareFile(blob, name, text, o = {}) { // v20.85: o.pre = أول الاسم اللاتيني على الآيفون (تقرير باسم شركة تانية مايبدأش بـ Shamrani)
  if (CAP()) { const P = NP(); if (!P) { appOld(); return 'old'; } await copyText(text); return nativeShare(P, blob, name, text); }
  const ios = isIOS(), f = ios ? new File([await blob.arrayBuffer()], asciiName(name, o.pre || 'Shamrani'), { type: 'application/pdf', lastModified: Date.now() }) : new File([blob], name, { type: blob.type || 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    const cp = await copyText(text); // لازم قبل المشاركة (لسه جوه ضغطة الزرار)
    if (cp) note('📋 الرسالة اتنسخت — بعد ما تختار العميل وتبعت الملف، الصقها في المحادثة');
    try { await navigator.share(ios ? { files: [f], title: '' } : { files: [f] }); if (!cp && text) copyBtn(text); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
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
