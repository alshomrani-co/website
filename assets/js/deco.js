// الخلفيات السعودية + وضع الحداد + هوية الشركة — بيتطبقوا على الموقع والبوابة والأقسام
// الإعدادات في site/content: theme {bg, auto, op}  ·  mourn {on, text, until}  ·  brand {ar, sub, en, logo}
// بنحفظ نسخة في localStorage (sh.deco) عشان تتطبق فوراً قبل ما Firestore يرد، وعشان البصمة تقراها
const enc = s => "url('data:image/svg+xml;utf8," + encodeURIComponent(s) + "')";
const C = 'currentColor';
// v16: الخلفيات صور حقيقية (من صاحب الشركة) — assets/img/bg/<key>.webp و <key>-m.webp للموبايل و <key>-t.webp للمعاينة
// dark = الصورة غامقة فوق (بنزوّد طبقة التفتيح علشان الكلام يتقري)
export const BGS = {
  najdi: { ar: 'القرية النجدية', ic: '🏰', img: 1 },
  kingdom: { ar: 'برج المملكة', ic: '🏙', img: 1 },
  founding: { ar: 'الدرعية (يوم التأسيس)', ic: '🧱', img: 1, dark: 1 },
  national: { ar: 'اليوم الوطني', ic: '🇸🇦', img: 1, dark: 1 },
  flag: { ar: 'يوم العلم', ic: '🏳️', img: 1 },
  ramadan: { ar: 'رمضان', ic: '🌙', img: 1, dark: 1 },
  fitr: { ar: 'عيد الفطر', ic: '🎉', img: 1 },
  hajj: { ar: 'الحج ويوم عرفة', ic: '🕋', img: 1 },
  adha: { ar: 'عيد الأضحى', ic: '🐑', img: 1 },
  hijri: { ar: 'رأس السنة الهجرية', ic: '📅', img: 1, dark: 1 },
  // v16.1: النقشات (من غير مباني)
  p_najdi: { ar: 'نقشة نجدية', pat: 1, ic: '🏰', svg: c => `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="${c}" stroke-width="1.4"><path d="M0 18h96M0 24h96"/><path d="M4 18l6-10 6 10M22 18l6-10 6 10M40 18l6-10 6 10M58 18l6-10 6 10M76 18l6-10 6 10"/><path d="M12 48l6 8-6 8-6-8zM48 40l10 16-10 16-10-16zM84 48l6 8-6 8-6-8z"/><path d="M0 84h96M6 84v-8h8v8M26 84v-8h8v8M46 84v-8h8v8M66 84v-8h8v8M86 84v-8h8v8"/><circle cx="30" cy="56" r="1.6" fill="${c}"/><circle cx="66" cy="56" r="1.6" fill="${c}"/></svg>`, size: '96px' },
  p_palms: { ar: 'نخيل وصحرا', pat: 1, ic: '🌴', svg: c => `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="160" viewBox="0 0 220 160" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"><path d="M60 150c2-30 4-60 0-92"/><path d="M60 58c-14-10-30-10-40-2M60 58c-8-14-22-20-34-18M60 58c4-16 16-24 30-22M60 58c14-8 30-6 40 4M60 58c2-14-2-26-10-34"/><path d="M0 150q55-24 110 0t110 0M0 156q40-12 80 0"/><path d="M170 150c1-18 2-36 0-56M170 94c-8-6-18-6-24 0M170 94c6-8 16-10 24-6M170 94c2-10 0-18-6-22"/></svg>`, size: '220px 160px' },
  p_sadu: { ar: 'السدو', pat: 1, ic: '🧶', svg: c => `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80" fill="none" stroke="${c}" stroke-width="1.4"><path d="M0 6h80M0 14h80M0 66h80M0 74h80"/><path d="M0 40l10-14 10 14 10-14 10 14 10-14 10 14 10-14 10 14M0 40l10 14 10-14 10 14 10-14 10 14 10-14 10 14 10-14"/><path d="M40 30l4 10-4 10-4-10z" fill="${c}"/></svg>`, size: '80px' },
  p_hijazi: { ar: 'حجازي (رواشين)', pat: 1, ic: '🪟', svg: c => `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="96" viewBox="0 0 72 96" fill="none" stroke="${c}" stroke-width="1.2"><rect x="6" y="6" width="60" height="84" rx="2"/><path d="M6 30h60M6 66h60M36 6v84"/><path d="M6 30l30 36 30-36M6 66l30-36 30 36"/><path d="M12 12h48v12H12z"/><circle cx="36" cy="48" r="5"/></svg>`, size: '72px 96px' },
  p_asiri: { ar: 'عسيري (القط)', pat: 1, ic: '🎨', color: 1, svg: () => `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60" viewBox="0 0 120 60"><path d="M0 0h120v8H0z" fill="#E1262B"/><path d="M0 8l10 14 10-14 10 14 10-14 10 14 10-14 10 14 10-14 10 14 10-14 10 14 10-14z" fill="#2E8B57"/><path d="M0 30h120v6H0z" fill="#F2B632"/><path d="M0 36l15 12 15-12 15 12 15-12 15 12 15-12 15 12 15-12z" fill="#1F5FA8"/><path d="M0 52h120v8H0z" fill="#7A3E9D"/></svg>`, size: '120px 60px' },
  plain: { ar: 'سادة', ic: '⬜' }
};
// الأسماء القديمة (v15) بتتحول للجديدة
const LEGACY = { diriyah: 'founding', palms: 'p_palms', sadu: 'p_sadu', hijazi: 'p_hijazi', asiri: 'p_asiri' };
export const bgKey = k => BGS[k] ? k : (LEGACY[k] || 'plain');
// المناسبة ← الخلفية (لو الاختيار «تلقائي مع المناسبات»)
const OCC_BG = { national: 'national', founding: 'founding', flag: 'flag', ramadan: 'ramadan', fitr: 'fitr', hajj: 'hajj', adha: 'adha', hijri: 'hijri' };
// مسار الصور: الصفحات اللي جوه فولدر (البصمة/التقرير) بتحتاج ../
const BASE = () => /\/(basma|report)\//.test(location.pathname) ? '../' : '';
export const bgURL = (k, size) => new URL(BASE() + 'assets/img/bg/' + k + (size ? '-' + size : '') + '.webp', location.href).href;
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

// قوة الخلفية: 20..100 (كل ما تزيد الصورة تبان أوضح)
const dark = () => document.documentElement.dataset.theme === 'dark';
export function bgCSS(key, strength) {
  const b = BGS[key]; if (!b || (!b.img && !b.pat)) return '';
  const k = Math.max(0, Math.min(1, (strength == null ? 60 : strength) / 100)); if (k <= 0) return ''; // v16.5: 0% = من غير خلفية
  if (b.pat) { const col = b.color ? null : (dark() ? '#ffffff' : '#8a2a1e'); const sz = (b.svg(col).match(/width="(\d+)" height="(\d+)"/) || [0, 96, 96]);
    return `--bgimg:${enc(b.svg(col))};--bgsize:${sz[1]}px ${sz[2]}px;--bgrep:repeat;--bgpos:0 0;--pato:${(k * .18).toFixed(3)};--o1:0%;--o2:0%;--o3:0%;--o4:0%`; }
  const d = b.dark ? 1.25 : 1, o = v => Math.round(Math.min(96, v * d * (1.35 - k * .75))) + '%';
  return `--bgimg:url('${bgURL(key, innerWidth < 900 ? 'm' : '')}');--bgsize:cover;--bgrep:no-repeat;--bgpos:center bottom;--pato:${Math.min(1, k / .5).toFixed(2)};--o1:${o(62)};--o2:${o(34)};--o3:${o(24)};--o4:${o(52)}`;
}
// v16.1: الخلفية بتتحرك أبطأ من الصفحة وانت بتنزل وتطلع (Parallax)
let pxOn = false;
function parallax() {
  if (pxOn) return; pxOn = true; let tk = 0;
  const run = () => { tk = 0; const el = document.querySelector('.deco-bg'); if (!el) return; const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), f = Math.min(1, scrollY / max);
    if (el.classList.contains('pat')) el.style.backgroundPosition = `0 ${-(scrollY * .25).toFixed(1)}px`; else el.style.transform = `translate3d(0,${(-f * innerHeight * .14).toFixed(1)}px,0)`; };
  addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(run); }, { passive: true }); addEventListener('resize', run); run();
}
let styleEl = null;
function ensureStyle() {
  if (styleEl) return styleEl; styleEl = document.createElement('style'); styleEl.id = 'decoStyle';
  styleEl.textContent = `
  .deco-bg{position:fixed;left:0;right:0;top:0;height:calc(100vh + 15vh);z-index:-1;pointer-events:none;will-change:transform}
  .deco-bg::before{content:"";position:absolute;inset:0;background:var(--bgimg) var(--bgpos) / var(--bgsize) var(--bgrep);opacity:var(--pato)}
  .deco-bg.pat{height:100vh;background:var(--bgimg) 0 0 / var(--bgsize) repeat;opacity:var(--pato)}.deco-bg.pat::before,.deco-bg.pat::after{display:none}
  .deco-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--paper,#F4F2EE) var(--o1),transparent) 0%,color-mix(in srgb,var(--paper,#F4F2EE) var(--o2),transparent) 38%,color-mix(in srgb,var(--paper,#F4F2EE) var(--o3),transparent) 72%,color-mix(in srgb,var(--paper,#F4F2EE) var(--o4),transparent) 100%)}
  @media (prefers-reduced-motion:reduce){.deco-bg{transform:none!important}}
  html.has-bg .sec.alt{background:transparent}
  html.has-bg .bg-orbs{display:none}
  /* v16.1: لوح زجاجي هادي ورا الكلام (بدل الجلو) */
  html.has-bg #app .phead .wrap,html.has-bg #app .sec:not(.dark):not(.h7-hero) > .wrap{background:color-mix(in srgb,var(--paper,#F4F2EE) var(--gpa,80%),transparent);-webkit-backdrop-filter:blur(var(--gbl,12px)) saturate(1.1);backdrop-filter:blur(var(--gbl,12px)) saturate(1.1);border:1px solid color-mix(in srgb,var(--card,#fff) calc(var(--gpa,80%) * .7),transparent);border-radius:var(--grd,26px);padding-top:30px;padding-bottom:30px;box-shadow:0 20px 50px -30px rgba(0,0,0,.35)}
  html.has-bg.gp-off #app .phead .wrap,html.has-bg.gp-off #app .sec:not(.dark):not(.h7-hero) > .wrap{background:none;border-color:transparent;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}
  html.has-bg.gp-off #app .sec h2,html.has-bg.gp-off #app .sec p,html.has-bg.gp-off #app .phead *{text-shadow:0 1px 10px color-mix(in srgb,var(--paper,#F4F2EE) 95%,transparent),0 0 2px color-mix(in srgb,var(--paper,#F4F2EE) 90%,transparent)}
  /* كروت خفيفة تحت عناصر القوايم فوق الخلفية */
  html.has-bg #app .h7-svc,html.has-bg #app .faq-i,html.has-bg #app .h7-step{background:color-mix(in srgb,var(--card,#fff) var(--gpl,62%),transparent);-webkit-backdrop-filter:blur(var(--gbl,12px));backdrop-filter:blur(var(--gbl,12px));border:1px solid color-mix(in srgb,var(--card,#fff) 55%,transparent)!important;border-radius:calc(var(--grd,26px) * .65);margin-bottom:8px;padding-inline:16px}
  html.has-bg.gp-off #app .h7-svc,html.has-bg.gp-off #app .faq-i,html.has-bg.gp-off #app .h7-step{background:none;border-color:transparent!important;-webkit-backdrop-filter:none;backdrop-filter:none}
  html.has-bg #app .h7-svc:hover{padding-inline-start:22px}
  html.has-bg #app .phead{padding-bottom:16px}
  html.has-bg #app .sec{padding:28px 0}
  html.mourn{filter:grayscale(1) contrast(.95)}
  html.mourn .occ-fx,html.mourn .occ-bar{display:none!important}
  .mourn-ribbon{position:fixed;top:0;left:0;width:74px;height:74px;z-index:9998;pointer-events:none}
  .mourn-bar{position:relative;z-index:9997;background:#111;color:#eee;text-align:center;font-weight:700;font-size:14px;padding:9px 16px;line-height:1.6}
  `; document.head.appendChild(styleEl); return styleEl;
}
let lastArgs = null, themeMo = null;
export function apply(cfg, occKey) {
  lastArgs = [cfg, occKey];
  // لما الوضع الليلي يتغيّر، لون النقشة وطبقة التفتيح بيتظبطوا
  if (!themeMo && window.MutationObserver) { themeMo = new MutationObserver(() => lastArgs && apply(...lastArgs)); themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); }
  cfg = cfg || ls('sh.deco') || {}; const html = document.documentElement; ensureStyle();
  // الحداد
  const m = cfg.mourn || {}, mOn = !!m.on && (!m.until || new Date(m.until).getTime() > Date.now());
  html.classList.toggle('mourn', mOn);
  let rib = document.querySelector('.mourn-ribbon'), bar = document.querySelector('.mourn-bar');
  if (mOn) {
    if (!rib) { rib = document.createElement('div'); rib.className = 'mourn-ribbon'; rib.innerHTML = '<svg viewBox="0 0 74 74"><path d="M0 0h34L74 40v34z" fill="#111"/><path d="M8 0l66 66" stroke="#333" stroke-width="2"/></svg>'; document.body.appendChild(rib); }
    if (m.text) { if (!bar) { bar = document.createElement('div'); bar.className = 'mourn-bar'; document.body.prepend(bar); } bar.textContent = m.text; } else if (bar) bar.remove();
  } else { if (rib) rib.remove(); if (bar) bar.remove(); }
  // الخلفية
  const t = cfg.theme || {}; let key = bgKey(t.bg || 'plain');
  if (t.auto && occKey && OCC_BG[occKey]) key = OCC_BG[occKey];
  // الحداد: نفس الخلفية بالرمادي (الفلتر على الصفحة كلها)
  // v16.5: اللوح اللي ورا الكلام (0 = مخفي … 100 = سادة) + التغبيش + الحواف — ونفسه لكروت القوايم
  { const pa = t.panel != null ? +t.panel : 80, bl = { 0: 0, s: 12, l: 22 }[t.blur || 's'], rd = t.round === false ? 8 : 26;
    html.style.setProperty('--gpa', pa + '%'); html.style.setProperty('--gpl', Math.round(pa * .78) + '%'); html.style.setProperty('--gbl', bl + 'px'); html.style.setProperty('--grd', rd + 'px'); html.classList.toggle('gp-off', pa <= 0); }
  let el = document.querySelector('.deco-bg'); const css = bgCSS(key, t.str != null ? t.str : 60); html.classList.toggle('has-bg', !!css); html.classList.toggle('has-photo', !!(css && BGS[key] && BGS[key].img)); if (css) parallax();
  if (!css) { if (el) el.remove(); }
  else { if (!el) { el = document.createElement('div'); el.className = 'deco-bg'; document.body.prepend(el); } el.setAttribute('style', css); el.dataset.k = key; el.classList.toggle('pat', !!BGS[key].pat); }
  // هوية الشركة (الاسم واللوجو) على أي عنصر عليه data-brand — وبنراقب الصفحة علشان العناصر اللي بتترسم بعدين
  // ألوان الهوية (من «هوية الشركة» أو «اللوجو والألوان») على البوابة والأقسام
  const col = cfg.colors || {}; if (col.red && col.red.toUpperCase() !== '#E1262B') { html.style.setProperty('--red', col.red); html.style.setProperty('--red2', `color-mix(in srgb, ${col.red} 82%, #000)`); html.style.setProperty('--redsoft', `color-mix(in srgb, ${col.red} 12%, #fff)`); }
  const b = cfg.brand || {}; brandNow(b);
  if (!mo && window.MutationObserver && (b.ar || b.logo || b.en || b.name)) { let tq = 0; mo = new MutationObserver(() => { if (tq) return; tq = requestAnimationFrame(() => { tq = 0; brandNow((cached() || {}).brand || b); }); }); mo.observe(document.body, { childList: true, subtree: true }); }
  return { key, mourn: mOn };
}
let mo = null;
function brandNow(b) {
  document.querySelectorAll('[data-brand="ar"]').forEach(x => { if (b.ar) x.textContent = b.ar; });
  document.querySelectorAll('[data-brand="sub"]').forEach(x => { if (b.sub) x.textContent = b.sub; });
  document.querySelectorAll('[data-brand="en"]').forEach(x => { if (b.en) x.textContent = b.en; });
  document.querySelectorAll('[data-brand="name"]').forEach(x => { if (b.name) x.textContent = b.name; });
  document.querySelectorAll('img[data-brand="logo"]').forEach(x => { if (b.logo && /^(data:image|https?:|assets\/)/.test(b.logo) && x.getAttribute('src') !== b.logo) x.src = b.logo; });
}
// بنحفظ النسخة المحلية من محتوى الموقع
export function save(content) { const b = content.brand || {}; const c = { theme: content.theme || {}, mourn: content.mourn || {}, brand: { ar: b.short || '', sub: b.sub || '', en: b.en || '', name: b.name || '', logo: b.logo || '' }, colors: { red: (content.design || {}).red || '', gold: (content.design || {}).gold || '' } }; ls('sh.deco', c); return c; }
// للأقسام (المساحة/المعماري/الإشراف/البصمة/لوحة التحكم): الهوية والحداد بس من غير خلفية
export function applyLite() { const c = cached(); return apply({ ...c, theme: { bg: 'plain' } }); }
export const cached = () => ls('sh.deco') || {};
export const isMourning = () => document.documentElement.classList.contains('mourn');
