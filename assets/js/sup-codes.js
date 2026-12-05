// v16.7: رقم العميل = السنة/رقم المشروع في شيت الإكسل (مثلاً 2026/55)
// الرقم الداخلي (c.no) بيفضل زي ما هو في الخلفية علشان التقارير وحسابات العملاء القديمة
export const nowYear = () => +new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 4);

// الأكواد من الشيت (refs زي "2025#97" أو "2025-B#97")
export function refCodes(c) {
  const out = [];
  (c.refs || []).forEach(r => { const m = /^(\d{4})(?:-[A-Z])?#(\d+)$/.exec(String(r).trim()); if (m) { const k = `${m[1]}/${+m[2]}`; if (!out.includes(k)) out.push(k); } });
  return out;
}
export const codesOf = c => (Array.isArray(c.codes) && c.codes.length ? c.codes : refCodes(c));
const yOf = k => +String(k).split('/')[0], nOf = k => +String(k).split('/')[1];
// الرقم الأساسي: أحدث سنة
export const primary = c => { const L = codesOf(c).slice().sort((a, b) => yOf(a) - yOf(b) || nOf(a) - nOf(b)); return L.length ? L[L.length - 1] : ''; };
export function yearOf(c) {
  const p = primary(c); if (p) return yOf(p);
  if (c.year) return +c.year;
  const r = (c.refs || []).map(x => /^(\d{4})/.exec(x)).filter(Boolean).map(m => +m[1]); if (r.length) return Math.max(...r);
  const t = c.createdAt && (c.createdAt.toMillis ? c.createdAt.toMillis() : c.createdAt.seconds ? c.createdAt.seconds * 1000 : 0);
  return t ? +new Date(t + 3 * 36e5).toISOString().slice(0, 4) : nowYear();
}
// اللي بيظهر للناس: 2026/55 — ولو لسه مالوش رقم في الشيت: #464
export const label = c => primary(c) || '#' + c.no;
export const repLabel = (c, seq) => `${primary(c) || c.no}-${String(seq).padStart(2, '0')}`;

export function maxInYear(list, y) { let m = 0; list.forEach(c => codesOf(c).forEach(k => { if (yOf(k) === +y) m = Math.max(m, nOf(k)); })); return m; }
export function dupMap(list) { const m = {}; list.forEach(c => codesOf(c).forEach(k => { (m[k] = m[k] || []).push(c.no); })); return m; }

// قراية اللي اتكتب في خانة الرقم: 2026/55 ، 26/55 ، 55/2026 ، 55 ، #464
export function parseNo(raw) {
  const s = String(raw || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim();
  if (!s) return null;
  if (/^#\s*\d+$/.test(s)) return { internal: +s.replace(/\D/g, '') };
  const m = /^(\d+)\s*[\/\\\-–.|]\s*(\d*)$/.exec(s);
  if (m) {
    let a = m[1], b = m[2]; const yr = x => x.length === 4 && /^20\d\d$/.test(x) ? +x : x.length === 2 ? 2000 + +x : 0;
    let y = yr(a), n = b;
    if (!y && b && yr(b) && b.length === 4) { y = yr(b); n = a; } // 55/2026
    if (!y && a.length === 5 && /^202\d\d$/.test(a)) y = +('202' + a.slice(-1)); // غلطة كتابة زي 20206 = 2026
    if (y) return { y, n: n === '' ? null : +n };
  }
  const d = s.replace(/\D/g, ''); return d ? { n: +d } : null;
}
export function matchNo(c, q) {
  if (!q) return true;
  if (q.internal != null) return c.no === q.internal;
  const L = codesOf(c);
  if (q.y) return L.some(k => yOf(k) === q.y && (q.n == null || nOf(k) === q.n)) || (q.n == null && !L.length && yearOf(c) === q.y);
  return L.some(k => nOf(k) === q.n); // الرقم الداخلي بيتدوّر عليه بـ #464
}
// الترتيب: اللي رقمه في الشيت مطابق الأول
export const rankNo = (c, q) => !q ? 0 : (q.internal != null ? 0 : codesOf(c).some(k => nOf(k) === q.n && (!q.y || yOf(k) === q.y)) ? 0 : 1);
