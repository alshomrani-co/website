// v16.7: شيت الإكسل بتاع الإشراف — نفس شكل شيت الشركة (ورقة لكل سنة: 2025 · 2026)
// استيراد: بيقرا الملف (.xlsx) ويضيف/يحدّث العملاء. تصدير: بيطلّع الشيت بنفس الأعمدة والعناوين والألوان.
import * as CD from './sup-codes.js?v=20.95';
import * as TP from './sup-tpl.js?v=20.95';
import * as RS from './sup-reset.js?v=20.95';

/* ================= الأعمدة (زي الشيت بالظبط A..AK) ================= */
const FL = ['الأرضي', 'الأول', 'الملحق'];
// كل عنصر: [عمود البداية, مفتاح المرحلة, نوع]  نوع: 1 = خانة واحدة ، 2 = رقم الطلب + تاريخ الرفع
export const STAGE_COLS = [
  [9, 'طلب إشراف', 1], [11, 'أعمال تجهيز الموقع', 1], [12, 'بدء المشروع', 1], [13, 'قبل صب الأساسات', 2], [15, 'قبل صب الميدات', 1],
  ...FL.map((f, i) => [16 + i, i < 2 ? `قبل صب سقف الدور ${f}` : 'قبل صب سقف الملحق', 1]),
  ...FL.map((f, i) => [19 + i, `نهاية العظم — ${f}`, 1]),
  ...FL.map((f, i) => [22 + i, `نهاية الواجهات والعزل — ${f}`, 1]),
  ...FL.map((f, i) => [25 + i, `نهاية التمديدات الإلكتروميكانيكية — ${f}`, 1]),
  ...FL.map((f, i) => [28 + i, `البلاط والنوافذ والأبواب — ${f}`, 1]),
  [31, 'التسليم النهائي', 2], [33, 'مرحلة الإشغال / الشهادة', 2]];
const NCOL = 38, DATE_COLS = new Set([10, 14, 32, 34]);
const SEP = ' — ';
const stKey = (k, lic, first) => first ? k : `${k} (رخصة ${lic})`;
export const splitPair = v => { const s = String(v || ''); const i = s.indexOf(SEP); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + SEP.length)]; };

/* ================= كتابة xlsx (مع ألوان ودمج) ================= */
const enc = new TextEncoder();
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const parts = [], cen = []; let off = 0;
  for (const [name, data] of files) { const nb = enc.encode(name), d = enc.encode(data), c = crc32(d);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, d);
    const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, nb.length, true); e.setUint32(42, off, true);
    cen.push(new Uint8Array(e.buffer), nb); off += 30 + nb.length + d.length; }
  const cs = cen.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const X = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
export const colL = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
// الستايلات: 0 عادي · 1 عنوان · 2 رأس جدول · 3 خانة · 4 اسم (يمين) · 5 أحمر · 6 أصفر · 7 أزرق · 8 رقم المشروع · 9 تاريخ · 10 شرح الألوان
const FILLS = ['FCE4D6', 'BDD7EE', 'FF0000', 'FFFF00', '0070C0', 'E2EFDA', '1F7244', 'E6F6EC', '1F9D55', 'FDF3E1'];
const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="m/d/yyyy"/></numFmts>
<fonts count="5"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="22"/><name val="Arial"/></font><font><b/><sz val="9"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts>
<fills count="${2 + FILLS.length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${FILLS.map(c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF9BA6B5"/></left><right style="thin"><color rgb="FF9BA6B5"/></right><top style="thin"><color rgb="FF9BA6B5"/></top><bottom style="thin"><color rgb="FF9BA6B5"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="16">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="9" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="10" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="11" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
// v19.44: شيتات السجل — الخانة { v, k } ⇒ ستايل (k: h رأس · on · cur · t إجمالي · غيره خانة عادية)
const K_ST = { h: 11, on: 12, cur: 13, t: 14 };
export const kSheet = (sh, map = K_ST) => ({ ...sh, rows: sh.rows.map(r => r.map(c => { const o = c && typeof c === 'object' ? c : { v: c ?? '' }; return { v: o.v, s: map[o.k] != null ? map[o.k] : (map.x != null ? map.x : 3) }; })) });
export function sheetXml(sh) {
  const rows = sh.rows.map((r, ri) => {
    const cells = []; (r || []).forEach((c, ci) => { if (c == null) return; const o = typeof c === 'object' ? c : { v: c }; const ref = colL(ci + 1) + (ri + 1), s = o.s ? ` s="${o.s}"` : '';
      if (o.v === '' || o.v == null) { if (o.s) cells.push(`<c r="${ref}"${s}/>`); return; }
      if (typeof o.v === 'number' && isFinite(o.v)) cells.push(`<c r="${ref}"${s}><v>${o.v}</v></c>`);
      else cells.push(`<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${X(o.v)}</t></is></c>`); });
    const ht = sh.heights && sh.heights[ri] ? ` ht="${sh.heights[ri]}" customHeight="1"` : '';
    return `<row r="${ri + 1}"${ht}>${cells.join('')}</row>`; }).join('');
  const fz = sh.freeze ? (() => { const m = /^([A-Z]+)(\d+)$/.exec(sh.freeze); const cn = m[1].split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1, rn = +m[2] - 1; return `<pane xSplit="${cn}" ySplit="${rn}" topLeftCell="${sh.freeze}" activePane="bottomLeft" state="frozen"/>`; })() : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView rightToLeft="1" workbookViewId="0" zoomScale="85">${fz}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>${sh.cols ? `<cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${rows}</sheetData>${sh.filter ? `<autoFilter ref="${sh.filter}"/>` : ''}${sh.merges && sh.merges.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}</worksheet>`;
}
export function book(sheets) {
  const names = sheets.map((s, i) => X(String(s.name).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) || 'Sheet' + (i + 1));
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="${sheets.findIndex(s => s.active) < 0 ? 0 : sheets.findIndex(s => s.active)}"/></bookViews><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES_XML],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)])]);
}

/* ================= قراية xlsx ================= */
async function inflate(u8) { const ds = new DecompressionStream('deflate-raw'); const r = new Response(new Blob([u8]).stream().pipeThrough(ds)); return new Uint8Array(await r.arrayBuffer()); }
async function unzip(buf) {
  const u = new Uint8Array(buf), dv = new DataView(buf); let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('الملف ده مش إكسل (.xlsx)');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {}, dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    const lnl = dv.getUint16(lo + 26, true), lxl = dv.getUint16(lo + 28, true), st = lo + 30 + lnl + lxl, raw = u.subarray(st, st + csz);
    out[name] = { meth, raw };
  }
  return { async text(name) { const f = out[name]; if (!f) return null; const d = f.meth === 0 ? f.raw : await inflate(f.raw); return new TextDecoder().decode(d); }, has: n => !!out[n] };
}
const xmlDoc = s => new DOMParser().parseFromString(s, 'application/xml');
const byTag = (el, t) => [...el.getElementsByTagName(t)];
const colN = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
export async function readBook(file) {
  const z = await unzip(await file.arrayBuffer());
  const sx = await z.text('xl/styles.xml'), SI = sx ? TP.stylesInfo(sx) : null;
  const ss = []; const sst = await z.text('xl/sharedStrings.xml'); if (sst) byTag(xmlDoc(sst), 'si').forEach(si => ss.push(byTag(si, 't').map(t => t.textContent).join('')));
  const wb = xmlDoc(await z.text('xl/workbook.xml')), rels = xmlDoc(await z.text('xl/_rels/workbook.xml.rels'));
  const rmap = {}; byTag(rels, 'Relationship').forEach(r => rmap[r.getAttribute('Id')] = r.getAttribute('Target'));
  const sheets = [];
  for (const s of byTag(wb, 'sheet')) {
    const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); let t = rmap[rid] || ''; t = t.replace(/^\//, ''); if (!t.startsWith('xl/')) t = 'xl/' + t;
    const xml = await z.text(t); if (!xml) continue; const d = xmlDoc(xml), rows = {}, sty = {};
    byTag(d, 'c').forEach(c => { const ref = c.getAttribute('r'); if (!ref) return; const r = +ref.replace(/[A-Z]+/g, ''), col = colN(ref), ty = c.getAttribute('t'); const v = byTag(c, 'v')[0];
      let val = null; if (ty === 's') val = v ? ss[+v.textContent] : null; else if (ty === 'inlineStr') val = byTag(c, 't').map(x => x.textContent).join(''); else if (ty === 'b') val = v ? v.textContent === '1' : null; else if (v) { const x = v.textContent; val = ty === 'str' || ty === 'e' ? x : (isNaN(+x) ? x : +x); }
      if (col <= 40 && c.getAttribute('s')) (sty[r] = sty[r] || {})[col] = c.getAttribute('s');
      if (val == null || val === '') return; (rows[r] = rows[r] || {})[col] = val; });
    sheets.push({ name: s.getAttribute('name'), rows, sty, rgbOf: SI ? SI.rgbOf : () => '' });
  }
  return sheets;
}

/* ================= تحويلات ================= */
const isoOfSerial = n => new Date(Math.round((n - 25569) * 864e5)).toISOString().slice(0, 10);
const serialOf = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 + 25569) : null; };
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const cellStr = (v, col) => { if (v == null) return ''; if (v === 0 || v === '0') return STAGE_COLSET().has(col) ? '0' : ''; /* v17.6: الصفر في خانات الطلبات بيتاخد رقم عادي */ if (typeof v === 'number') { if (DATE_COLS.has(col) && v > 30000 && v < 80000) return isoOfSerial(v); return String(Math.round(v * 1e6) / 1e6); } if (v instanceof Date) return v.toISOString().slice(0, 10); return toEn(String(v)).replace(/\s+/g, ' ').trim(); };
const num = v => { const n = parseInt(toEn(String(v ?? '')).replace(/\D/g, ''), 10); return isNaN(n) ? null : n; };
const normName = s => toEn(String(s || '')).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const sameName = (a, b) => { a = normName(a); b = normName(b); if (!a || !b) return false; if (a === b || a.includes(b) || b.includes(a)) return true; const w = a.split(' ').slice(0, 2).join(' '); return w.length > 4 && b.startsWith(w); };

/* ================= قراية شيت الشركة → مشاريع ================= */
export function parseYearSheet(sh) {
  const m = /(20\d\d)/.exec(sh.name || ''); if (!m) return null; const Y = +m[1];
  const R = sh.rows, keys = Object.keys(R).map(Number).sort((a, b) => a - b);
  const out = []; let cur = null; const hn = v => String(v ?? '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(), HR = [1, 2, 3, 4, 5, 6], HC = Array.from({ length: 16 }, (_, i) => 30 + i);
  const SCOL = HC.find(col => HR.some(h => /حاله ?(ال)?مشروع/.test(hn((R[h] || {})[col])))) || [38, 39, 40, 41, 42].find(col => HR.some(h => /^(ال)?حاله$/.test(hn((R[h] || {})[col])))), stHdr = SCOL === 35, NTC = [35, 36, 37, 38, 39, 40].find(col => HR.some(h => /^ملاحظات?$/.test(hn((R[h] || {})[col])))); // v20.89: عمود «ملاحظات» من عنوانه (شيت فيه «حالة الطلب» في 35) · v20.88: العنوان بأي كتابة (حالة/حاله · المشروع) أو «الحالة» لوحدها // v20.51: عمود AI بقى «حالة المشروع» ⇒ مش ملاحظات · v20.66: الحالة نفسها بتتقري
  for (const r of keys) {
    if (r < 5) continue; const row = R[r]; const get = c => cellStr(row[c], c);
    const A = get(1), B = get(2), E = get(5);
    if (/رقم المشروع|اسم المشروع/.test(A + B)) continue;
    const hasData = Array.from({ length: NCOL }, (_, i) => get(i + 1)).some(Boolean); if (!hasData) continue;
    if (A || (B && (!cur || normName(B) !== normName(cur.name)))) {
      cur = { year: Y, num: num(A), name: B || (cur && !A ? cur.name : ''), type: get(3), district: get(4), lics: [], notes: '', occupancy: '', phones: '', service: get(7), serviceYear: get(8), superYear: get(10), row: r, rc: (sh.sty && sh.rgbOf ? TP.statusOfRgb(sh.rgbOf((sh.sty[r] || {})[2])) : '') }; out.push(cur);
    } else if (!cur) continue;
    if (!cur.name && B) cur.name = B; if (!cur.type && get(3)) cur.type = get(3); if (!cur.district && get(4)) cur.district = get(4);
    if (!cur.service && get(7)) { cur.service = get(7); cur.serviceYear = get(8); }
    ['notes', 'occupancy', 'phones'].forEach((k, i) => { if (k === 'notes' && (NTC ? false : stHdr)) return; let v = get(k === 'notes' && NTC ? NTC : 35 + i); if (k === 'phones') v = v.split(/[\/\s،,-]+/).filter(Boolean).map(x => /^5\d{8}$/.test(x) ? '0' + x : x).join(' / '); if (v && !cur[k].includes(v)) cur[k] = cur[k] ? cur[k] + ' / ' + v : v; });
    const st = {}, sc = {}; const stOf = c => sh.sty && sh.rgbOf ? TP.statusOfRgb(sh.rgbOf((sh.sty[r] || {})[c])) : '';
    STAGE_COLS.forEach(([c, k, t]) => { const a = get(c), b = t === 2 ? get(c + 1) : ''; const v = t === 2 ? [a, b].filter(Boolean).join(SEP) : a; if (v) st[k] = v; const s2 = stOf(c) || (t === 2 ? stOf(c + 1) : ''); if (s2) sc[k] = s2; });
    if (SCOL) { const sv = sq(get(SCOL)); if (sv && !cur.xlSt) cur.xlSt = sv; } // v20.66: «حالة المشروع» من الإكسل
    cur.endRow = r;
    if (E || !cur.lics.length) cur.lics.push({ no: E, date: get(6), st, sc, row: r }); else { Object.assign(cur.lics[cur.lics.length - 1].st, st); Object.assign(cur.lics[cur.lics.length - 1].sc, sc); }
  }
  return { year: Y, projects: out.filter(p => p.name) };
}
// المشروع من الشيت ← بيانات العميل
export const sq = x => String(x ?? '').replace(/\s+/g, ' ').trim();
export { sameName };
export function projFields(p) { const o = projToClient(p); return o; }
// العميل ← نفس شكل الصفوف في الشيت (علشان التنزيل يكتب الفرق بس)
export function clientRows(c) {
  const L = (c.licenses || []).length ? c.licenses : [{ no: '', date: '' }], S = c.stages || {}, SC = c.stageColors || {};
  return { head: { name: c.name || '', type: c.type || '', district: c.district || '', service: c.service || '', serviceYear: c.serviceYear || '', superYear: c.superYear || '', notes: c.notes || '', occupancy: c.occupancy || '', phones: c.phones || '' },
    lics: L.map((l, i) => { const st = {}, sc = {}; STAGE_COLS.forEach(([, k]) => { const kk = stKey(k, l.no, i === 0); if (S[kk]) st[k] = S[kk]; if (SC[kk]) sc[k] = SC[kk]; }); return { no: l.no || '', date: l.date || '', st, sc }; }) };
}
function projToClient(p) {
  const lics = p.lics.filter(l => l.no).map(l => ({ no: l.no, date: l.date }));
  const stages = {}, stageColors = {}; p.lics.forEach((l, i) => { Object.entries(l.st).forEach(([k, v]) => stages[stKey(k, l.no, i === 0)] = v); Object.entries(l.sc || {}).forEach(([k, v]) => stageColors[stKey(k, l.no, i === 0)] = v); });
  const o = { name: p.name, type: p.type, district: p.district, licenses: lics, service: p.service, serviceYear: p.serviceYear, superYear: p.superYear, phones: p.phones.replace(/\s*\/\s*/g, ' / '), notes: p.notes, occupancy: p.occupancy, stages, stageColors }; if (!o.superYear) delete o.superYear; o.rowColor = p.rc || ''; if (p.xlSt) o.xlSt = p.xlSt; return o;
}

/* ================= الاستيراد ================= */
export async function importSheet(file, clients, ctx) {
  const { F, db, toast } = ctx;
  const ov = document.createElement('div'); ov.className = 'xl-ov'; ov.innerHTML = `<div class="xl-box card"><h3>➕ إضافة / تحديث العملاء من الإكسل</h3><div id="xlB"><p class="empty">جارٍ قراية الملف…</p></div></div>`; document.body.appendChild(ov);
  const close = () => ov.remove(); ov.onclick = e => { if (e.target === ov) close(); };
  let sheets, fileBuf; try { fileBuf = await file.arrayBuffer(); sheets = (await readBook(file)).map(parseYearSheet).filter(Boolean); } catch (e) { console.error(e); ov.querySelector('#xlB').innerHTML = `<p class="err">تعذّر قراية الملف: ${String(e.message || e)}</p><button class="btn btn-ghost" id="xlC">قفل</button>`; ov.querySelector('#xlC').onclick = close; return; }
  if (!sheets.length) { ov.querySelector('#xlB').innerHTML = `<p class="err">مالقيتش ورقة فيها سنة (زي «تقرير عن مراحل المشاريع (2026)»).</p><button class="btn btn-ghost" id="xlC">قفل</button>`; ov.querySelector('#xlC').onclick = close; return; }
  // المطابقة
  const plan = { add: [], upd: [], same: 0 }; const updBy = {};
  const ord = o => JSON.stringify(Object.keys(o || {}).sort().map(k => [k, o[k]])); const byCode = {}; clients.forEach(c => CD.codesOf(c).forEach(k => (byCode[k] = byCode[k] || []).push(c)));
  const lic2c = {}; clients.forEach(c => (c.licenses || []).forEach(l => { if (l.no) (lic2c[l.no] = lic2c[l.no] || []).push(c); }));
  const used = new Set();
  for (const S of sheets) for (const p of S.projects) {
    const code = p.num != null ? `${S.year}/${p.num}` : null, nc = projToClient(p);
    let c = (code && (byCode[code] || []).find(x => sameName(x.name, p.name) && !used.has(x.no + '|' + code))) || null;
    // v17.2: الرخصة لوحدها مش كفاية — لازم الاسم يشبه، أو نفس رقم العميل (عميل اتغيّر اسمه)
    if (!c) { const L = nc.licenses.flatMap(l => lic2c[l.no] || []); c = L.find(x => sameName(x.name, p.name)) || (L.length === 1 && code && CD.codesOf(L[0]).includes(code) ? L[0] : null);
      if (!c && L.length) (plan.warn = plan.warn || []).push(`الرخصة ${nc.licenses.map(l => l.no).filter(n => lic2c[n]).join('، ')} مكتوبة على «${p.name}» (${code || S.year}) وكمان على «${L[0].name}» (${CD.label(L[0])}) — اتضاف كعميل لوحده، راجع الرخصة في الشيت`); }
    if (!c && code && (byCode[code] || []).length === 1 && !nc.licenses.length) c = byCode[code][0];
    if (c) {
      used.add(c.no + '|' + code);
      const ch = {}; const sq = x => String(x || '').replace(/\s+/g, ' ').trim(); const diff = (k, v) => { if (v && sq(c[k]) !== sq(v)) ch[k] = v; };
      ['name', 'type', 'district', 'service', 'serviceYear', 'superYear', 'phones', 'notes', 'occupancy', 'xlSt'].forEach(k => diff(k, nc[k])); if (!updBy[c.no] && sq(c.rowColor) !== sq(nc.rowColor)) ch.rowColor = nc.rowColor || '';
      const first = !updBy[c.no]; const st = first ? {} : { ...(c.stages || {}) }; Object.assign(st, nc.stages);
      const stCh = Object.keys({ ...st, ...(c.stages || {}) }).filter(k => sq(st[k]) !== sq((c.stages || {})[k])).length; if (stCh) ch.stages = st;
      const lic = [...(c.licenses || [])]; nc.licenses.forEach(l => { const o = lic.find(x => x.no === l.no); if (!o) lic.push(l); else if (l.date && o.date !== l.date) o.date = l.date; }); if (JSON.stringify(lic) !== JSON.stringify(c.licenses || [])) ch.licenses = lic;
      const codes = CD.codesOf(c); if (code && !codes.includes(code)) ch.codes = [...codes, code].sort((a, b) => +a.split('/')[0] - +b.split('/')[0]);
      const ref = `${S.year}#${p.num ?? ''}`; if (!(c.refs || []).includes(ref)) ch.refs = [...(c.refs || []), ref];
      const scN = first ? {} : { ...(c.stageColors || {}) }; Object.assign(scN, nc.stageColors);
      if (ord(scN) !== ord(c.stageColors)) ch.stageColors = scN;
      const xr = (c.xlRows || {})[S.year]; if (!xr || xr[0] !== p.row) ch.xlRows = { ...(c.xlRows || {}), [S.year]: [p.row] };
      Object.assign(c, ch); // لو نفس العميل في الورقتين
      const real = Object.keys(ch).filter(k => !['refs', 'xlRows'].includes(k));
      const prev = updBy[c.no]; if (prev) { Object.assign(prev.ch, ch); prev.stCh += stCh; if (real.length) prev.quiet = 0; }
      else { const u = { c, ch, p, stCh, quiet: real.length ? 0 : 1, years: [] }; updBy[c.no] = u; plan.upd.push(u); }
      updBy[c.no].years.push(S.year);
      if (!real.length && !prev) plan.same++;
    } else plan.add.push({ p, nc, code, year: S.year });
  }
  // صورة من بيانات الشيت وقت الاستيراد: التنزيل بعد كده بيكتب في الشيت اللي اتغيّر في الإشراف بس
  plan.upd.forEach(u => { const nb = { ...(u.c.xlBase || {}) }; u.years.forEach(y => nb[y] = clientRows(u.c)); if (JSON.stringify(nb) !== JSON.stringify(u.c.xlBase || {})) u.ch.xlBase = nb; });
  plan.upd = plan.upd.filter(u => Object.keys(u.ch).length);
  // v19.20: بعد «ريستارت الإشراف» — التقارير القديمة بترجع لنفس العميل (الاسم + رقم الرخصة)
  const REL = plan.add.length ? await RS.relinkPlan(F, db, plan.add, clients) : null;
  if (ctx.onPlan) ctx.onPlan(plan);
  const yrs = sheets.map(s => `${s.year}: ${s.projects.length} مشروع`).join(' · ');
  const B = ov.querySelector('#xlB'), esc = s => String(s ?? '').replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const vis = plan.upd.filter(u => !u.quiet);
  B.innerHTML = `<p class="hint">الملف فيه: <b>${yrs}</b></p>
    <div class="xl-sum"><div><b>${plan.add.length}</b><span>🆕 عميل جديد</span></div><div><b>${vis.length}</b><span>✏️ هيتحدّث</span></div><div><b>${plan.same}</b><span>✓ زي ما هو</span></div>${REL ? `<div class="xl-rl"><b>${REL.reps}</b><span>📋 تقرير هيرجع</span></div>` : ''}</div>
    ${REL && REL.match.length ? `<details open class="xl-rld"><summary>📋 التقارير اللي هترجع لعملائها (${REL.reps} تقرير · ${REL.match.length} عميل)</summary><ul>${REL.match.slice(0, 60).map(a => `<li><b dir="ltr">${esc(a.rel.code || '')}</b> ${esc(a.rel.name)} ← رخصة <b dir="ltr">${esc(a.rel.lic.join('، '))}</b> · ${a.rel.n || 0} تقرير</li>`).join('')}${REL.match.length > 60 ? '<li>…</li>' : ''}</ul></details>` : ''}
    ${REL && REL.miss.length ? `<details class="xl-warn"><summary>⚠️ ${REL.miss.reduce((s, o) => s + o.n, 0)} تقرير مالقيتلهمش عميل بنفس الاسم والرخصة في الشيت (${REL.miss.length} عميل)</summary><ul>${REL.miss.slice(0, 40).map(o => `<li><b dir="ltr">${esc(o.code || '')}</b> ${esc(o.name)}${o.lic.length ? ' · رخصة ' + esc(o.lic.join('، ')) : ' · من غير رخصة'} · ${o.n} تقرير</li>`).join('')}</ul><p class="hint">هيفضلوا محفوظين ويرجعوا لو رفعت شيت فيه العميل ده باسمه ورخصته.</p></details>` : ''}
    ${(plan.warn || []).length ? `<details open class="xl-warn"><summary>⚠️ رخص مكتوبة على عميلين (${plan.warn.length})</summary><ul>${plan.warn.slice(0, 30).map(w => `<li>${esc(w)}</li>`).join('')}</ul></details>` : ''}
    ${plan.add.length ? `<details open><summary>العملاء الجداد (${plan.add.length})</summary><ul>${plan.add.slice(0, 60).map(a => `<li><b dir="ltr">${a.code || a.year + '/—'}</b> ${esc(a.p.name)}</li>`).join('')}${plan.add.length > 60 ? '<li>…</li>' : ''}</ul></details>` : ''}
    ${vis.length ? `<details><summary>اللي هيتحدّث (${vis.length})</summary><ul>${vis.slice(0, 80).map(u => `<li><b dir="ltr">${esc(CD.label(u.c))}</b> ${esc(u.c.name)} — ${Object.keys(u.ch).filter(k => k !== 'refs').map(k => ({ rowColor: 'لون الصف', stages: `${u.stCh} مرحلة`, xlSt: 'حالة المشروع', licenses: 'الرخص', codes: 'رقم السنة', phones: 'الجوال', notes: 'الملاحظات', occupancy: 'شهادة الإشغال', name: 'الاسم', type: 'الوصف', district: 'الحي', service: 'رقم الخدمة', serviceYear: 'سنة الخدمة' }[k] || k)).join('، ')}</li>`).join('')}</ul></details>` : ''}
    <p class="hint">مفيش حاجة هتتمسح: الشيت بيضيف ويحدّث بس. البيانات اللي اتكتبت في الإشراف ومش موجودة في الشيت بتفضل زي ما هي.</p>
    <div class="xl-acts"><button class="btn btn-red" id="xlGo" ${plan.add.length + plan.upd.length ? '' : 'disabled'}>استيراد</button><button class="btn btn-ghost" id="xlC">إلغاء</button><span id="xlP" class="hint"></span></div>`;
  B.querySelector('#xlC').onclick = close;
  B.querySelector('#xlGo').onclick = async () => {
    const go = B.querySelector('#xlGo'); go.disabled = true; B.querySelector('#xlC').disabled = true; const P = B.querySelector('#xlP');
    try {
      // أرقام داخلية للجداد + أرقام سنة للي مالهمش رقم في الشيت
      let base = 0; const ymax = {}; const need = plan.add.length;
      const [b0, yx] = await F.runTransaction(db, async tx => { const mref = F.doc(db, 'meta', 'counters'); const m = await tx.get(mref); const md = m.exists() ? m.data() : {};
        const cmax = Math.max(md.clientNo || 0, ...clients.map(c => c.no || 0)); const yy = {};
        plan.add.forEach(a => { const y = a.year; if (yy[y] == null) yy[y] = Math.max(md['y' + y] || 0, CD.maxInYear(clients, y), ...plan.add.filter(x => x.year === y && x.p.num != null).map(x => x.p.num)); });
        plan.add.forEach(a => { if (!a.code) a.code = `${a.year}/${++yy[a.year]}`; });
        const upd = { clientNo: cmax + need }; Object.entries(yy).forEach(([y, v]) => upd['y' + y] = Math.max(v, md['y' + y] || 0)); tx.set(mref, upd, { merge: true }); return [cmax, yy]; });
      base = b0; Object.assign(ymax, yx);
      const ops = [];
      P.textContent = 'جارٍ حفظ نسخة الشيت (علشان التنزيل يطلع بنفس التنسيق)…';
      await TP.saveTemplate(F, db, fileBuf, { name: file.name, at: new Date().toISOString(), by: ctx.byName || '' });
      plan.add.forEach((a, i) => { const no = base + i + 1, y = a.year; a.no = no; ops.push(['set', String(no), { ...a.nc, no, codes: [a.code], year: y, refs: [`${y}#${a.p.num ?? ''}`], xlRows: { [y]: [a.p.row] }, xlBase: { [y]: clientRows(a.nc) }, reportsCount: a.rel ? Math.max(a.rel.rc || 0, a.rel.n || 0) : 0, search: [no, a.code, normName(a.nc.name)].join(' '), imported: new Date().toISOString().slice(0, 10), createdAt: F.serverTimestamp(), createdBy: ctx.me.uid, createdByName: ctx.byName + ' (من الإكسل)' }]); });
      plan.upd.forEach(u => { const ch = { ...u.ch }; delete ch.years; if (ch.codes) ch.year = +ch.codes[ch.codes.length - 1].split('/')[0]; ch.importedAt = new Date().toISOString().slice(0, 10); ops.push(['update', String(u.c.no), ch]); });
      for (let i = 0; i < ops.length; i += 400) { const wb = F.writeBatch(db); ops.slice(i, i + 400).forEach(([t, id, d]) => t === 'set' ? wb.set(F.doc(db, 'clients', id), d) : wb.update(F.doc(db, 'clients', id), d)); await wb.commit(); P.textContent = `${Math.min(ops.length, i + 400)} / ${ops.length}`; }
      let rln = 0; if (REL && REL.match.length) rln = await RS.applyRelink(F, db, REL, (a, b) => P.textContent = `📋 رجوع التقارير لعملائها… ${a}/${b}`);
      // v20.87: حالة كل مشروع (العظم · التشطيب · البلدية · الإشغال) ⇒ مهمة لمدير قسم الإتمام في فلترها
      let tk = null; if (ctx.afterImport) { P.textContent = '📋 تجهيز مهام المدير من «حالة المشروع»…'; try { tk = await ctx.afterImport([...clients, ...plan.add.map(a => ({ ...a.nc, no: a.no, codes: [a.code] }))], (a, b) => P.textContent = `📋 مهام المدير… ${a}/${b}`); } catch (e) { console.warn('xlTasks', e); tk = { err: 1 }; } }
      const tkN = tk && !tk.err ? tk.add + tk.upd : 0;
      toast(`اتستورد ✓ — ${plan.add.length} جديد · ${vis.length} اتحدّث${rln ? ` · ${rln} تقرير رجع` : ''}${tkN ? ` · ${tkN} مهمة للمدير` : ''}`);
      B.innerHTML = `<div class="xl-done"><b>✓ الاستيراد خلص</b><div class="xl-sum"><div><b>${plan.add.length}</b><span>🆕 اتضاف</span></div><div><b>${vis.length}</b><span>✏️ اتحدّث</span></div><div><b>${plan.upd.length + plan.add.length}</b><span>🔗 اتربط بصفوف الشيت</span></div>${rln ? `<div class="xl-rl"><b>${rln}</b><span>📋 تقرير رجع لعميله</span></div>` : ''}${tkN ? `<div class="xl-rl"><b>${tkN}</b><span>📋 مهمة لمدير الإتمام</span></div>` : ''}</div>${tk && !tk.err ? `<details open class="xl-rld"><summary>📊 حالات المشاريع اللي اتقرت من الشيت (${Object.values(tk.by || {}).reduce((a, b) => a + b, 0)} مشروع)</summary><ul>${Object.entries(tk.by || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li>${esc(k)}: <b>${n}</b></li>`).join('') || '<li>مفيش ولا حالة اتعرفت</li>'}</ul>${tkN ? `<p class="hint">نزلت <b>${tkN}</b> مهمة جديدة/متحدّثة في <b>قسم الإتمام</b> في فلتر كل حالة — للمدير بس. الباقي كان متسجّل قبل كده أو عنده طلب بنفس الحالة.${tk.off ? ` و${tk.off} مهمة قديمة اتشالت لأن حالتها اتغيّرت.` : ''}</p>` : '<p class="hint">كل الحالات دي متسجّلة قبل كده — مفيش جديد.</p>'}</details>${Object.keys(tk.skip || {}).length ? `<details open class="xl-warn"><summary>⚠️ حالات مكتوبة في الشيت ومالهاش فلتر — ما نزلتش مهام (${Object.values(tk.skip).reduce((a, b) => a + b, 0)})</summary><ul>${Object.entries(tk.skip).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => `<li>«${esc(k)}»: ${n}</li>`).join('')}</ul></details>` : ''}` : tk && tk.err ? '<p class="hint" style="color:#E1262B">⚠️ العملاء اتحفظوا، بس مهام المدير ما اتعملتش — جرّب ترفع الملف تاني.</p>' : ''}<p class="hint">اتحفظت نسخة من الشيت «${esc(file.name)}» — زرار «تنزيل» هيطلّع الشيت ده نفسه بنفس الألوان والتنسيق ومحدّث بآخر بيانات.</p><div class="xl-acts"><button class="btn btn-red" id="xlOk">تمام</button></div></div>`;
      B.querySelector('#xlOk').onclick = () => { close(); ctx.done && ctx.done(); };
    } catch (e) { console.error(e); P.innerHTML = '<b style="color:#E1262B">حصلت مشكلة ومحدش اتحفظ للآخر: ' + esc(F.authMsg ? F.authMsg(e) : e.message) + '</b>'; go.disabled = false; B.querySelector('#xlC').disabled = false; }
  };
}

/* ================= التصدير (نفس شكل الشيت) ================= */
function yearSheet(Y, clients) {
  const rows = [], merges = [], heights = {};
  const T = `متابعة رفع مراحل التنفيذ للمشاريع لأمانة منطقة الرياض لعام ${Y}م`;
  const r1 = []; r1[0] = { v: T, s: 1 }; for (let i = 1; i < NCOL; i++) r1[i] = { v: '', s: 1 }; rows.push(r1); merges.push(`A1:${colL(NCOL)}1`); heights[0] = 44;
  const r2 = []; r2[10] = { v: '', s: 6 }; r2[11] = { v: 'محتاج مراجعة البلدية', s: 10 }; r2[15] = { v: '', s: 7 }; r2[16] = { v: 'محتاج رفع المرحلة القادمة', s: 10 }; r2[21] = { v: '', s: 5 }; r2[22] = { v: 'تم إصدار شهادة الإشغال', s: 10 };
  rows.push(r2); merges.push('L2:N2', 'Q2:S2', 'W2:Y2'); heights[1] = 26;
  const h3 = Array(NCOL).fill(null).map(() => ({ v: '', s: 2 })), h4 = Array(NCOL).fill(null).map(() => ({ v: '', s: 2 }));
  const one = (c, t) => { h3[c - 1].v = t; merges.push(`${colL(c)}3:${colL(c)}4`); };
  const grp = (c, n, t, subs) => { h3[c - 1].v = t; if (n > 1) merges.push(`${colL(c)}3:${colL(c + n - 1)}3`); subs.forEach((s, i) => h4[c - 1 + i].v = s); };
  one(1, 'رقم المشروع'); one(2, 'اسم المشروع'); one(3, 'وصف المشروع'); one(4, 'الحي'); one(5, 'رقم الرخصة'); one(6, 'تاريخ الرخصة');
  grp(7, 2, 'رقم الخدمة', ['رقم الخدمة', 'سنة']); grp(9, 2, 'طلب إشراف', ['رقم الخدمة', 'سنة']); one(11, 'أعمال تجهيز الموقع'); one(12, 'بدء المشروع');
  grp(13, 2, 'قبل صب الأساسات', ['رقم الطلب', 'تاريخ الرفع']); one(15, 'قبل صب الميدات');
  const fl = ['قبل صب الدور الأرضي', 'قبل صب الدور الأول', 'قبل صب الدور الملحق'];
  grp(16, 3, 'قبل صب سقف كل الدور', fl); grp(19, 3, 'نهاية أعمال العظم وبداية أعمال التمديدات', fl); grp(22, 3, 'نهاية أعمال الواجهات وبداية أعمال العزل', fl); grp(25, 3, 'نهاية أعمال التمديد للأعمال الإلكتروميكانيكية', fl); grp(28, 3, 'أعمال البلاط وتركيب النوافذ والأبواب', fl);
  grp(31, 2, 'التسليم النهائي', ['رقم الطلب', 'تاريخ الرفع']); grp(33, 2, 'إصدار شهادة الإشغال', ['رقم الطلب', 'تاريخ الرفع']); one(35, 'حالة الطلب'); one(36, 'شهادة الإشغال'); one(37, 'أرقام التواصل'); one(38, 'الحالة');
  rows.push(h3, h4); heights[2] = 42; heights[3] = 48;
  // العملاء اللي ليهم رقم في السنة دي، بالترتيب
  const L = []; clients.forEach(c => CD.codesOf(c).forEach(k => { const [y, n] = k.split('/').map(Number); if (y === Y) L.push({ c, n }); }));
  L.sort((a, b) => a.n - b.n || a.c.no - b.c.no);
  for (const { c, n } of L) {
    const lics = (c.licenses || []).length ? c.licenses : [{ no: '', date: '' }]; const start = rows.length + 1;
    lics.forEach((l, i) => {
      const r = Array(NCOL).fill(null).map(() => ({ v: '', s: 3 }));
      if (i === 0) { r[0] = { v: n, s: 3 }; r[1] = { v: c.name || '', s: 4 }; r[2].v = c.type || ''; r[3].v = c.district || ''; r[6].v = c.service || ''; r[7].v = c.serviceYear || ''; { const sv = serialOf(c.superYear); r[9] = sv ? { v: sv, s: 9 } : { v: c.superYear || '', s: 3 }; } r[34] = { v: c.reqSt || c.notes || '', s: 4 }; r[35].v = c.occupancy || ''; r[36].v = c.phones || ''; r[37] = { v: c.flSt || '', s: 4 }; }
      r[4].v = /^\d+$/.test(l.no || '') ? +l.no : (l.no || ''); r[5].v = /^\d+$/.test(l.date || '') ? +l.date : (l.date || '');
      STAGE_COLS.forEach(([col, k, t]) => { const v = (c.stages || {})[stKey(k, l.no, i === 0)]; if (!v) return;
        if (t === 2) { const [a, b] = splitPair(v); r[col - 1].v = /^\d+$/.test(a) ? +a : a; const sv = serialOf(b); r[col] = sv ? { v: sv, s: 9 } : { v: b, s: 3 }; }
        else { const sv = /^\d{4}-\d{2}-\d{2}$/.test(v) ? serialOf(v) : null; r[col - 1] = sv ? { v: sv, s: 9 } : { v: /^\d+$/.test(v) ? +v : v, s: 3 }; } });
      if ((c.stages || {})[stKey('مرحلة الإشغال / الشهادة', l.no, i === 0)] || /تم.*(اصدار|إصدار)/.test(c.occupancy || '')) { r[32].s = 5; r[33].s = r[33].s === 9 ? 9 : 5; }
      rows.push(r);
    });
    if (lics.length > 1) { const end = rows.length; [1, 2, 3, 4, 35, 36, 37, 38].forEach(col => merges.push(`${colL(col)}${start}:${colL(col)}${end}`)); }
  }
  const cols = [7, 30, 13, 12, 10, 8, 10, 6, 10, 6, 10, 10, 10, 11, 10, ...Array(15).fill(9), 10, 11, 10, 11, 26, 14, 16, 22];
  return { name: `تقرير عن مراحل المشاريع (${Y})`, rows, merges, cols, heights, freeze: 'C5', count: L.length };
}
export async function exportSheet(clients, extra, ctx) {
  if (ctx && ctx.F) { try { const T = await TP.loadTemplate(ctx.F, ctx.db); if (T) { const X = { parseYearSheet, sameName, projFields, clientRows, sq, STAGE_COLS, splitPair };
        const r = await TP.exportFromTemplate({ buf: T.buf, clients, X, more: (extra || []).map(sh => ({ sh, xml: map => sheetXml(kSheet(sh, map)) })) }); const a = document.createElement('a'); a.href = URL.createObjectURL(r.blob); a.download = (T.meta.name || 'شيت-المتابعة.xlsx').replace(/\.xlsx$/i, '') + `-محدث-${new Date().toISOString().slice(0, 10)}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return { template: true, ...r }; } } catch (e) { console.error('template export', e); if (ctx.toast) ctx.toast('تعذّر استخدام نسخة الشيت — بنزّل شيت عادي', 1); } }
  const years = [...new Set(clients.flatMap(c => CD.codesOf(c).map(k => +k.split('/')[0])))].filter(y => y >= 2000).sort();
  if (!years.length) years.push(CD.nowYear());
  const sheets = years.map(Y => yearSheet(Y, clients)); sheets[sheets.length - 1].active = true;
  if (extra) sheets.push(...extra.map(sh => kSheet(sh)));
  const blob = book(sheets);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `متابعة-مراحل-المشاريع-${years.join('-')}-${new Date().toISOString().slice(0, 10)}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  return sheets.map(s => s.count);
}

// v17: لون العميل = لون خانة الاسم في الشيت، وإلا لون آخر مرحلة متلوّنة
export function clientColor(c) {
  if (c && c.rowColor) return c.rowColor; const SC = (c && c.stageColors) || {}; let col = '';
  STAGE_COLS.forEach(([, k]) => Object.keys(SC).forEach(kk => { if ((kk === k || kk.startsWith(k + ' (رخصة')) && SC[kk]) col = SC[kk]; }));
  return col;
}
export const COLOR_L = { y: 'محتاج مراجعة البلدية', b: 'محتاج رفع المرحلة القادمة', r: 'تم إصدار شهادة الإشغال', o: 'برتقالي' };
export const stageType = k => { const b = String(k).replace(/ \(رخصة .*\)$/, ''); const s = STAGE_COLS.find(x => x[1] === b); return s ? s[2] : 1; };

let _scs = null; function STAGE_COLSET() { if (!_scs) { _scs = new Set(); STAGE_COLS.forEach(([c]) => _scs.add(c)); } return _scs; }
