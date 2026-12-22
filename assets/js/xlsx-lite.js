// كاتب Excel (xlsx) صغير بدون مكتبات: sheets = [{ name, rows: [[...], ...] }] → Blob
const enc = new TextEncoder();
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const parts = [], cen = []; let off = 0;
  for (const [name, str] of files) {
    const data = enc.encode(str), nm = enc.encode(name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + data.length;
  }
  const cs = cen.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const x = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
export function xlsx(sheets) {
  const files = [];
  files.push(['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`]);
  files.push(['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`]);
  files.push(['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name).slice(0, 31)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`]);
  files.push(['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`]);
  // v19.54: تنسيق — الخلية ممكن تكون { v, s: { b, i, sz, c, bg, al, fmt: 'num'|'pct'|'d', bd, wrap } } · الشيت: { merges, heights, widths, freeze }
  const F_ = [], FL = [], BD = [], XF = [], key = (A, o) => { const k = JSON.stringify(o); let n = A.indexOf(k); if (n < 0) { A.push(k); n = A.length - 1; } return n; };
  const fontX = o => `<font>${o.b ? '<b/>' : ''}${o.i ? '<i/>' : ''}<sz val="${o.sz || 11}"/><color rgb="FF${o.c || '1F2937'}"/><name val="Arial"/></font>`;
  const fillX = o => o.bg ? `<fill><patternFill patternType="solid"><fgColor rgb="FF${o.bg}"/></patternFill></fill>` : '<fill><patternFill patternType="none"/></fill>';
  const bdX = o => { const e = t => o.bd ? `<${t} style="${o.bd === 2 && t === 'top' ? 'medium' : 'thin'}"><color rgb="FF${o.bd === 2 && t === 'top' ? '9CA3AF' : 'E5E7EB'}"/></${t}>` : `<${t}/>`; return `<border>${e('left')}${e('right')}${e('top')}${e('bottom')}<diagonal/></border>`; };
  key(F_, {}); key(F_, { b: 1, c: 'FFFFFF' }); key(FL, {}); key(FL, { gray: 1 }); key(FL, { bg: 'E1262B' }); key(BD, {});
  const NF = { num: 3, pct: 9, d: 14 };
  const xfOf = st => { if (!st) return 0; const f = key(F_, { b: st.b, i: st.i, sz: st.sz, c: st.c }), l = st.bg ? key(FL, { bg: st.bg }) : 0, d = st.bd ? key(BD, { bd: st.bd }) : 0;
    return key(XF, { f, l, d, n: NF[st.fmt] || 0, al: st.al || '', w: st.wrap ? 1 : 0 }) + 2; };
  sheets.forEach(sh => { sh._x = sh.rows.map((r, ri) => r.map(v => { const st = v && typeof v === 'object' ? v.s : (ri === 0 && !sh.styled ? 'H' : null); return st === 'H' ? 1 : xfOf(st); })); });
  const fontsXml = F_.map((k, n) => n === 0 ? '<font><sz val="11"/><name val="Arial"/></font>' : n === 1 ? '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>' : fontX(JSON.parse(k))).join('');
  const fillsXml = FL.map((k, n) => n === 0 ? '<fill><patternFill patternType="none"/></fill>' : n === 1 ? '<fill><patternFill patternType="gray125"/></fill>' : fillX(JSON.parse(k))).join('');
  const xfs = XF.map(k => { const o = JSON.parse(k); return `<xf numFmtId="${o.n}" fontId="${o.f}" fillId="${o.l}" borderId="${o.d}" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" readingOrder="2"${o.al ? ` horizontal="${o.al}"` : ''}${o.w ? ' wrapText="1"' : ''}/></xf>`; }).join('');
  files.push(['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="${F_.length}">${fontsXml}</fonts><fills count="${FL.length}">${fillsXml}</fills><borders count="${BD.length}">${BD.map(k => k === '{}' ? '<border><left/><right/><top/><bottom/><diagonal/></border>' : bdX(JSON.parse(k))).join('')}</borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${XF.length + 2}"><xf fontId="0" fillId="0" borderId="0"/><xf fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/>${xfs}</cellXfs></styleSheet>`]);
  sheets.forEach((s, i) => {
    const val = v => v && typeof v === 'object' ? v.v : v;
    const nc = Math.max(1, ...s.rows.map(r => r.length));
    const widths = s.widths || Array.from({ length: nc }, (_, c) => Math.min(60, Math.max(8, ...s.rows.slice(0, 200).filter((r, ri) => !(s.merges || []).some(m => +m.split(':')[0].replace(/\D/g, '') === ri + 1)).map(r => String(val(r[c]) ?? '').length + 3))));
    const rows = s.rows.map((r, ri) => { const h = s.heights && s.heights[ri]; return `<row r="${ri + 1}"${h ? ` ht="${h}" customHeight="1"` : ''}>${r.map((v0, ci) => { const v = val(v0), ref = col(ci) + (ri + 1), xi = s._x[ri][ci], st = xi ? ` s="${xi}"` : ''; return v === '' || v == null ? (xi ? `<c r="${ref}"${st}/>` : '') : typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${x(v)}</t></is></c>`; }).join('')}</row>`; }).join('');
    const fr = s.freeze ?? (s.styled ? 0 : 1);
    const pane = fr ? `<pane ySplit="${fr}" topLeftCell="A${fr + 1}" activePane="bottomLeft" state="frozen"/>` : '';
    const mg = (s.merges || []).length ? `<mergeCells count="${s.merges.length}">${s.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '';
    files.push([`xl/worksheets/sheet${i + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"${s.styled ? ' showGridLines="0"' : ''}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="${s.styled ? 20 : 15}" customHeight="1"/><cols>${widths.map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${mg}</worksheet>`]);
  });
  return zip(files);
}
