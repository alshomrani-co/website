// v16.8: شيت الإكسل الأصلي كقالب — التنزيل بيكتب البيانات جوه شيت الشركة نفسه فيفضل بنفس التنسيق والألوان بالظبط
// + قراية ألوان الخلايا (أصفر/أزرق/أحمر/برتقالي) كحالة لكل مرحلة
import * as CD from './sup-codes.js?v=20.56';

/* ---------------- ZIP: قراية بالتفاصيل + كتابة (مع ضغط) ---------------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const pipe = async (u8, ts) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(ts)).arrayBuffer());
export async function zipRead(buf) {
  const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('الملف ده مش إكسل (.xlsx)');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const L = [], dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const meth = dv.getUint16(p + 10, true), crc = dv.getUint32(p + 16, true), csz = dv.getUint32(p + 20, true), usz = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    const st = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    L.push({ name, meth, crc, csz, usz, raw: u.subarray(st, st + csz) });
  }
  const by = {}; L.forEach(x => by[x.name] = x);
  return {
    list: L, has: n => !!by[n],
    async bytes(n) { const f = by[n]; if (!f) return null; return f.meth === 0 ? f.raw : pipe(f.raw, new DecompressionStream('deflate-raw')); },
    async text(n) { const b = await this.bytes(n); return b ? new TextDecoder().decode(b) : null; }
  };
}
export async function zipWrite(entries) { // entries: {name, data: Uint8Array|string} أو {name, keep: entry من zipRead}
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const it of entries) {
    let meth, crc, csz, usz, raw;
    if (it.keep) ({ meth, crc, csz, usz, raw } = it.keep);
    else { const d = typeof it.data === 'string' ? enc.encode(it.data) : it.data; crc = crc32(d); usz = d.length; raw = await pipe(d, new CompressionStream('deflate-raw')); meth = 8; csz = raw.length; }
    const nb = enc.encode(it.name);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, meth, true); h.setUint32(14, crc, true); h.setUint32(18, csz, true); h.setUint32(22, usz, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, raw);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, meth, true); c.setUint32(16, crc, true); c.setUint32(20, csz, true); c.setUint32(24, usz, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + raw.length;
  }
  const cs = cen.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------------- ألوان الحالة ---------------- */
export const STATUS = { y: ['🟡', 'محتاج مراجعة البلدية', 'FFFFFF00'], b: ['🔵', 'محتاج رفع المرحلة القادمة', 'FF0070C0'], r: ['🔴', 'تم إصدار شهادة الإشغال', 'FFFF0000'], o: ['🟠', 'برتقالي', 'FFFFC000'] };
export function statusOfRgb(rgb) {
  rgb = String(rgb || '').toUpperCase(); if (!rgb) return '';
  if (rgb === 'FFFFFF00') return 'y';
  if (['FF0070C0', 'FF0066CC', 'FF0033CC', 'FF54A0F4', 'FF00B0F0', 'FF0000FF'].includes(rgb)) return 'b';
  if (['FFFF0000', 'FFC00000'].includes(rgb)) return 'r';
  if (['FFFFC000', 'FFFF9900'].includes(rgb)) return 'o';
  return '';
}
// styles.xml → لكل ستايل: لون الخلفية (rgb لو مكتوب)
export function stylesInfo(xml) {
  const d = new DOMParser().parseFromString(xml, 'application/xml'), ns = '*';
  const fills = [...d.getElementsByTagNameNS(ns, 'fills')[0].getElementsByTagNameNS(ns, 'fill')].map(f => { const p = f.getElementsByTagNameNS(ns, 'patternFill')[0]; if (!p || p.getAttribute('patternType') !== 'solid') return ''; const fg = p.getElementsByTagNameNS(ns, 'fgColor')[0]; return fg && fg.getAttribute('rgb') ? fg.getAttribute('rgb') : (fg && fg.getAttribute('theme') != null ? 'theme' + fg.getAttribute('theme') : ''); });
  const xfs = [...d.getElementsByTagNameNS(ns, 'cellXfs')[0].getElementsByTagNameNS(ns, 'xf')].map(x => +(x.getAttribute('fillId') || 0));
  return { fills, xfs, rgbOf: s => fills[xfs[+s || 0]] || '' };
}

/* ---------------- حفظ/تحميل القالب في Firestore ---------------- */
const CH = 700000;
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
export async function saveTemplate(F, db, buf, meta) {
  const s = b64(new Uint8Array(buf)), n = Math.ceil(s.length / CH);
  for (let i = 0; i < n; i++) await F.setDoc(F.doc(db, 'meta', 'xlTpl_' + i), { d: s.slice(i * CH, (i + 1) * CH) });
  await F.setDoc(F.doc(db, 'meta', 'xlTpl'), { parts: n, size: buf.byteLength, ...meta });
}
export async function loadTemplate(F, db) {
  const m = await F.getDoc(F.doc(db, 'meta', 'xlTpl')); if (!m.exists()) return null; const md = m.data();
  const parts = await Promise.all(Array.from({ length: md.parts }, (_, i) => F.getDoc(F.doc(db, 'meta', 'xlTpl_' + i)).then(x => x.exists() ? x.data().d : '')));
  return { buf: unb64(parts.join('')).buffer, meta: md };
}

/* ---------------- الكتابة جوه القالب ---------------- */
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const colL = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const colN = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
const serialOf = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 + 25569) : null; };
export function sheetEditor(doc) {
  const sd = doc.getElementsByTagNameNS(NS, 'sheetData')[0], rows = {};
  [...sd.getElementsByTagNameNS(NS, 'row')].forEach(r => rows[+r.getAttribute('r')] = r);
  const row = n => { if (rows[n]) return rows[n]; const r = doc.createElementNS(NS, 'row'); r.setAttribute('r', n); const after = Object.keys(rows).map(Number).filter(x => x > n).sort((a, b) => a - b)[0]; sd.insertBefore(r, after ? rows[after] : null); rows[n] = r; return r; };
  const cell = (n, c) => { const r = row(n), ref = colL(c) + n; const cs = [...r.getElementsByTagNameNS(NS, 'c')]; let x = cs.find(e => e.getAttribute('r') === ref); if (x) return x; x = doc.createElementNS(NS, 'c'); x.setAttribute('r', ref); const nx = cs.find(e => colN(e.getAttribute('r')) > c); r.insertBefore(x, nx || null); return x; };
  return {
    rows, cell,
    style: (n, c) => { const r = rows[n]; if (!r) return null; const x = [...r.getElementsByTagNameNS(NS, 'c')].find(e => e.getAttribute('r') === colL(c) + n); return x ? x.getAttribute('s') : null; },
    set(n, c, v, opts = {}) {
      const x = cell(n, c);
      if (x.getElementsByTagNameNS(NS, 'f').length) { // معادلة تاريخ الرفع التلقائي: المعادلة تفضل، وبنحدّث التاريخ المحفوظ فيها بس
        const sv = opts.date ? serialOf(v) : null; if (sv == null) return false; let ve = x.getElementsByTagNameNS(NS, 'v')[0]; if (!ve) { ve = doc.createElementNS(NS, 'v'); x.appendChild(ve); } x.removeAttribute('t'); ve.textContent = sv; return true; }
      while (x.firstChild) x.removeChild(x.firstChild); x.removeAttribute('t');
      if (opts.s != null) x.setAttribute('s', opts.s);
      if (v === '' || v == null) return;
      const sv = opts.date ? serialOf(v) : null;
      if (sv != null) { const e = doc.createElementNS(NS, 'v'); e.textContent = sv; x.appendChild(e); return; }
      if (/^-?\d+(\.\d+)?$/.test(String(v)) && String(v).length < 15 && !/^0\d/.test(String(v))) { const e = doc.createElementNS(NS, 'v'); e.textContent = String(+v); x.appendChild(e); return; }
      x.setAttribute('t', 'inlineStr'); const is = doc.createElementNS(NS, 'is'), t = doc.createElementNS(NS, 't'); t.setAttribute('xml:space', 'preserve'); t.textContent = String(v); is.appendChild(t); x.appendChild(is);
    },
    restyle(n, c, s) { cell(n, c).setAttribute('s', s); }
  };
}
export async function exportFromTemplate({ buf, clients, X, more }) {
  const z = await zipRead(buf);
  const wbx = new DOMParser().parseFromString(await z.text('xl/workbook.xml'), 'application/xml');
  const rels = new DOMParser().parseFromString(await z.text('xl/_rels/workbook.xml.rels'), 'application/xml');
  const rmap = {}; [...rels.getElementsByTagName('Relationship')].forEach(r => rmap[r.getAttribute('Id')] = r.getAttribute('Target'));
  const stXml = await z.text('xl/styles.xml'), SI = stylesInfo(stXml), stDoc = new DOMParser().parseFromString(stXml, 'application/xml');
  const fillsEl = stDoc.getElementsByTagNameNS(NS, 'fills')[0], xfsEl = stDoc.getElementsByTagNameNS(NS, 'cellXfs')[0];
  const fillCache = {}, xfCache = {};
  const fillFor = rgb => { if (fillCache[rgb] != null) return fillCache[rgb]; const i = SI.fills.findIndex(f => f === rgb); if (i >= 0) return fillCache[rgb] = i; const f = stDoc.createElementNS(NS, 'fill'), p = stDoc.createElementNS(NS, 'patternFill'); p.setAttribute('patternType', 'solid'); const fg = stDoc.createElementNS(NS, 'fgColor'); fg.setAttribute('rgb', rgb); const bg = stDoc.createElementNS(NS, 'bgColor'); bg.setAttribute('indexed', '64'); p.appendChild(fg); p.appendChild(bg); f.appendChild(p); fillsEl.appendChild(f); const id = fillsEl.getElementsByTagNameNS(NS, 'fill').length - 1; fillsEl.setAttribute('count', id + 1); SI.fills.push(rgb); return fillCache[rgb] = id; };
  const xfWithFill = (s, fid) => { const k = (s || 0) + '|' + fid; if (xfCache[k] != null) return xfCache[k]; const all = xfsEl.getElementsByTagNameNS(NS, 'xf'); const nx = all[+s || 0].cloneNode(true); nx.setAttribute('fillId', fid); nx.setAttribute('applyFill', '1'); xfsEl.appendChild(nx); const id = xfsEl.getElementsByTagNameNS(NS, 'xf').length - 1; xfsEl.setAttribute('count', id + 1); SI.xfs.push(fid); return xfCache[k] = id; };
  const ss = []; const sst = await z.text('xl/sharedStrings.xml'); if (sst) [...new DOMParser().parseFromString(sst, 'application/xml').getElementsByTagNameNS(NS, 'si')].forEach(si => ss.push([...si.getElementsByTagNameNS(NS, 't')].map(t => t.textContent).join('')));
  // v19.11: سنة جديدة (عميل برقم 2027 أو دخلنا سنة جديدة) ومفيش ليها شيت ⇒ نعمل شيت جديد بنفس عناوين وتنسيق آخر سنة، جنبها على طول
  const extra = {}, txt = async p => extra[p] != null ? extra[p] : z.text(p); let ctAdd = '', relAdd = '', wbChanged = false;
  { const RNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const shEls = () => [...wbx.getElementsByTagNameNS(NS, 'sheet')]; const yOf = e => { const m = /(20\d\d)/.exec(e.getAttribute('name') || ''); return m ? +m[1] : 0; };
    const pathOf = e => { let p = (rmap[e.getAttributeNS(RNS, 'id') || e.getAttribute('r:id')] || '').replace(/^\//, ''); return p.startsWith('xl/') ? p : 'xl/' + p; };
    const maxY = Math.max(0, ...shEls().map(yOf));
    if (maxY) {
      const need = new Set([new Date().getFullYear()]); (clients || []).forEach(c => CD.codesOf(c).forEach(k => need.add(+String(k).split('/')[0])));
      const ys = [...need].filter(y => y > maxY && y < maxY + 5).sort((a, b) => a - b);
      let src = shEls().find(e => yOf(e) === maxY);
      for (const Y of ys) {
        const oY = String(yOf(src)), sx = new DOMParser().parseFromString(await txt(pathOf(src)), 'application/xml');
        const sd = sx.getElementsByTagNameNS(NS, 'sheetData')[0];
        [...sd.getElementsByTagNameNS(NS, 'row')].forEach(r => { const n = +r.getAttribute('r');
          if (n > 5) { sd.removeChild(r); return; }
          [...r.getElementsByTagNameNS(NS, 'c')].forEach(c => {
            if (n === 5) { [...c.childNodes].forEach(ch => { if (ch.localName === 'f' && !(ch.getAttribute('t') === 'shared' && !ch.textContent)) { ['t', 'ref', 'si'].forEach(a => ch.removeAttribute(a)); } else c.removeChild(ch); }); c.removeAttribute('t'); return; }
            const t = c.getAttribute('t'), v = c.getElementsByTagNameNS(NS, 'v')[0]; let str = null;
            if (t === 's') str = v ? ss[+v.textContent] : null; else if (t === 'inlineStr') str = [...c.getElementsByTagNameNS(NS, 't')].map(x => x.textContent).join('');
            if (str && str.includes(oY)) { while (c.firstChild) c.removeChild(c.firstChild); c.setAttribute('t', 'inlineStr'); const is = sx.createElementNS(NS, 'is'), te = sx.createElementNS(NS, 't'); te.setAttribute('xml:space', 'preserve'); te.textContent = str.split(oY).join(String(Y)); is.appendChild(te); c.appendChild(is); } });
        });
        const mc = sx.getElementsByTagNameNS(NS, 'mergeCells')[0];
        if (mc) { [...mc.getElementsByTagNameNS(NS, 'mergeCell')].forEach(m => { const b = /:[A-Z]+(\d+)$/.exec(m.getAttribute('ref') || ''); if (b && +b[1] > 5) mc.removeChild(m); }); const k = mc.getElementsByTagNameNS(NS, 'mergeCell').length; if (k) mc.setAttribute('count', k); else mc.parentNode.removeChild(mc); }
        ['drawing', 'legacyDrawing', 'legacyDrawingHF', 'tableParts', 'hyperlinks', 'picture', 'oleObjects', 'controls'].forEach(nm => [...sx.getElementsByTagNameNS(NS, nm)].forEach(e => e.parentNode.removeChild(e)));
        [...sx.getElementsByTagName('*')].forEach(e => [...e.attributes].forEach(a => { if (a.namespaceURI === RNS) e.removeAttributeNode(a); }));
        [...sx.getElementsByTagNameNS(NS, 'sheetView')].forEach(v => v.removeAttribute('tabSelected'));
        const dim = sx.getElementsByTagNameNS(NS, 'dimension')[0]; if (dim) dim.setAttribute('ref', (dim.getAttribute('ref') || 'A1:AK5').replace(/\d+$/, '5'));
        const nums = [...z.list.map(e => e.name), ...Object.keys(extra)].map(n => +((/^xl\/worksheets\/sheet(\d+)\.xml$/.exec(n) || [])[1] || 0));
        const N = Math.max(0, ...nums) + 1, path = `xl/worksheets/sheet${N}.xml`; let rid = 'rIdY' + Y; while (rmap[rid]) rid += 'x';
        extra[path] = new XMLSerializer().serializeToString(sx); rmap[rid] = `worksheets/sheet${N}.xml`;
        relAdd += `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${N}.xml"/>`;
        ctAdd += `<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
        const el = wbx.createElementNS(NS, 'sheet'); el.setAttribute('name', (src.getAttribute('name') || '').split(oY).join(String(Y)).slice(0, 31)); el.setAttribute('sheetId', Math.max(0, ...shEls().map(e => +e.getAttribute('sheetId') || 0)) + 1); el.setAttributeNS(RNS, 'r:id', rid);
        src.parentNode.insertBefore(el, src.nextSibling); const idx = shEls().indexOf(el);
        [...wbx.getElementsByTagNameNS(NS, 'definedName')].forEach(d => { const l = d.getAttribute('localSheetId'); if (l != null && +l >= idx) d.setAttribute('localSheetId', +l + 1); });
        [...wbx.getElementsByTagNameNS(NS, 'workbookView')].forEach(v => ['activeTab', 'firstSheet'].forEach(a => { const x = v.getAttribute(a); if (x != null && +x >= idx) v.setAttribute(a, +x + 1); }));
        wbChanged = true; src = el;
      }
    }
  }
  const changed = {}; let nNew = 0, nUpd = 0;
  let SCANY = /حالة\s*المشروع/.test(ss.join('|')); if (!SCANY) for (const sh of [...wbx.getElementsByTagNameNS(NS, 'sheet')]) { const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id'); let pa = (rmap[rid] || '').replace(/^\//, ''); if (!pa.startsWith('xl/')) pa = 'xl/' + pa; try { if (/حالة\s*المشروع/.test(await txt(pa))) { SCANY = true; break; } } catch (e) { } } // v20.53: الشيت فيه عمود «حالة المشروع» في سنة ⇒ السنين التانية مايتضافلهاش عمود AL
  for (const sh of [...wbx.getElementsByTagNameNS(NS, 'sheet')]) {
    const m = /(20\d\d)/.exec(sh.getAttribute('name') || ''); if (!m) continue; const Y = +m[1];
    const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id'); let path = (rmap[rid] || '').replace(/^\//, ''); if (!path.startsWith('xl/')) path = 'xl/' + path;
    const fresh = extra[path] != null; const doc = new DOMParser().parseFromString(await txt(path), 'application/xml'); const E = sheetEditor(doc);
    // قراية الشيت الحالي (القيم + الستايل) علشان نكتب الفرق بس
    const cur = {}, sty = {}; [...doc.getElementsByTagNameNS(NS, 'c')].forEach(c => { const ref = c.getAttribute('r'); if (!ref) return; const r = +ref.replace(/[A-Z]+/g, ''), col = colN(ref); if (col > 40) return; const t = c.getAttribute('t'), v = c.getElementsByTagNameNS(NS, 'v')[0]; let val = null; if (t === 's') val = v ? ss[+v.textContent] : null; else if (t === 'inlineStr') val = [...c.getElementsByTagNameNS(NS, 't')].map(x => x.textContent).join(''); else if (v) { const x = v.textContent; val = t === 'str' ? x : (isNaN(+x) ? x : +x); } (sty[r] = sty[r] || {})[col] = c.getAttribute('s'); if (val != null && val !== '') (cur[r] = cur[r] || {})[col] = val; });
    const P = X.parseYearSheet({ name: sh.getAttribute('name'), rows: cur }); const byRow = {}; (P ? P.projects : []).forEach(p => byRow[p.row] = p);
    const lastRow = fresh ? 4 : Math.max(5, ...(P ? P.projects : []).flatMap(p => [p.row, ...p.lics.map(l => l.row || p.row), p.endRow || p.row]));
    const isFree = r => { const v = cur[r] || {}; for (let col = 2; col <= 37; col++) if (v[col] != null && v[col] !== '' && v[col] !== 0) return false; return true; };
    const used = new Set(); const slotFor = num => { // صف متجهّز برقم المشروع ومن غير اسم؟ وإلا أول صف فاضي بعد آخر مشروع
      const pre = Object.keys(cur).map(Number).find(r => r > 4 && !used.has(r) && +cur[r][1] === num && !cur[r][2]); if (pre) return pre;
      let r = next; while (used.has(r) || !isFree(r) || ((cur[r] || {})[1] != null && (cur[r] || {})[1] !== '')) r++; return r; };
    let next = lastRow + 1; const tplRow = fresh ? 5 : (P && P.projects.length) ? P.projects[P.projects.length - 1].row : 6;
    const put = (r, c, v, isDate) => { E.set(r, c, v, { date: isDate }); changed[path] = 1; };
    // v20.53: كانت قبل تعريف put ⇒ بتوقف التصدير كله في الشيتات اللي فيها «ملاحظات» في AI
    if (!SCANY) for (let hr = 1; hr <= 4; hr++) if (/ملاحظات/.test(String((cur[hr] || {})[35] ?? ''))) put(hr, 35, 'حالة الطلب', false);
    const want = c => X.clientRows(c); // [{lic, fields}] — نفس شكل البيانات اللي بتتقري من الشيت
    // v20.51: عمود «حالة المشروع» اللي المكتب ضافه في الشيت (بيتلاقي بالعنوان) ⇒ الحالة بتتكتب فيه · غير كده عمود AL «الحالة»
    const SCOL = [35, 36, 37, 38, 39, 40].find(col => [1, 2, 3, 4].some(h => /حالة\s*المشروع/.test(String((cur[h] || {})[col] ?? ''))));
    if (!SCOL && !SCANY && clients.some(c => c.flSt != null) && !/الحالة/.test(String((cur[3] || {})[38] ?? ''))) { put(3, 38, 'الحالة', false); const s3 = (sty[3] || {})[37]; if (s3 != null) E.restyle(3, 38, s3); } // v19.97: عمود «الحالة»
    if (!SCOL && !SCANY && clients.some(c => c.flSt != null)) { // v20.43: عمود AL يبقى عريض وظاهر (في القوالب كان ضيق/مخفي)
      let cols = doc.getElementsByTagNameNS(NS, 'cols')[0]; const ws = doc.documentElement;
      if (!cols) { cols = doc.createElementNS(NS, 'cols'); ws.insertBefore(cols, doc.getElementsByTagNameNS(NS, 'sheetData')[0]); }
      const mk = (a, b, src) => { const e = src ? src.cloneNode(false) : doc.createElementNS(NS, 'col'); e.setAttribute('min', a); e.setAttribute('max', b); return e; };
      const hit = [...cols.getElementsByTagNameNS(NS, 'col')].find(e => +e.getAttribute('min') <= 38 && +e.getAttribute('max') >= 38);
      const w = hit ? +hit.getAttribute('width') || 0 : 0;
      if (!hit || w < 16 || hit.getAttribute('hidden') === '1') { const nw = mk(38, 38, hit); nw.setAttribute('width', '22'); nw.setAttribute('customWidth', '1'); nw.removeAttribute('hidden');
        if (hit) { const a0 = +hit.getAttribute('min'), b0 = +hit.getAttribute('max'); if (a0 < 38) cols.insertBefore(mk(a0, 37, hit), hit); cols.insertBefore(nw, hit); if (b0 > 38) cols.insertBefore(mk(39, b0, hit), hit); cols.removeChild(hit); }
        else { const nx = [...cols.getElementsByTagNameNS(NS, 'col')].find(e => +e.getAttribute('min') > 38); cols.insertBefore(nw, nx || null); }
        changed[path] = 1; } }
    const applyStatus = (r, col, st) => { const s0 = (sty[r] || {})[col] ?? E.style(r, col); const curSt = statusOfRgb(SI.rgbOf(s0)); if ((st || '') === curSt) return; let fid;
      if (st) fid = fillFor(STATUS[st][2]); else { const sB = (sty[r] || {})[35] ?? (sty[r] || {})[2]; fid = SI.xfs[+sB || 0] || 0; if (statusOfRgb(SI.fills[fid])) fid = 0; }
      E.restyle(r, col, xfWithFill(s0, fid)); changed[path] = 1; };
    for (const c of clients) {
      const code = CD.codesOf(c).find(k => +k.split('/')[0] === Y); if (!code) continue; const num = +code.split('/')[1];
      const rowsMap = (c.xlRows || {})[Y]; const W = want(c); let p = rowsMap && byRow[rowsMap[0]];
      if (!p && X.sq(c.name).length < 2) continue; // صف بيانات مش مكتمل
      if (p && X.sameName(p.name, c.name)) { // تحديث في نفس الصفوف
        // بنكتب بس اللي اتغيّر في الإشراف من وقت آخر استيراد (مقارنة بالصورة المحفوظة xlBase) — والباقي يفضل زي الشيت بالظبط
        let upd = 0; const BS = (c.xlBase || {})[Y], P0 = X.projFields(p), C0 = W.head, B0 = BS ? BS.head : P0;
        const chg = (a, b, t) => X.sq(a) !== X.sq(b) && X.sq(a) !== X.sq(t);
        if (p.num !== num && !(BS && String(BS.num || num) === String(num))) { put(p.row, 1, num); upd++; }
        [[2, 'name'], [3, 'type'], [4, 'district'], [7, 'service'], [8, 'serviceYear'], ...(SCOL === 35 ? [] : [[35, 'notes']]), [36, 'occupancy'], [37, 'phones']].forEach(([col, k]) => { if (chg(C0[k], B0[k], P0[k])) { put(p.row, col, C0[k], false); upd++; } });
        if (chg(C0.superYear, B0.superYear, P0.superYear)) { put(p.row, 10, C0.superYear, true); upd++; }
        const PL = X.clientRows(P0).lics;
        W.lics.forEach((L, i) => { const pl = p.lics[i]; if (!pl) return; const r = pl.row || p.row, bl = BS ? (BS.lics[i] || { st: {}, sc: {} }) : { no: pl.no, date: pl.date, st: pl.st, sc: null }, tl = PL[i] || { st: {} };
          if (chg(L.no, bl.no, pl.no)) { put(r, 5, L.no); upd++; } if (chg(L.date, bl.date, pl.date)) { put(r, 6, L.date); upd++; }
          X.STAGE_COLS.forEach(([col, k, t]) => { const a = L.st[k] || '', b = bl.st[k] || ''; if (chg(a, b, tl.st[k] || pl.st[k] || '')) { if (t === 2) { const [x1, x2] = X.splitPair(a); put(r, col, x1); put(r, col + 1, x2, true); } else put(r, col, a, /^\d{4}-\d{2}-\d{2}$/.test(a)); upd++; }
            if (!bl.sc || (L.sc[k] || '') !== (bl.sc[k] || '')) applyStatus(r, col, L.sc[k]); }); });
        if (SCOL !== 35 && c.reqSt && X.sq((cur[p.row] || {})[35]) !== X.sq(c.reqSt)) { put(p.row, 35, c.reqSt, false); upd++; }
        if ((SCOL || !SCANY) && c.flSt != null && X.sq((cur[p.row] || {})[SCOL || 38]) !== X.sq(c.flSt)) { put(p.row, SCOL || 38, c.flSt, false); upd++; }
        if (upd) nUpd++;
      } else { // عميل جديد على الشيت: صفوف جديدة بعد آخر مشروع بنفس تنسيق الصف اللي قبله
        const base = sty[tplRow] || {}; const rowFid = SI.xfs[+(base[2] || 0)] || 0; let r = 0;
        W.lics.forEach((L, i) => { r = i === 0 ? slotFor(num) : (used.has(r + 1) || !isFree(r + 1) ? slotFor(-1) : r + 1); used.add(r); next = Math.max(next, r + 1);
          for (let col = 1; col <= 37; col++) { const has = (sty[r] || {})[col]; let s = base[col]; if (s == null || has != null && !statusOfRgb(SI.rgbOf(has))) continue; if (statusOfRgb(SI.rgbOf(s))) s = xfWithFill(s, statusOfRgb(SI.fills[rowFid]) ? 0 : rowFid); E.restyle(r, col, s); }
          const pv = (r2, col, v, d) => { if (v !== '' && v != null) put(r2, col, v, d); };
          if (i === 0) { if (+((cur[r] || {})[1]) !== num) pv(r, 1, num); pv(r, 2, W.head.name); pv(r, 3, W.head.type); pv(r, 4, W.head.district); pv(r, 7, W.head.service); pv(r, 8, W.head.serviceYear); pv(r, 10, W.head.superYear, true); if (SCOL !== 35) pv(r, 35, c.reqSt || W.head.notes); pv(r, 36, W.head.occupancy); pv(r, 37, W.head.phones); if (SCOL || !SCANY) pv(r, SCOL || 38, c.flSt); }
          pv(r, 5, L.no); pv(r, 6, L.date);
          X.STAGE_COLS.forEach(([col, k, t]) => { const a = L.st[k] || ''; if (a) { if (t === 2) { const [x1, x2] = X.splitPair(a); put(r, col, x1); put(r, col + 1, x2, true); } else put(r, col, a, /^\d{4}-\d{2}-\d{2}$/.test(a)); } if (L.sc[k]) applyStatus(r, col, L.sc[k]); });
          const ht = E.rows[tplRow] && E.rows[tplRow].getAttribute('ht'); if (ht && E.rows[r] && !E.rows[r].getAttribute('ht')) { E.rows[r].setAttribute('ht', ht); E.rows[r].setAttribute('customHeight', '1'); } });
        nNew++;
      }
    }
    if (changed[path]) { const dim = doc.getElementsByTagNameNS(NS, 'dimension')[0]; if (dim) { const m2 = /^([A-Z]+\d+):([A-Z]+)(\d+)$/.exec(dim.getAttribute('ref') || ''); if (m2 && +m2[3] < next) dim.setAttribute('ref', `${m2[1]}:${m2[2]}${next}`); } changed[path] = new XMLSerializer().serializeToString(doc); }
  }
  // v19.44: شيتات السجل (الطلبات · التقارير · الحجوزات · الأرشيف) بتتضاف في آخر الملف
  if (more && more.length) { const RNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', fx = rgb => xfWithFill(0, fillFor(rgb)), MAP = { h: fx('FF1F7244'), on: fx('FFE6F6EC'), cur: fx('FF1F9D55'), t: fx('FFFDF3E1'), x: 0 };
    const sheetsEl = wbx.getElementsByTagNameNS(NS, 'sheets')[0], shEls = () => [...wbx.getElementsByTagNameNS(NS, 'sheet')], names = new Set(shEls().map(e => e.getAttribute('name')));
    for (const m of more) { const nums = [...z.list.map(e => e.name), ...Object.keys(extra)].map(n => +((/^xl\/worksheets\/sheet(\d+)\.xml$/.exec(n) || [])[1] || 0)); const N = Math.max(0, ...nums) + 1, path = `xl/worksheets/sheet${N}.xml`; let rid = 'rIdR' + N; while (rmap[rid]) rid += 'x';
      extra[path] = m.xml(MAP); rmap[rid] = `worksheets/sheet${N}.xml`; relAdd += `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${N}.xml"/>`; ctAdd += `<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
      let nm = String(m.sh.name).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31); { const n0 = nm.slice(0, 27); let i = 2; while (names.has(nm)) nm = n0 + ' ' + i++; } names.add(nm);
      const el = wbx.createElementNS(NS, 'sheet'); el.setAttribute('name', nm); el.setAttribute('sheetId', Math.max(0, ...shEls().map(e => +e.getAttribute('sheetId') || 0)) + 1); el.setAttributeNS(RNS, 'r:id', rid); sheetsEl.appendChild(el); wbChanged = true; } }
  // نشيل calcChain علشان Excel يحسبها من جديد من غير رسالة إصلاح
  const out = []; let ct = await z.text('[Content_Types].xml'), wr = await z.text('xl/_rels/workbook.xml.rels');
  ct = ct.replace(/<Override[^>]*calcChain[^>]*\/>/g, ''); wr = wr.replace(/<Relationship[^>]*calcChain[^>]*\/>/g, '');
  if (ctAdd) ct = ct.replace('</Types>', ctAdd + '</Types>'); if (relAdd) wr = wr.replace('</Relationships>', relAdd + '</Relationships>');
  for (const e of z.list) {
    if (e.name === 'xl/calcChain.xml') continue;
    if (e.name === '[Content_Types].xml') out.push({ name: e.name, data: ct });
    else if (e.name === 'xl/_rels/workbook.xml.rels') out.push({ name: e.name, data: wr });
    else if (e.name === 'xl/workbook.xml' && wbChanged) out.push({ name: e.name, data: new XMLSerializer().serializeToString(wbx) });
    else if (e.name === 'xl/styles.xml') out.push({ name: e.name, data: new XMLSerializer().serializeToString(stDoc) });
    else if (typeof changed[e.name] === 'string') out.push({ name: e.name, data: changed[e.name] });
    else out.push({ name: e.name, keep: e });
  }
  for (const p of Object.keys(extra)) out.push({ name: p, data: typeof changed[p] === 'string' ? changed[p] : extra[p] });
  return { blob: await zipWrite(out), nNew, nUpd };
}
