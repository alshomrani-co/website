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
  if (text.replace(/\s/g, '').length > 40) { const r = parse(items, text, false); r.text = true; return r; }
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
  const isLic = /رخص[هة] بناء/.test(text), isEx = !isLic && /وثيق[ةه] تملك عقار|البورص[ةه] العقاري[ةه]/.test(text), isDeed = (isEx || /صك|السجل العقاري|رقم العقار/.test(text)) && !isLic;
  if (isEx) { const X = exDeed(items); ['deedNo', 'deedDate', 'deedArea', 'plot', 'plan', 'district', 'city', 'block', 'landUse'].forEach(k => put(k, X[k], true));
    ['prevDeed', 'realId', 'propType', 'opType', 'status'].forEach(k => { if (X[k]) v['_' + k] = X[k]; });
    if (X._owners && X._owners.length) { v._owners = X._owners; put('owner', X._owners.map(o => o.name).join(' و '), true); if (X._owners[0].id) put('ownerId', X._owners[0].id, true); }
    ['N', 'S', 'E', 'W'].forEach(d => { if (X['dd_' + d]) { v['dd_' + d] = X['dd_' + d]; st['dd_' + d] = 'auto'; } if (X['dl_' + d]) { v['dl_' + d] = X['dl_' + d]; st['dl_' + d] = 'auto'; } }); }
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
