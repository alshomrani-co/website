// v17: عرض شيت إكسل (xlsx) كجدول HTML بنفس شكله: الألوان (مع ألوان الثيم)، الخطوط، الحدود، الدمج، عرض الأعمدة، ارتفاع الصفوف، التجميد
import { zipRead } from './sup-tpl.js?v=20.62';

const NS = '*';
const T = (el, t) => [...el.getElementsByTagNameNS(NS, t)];
const T1 = (el, t) => el.getElementsByTagNameNS(NS, t)[0] || null;
const xml = s => new DOMParser().parseFromString(s, 'application/xml');
export const colL = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
export const colN = ref => { let n = 0; for (const ch of ref.replace(/[^A-Z]/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
const IDX = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '800000', '008000', '000080', '808000', '800080', '008080', 'C0C0C0', '808080', '9999FF', '993366', 'FFFFCC', 'CCFFFF', '660066', 'FF8080', '0066CC', 'CCCCFF', '000080', 'FF00FF', 'FFFF00', '00FFFF', '800080', '800000', '008080', '0000FF', '00CCFF', 'CCFFFF', 'CCFFCC', 'FFFF99', '99CCFF', 'FF99CC', 'CC99FF', 'FFCC99', '3366FF', '33CCCC', '99CC00', 'FFCC00', 'FF9900', 'FF6600', '666699', '969696', '003366', '339966', '003300', '333300', '993300', '993366', '333399', '333333'];

function tint(hex, t) {
  if (!t) return hex; let r = parseInt(hex.slice(0, 2), 16) / 255, g = parseInt(hex.slice(2, 4), 16) / 255, b = parseInt(hex.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  l = t < 0 ? l * (1 + t) : l * (1 - t) + t;
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = x => { x = (x + 1) % 1; return x < 1 / 6 ? p + (q - p) * 6 * x : x < .5 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p; };
  const [R, G, B] = s === 0 ? [l, l, l] : [f(h + 1 / 3), f(h), f(h - 1 / 3)];
  return [R, G, B].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export async function openBook(buf) {
  const z = await zipRead(buf);
  const wb = xml(await z.text('xl/workbook.xml')), rels = xml(await z.text('xl/_rels/workbook.xml.rels'));
  const rmap = {}; T(rels, 'Relationship').forEach(r => rmap[r.getAttribute('Id')] = r.getAttribute('Target'));
  // الثيم
  const theme = []; const th = await z.text('xl/theme/theme1.xml');
  if (th) { const cs = T1(xml(th), 'clrScheme'); if (cs) { const g = n => { const e = T1(cs, n); if (!e) return '000000'; const c = e.firstElementChild; return c ? (c.getAttribute('val') || c.getAttribute('lastClr') || '000000') : '000000'; };
    ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'].forEach((n, i) => theme[i] = g(n).toUpperCase()); } }
  const color = el => { if (!el) return null; if (el.getAttribute('auto') === '1') return null; let hex = null;
    if (el.getAttribute('rgb')) hex = el.getAttribute('rgb').slice(-6); else if (el.getAttribute('theme') != null) hex = theme[+el.getAttribute('theme')] || null; else if (el.getAttribute('indexed') != null) { const i = +el.getAttribute('indexed'); hex = i === 64 ? null : IDX[i] || null; }
    return hex ? tint(hex.toUpperCase(), +(el.getAttribute('tint') || 0)) : null; };
  // الستايلات
  const st = xml(await z.text('xl/styles.xml'));
  const numFmts = {}; T(st, 'numFmt').forEach(n => numFmts[n.getAttribute('numFmtId')] = n.getAttribute('formatCode'));
  const fonts = T(T1(st, 'fonts'), 'font').map(f => ({ b: !!T1(f, 'b') && T1(f, 'b').getAttribute('val') !== '0', i: !!T1(f, 'i'), sz: +(T1(f, 'sz') ? T1(f, 'sz').getAttribute('val') : 11), color: color(T1(f, 'color')), u: !!T1(f, 'u') }));
  const fills = T(T1(st, 'fills'), 'fill').map(f => { const p = T1(f, 'patternFill'); if (!p || (p.getAttribute('patternType') || 'none') === 'none') return null; return color(T1(p, 'fgColor')) || color(T1(p, 'bgColor')); });
  const bw = { thin: 1, hair: 1, dotted: 1, dashed: 1, medium: 2, mediumDashed: 2, thick: 3, double: 3 };
  const borders = T(T1(st, 'borders'), 'border').map(b => { const o = {}; ['left', 'right', 'top', 'bottom'].forEach(k => { const e = T1(b, k); const s = e && e.getAttribute('style'); if (s) o[k] = `${bw[s] || 1}px ${s.includes('dash') || s === 'dotted' || s === 'hair' ? 'dashed' : s === 'double' ? 'double' : 'solid'} #${color(T1(e, 'color')) || '000000'}`; }); return o; });
  const xfs = T(T1(st, 'cellXfs'), 'xf').map(x => { const a = T1(x, 'alignment'); return { nf: x.getAttribute('numFmtId') || '0', font: +(x.getAttribute('fontId') || 0), fill: +(x.getAttribute('fillId') || 0), border: +(x.getAttribute('borderId') || 0), h: a && a.getAttribute('horizontal'), v: a && a.getAttribute('vertical'), wrap: a && a.getAttribute('wrapText') === '1' }; });
  const css = xfs.map((x, i) => { const f = fonts[x.font] || {}, b = borders[x.border] || {}, fl = fills[x.fill];
    const rules = [`font-size:${(f.sz || 11) * 1.25}px`]; if (f.b) rules.push('font-weight:700'); if (f.i) rules.push('font-style:italic'); if (f.u) rules.push('text-decoration:underline'); if (f.color && f.color !== '000000') rules.push(`color:#${f.color}`);
    if (fl) rules.push(`background:#${fl}`); ['top', 'bottom'].forEach(k => b[k] && rules.push(`border-${k}:${b[k]}`)); if (b.left) rules.push(`border-left:${b.left}`); if (b.right) rules.push(`border-right:${b.right}`);
    if (x.h) rules.push(`text-align:${{ center: 'center', centerContinuous: 'center', left: 'left', right: 'right', justify: 'justify', distributed: 'center' }[x.h] || 'start'}`);
    rules.push(`vertical-align:${{ top: 'top', center: 'middle', bottom: 'bottom' }[x.v] || 'bottom'}`); rules.push(x.wrap ? 'white-space:pre-wrap' : 'white-space:nowrap');
    return `.xv .s${i}{${rules.join(';')}}`; }).join('\n');
  const isDateFmt = id => { id = String(id); if (/^(1[4-9]|2[0-2]|4[5-7])$/.test(id)) return true; const c = numFmts[id]; return !!c && /[dmy]/i.test(c.replace(/"[^"]*"|\[[^\]]*\]/g, '')) && !/[#0]/.test(c.replace(/"[^"]*"/g, '')); };
  const ss = []; const sst = await z.text('xl/sharedStrings.xml'); if (sst) T(xml(sst), 'si').forEach(si => ss.push(T(si, 't').map(t => t.textContent).join('')));
  const sheets = [];
  for (const s of T(wb, 'sheet')) { const rid = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id'); let p = (rmap[rid] || '').replace(/^\//, ''); if (!p.startsWith('xl/')) p = 'xl/' + p; sheets.push({ name: s.getAttribute('name'), path: p, hidden: s.getAttribute('state') === 'hidden' }); }
  return { z, sheets, css, xfs, fills, fonts, isDateFmt, ss, theme, numFmts,
    async sheet(i) { const S = sheets[i]; if (S.doc) return S; S.doc = xml(await z.text(S.path)); return S; } };
}

export const serialToMDY = n => { const d = new Date(Math.round((n - 25569) * 864e5)); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}`; };

// يرجّع HTML للورقة
export function renderSheet(B, S, opt = {}) {
  const d = S.doc, data = {};
  let maxR = 0, maxC = 0;
  T(d, 'c').forEach(c => { const ref = c.getAttribute('r'); if (!ref) return; const r = +ref.replace(/[A-Z]/g, ''), col = colN(ref); const t = c.getAttribute('t'), v = T1(c, 'v'), f = T1(c, 'f'), s = +(c.getAttribute('s') || 0);
    let val = null; if (t === 's') val = v ? B.ss[+v.textContent] : null; else if (t === 'inlineStr') val = T(c, 't').map(x => x.textContent).join(''); else if (t === 'b') val = v && v.textContent === '1' ? 'TRUE' : 'FALSE'; else if (v) { const x = v.textContent; val = t === 'str' || t === 'e' ? x : (isNaN(+x) ? x : +x); }
    (data[r] = data[r] || {})[col] = { val, s, f: !!f };
    if (val != null && val !== '') { maxR = Math.max(maxR, r); maxC = Math.max(maxC, col); }
    else if (B.fills[(B.xfs[s] || {}).fill]) maxC = Math.max(maxC, Math.min(col, 60)); });
  maxR = Math.min((opt.extraRows ?? 25) + maxR, opt.maxRows || 5000); maxC = Math.max(maxC, 8);
  // الأعمدة والصفوف
  const cw = {}, hidC = new Set(); T(d, 'col').forEach(c => { const a = +c.getAttribute('min'), b = +c.getAttribute('max'), w = +(c.getAttribute('width') || 8.43); for (let i = a; i <= Math.min(b, maxC); i++) { cw[i] = w; if (c.getAttribute('hidden') === '1') hidC.add(i); } });
  const fmt = T1(d, 'sheetFormatPr'), defH = fmt && fmt.getAttribute('defaultRowHeight') ? +fmt.getAttribute('defaultRowHeight') : 15;
  const rh = {}, hidR = new Set(); T(d, 'row').forEach(r => { const n = +r.getAttribute('r'); if (r.getAttribute('ht')) rh[n] = +r.getAttribute('ht'); if (r.getAttribute('hidden') === '1') hidR.add(n); });
  const merges = {}, covered = new Set(); T(d, 'mergeCell').forEach(m => { const [a, b] = m.getAttribute('ref').split(':'); if (!b) return; const r1 = +a.replace(/[A-Z]/g, ''), c1 = colN(a), r2 = +b.replace(/[A-Z]/g, ''), c2 = colN(b); merges[r1 + ':' + c1] = [r2 - r1 + 1, c2 - c1 + 1]; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (r !== r1 || c !== c1) covered.add(r + ':' + c); });
  const pane = T1(d, 'pane'), xSplit = pane ? +(pane.getAttribute('xSplit') || 0) : 0; let ySplit = pane && pane.getAttribute('state') !== 'split' ? +(pane.getAttribute('ySplit') || 0) : 0;
  // دمج بيعدّي من الجزء المتثبّت للي تحته؟ نثبّت اللي قبله بس
  Object.entries(merges).forEach(([k, [rs]]) => { const r1 = +k.split(':')[0]; if (r1 <= ySplit && r1 + rs - 1 > ySplit) ySplit = r1 - 1; });
  const sv = T1(d, 'sheetView'), rtl = !sv || sv.getAttribute('rightToLeft') === '1';
  const px = w => Math.round(w * 7.4 + 6);
  const colsHtml = `<col style="width:40px">` + Array.from({ length: maxC }, (_, i) => `<col style="width:${hidC.has(i + 1) ? 0 : px(cw[i + 1] ?? 8.43)}px">`).join('');
  const show = (r, c, cell) => { if (!cell || cell.val == null || cell.val === '') return ''; const xf = B.xfs[cell.s] || {}; let v = cell.val;
    if (typeof v === 'number') { if (B.isDateFmt(xf.nf) && v > 0 && v < 2958466) return serialToMDY(v); const code = B.numFmts[xf.nf] || ''; if (/0\.0/.test(code)) { const dp = (code.split('.')[1] || '').replace(/[^0]/g, '').length; return v.toFixed(dp); } return String(Math.round(v * 1e9) / 1e9); }
    return String(v); };
  const rows = [];
  rows.push(`<tr class="xv-hd"><th class="xv-c0"></th>${Array.from({ length: maxC }, (_, i) => `<th class="xv-ch" data-c="${i + 1}">${colL(i + 1)}</th>`).join('')}</tr>`);
  for (let r = 1; r <= maxR; r++) {
    if (hidR.has(r)) continue; const h = (rh[r] ?? defH) * 1.333, R = data[r] || {}, frz = r <= ySplit;
    let tds = `<th class="xv-rn${frz ? ' frz' : ''}">${r}</th>`;
    for (let c = 1; c <= maxC; c++) { const k = r + ':' + c; if (covered.has(k)) continue; const cell = R[c], m = merges[k];
      tds += `<td class="s${cell ? cell.s : 0}${cell && cell.f ? ' fx' : ''}${frz ? ' frz' : ''}" data-r="${r}" data-c="${c}"${m ? ` rowspan="${m[0]}" colspan="${m[1]}"` : ''}>${(show(r, c, cell)).replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]))}</td>`; }
    rows.push(`<tr style="height:${h}px"${frz ? ' class="xv-fr"' : ''}>${tds}</tr>`);
  }
  // الصف بتاع حروف الأعمدة + الصفوف المتثبّتة في <thead> واحد ثابت فوق (من غير ما يركب على حاجة)
  const nHead = 1 + rows.slice(1).filter(x => x.includes('class="xv-fr"')).length;
  return { html: `<table class="xv-t" dir="${rtl ? 'rtl' : 'ltr'}"><colgroup>${colsHtml}</colgroup><thead class="xv-th">${rows.slice(0, nHead).join('')}</thead><tbody>${rows.slice(nHead).join('')}</tbody></table>`, maxR, maxC, ySplit, xSplit, data };
}
