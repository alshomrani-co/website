// قراءة الصك (السجل العقاري / العدل) ورخصة البناء (بلدي) من PDF أو صورة
// كل خانة بترجع بحالتها: auto = اتقرت من جدول بثقة، check = تخمين لازم يتراجع (بتظهر صفرا)
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
export const N = s => toEn(String(s ?? '').normalize('NFKC')).replace(/اال/g, 'الا').replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim();
export const nk = s => N(s).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
export const num = v => { const x = parseFloat(toEn(String(v ?? '')).replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : NaN; };
let pdfjs = null;
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('تعذّر تحميل قارئ الـ PDF — اتأكد من الإنترنت')); document.head.appendChild(s); });
export async function getPdfjs() { if (pdfjs) return pdfjs; await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'); pdfjs = window.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; return pdfjs; }
export async function pdfItems(file) {
  const lib = await getPdfjs(), doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise, out = [];
  for (let p = 1; p <= Math.min(doc.numPages, 4); p++) { const pg = await doc.getPage(p), tc = await pg.getTextContent(); tc.items.forEach(it => { const s = N(it.str); if (s) out.push({ p, s, x: it.transform[4] + (it.width || 0) / 2, y: it.transform[5] }); }); }
  return out;
}
// صفحات الـ PDF كصور (للمخططات قبل/بعد)
export async function pdfPages(file, scale = 1.6, max = 12) {
  const lib = await getPdfjs(), doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise, out = [];
  for (let p = 1; p <= Math.min(doc.numPages, max); p++) { const pg = await doc.getPage(p), vp = pg.getViewport({ scale }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push(c.toDataURL('image/jpeg', .82)); }
  return out;
}
const rv = t => [...t].reverse().join(''), eq = (a, L) => nk(a) === nk(L) || rv(nk(a)) === nk(L);
const HD = ['المساحه', 'القطعه', 'البلك', 'المخطط', 'الحي', 'المدينه', 'استعمالاتها', 'رقم الهويه', 'نوع الهويه', 'نسبه التملك', 'الجنسيه', 'مالك العقار'];
function under(items, labels, maxDy = 70) {
  for (const L of labels) { const hs = items.filter(i => eq(i.s, L)).sort((a, b) => a.y - b.y);
    for (const h of hs) { const c = items.filter(i => i.p === h.p && i.y < h.y && h.y - i.y < maxDy && Math.abs(i.x - h.x) < 60 && !HD.some(x => eq(i.s, x))).sort((a, b) => (b.y - a.y) || Math.abs(a.x - h.x) - Math.abs(b.x - h.x));
      if (c[0]) { const row = c.filter(i => Math.abs(i.y - c[0].y) < 2.5 && Math.abs(i.x - h.x) < 60); return row.every(i => /^[\d./\-]+$/.test(i.s)) ? row.sort((a, b) => a.x - b.x).map(i => i.s).join('') : row.sort((a, b) => b.x - a.x).map(i => i.s).join(' '); } } }
  return '';
}
function after(text, labels) { for (const L of labels) { const m = text.match(new RegExp(L + '\\s*[:/\\-]?\\s*([^\\n:]{1,40})')); if (m) return N(m[1]).replace(/^[\s:/-]+/, ''); } return ''; }
const sameRow = (items, it, tol = 3) => items.filter(i => i.p === it.p && Math.abs(i.y - it.y) < tol).sort((a, b) => b.x - a.x); // من اليمين للشمال
const isNum = s => /^-?[\d.,]+$/.test(s);
// صفوف الحدود في الرخصة: [وصف | طول | ارتداد] — الترتيب شمال، جنوب، شرق، غرب
function licBounds(items) {
  const D = ['N', 'S', 'E', 'W'], rows = [];
  items.filter(i => /^(قطعه|قطعة|شارع|ممر|جار|حديقه|حديقة|مواقف|ارض|أرض|ساحه|ساحة|مسجد|مدرسه|مدرسة)/.test(i.s)).forEach(it => { const r = sameRow(items, it), nums = r.filter(i => i.x < it.x && isNum(i.s)); if (nums.length >= 1 && !rows.some(x => x.y === it.y && x.p === it.p)) rows.push({ p: it.p, y: it.y, desc: it.s, len: num(nums[0].s), set: nums[1] ? num(nums[1].s) : NaN }); });
  rows.sort((a, b) => a.p - b.p || b.y - a.y);
  return rows.slice(0, 4).map((r, i) => ({ dir: D[i], desc: r.desc, len: r.len, set: r.set }));
}
// مكونات البناء في الرخصة: [الدور | عدد | الاستخدام | عدد | المساحة]
const FLOORS = /^(قبو|بدروم|دور|الدور|ملحق|أسوار|اسوار|سور|ميزانين|سطح|مواقف)/;
function licComps(items) {
  const out = [];
  items.filter(i => FLOORS.test(i.s)).forEach(it => { const r = sameRow(items, it).filter(i => i.x < it.x); if (!r.length) return; const nums = r.filter(i => isNum(i.s)), use = r.find(i => !isNum(i.s));
    if (!nums.length || out.some(o => o.y === it.y && o.p === it.p)) return; out.push({ p: it.p, y: it.y, floor: it.s, units: nums[0] ? nums[0].s : '', use: use ? use.s : '', count: nums.length > 2 ? nums[1].s : '', area: num(nums[nums.length - 1].s) }); });
  out.sort((a, b) => a.p - b.p || b.y - a.y);
  return out.map(({ p, y, ...o }) => o);
}
export function boundsText(text) {
  const o = {}; const R = { N: 'شمال', S: 'جنوب', E: 'شرق', W: 'غرب' };
  Object.entries(R).forEach(([k, w]) => { const m = text.replace(/\s+/g, ' ').match(new RegExp(w + '[يىاًأا]*\\s*[:：]\\s*(.{2,60}?)\\s*بطول\\s*:?\\s*\\(?\\s*([\\d.,]+)')); if (m) o[k] = { desc: N(m[1]).replace(/[،,:]$/, ''), len: num(m[2]) }; });
  return o;
}
// صورة/صفحات → صور JPEG مضغوطة (أي حجم ملف بيدخل)
export const fileURL = f => new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = j; fr.readAsDataURL(f); });
export const shrink = (src, max = 1800, q = .85) => new Promise(r => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); r(c.toDataURL('image/jpeg', q)); }; im.onerror = () => r(''); im.src = src; });
export const isPdf = f => /pdf/i.test(f.type) || /\.pdf$/i.test(f.name || '');
export async function fileToImages(f, max = 3) { if (isPdf(f)) return Promise.all((await pdfPages(f, 2, max)).map(d => shrink(d, 1800))); return [await shrink(await fileURL(f), 2000)]; }
// إعدادات قارئ الـ AI (بيتحط رابطه من غرفة التحكم)
let AI = { url: '', getToken: null };
export const setAI = o => { AI = Object.assign(AI, o || {}); };
export const aiReady = () => !!AI.url;
export async function aiRead(images, hint) {
  if (!AI.url) throw new Error('قارئ الـ AI مش متوصّل — حط رابطه من غرفة التحكم');
  const tok = AI.getToken ? await AI.getToken() : '';
  const r = await fetch(AI.url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ images: images.slice(0, 4), hint: hint || '' }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ('AI ' + r.status)); return j;
}
// تحويل رد الـ AI لنفس شكل القراءة العادية — كله «راجعها»
export function fromAI(j) {
  const v = {}, st = {}, F = j.fields || {};
  Object.entries(F).forEach(([k, x]) => { x = N(x); if (!x) return; if (k === 'lat' || k === 'lng') { v['_' + k] = +x; return; } v[k] = x; st[k] = 'check'; });
  if (v.deedArea) v.deedArea = String(num(v.deedArea) || v.deedArea);
  Object.entries(j.bounds || {}).forEach(([d, b]) => { if (!b) return; if (N(b.desc)) { v['dd_' + d] = N(b.desc); st['dd_' + d] = 'check'; } if (N(b.len)) { v['dl_' + d] = String(num(b.len) || N(b.len)); st['dl_' + d] = 'check'; } if (N(b.set)) v['ds_' + d] = String(num(b.set)); });
  if (Array.isArray(j.comps) && j.comps.some(c => c && c.floor)) v._comps = j.comps.filter(c => c && c.floor).map(c => ({ floor: N(c.floor), units: N(c.units), use: N(c.use), area: num(c.area) }));
  return { v, st, ocr: true, ai: true, kind: j.kind || 'other', planTitle: N(j.planTitle), planStage: j.planStage || '', unsure: j.unsure || [], found: Object.keys(v).filter(k => !k.startsWith('_')).length };
}
let tess = null;
async function ocrImages(images, toast) {
  if (!tess) { await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js'); tess = window.Tesseract; }
  toast('بنقرأ بالـ OCR… أول مرة بتاخد دقيقة عشان ملف اللغة العربية');
  const w = await tess.createWorker('ara+eng'); let t = ''; try { for (const im of images) { const r = await w.recognize(im); t += '\n' + r.data.text; } } finally { await w.terminate(); }
  return N(t.replace(/\n/g, ' \n '));
}
// القراءة: PDF فيه كلام ← مباشر (أخضر). صورة أو PDF متصوّر ← الـ AI، ولو مش متاح ← OCR
export async function readDoc(file, toast = () => { }, hint) {
  let items = [], text = '';
  if (isPdf(file)) { items = await pdfItems(file); text = items.map(i => i.s).join('\n'); }
  if (text.replace(/\s/g, '').length > 40) { const r = parse(items, text, false); r.text = true;
    if (/السجل/.test(text) && /تسجيل/.test(text) && /ملكي[هة]/.test(text) && /خريط/.test(nk(text))) { try { const M = await rerMap(file, toast); if (M && M.corners.length >= 3) { r.v._utm = M.corners; const STR = { N: 'شمال', E: 'شرق', S: 'جنوب', W: 'غرب' };
        M.sides.forEach(sd => { if (r.v['dd_' + sd.dir]) return; r.v['dd_' + sd.dir] = sd.kind === 'parcel' ? (sd.nb ? 'قطعة رقم ' + sd.nb : 'قطعة مجاورة') : ('شارع' + (sd.roadName ? ' ' + sd.roadName : '') + (sd.roadW ? ` عرض ${sd.roadW} م` : '')); r.v['dl_' + sd.dir] = String(Math.abs(sd.len - Math.round(sd.len)) < .05 ? Math.round(sd.len) : Math.round(sd.len * 100) / 100); r.st['dd_' + sd.dir] = sd.kind === 'road' && !sd.roadW ? 'check' : 'auto'; r.st['dl_' + sd.dir] = 'auto'; });
        r.found = (r.found || 0) + M.sides.length * 2; r.mapRead = M; if (M.sketch) r.v._sketch = M.sketch; } } catch (e) { toast('مقدرتش أقرا خريطة الصك: ' + e.message, 1); } }
    return r; }
  toast('الملف صورة — بنقراه…'); const images = await fileToImages(file);
  if (!images.filter(Boolean).length) throw new Error('الملف مش صورة ولا PDF مفهوم');
  if (AI.url) { try { toast('الـ AI بيقرا المستند…'); const r = fromAI(await aiRead(images, hint)); r.images = images; return r; } catch (e) { toast('الـ AI: ' + e.message + ' — هنجرّب OCR', 1); } }
  const t = await ocrImages(images, toast); const r = parse([], t, true); r.images = images; return r;
}
// نوع المالك: هوية تبدأ بـ 1 أو 2 = فرد («المالك») — اسم فيه شركة/مؤسسة/مكتب أو رقم يبدأ بـ 7 = منشأة («الشركة/المؤسسة»)
export function ownerKind(name, id) {
  const n = nk(name || ''), d = toEn(String(id || '')).replace(/\D/g, '');
  if (/(^|\s)(شركه|مؤسسه|موسسه|مكتب|مصنع|جمعيه|هيئه)(\s|$)/.test(n) || /^7/.test(d)) return 'co';
  if (/^[12]/.test(d)) return 'ind'; return n ? 'ind' : '';
}
export const ownerLabel = k => k === 'co' ? 'الشركة/المؤسسة' : 'المالك';
// جدول الملاك في صك السجل العقاري (ممكن أكتر من مالك بنسبهم)
function deedOwners(items) {
  const oh = items.find(i => eq(i.s, 'نسبه التملك')); if (!oh) return [];
  const H = (L) => items.find(i => i.p === oh.p && Math.abs(i.y - oh.y) < 3 && eq(i.s, L));
  const nh = H('مالك العقار'), na = H('الجنسيه'), idh = H('رقم الهويه'), ty = H('نوع الهويه');
  const below = items.filter(i => i.p === oh.p && i.y < oh.y - 3 && oh.y - i.y < 260).sort((a, b) => b.y - a.y);
  const rows = []; let last = oh.y;
  for (const it of below) { if (last - it.y > 45) break; let r = rows.find(x => Math.abs(x.y - it.y) < 3); if (!r) { r = { y: it.y, it: [] }; rows.push(r); } r.it.push(it); last = it.y; }
  const out = [];
  rows.forEach(r => { const share = r.it.find(i => Math.abs(i.x - oh.x) < 40 && /^[\d.]+$/.test(i.s)); const id = r.it.find(i => /^\d{9,11}$/.test(i.s));
    const cut = na ? (na.x + (nh ? nh.x : na.x + 120)) / 2 : oh.x + 60;
    const name = r.it.filter(i => i.x > cut && !/^[\d.%()]+$/.test(i.s) && !HD.some(x => eq(i.s, x))).sort((a, b) => b.x - a.x).map(i => i.s).join(' ');
    const nat = na ? r.it.filter(i => Math.abs(i.x - na.x) < 30 && !/^[\d.%]+$/.test(i.s)).map(i => i.s).join(' ') : '';
    if (id || share) out.push({ name: N(name), id: id ? id.s : '', share: share ? String(+share.s) : '', nat: N(nat) }); });
  return out.filter(o => o.name);
}

/* v17: «صك تسجيل ملكية» من السجل العقاري (RER) — الكلام بيطلع كلمات منفصلة، فبنجمّع العناوين ونقرا العمود اللي تحتها */
function rerParse(items) {
  const o = {}, P = items.filter(i => i.p === 1), rows = {};
  P.forEach(i => { const k = Math.round(i.y); const key = Object.keys(rows).find(r => Math.abs(r - k) <= 2) ?? k; (rows[key] = rows[key] || []).push(i); });
  const R = Object.entries(rows).map(([y, a]) => ({ y: +y, a: a.sort((p, q) => q.x - p.x) })).sort((p, q) => q.y - p.y);
  const has = (r, w) => r.a.some(i => eq(i.s, w));
  // صف عناوين ← لكل عنوان: مركزه، والقيمة من الصف اللي تحته في نفس العمود
  const table = heads => { const r = R.find(r => heads.filter(h => h.split(' ').every(w => has(r, w))).length >= Math.ceil(heads.length * .6)); if (!r) return null;
    const cols = heads.map(h => { const ws = h.split(' '); const it = r.a.filter(i => ws.some(w => eq(i.s, w))); const near = it.filter(i => it.some(j => j !== i && Math.abs(j.x - i.x) < 60) || ws.length === 1);
      return { h, x: near.length ? near.reduce((a, i) => a + i.x, 0) / near.length : NaN }; }).filter(c => isFinite(c.x)).sort((a, b) => b.x - a.x);
    const bounds = cols.map((c, i) => [i ? (cols[i - 1].x + c.x) / 2 : 1e9, cols[i + 1] ? (cols[i + 1].x + c.x) / 2 : -1e9]);
    const below = R.filter(x => x.y < r.y - 4 && r.y - x.y < 200); const out = []; let py = r.y;
    for (const br of below) { if (py - br.y > 45) break; py = br.y; const vals = {}; let any = 0; cols.forEach((c, i) => { const w = br.a.filter(t => t.x < bounds[i][0] && t.x > bounds[i][1]); if (w.length) { any++; vals[c.h] = w; } });
      if (!any || Object.keys(vals).some(k => vals[k].some(t => HD.some(x => eq(t.s, x))))) break; if (br.a.some(t => /^(بيانات|معلومات|ملاك)$/.test(nk(t.s)))) break; out.push(vals); }
    return out; };
  const txt = (ws, h) => { if (!ws) return ''; const allNum = ws.every(t => /^[\d.,/%\-():]+$/.test(t.s));
    if (/القطعة|رقم القطعه/.test(h) || ws.some(t => t.s === '/')) return ws.slice().sort((a, b) => b.x - a.x).map(t => t.s).join('').replace(/\s+/g, '');
    return (allNum ? ws.slice().sort((a, b) => a.x - b.x) : ws).map(t => t.s).join(' ').replace(/\s+/g, ' ').replace(/\s*%\s*/, '').trim(); };
  const A = table(['المدينة', 'الحي', 'المخطط', 'البلك', 'القطعة', 'المساحة', 'استعمالاتها']);
  if (A && A[0]) { const v = A[0], g = h => txt(v[h], h); o.city = g('المدينة'); o.district = g('الحي'); o.plan = g('المخطط'); o.block = g('البلك'); o.plot = g('القطعة'); o.deedArea = g('المساحة'); o.landUse = g('استعمالاتها'); }
  const B = table(['نوع العقار', 'حالة العقار', 'قيمة انتقال الملكية', 'تاريخ الشراء']);
  if (B && B[0]) { const v = B[0], g = h => txt(v[h], h); o.propType = g('نوع العقار'); o.propStatus = g('حالة العقار'); o.price = g('قيمة انتقال الملكية').replace(/[^\d.]/g, ''); o.buyDate = g('تاريخ الشراء'); }
  const C = table(['مالك العقار', 'الجنسية', 'نسبة التملك', 'نوع الهوية', 'رقم الهوية']);
  if (C && C.length) o._owners = C.map(v => ({ name: txt(v['مالك العقار']), nat: txt(v['الجنسية']), share: (txt(v['نسبة التملك']).match(/[\d.]+/) || [''])[0].replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1'), idType: txt(v['نوع الهوية']), id: txt(v['رقم الهوية']).replace(/\D/g, '') }))
    .filter(x => x.name && (x.id || x.share));
  const all = items.map(i => i.s).join(' ');
  o.deedNo = (all.match(/\b(\d{14,18})\b/) || [])[1] || '';
  const iss = items.filter(i => eq(i.s, 'إصدار')).map(h => items.filter(t => t.p === h.p && Math.abs(t.y - h.y) < 2.5 && t.x < h.x).sort((a, b) => a.x - b.x).map(t => t.s).join(''))[0] || '';
  o.issueDate = (iss.match(/(\d{4}\/\d{1,2}\/\d{1,2})/) || [])[1] || '';
  o.copyNo = ((items.filter(i => eq(i.s, 'النسخة')).map(h => items.filter(t => t.p === h.p && Math.abs(t.y - h.y) < 2.5 && t.x < h.x && /^\d+$/.test(t.s)).map(t => t.s)[0])[0]) || '');
  if (o.deedArea) o.deedArea = String(num(o.deedArea));
  return o;
}
/* v19.45: إحداثيات أركان خريطة الصك — قص حوالين كل ركن (من أطراف القطعة الخضرا + أماكن الأرقام في القراءة الأولى)، تكبير ×8، قراءة 6 مرات، والتصويت */
async function rerCorners(page, ctx, cv, words, mkWorker) {
  const S0 = cv.width / page.getViewport({ scale: 1 }).width, W = cv.width, H = cv.height, D = ctx.getImageData(0, 0, W, H).data;
  const isG = i => D[i + 1] - D[i] >= 15 && D[i + 1] - D[i + 2] >= 10 && D[i] > 120;
  const S = 3, gw = Math.ceil(W / S), gh = Math.ceil(H / S), grid = new Uint8Array(gw * gh), lab = new Int32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (isG(((y * S) * W + x * S) * 4)) grid[y * gw + x] = 1;
  let best = 0, bn = 0, cur = 0; const q = new Int32Array(gw * gh);
  for (let i = 0; i < grid.length; i++) if (grid[i] && !lab[i]) { cur++; let h = 0, t = 0, n = 0; q[t++] = i; lab[i] = cur; while (h < t) { const j = q[h++]; n++; const x = j % gw; for (const k of [j - 1, j + 1, j - gw, j + gw]) { if (k < 0 || k >= grid.length || lab[k] || !grid[k]) continue; if ((k === j - 1 && x === 0) || (k === j + 1 && x === gw - 1)) continue; lab[k] = cur; q[t++] = k; } } if (n > bn) { bn = n; best = cur; } }
  const P = []; if (best) for (let i = 0; i < lab.length; i++) if (lab[i] === best) P.push([(i % gw) * S, ((i / gw) | 0) * S]);
  const A = []; const add = (x, y) => { if (!A.some(a => Math.hypot(a[0] - x, a[1] - y) < 45 * S0)) A.push([x, y]); };
  words.filter(t => /\d{6,7}[.,]\d/.test(t.s)).forEach(t => add(t.x, t.y));
  if (P.length) { const ext = f => P.reduce((a, p) => f(p) > f(a) ? p : a); [p => -p[0] - p[1], p => p[0] - p[1], p => p[0] + p[1], p => -p[0] + p[1]].forEach(f => { const v = ext(f); add(v[0], v[1]); }); }
  if (!A.length) return [];
  const SC = 8, k = SC / S0, BW = 150, BH = 90, w = await mkWorker('eng'); const raw = [];
  try { await w.setParameters({ tessedit_char_whitelist: 'NE.0123456789' });
    for (const [ax, ay] of A) { const vs = []; const cx = ax * k, cy = ay * k, sw = BW * SC, sh = BH * SC;
      const c0 = document.createElement('canvas'); c0.width = sw; c0.height = sh; const g0 = c0.getContext('2d', { willReadFrequently: true }); g0.fillStyle = '#fff'; g0.fillRect(0, 0, sw, sh);
      await page.render({ canvasContext: g0, viewport: page.getViewport({ scale: SC }), transform: [1, 0, 0, 1, -(cx - sw / 2), -(cy - sh / 2)] }).promise;
      const base = g0.getImageData(0, 0, sw, sh);
      for (const th of [0, 120, 160]) { const c2 = document.createElement('canvas'); c2.width = sw / 2; c2.height = sh / 2; const g2 = c2.getContext('2d', { willReadFrequently: true });
        const t0 = document.createElement('canvas'); t0.width = sw; t0.height = sh; const tg = t0.getContext('2d'); const im = new ImageData(new Uint8ClampedArray(base.data), sw, sh);
        if (th) { const d = im.data; for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]); d[i] = d[i + 1] = d[i + 2] = m < th ? 0 : 255; } }
        tg.putImageData(im, 0, 0); g2.drawImage(t0, 0, 0, c2.width, c2.height);
        for (const psm of ['6', '11']) { await w.setParameters({ tessedit_pageseg_mode: psm }); const r = await w.recognize(c2); vs.push(String(r.data.text || '').replace(/\s+/g, ' ')); } }
      const vote = re => { const M = {}; vs.forEach(t => { const m = t.match(re); if (m) M[m[1]] = (M[m[1]] || 0) + 1; }); const e = Object.entries(M).sort((a, b) => b[1] - a[1])[0]; return e && e[1] >= 2 ? +e[0] : NaN; };
      const n = vote(/(2[5-9]\d{5}\.\d{1,2})/), e = vote(/(?:^|[^\d])([2-8]\d{5}\.\d{1,2})(?!\d)/);
      if (isFinite(n) && isFinite(e)) raw.push({ e, n }); } } finally { await w.terminate(); }
  const out = []; raw.forEach(p => { if (!out.some(o => Math.hypot(o.e - p.e, o.n - p.n) < .5)) out.push(p); });
  // كل الأركان لازم تكون قريبة من بعض (قطعة واحدة) — نشيل اللي بعيد عن الوسيط
  if (out.length > 2) { const md = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], me = md(out.map(p => p.e)), mn = md(out.map(p => p.n)); return out.filter(p => Math.hypot(p.e - me, p.n - mn) < 2000); }
  return out;
}
/* v17: خريطة القطعة في صك السجل العقاري صورة — بنقرا الإحداثيات بالـ OCR (أرقام إنجليزي)، ونحسب الأطوال والاتجاهات، ونعرف الجار (شارع ولا قطعة) من ألوان الخريطة */
export async function rerMap(file, toast = () => { }) {
  const lib = await getPdfjs(), doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise; let page = null;
  for (let p = 1; p <= Math.min(doc.numPages, 4); p++) { const pg = await doc.getPage(p), tc = await pg.getTextContent(); if (tc.items.some(i => /خريطة/.test(N(i.str)) || /خريطه/.test(nk(i.str)) || /قطعة الأرض|قطعه الارض/.test(nk(i.str)) && p > 1)) { page = pg; if (tc.items.some(i => /خريط/.test(nk(i.str)))) break; } }
  if (!page) return null;
  let ownNo = ''; try { const tc = await page.getTextContent(); ownNo = ((tc.items.map(i => i.str).join(' ').match(/\d{16}/) || [])[0]) || ''; } catch (e) { }
  const vp = page.getViewport({ scale: 3 }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); await page.render({ canvasContext: ctx, viewport: vp }).promise;
  if (!tess) { await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js'); tess = window.Tesseract; }
  toast('بنقرا إحداثيات الخريطة…');
  const w = await tess.createWorker('eng'); let words = [];
  try { await w.setParameters({ tessedit_pageseg_mode: '11' }); const r = await w.recognize(cv); words = (r.data.words || []).map(x => ({ s: x.text, x: (x.bbox.x0 + x.bbox.x1) / 2, y: (x.bbox.y0 + x.bbox.y1) / 2 })); } finally { await w.terminate(); }
  const fnum = t => +((t.match(/\d+\.\d+/) || [])[0] || NaN);
  const Ns = words.filter(t => /2[5-9]\d{5}\.\d/.test(t.s.replace(/[,]/g, '.'))).map(t => ({ v: fnum(t.s.replace(/,/g, '.')), x: t.x, y: t.y }));
  const Es = words.filter(t => /(^|\D)[2-8]\d{5}\.\d/.test(t.s.replace(/,/g, '.')) && !/2[5-9]\d{5}\./.test(t.s)).map(t => ({ v: fnum(t.s.replace(/,/g, '.')), x: t.x, y: t.y }));
  const ids = words.filter(t => /\d{16}/.test(t.s)).map(t => ({ id: t.s.match(/\d{16}/)[0], x: t.x, y: t.y }));
  const corners = Ns.map(n => { const e = Es.slice().sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0]; return e && Math.hypot(e.x - n.x, e.y - n.y) < 200 ? { e: e.v, n: n.v } : null; }).filter(Boolean);
  // v19.45: القراءة الدقيقة — نكبّر حتة صغيرة حوالين كل ركن ونقراها كذا مرة ونختار الأكتر تكرار (الأرقام صغيرة وفوقها خطوط الخريطة)
  try { const fine = await rerCorners(page, ctx, cv, words, w2 => tess.createWorker(w2)); if (fine.length >= 3 && (fine.length >= corners.length || corners.length < 3)) corners.splice(0, corners.length, ...fine); } catch (e) { console.warn('rerCorners', e); }
  if (corners.length < 3) return { corners: [] };
  // ترتيب مع عقارب الساعة
  const cx = corners.reduce((a, p) => a + p.e, 0) / corners.length, cy = corners.reduce((a, p) => a + p.n, 0) / corners.length;
  corners.sort((a, b) => Math.atan2(b.n - cy, b.e - cx) - Math.atan2(a.n - cy, a.e - cx));
  const start = corners.reduce((bi, p, i, arr) => p.n > arr[bi].n ? i : bi, 0); const C = corners.slice(start).concat(corners.slice(0, start));
  // القطعة الخضرا على الصورة (علشان نعرف الجيران)
  const D = ctx.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height, px = (x, y) => { const i = (y * W + x) * 4; return [D[i], D[i + 1], D[i + 2]]; };
  const isG = c => c[1] - c[0] >= 15 && c[1] - c[2] >= 10 && c[0] > 120; let gx = 0, gy = 0, gn = 0, ext = { t: null, b: null, l: null, r: null };
  // أكبر مساحة خضرا متصلة = القطعة (مش اللوجو)
  const S3 = 3, gw = Math.ceil(W / S3), gh = Math.ceil(H / S3), grid = new Uint8Array(gw * gh), lab = new Int32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (isG(px(x * S3, y * S3))) grid[y * gw + x] = 1;
  let best = 0, bestN = 0, cur = 0; const q = new Int32Array(gw * gh);
  for (let i = 0; i < grid.length; i++) if (grid[i] && !lab[i]) { cur++; let h = 0, t = 0, n = 0; q[t++] = i; lab[i] = cur; while (h < t) { const j = q[h++]; n++; const x = j % gw, y = (j / gw) | 0; for (const k of [j - 1, j + 1, j - gw, j + gw]) { if (k < 0 || k >= grid.length || lab[k] || !grid[k]) continue; if ((k === j - 1 && x === 0) || (k === j + 1 && x === gw - 1)) continue; lab[k] = cur; q[t++] = k; } } if (n > bestN) { bestN = n; best = cur; } }
  for (let i = 0; i < lab.length; i++) if (lab[i] === best && best) { const x = (i % gw) * S3, y = ((i / gw) | 0) * S3; gx += x; gy += y; gn++; if (!ext.t || y < ext.t[1]) ext.t = [x, y]; if (!ext.b || y > ext.b[1]) ext.b = [x, y]; if (!ext.l || x < ext.l[0]) ext.l = [x, y]; if (!ext.r || x > ext.r[0]) ext.r = [x, y]; }
  // v19.45: رقم القطعة نفسها (جوه المساحة الخضرا) مش جار
  if (gn && ext.t) { const own = ids.filter(t => t.id === ownNo || (t.x > ext.l[0] && t.x < ext.r[0] && t.y > ext.t[1] && t.y < ext.b[1])); own.forEach(o => { const i = ids.indexOf(o); if (i >= 0) ids.splice(i, 1); }); }
  const out = { corners: C, ids, sides: [] };
  // v17.1: كروكي القطعة = جزء خريطة الصك نفسه حوالين القطعة (نفس شكل البوابة المكانية)
  if (gn && ext.t) { try { const x0 = ext.l[0], x1 = ext.r[0], y0 = ext.t[1], y1 = ext.b[1], cxp = (x0 + x1) / 2, cyp = (y0 + y1) / 2; let w = (x1 - x0) * 2.4, h = (y1 - y0) * 2.4; const AR = 1.7; if (w / h < AR) w = h * AR; else h = w / AR;
    const sx = Math.max(0, Math.round(cxp - w / 2)), sy = Math.max(0, Math.round(cyp - h / 2)), sw = Math.min(W - sx, Math.round(w)), sh = Math.min(H - sy, Math.round(h)), k = Math.min(1, 1400 / sw);
    const oc = document.createElement('canvas'); oc.width = Math.round(sw * k); oc.height = Math.round(sh * k); oc.getContext('2d').drawImage(cv, sx, sy, sw, sh, 0, 0, oc.width, oc.height); out.sketch = oc.toDataURL('image/jpeg', .86); } catch (e) { } }
  // أطوال واتجاهات كل ضلع (الاتجاه = أقرب اتجاه لعمود الضلع للخارج)
  const DIRN = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
  C.forEach((a, i) => { const b = C[(i + 1) % C.length], len = Math.hypot(a.e - b.e, a.n - b.n), mx = (a.e + b.e) / 2, my = (a.n + b.n) / 2, brg = (Math.atan2(mx - cx, my - cy) * 180 / Math.PI + 360) % 360;
    const dir = DIRN.slice().sort((p, q) => Math.min(Math.abs(p[1] - brg), 360 - Math.abs(p[1] - brg)) - Math.min(Math.abs(q[1] - brg), 360 - Math.abs(q[1] - brg)))[0][0];
    out.sides.push({ a, b, len: Math.round(len * 100) / 100, brg: Math.round(brg), dir }); });
  // الجار: نمشي من نص الضلع للخارج على الصورة
  if (gn && C.length === 4) {
    const gc = [gx / gn, gy / gn], pxC = { N: ext.t, E: ext.r, S: ext.b, W: ext.l }; // أركان الصورة الأقرب للأركان الحقيقية حسب الاتجاه
    const geoTop = C.reduce((a, p) => p.n > a.n ? p : a), geoR = C.reduce((a, p) => p.e > a.e ? p : a), geoB = C.reduce((a, p) => p.n < a.n ? p : a), geoL = C.reduce((a, p) => p.e < a.e ? p : a);
    const pmap = new Map([[geoTop, ext.t], [geoR, ext.r], [geoB, ext.b], [geoL, ext.l]]); void pxC;
    out.sides.forEach(sd => { const pa = pmap.get(sd.a), pb = pmap.get(sd.b); if (!pa || !pb) return; const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2; let vx = mx - gc[0], vy = my - gc[1]; const vl = Math.hypot(vx, vy); vx /= vl; vy /= vl;
      let road = 0, parcel = 0; for (let t = 10; t < 120; t += 2) { const X = Math.round(mx + vx * t), Y = Math.round(my + vy * t); if (X < 0 || Y < 0 || X >= W || Y >= H) break; const c = px(X, Y); if (c[0] - c[2] >= 5 || Math.min(...c) >= 250) road++; else if (Math.abs(c[0] - c[2]) < 3 && c[0] > 236 && c[0] < 249) parcel++; }
      sd.kind = road > parcel ? 'road' : 'parcel';
      if (sd.kind === 'parcel') { const probe = [mx + vx * 160, my + vy * 160]; const n = ids.filter(t => (t.x - mx) * vx + (t.y - my) * vy > 20).sort((p, q) => Math.hypot(p.x - probe[0], p.y - probe[1]) - Math.hypot(q.x - probe[0], q.y - probe[1]))[0]; if (n) sd.nb = n.id; }
      sd.px = { a: pa, b: pb, m: [mx, my], v: [vx, vy] }; }); }
  // v17.2: اسم الشارع وعرضه — بنقص الحتة اللي برّه الضلع، نعدلها على اتجاه الشارع، ونقراها عربي
  const WRX = t => { t = String(t || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); const m = t.match(/عر[ضص]\)?\s*:?\s*(\d{1,3}(?:\.\d+)?)\s*\(?\s*(?:م|متر)/) || t.match(/عر[ضص]\s*:?\s*(\d{1,3})/); return m && +m[1] >= 4 && +m[1] <= 120 ? m : null; };
  const roads = out.sides.filter(sd => sd.kind === 'road' && sd.px);
  if (roads.length) { let wa = null; try { toast('بنقرا أسامي الشوارع وعرضها…'); wa = await tess.createWorker('ara+eng'); await wa.setParameters({ tessedit_pageseg_mode: '6' });
    for (const sd of roads) { const { a: pa, b: pb, m, v } = sd.px, L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]); let best = '';
      for (const [d0, d1] of [[15, 150], [60, 260]]) { const cxp = m[0] + v[0] * (d0 + d1) / 2, cyp = m[1] + v[1] * (d0 + d1) / 2, bw = Math.round(L * 1.6), bh = d1 - d0;
        for (const flip of [0, Math.PI]) { const c2 = document.createElement('canvas'); c2.width = bw * 2; c2.height = bh * 2; const g = c2.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c2.width, c2.height); g.translate(c2.width / 2, c2.height / 2); g.scale(2, 2); g.rotate(-ang + flip); g.drawImage(cv, -cxp, -cyp);
          try { const r = await wa.recognize(c2); const t = String(r.data.text || '').replace(/\s+/g, ' ').trim(); if (WRX(t) && !WRX(best)) best = t; } catch (e) { } } if (WRX(best)) break; }
      const t = best.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), wm = WRX(t);
      // الاسم = كلمتين/تلاتة عربي قبل «(عرض» على طول (من غير أرقام)
      let nm = ''; const pre = t.split(/\(?\s*عر[ضص]/)[0].replace(/[()]/g, ' ').trim().split(/\s+/), keep = []; for (let i = pre.length - 1; i >= 0 && keep.length < 3; i--) { if (/^[\u0621-\u064A]{3,}$/.test(pre[i])) keep.unshift(pre[i]); else break; } if (keep.length) nm = keep.join(' ');
      if (wm) { sd.roadW = +wm[1]; if (nm && !/عر[ضص]|متر/.test(nm)) sd.roadName = nm.trim(); } }
  } catch (e) { console.warn('roads ocr', e); } finally { if (wa) try { await wa.terminate(); } catch (e) { } } }
  out.sides.forEach(sd => delete sd.px);
  return out;
}

/* v16.4: «وثيقة تملك عقار» من منصة البورصة العقارية / وزارة العدل (الشكل الجديد بجداول) */
const NONE = s => /^لا يوجد/.test(s || '');
function exDeed(items) {
  const o = {}, lab = L => items.filter(i => eq(i.s, L));
  // [العنوان | القيمة] في نفس الصف (القيمة على شمال العنوان)
  const kv = L => { for (const h of lab(L)) { const r = items.filter(i => i.p === h.p && Math.abs(i.y - h.y) < 3 && i.x < h.x - 5).sort((a, b) => b.x - a.x)[0]; if (r && !HD.some(x => eq(r.s, x))) return r.s; } return ''; };
  // [العنوان] فوق [القيمة] في عمود
  const col = (L, dy = 34) => { for (const h of lab(L)) { const c = items.filter(i => i.p === h.p && i.y < h.y - 3 && h.y - i.y < dy && Math.abs(i.x - h.x) < 45).sort((a, b) => b.y - a.y)[0]; if (c) return c.s; } return ''; };
  o.deedNo = kv('رقم الوثيقة'); o.deedDate = kv('تاريخ الوثيقة'); o.deedArea = kv('المساحة') || col('مساحة العقار) م2(');
  o.prevDeed = kv('رقم الوثيقة السابقة'); o.opType = kv('نوع العملية'); o.status = kv('الحالة'); o.limits = kv('القيود');
  o.plot = col('رقم القطعة'); o.plan = col('رقم المخطط'); o.district = col('الحي'); o.city = col('المدينة'); o.block = col('البلك');
  o.realId = col('رقم الهوية العقارية'); o.propType = col('نوع العقار'); o.landUse = col('نوع الاستخدام');
  Object.keys(o).forEach(k => { if (NONE(o[k])) o[k] = ''; });
  if (o.deedArea) o.deedArea = String(num(o.deedArea));
  // الملاك: صفوف تحت [رقم الهوية | الاسم | الجنسية | نسبة التملك] لحد ما الصفوف تخلص
  const sh = lab('نسبة التملك')[0];
  if (sh) { const H = L => items.find(i => i.p === sh.p && Math.abs(i.y - sh.y) < 3 && eq(i.s, L)), hn = H('الاسم'), hi = H('رقم الهوية'), hc = H('الجنسية');
    const owners = []; let y = sh.y;
    for (;;) { const row = items.filter(i => i.p === sh.p && i.y < y - 6 && y - i.y < 34); if (!row.length) break; const ry = Math.max(...row.map(i => i.y)), R = row.filter(i => Math.abs(i.y - ry) < 3);
      const at = (h, re) => h ? (R.find(i => Math.abs(i.x - h.x) < 60 && (!re || re.test(i.s))) || {}).s || '' : '';
      const id = at(hi, /^\d{8,11}$/), name = at(hn), nat = at(hc), share = (at(sh, /\d/).match(/[\d.]+/) || [])[0] || '';
      if (!id && !share) break; owners.push({ name: N(name), id, share, nat: N(nat) }); y = ry; }
    o._owners = owners.filter(x => x.name); }
  // الحدود: [الحد | النوع | وصف الحد | الطول] — الخلية ممكن تبقى سطرين
  const DIR = { 'شمالا': 'N', 'شماال': 'N', 'جنوبا': 'S', 'شرقا': 'E', 'غربا': 'W' }, hd = lab('الحد')[0];
  if (hd) { const H = L => items.find(i => i.p === hd.p && Math.abs(i.y - hd.y) < 3 && eq(i.s, L)), ht = H('النوع'), hs = H('وصف الحد');
    const A = items.filter(i => i.p === hd.p && i.y < hd.y && Math.abs(i.x - hd.x) < 30 && DIR[nk(i.s).replace(/[اً]+$/, 'ا')]).sort((a, b) => b.y - a.y);
    A.forEach((a, k) => { const top = k ? (A[k - 1].y + a.y) / 2 : hd.y - 6, bot = A[k + 1] ? (A[k + 1].y + a.y) / 2 : a.y - 40, band = items.filter(i => i.p === a.p && i.y < top && i.y > bot);
      const typ = ht ? (band.find(i => Math.abs(i.x - ht.x) < 30) || {}).s || '' : '';
      let lines = hs ? band.filter(i => Math.abs(i.x - hs.x) < 70 && i !== a).sort((p, q) => q.y - p.y).map(i => i.s) : [];
      // تصحيح اتجاه النص لما الخلية بتتقسم سطرين: «/ عرض 20 م + قطعة رقم 5» + «1» = «عرض 20 م + قطعة رقم 5 / 1»
      if (lines.length > 1 && /^\/\s*/.test(lines[0]) && /^[\d\s\/]+$/.test(lines[lines.length - 1])) lines = [lines[0].replace(/^\/\s*/, ''), '/ ' + lines.slice(1).join(' ')];
      let desc = lines.join(' ').replace(/\s+/g, ' ').replace(/\s*\/\s*/g, ' / ').trim();
      if (typ && !desc.startsWith(typ)) desc = (typ === 'قطعة' && /^رقم/.test(desc) ? 'قطعة ' : typ + ' ') + desc;
      const ln = band.filter(i => /^\d+(\.\d+)?$/.test(i.s) && (!hs || i.x < hs.x - 40)).sort((p, q) => Math.abs(p.y - a.y) - Math.abs(q.y - a.y))[0];
      const d = DIR[nk(a.s).replace(/[اً]+$/, 'ا')]; if (d && !o['dd_' + d]) { o['dd_' + d] = desc.trim(); o['dl_' + d] = ln ? String(num(ln.s)) : ''; } }); }
  return o;
}
export function parse(items, text, ocr) {
  text = toEn(String(text || '').normalize('NFKC'));
  const v = {}, st = {}, put = (k, val, sure) => { val = N(val); if (!val || v[k] || /^لا يوجد/.test(val)) return; v[k] = val; st[k] = sure && !ocr ? 'auto' : 'check'; };
  const t1 = text.replace(/\s+/g, ' '), isRER = /السجل/.test(t1) && /العقاري/.test(t1) && /تسجيل/.test(t1) && /ملكي[هة]/.test(t1) && !/بناء/.test(t1);
  const isLic = /رخص[هة] بناء/.test(text), isEx = !isLic && /وثيق[ةه] تملك عقار|البورص[ةه] العقاري[ةه]/.test(text), isDeed = (isEx || /صك|السجل العقاري|رقم العقار/.test(text)) && !isLic;
  if (isEx) { const X = exDeed(items); ['deedNo', 'deedDate', 'deedArea', 'plot', 'plan', 'district', 'city', 'block', 'landUse'].forEach(k => put(k, X[k], true));
    ['prevDeed', 'realId', 'propType', 'opType', 'status'].forEach(k => { if (X[k]) v['_' + k] = X[k]; });
    if (X._owners && X._owners.length) { v._owners = X._owners; put('owner', X._owners.map(o => o.name).join(' و '), true); if (X._owners[0].id) put('ownerId', X._owners[0].id, true); }
    ['N', 'S', 'E', 'W'].forEach(d => { if (X['dd_' + d]) { v['dd_' + d] = X['dd_' + d]; st['dd_' + d] = 'auto'; } if (X['dl_' + d]) { v['dl_' + d] = X['dl_' + d]; st['dl_' + d] = 'auto'; } }); }
  if (isRER && items.length) { const X = rerParse(items); ['deedNo', 'deedArea', 'plot', 'plan', 'district', 'city', 'block', 'landUse'].forEach(k => put(k, X[k], true)); put('deedDate', X.issueDate, true);
    ['propType', 'propStatus', 'price', 'buyDate', 'copyNo'].forEach(k => { if (X[k]) v['_' + k] = X[k]; });
    if (X._owners && X._owners.length) { v._owners = X._owners; put('owner', X._owners.map(o => o.name).join(' و '), true); if (X._owners[0].id) put('ownerId', X._owners[0].id, true); } }
  // الصك: جداول بعناوين أعمدة
  const U = (k, L, md) => { const x = under(items, L, md); if (x) put(k, x, true); };
  U('plot', ['القطعة', 'رقم القطعة']); U('plan', ['المخطط', 'رقم المخطط']); U('district', ['الحي']); U('city', ['المدينة']); U('block', ['البلك']);
  const ar = under(items, ['المساحة', 'مساحة الأرض']); if (ar && isFinite(num(ar))) put('deedArea', String(num(ar)), true);
  if (!isEx) { const O = deedOwners(items); if (O.length) { v._owners = O; put('owner', O.map(o => o.name).join(' و '), true); if (O[0].id) put('ownerId', O[0].id, true); } }
  U('owner', ['مالك العقار', 'اسم المالك'], 90); U('ownerId', ['رقم الهوية'], 90); U('landUse', ['استعمالاتها']);
  const dn = (text.match(/رقم العقار\s*[:/]?\s*(\d{6,})/) || text.match(/(\d{6,})\s*\/?\s*\n?رقم العقار/) || text.match(/رقم الصك\s*[:/]?\s*(\d{6,})/) || [])[1]; if (dn) put('deedNo', dn, true);
  // الرخصة: مفيش عناوين في طبقة النص — بنقرأ بالأنماط وكله بيبقى «راجعها»
  if (isLic) {
    const ln = (text.match(/\b(1\d{14})\b/) || [])[1]; put('licNo', ln, false);
    const lt = (text.match(/((?:تعديل|تجديد|إصدار|اصدار|هدم|ترميم)\s+رخص[هة] بناء)/) || [])[1]; put('licType', lt, false);
    const lines = text.split('\n'); const ow = lines.find(l => /^(مؤسس[هة]|شرك[هة]|مكتب)/.test(l) && !/الشمراني/.test(l)); if (ow) put('owner', ow, false);
    const idn = (text.match(/\b([127]\d{9})\b/) || [])[1]; put('ownerId', idn, false);
    const dst = (text.match(/حي\s+([^\n|]{2,25})/) || [])[1]; put('district', dst ? 'حي ' + dst.replace(/^حي\s*/, '') : '', false);
    const reg = items.find(i => /سجل عقاري|صك/.test(i.s)); if (reg) { const r = sameRow(items, reg, 4), right = r.filter(i => i.x > reg.x).sort((a, b) => a.x - b.x), left = r.filter(i => i.x < reg.x).sort((a, b) => b.x - a.x); if (right[0]) put('plan', right[0].s, false); if (right[1]) put('plot', right[1].s, false); const dno = left.find(i => /^\d{10,}$/.test(i.s)); if (dno) put('deedNo', dno.s, false); const dd = left.find(i => /\d{4}-\d{2}-\d{2}/.test(i.s)); if (dd) put('deedDate', dd.s, false); }
    const B = licBounds(items); B.forEach(b => { v['dd_' + b.dir] = b.desc; v['dl_' + b.dir] = isFinite(b.len) ? String(b.len) : ''; if (isFinite(b.set)) v['ds_' + b.dir] = String(b.set); st['dd_' + b.dir] = st['dl_' + b.dir] = 'check'; });
    v._comps = licComps(items);
    const area = items.find(i => /^\d{2,5}\.\d$/.test(i.s) && num(i.s) >= 100 && !v._comps.some(c => c.area === num(i.s)) && !B.some(b => b.len === num(i.s))); if (area) put('deedArea', String(num(area.s)), false);
    const ll = text.match(/\b(2\d\.\d{5,})\b[\s\S]{0,40}?\b(4\d\.\d{5,})\b/); if (ll) { v._lat = +ll[1]; v._lng = +ll[2]; }
    const dts = [...text.matchAll(/\b(\d{2}\/\d{2}\/14\d{2})\b/g)].map(m => m[1]); if (dts[0]) put('licDate', dts[0], false); if (dts[1]) put('licEnd', dts[1], false);
  }
  // صكوك العدل القديمة (OCR)
  const tx = text.replace(/\s+/g, ' ');
  const mo = (re, k) => { const m = tx.match(re); if (m) put(k, m[1], false); };
  mo(/الرقم\s*:?\s*(\d{8,14})/, 'deedNo'); mo(/التاريخ\s*:?\s*(\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*14\d{2})/, 'deedDate');
  mo(/قطع[ةه] الار[ضظ] رقم\s*:?\s*(بدون|[\d\/]+)/, 'plot'); mo(/المخطط رقم\s*:?\s*([\d\/]+)/, 'plan'); mo(/الواقع في حي\s+([^\s،,]+)/, 'district'); mo(/بمدينة\s+([^\s،,.]+)/, 'city');
  mo(/مساحتها\s*:?\s*\(?\s*([\d.,]+)/, 'deedArea'); mo(/انتقلت ملكيتها\s*(?:لـ|ل)?\s*:?\s*(.+?)\s+(?:سعودي|بموجب|الجنسية)/, 'owner'); mo(/سجل مدني رقم\s*:?\s*(\d{10})/, 'ownerId');
  if (v.deedDate && !isEx && st.deedDate === 'check' && /^\d{1,2}\s*\//.test(v.deedDate)) v.deedDate = v.deedDate.replace(/\s+/g, '').split('/').reverse().join('/');
  if (v.deedArea) v.deedArea = String(num(v.deedArea));
  // عام
  if (!v.plot) put('plot', after(text, ['رقم القطعة', 'القطعة رقم', 'قطعة رقم']), false);
  if (!v.plan) put('plan', after(text, ['رقم المخطط', 'المخطط رقم', 'مخطط رقم']), false);
  if (!v.district) put('district', after(text, ['الحي']), false);
  if (!v.deedDate) { const dd = (text.match(/(\d{4}[\/-]\d{1,2}[\/-]\d{1,2})/) || [])[1]; put('deedDate', dd, false); }
  const sec = (text.match(/(قطاع\s+[^\n]{3,30}?مدينة\s+الرياض)/) || [])[1]; put('sector', sec, !!sec);
  if (!isLic && !isEx) { const b = boundsText(text); Object.entries(b).forEach(([k, x]) => { v['dd_' + k] = x.desc; v['dl_' + k] = String(x.len); st['dd_' + k] = st['dl_' + k] = 'check'; }); }
  if (!isEx) ['owner', 'district'].forEach(k => { if (v[k] && /\Sال\S/.test(v[k].replace(/(^|\s)(و|ب|ف|ك|ل)?ال/g, ' '))) st[k] = 'check'; });
  v._kind = ownerKind(v.owner, v.ownerId);
  return { v, st, ocr, kind: isLic ? 'license' : isDeed ? 'deed' : 'doc', found: Object.keys(v).filter(k => !k.startsWith('_')).length };
}
