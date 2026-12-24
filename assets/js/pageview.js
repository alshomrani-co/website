// v20.62: «📄 عرض الصفحات» في تقرير الاستلام
// - شاشة صغيرة على الجنب (زي موبايل) فيها صفحات الـ PDF الحقيقية مصغّرة، بتتحدّث وانت بتكتب
// - القياس بيتعمل في نسخة منفصلة (iframe) ⇒ الصفحة اللي بتعدّل فيها مابتتحركش ولا بتطلع لفوق
// - ▲▼ و«↧ صفحة جديدة» على كل بند، والصفحة بتفضل واقفة عند البند اللي دوست عليه
// - ضغطة مطوّلة على بند في الشاشة الصغيرة واسحب ⇒ تنزّله لتحت شوية (من غير ما يخرج من صفحته)
// الترتيب بيتحفظ مع التقرير في الخانة المخفية data-xf="pvl"
const CSS = `.pv-ui{display:none}.pv-on .pv-ui{display:inline-flex}
.pv-bar{position:sticky;top:64px;z-index:60;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#16171A;color:#fff;border-radius:14px;padding:9px 12px;margin:0 0 12px;font-weight:800;font-size:14px;direction:rtl;box-shadow:0 10px 24px -14px #000}
.pv-on .pv-bar{display:flex}.pv-bar .pg{background:#E1262B;border-radius:99px;padding:2px 12px;margin-inline-start:6px}.pv-bar small{font-weight:600;opacity:.75;font-size:12px}
.pv-bar button{font:inherit;font-size:13px;border:0;border-radius:10px;padding:7px 12px;background:#fff;color:#16171A;cursor:pointer}.pv-bar button.x{background:#E1262B;color:#fff}
.pv-ov{position:absolute;inset:0;pointer-events:none;z-index:40}.pv-cut{position:absolute;inset-inline:-6px;height:0;border-top:3px dashed #E1262B}
.pv-cut span{position:absolute;top:-14px;left:50%;transform:translateX(-50%);background:#E1262B;color:#fff;font-weight:800;font-size:12.5px;padding:3px 13px;border-radius:99px;white-space:nowrap;box-shadow:0 4px 10px -4px #E1262B}
.pv-on .section-header{display:flex!important;align-items:center;flex-wrap:wrap;row-gap:8px}
.pv-pg{font-weight:800;font-size:11.5px;background:#16171A;color:#fff;border-radius:99px;padding:2px 10px;margin-inline-start:8px;white-space:nowrap}
.pv-ctl{gap:5px;margin-inline-start:auto;direction:rtl}.pv-ctl button{font:inherit;font-weight:800;font-size:13px;border:1.5px solid #E1262B;background:#fff;color:#E1262B;border-radius:9px;padding:3px 10px;cursor:pointer;line-height:1.6}
.pv-ctl button:disabled{opacity:.3;cursor:default}.pv-ctl button.on{background:#E1262B;color:#fff}
.pv-on .page-wrap{position:relative}
.pv-on .pv-ph.pv-ui{display:flex}
.pv-ph{position:fixed;left:10px;top:80px;z-index:90;width:220px;flex-direction:column;background:#16171A;border-radius:22px;padding:8px 6px 6px;box-shadow:0 18px 40px -14px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08) inset;direction:rtl;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.pv-ph::before{content:'';display:block;width:38%;height:5px;border-radius:9px;background:#33353b;margin:0 auto 6px}
.pv-ph-h{display:flex;align-items:center;justify-content:space-between;gap:4px;color:#fff;font-weight:800;font-size:12px;padding:0 4px 6px}
.pv-ph-h button{border:0;background:#33353b;color:#fff;border-radius:8px;width:26px;height:24px;font:800 14px/1 sans-serif;cursor:pointer}
.pv-ph-s{position:relative;flex:1;overflow-y:auto;overflow-x:hidden;border-radius:14px;background:#5b5e66;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.pv-ph-z{position:relative;margin:0 auto}.pv-ph-z iframe{position:absolute;top:0;left:0;border:0;transform-origin:0 0;pointer-events:none;background:transparent}
.pv-ph-o{position:absolute;inset:0;pointer-events:none}
.pv-ph-o .lb{position:absolute;left:4px;background:#E1262B;color:#fff;font:800 10px/1 Cairo,sans-serif;padding:3px 6px;border-radius:99px}
.pv-ph-o .hl{position:absolute;left:0;right:0;border:2px solid #E1262B;background:rgba(225,38,43,.12);border-radius:3px;transition:top .15s,height .15s}
.pv-ph-o .dg{position:absolute;left:-2px;right:-2px;border-top:3px solid #FFB020;box-shadow:0 0 0 3px rgba(255,176,32,.25)}
.pv-ph-o .dg span{position:absolute;top:-22px;left:50%;transform:translateX(-50%);background:#FFB020;color:#16171A;font:800 11px/1 Cairo,sans-serif;padding:4px 8px;border-radius:99px;white-space:nowrap}
.pv-ph-t{color:#c9ccd3;font-weight:700;font-size:10.5px;text-align:center;padding:6px 2px 2px;line-height:1.4}
.pv-ph.min{visibility:hidden;pointer-events:none}
.pv-tab{position:fixed;left:0;top:50%;z-index:90;border:0;border-radius:0 12px 12px 0;background:#16171A;color:#fff;font:800 13px Cairo,sans-serif;padding:12px 8px;writing-mode:vertical-rl;cursor:pointer;box-shadow:0 8px 20px -8px #000}
.pv-on .pv-tab.pv-ui{display:none}.pv-on.pv-min .pv-tab.pv-ui{display:block}
.pv-ph.drag .pv-ph-s{touch-action:none;overflow:hidden}
@media (max-width:600px){.pv-on .pv-ctl{width:100%;margin:0}.pv-ctl button{flex:1;padding:7px 4px}.pv-bar{top:70px;font-size:12.5px}.pv-bar small{display:none}.pv-ph{width:124px;left:6px;padding:6px 4px 4px;border-radius:18px}.pv-ph-h{font-size:11px}.pv-ph-t{font-size:9.5px}}
.pv-hide .pv-ui,.pv-hide .pv-ov{display:none!important}
body.pv-hide .section-header[data-pvm]{margin-top:var(--pvm)!important}
@media print{.pv-ui,.pv-ov{display:none!important}.pv-brk{break-before:page;page-break-before:always}.section-header[data-pvm]{margin-top:var(--pvm)!important}}`;
const MOV = 5; // البنود 0..4 بتتحرك — «التوقيعات» والشريط الأحمر ثابتين في الآخر
const SEL = '.section-header,.section-body > *,.field-group,tr,.photo-slot,.decision-card,.sig-box,.form-footer,.site-photo-wrapper > *';
const PW = 794, CW = 718, PT = 30, PL = 38, PG_H = 1123, GAP = 26, PH = Math.floor(CW * 281 / 190), MM = CW / 190; // نفس مقاسات الـ PDF (A4)
const sleep = ms => new Promise(r => setTimeout(r, ms));
export function initPV({ PS, save }) {
  const card = document.querySelector('.form-card'), wrap = document.querySelector('.page-wrap'), endB = card && card.querySelector('.end-block'); if (!card || !endB) return;
  if (!document.getElementById('pvCss')) { const s = document.createElement('style'); s.id = 'pvCss'; s.textContent = CSS; document.head.appendChild(s); }
  const heads = [...card.children].filter(e => e.classList.contains('section-header')); heads.forEach((h, i) => h.dataset.sec = i); const sh5 = endB.querySelector('.section-header'); if (sh5) sh5.dataset.sec = 5;
  const body = h => h.nextElementSibling && h.nextElementSibling.classList.contains('section-body') ? h.nextElementSibling : null;
  let inp = card.querySelector('[data-xf=pvl]'); if (!inp) { inp = document.createElement('input'); inp.type = 'hidden'; inp.dataset.xf = 'pvl'; card.appendChild(inp); }
  const H = id => card.querySelector(`.section-header[data-sec="${id}"]`), DEF = [...Array(MOV).keys()];
  const read = () => { try { const L = JSON.parse(inp.value || '{}'); const o = Array.isArray(L.o) && L.o.length === MOV && DEF.every(i => L.o.includes(i)) ? L.o : DEF; const m = {}; if (L.m && typeof L.m === 'object') for (const k in L.m) { const v = Math.round(+L.m[k]); if (/^[0-5]$/.test(k) && v > 0 && v <= 600) m[k] = v; } return { o, b: Array.isArray(L.b) ? L.b.filter(i => i >= 0 && i <= 5) : [], m }; } catch (e) { return { o: DEF, b: [], m: {} }; } };
  const order = () => [...card.children].filter(e => e.classList.contains('section-header') && +e.dataset.sec < MOV).map(e => +e.dataset.sec);
  const setM = (h, v) => { if (v > 0) { h.style.setProperty('--pvm', v + 'px'); h.setAttribute('data-pvm', ''); } else { h.style.removeProperty('--pvm'); h.removeAttribute('data-pvm'); } };
  const apply = L => { L.o.forEach(id => { const h = H(id), b = h && body(h); if (!h) return; card.insertBefore(h, endB); if (b) card.insertBefore(b, endB); }); for (let i = 0; i <= 5; i++) { const h = H(i); if (h) { h.classList.toggle('pv-brk', L.b.includes(i)); setM(h, L.m[i] || 0); } } };
  const write = L => { const def = L.o.join() === DEF.join() && !L.b.length && !Object.keys(L.m).length; inp.value = def ? '' : JSON.stringify(L); try { save && save(); } catch (e) { } };
  window.pvApply = () => { apply(read()); if (on) later(50); };
  apply(read());
  // ── الواجهة ──
  const bar = document.createElement('div'); bar.className = 'pv-bar pv-ui no-pdf no-state'; bar.innerHTML = `<span>📄 عرض الصفحات <span class="pg" id="pvN">…</span> <small>▲ ▼ تحرّك البند · ضغطة مطوّلة في الشاشة الصغيرة واسحب لتحت</small></span><span style="display:flex;gap:6px"><button type="button" data-p="reset">↺ رجّع الترتيب</button><button type="button" class="x" data-p="off">✕ قفل العرض</button></span>`;
  card.prepend(bar);
  const ov = document.createElement('div'); ov.className = 'pv-ov pv-ui no-pdf'; wrap.appendChild(ov);
  [...heads, sh5].filter(Boolean).forEach(h => { const id = +h.dataset.sec, pg = document.createElement('span'); pg.className = 'pv-pg pv-ui no-pdf'; h.appendChild(pg);
    const c = document.createElement('span'); c.className = 'pv-ctl pv-ui no-pdf no-state'; c.innerHTML = (id < MOV ? `<button type="button" data-p="up" title="طلّعه فوق">▲</button><button type="button" data-p="dn" title="نزّله تحت">▼</button>` : '') + `<button type="button" data-p="brk" title="البند يبدأ في صفحة جديدة">↧ صفحة جديدة</button>`; h.appendChild(c); });
  const ph = document.createElement('div'); ph.className = 'pv-ph pv-ui no-pdf no-state'; ph.setAttribute('aria-hidden', 'true');
  ph.innerHTML = `<div class="pv-ph-h"><b id="pvPh">…</b><button type="button" data-q="min" title="صغّر">‹</button></div><div class="pv-ph-s"><div class="pv-ph-z"><iframe tabindex="-1" title="معاينة الصفحات"></iframe><div class="pv-ph-o"></div></div></div><div class="pv-ph-t">لمسة ⇐ تروح للبند<br>مطوّلة واسحب ⇐ تنزّله</div>`;
  const tab = document.createElement('button'); tab.type = 'button'; tab.className = 'pv-tab pv-ui no-pdf'; tab.textContent = '📄 الصفحات';
  document.body.append(ph, tab);
  const fr = ph.querySelector('iframe'), sc = ph.querySelector('.pv-ph-s'), zz = ph.querySelector('.pv-ph-z'), oo = ph.querySelector('.pv-ph-o');
  const tb = document.querySelector('#toolbar'), pr = tb && tb.querySelector('[onclick="prepareAndPrint()"]');
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tb-ic'; btn.id = 'pvBtn'; btn.setAttribute('aria-label', 'عرض الصفحات'); btn.dataset.tip = 'عرض الصفحات';
  btn.innerHTML = '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 12h14" stroke-dasharray="2 2"/></svg>'; if (tb) tb.insertBefore(btn, pr || null);
  let on = false, tmr = 0, ready = null, M = null, S = 1, busy = false, again = false, hlSec = -1;
  const place = () => { const t = tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0, mob = innerWidth <= 600; ph.style.top = (t + 10) + 'px'; ph.style.height = (mob ? Math.min(innerHeight * .56, 470) : innerHeight - t - 24) + 'px';
    S = (sc.clientWidth || (mob ? 116 : 208)) / PW; fr.style.transform = `scale(${S})`; if (M) { zz.style.height = Math.ceil(M.tot * S) + 'px'; overlay(); } };
  const setOn = v => { on = v; document.body.classList.toggle('pv-on', on); btn.classList.toggle('on', on); if (on) { place(); later(30); } else { ov.innerHTML = ''; } };
  btn.onclick = () => setOn(!on);
  ph.querySelector('[data-q=min]').onclick = () => { ph.classList.add('min'); document.body.classList.add('pv-min'); };
  tab.onclick = () => { ph.classList.remove('min'); document.body.classList.remove('pv-min'); place(); };
  card.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b || !b.closest('.pv-ui')) return; e.preventDefault(); const p = b.dataset.p, L = read(); L.o = order();
    if (p === 'off') return setOn(false);
    const h = b.closest('.section-header'), y0 = h ? h.getBoundingClientRect().top : 0;
    if (p === 'reset') { if (!confirm('ترجّع البنود لترتيبها الأصلي وتشيل «صفحة جديدة» والمسافات؟')) return; L.o = DEF.slice(); L.b = []; L.m = {}; }
    else { const id = +h.dataset.sec;
      if (p === 'brk') L.b = L.b.includes(id) ? L.b.filter(x => x !== id) : [...L.b, id];
      else { const i = L.o.indexOf(id), j = p === 'up' ? i - 1 : i + 1; if (j < 0 || j >= L.o.length) return; [L.o[i], L.o[j]] = [L.o[j], L.o[i]]; } }
    apply(L); write(L);
    if (h) { hlSec = +h.dataset.sec; const fix = () => { const dy = h.getBoundingClientRect().top - y0; if (Math.abs(dy) > 1) scrollTo({ top: scrollY + dy, behavior: 'instant' }); }; fix(); requestAnimationFrame(() => { fix(); requestAnimationFrame(fix); }); } // البند اللي دوست عليه يفضل تحت صباعك
    later(30); });
  const later = (ms = 600) => { if (!on) return; clearTimeout(tmr); tmr = setTimeout(build, ms); };
  document.addEventListener('input', () => later(), true); document.addEventListener('change', () => later(), true);
  addEventListener('resize', () => { if (on) place(); });
  new MutationObserver(m => { if (m.some(x => !(x.target.closest && x.target.closest('.pv-ui,.pv-ov')))) later(); }).observe(card, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class'] });
  // ── النسخة المنفصلة (iframe) بتنسيق الـ PDF ──
  const abs = (css, base) => css.replace(/url\((['"]?)(?!data:|https?:|blob:|#)([^'")]+)\1\)/g, (a, q, u) => { try { return `url("${new URL(u, base).href}")`; } catch (e) { return a; } });
  function sheets() { const links = [], out = [];
    const walk = (R, base) => { for (const r of R) { if (r.media && r.cssRules && !(r instanceof CSSImportRule)) { const t = r.media.mediaText; if (/print/.test(t) && !/screen/.test(t)) { walk(r.cssRules, base); continue; } if (/max-width|hover:\s*none|pointer:\s*coarse/.test(t)) continue; } out.push(abs(r.cssText, base)); } };
    for (const sh of document.styleSheets) { let R; try { R = sh.cssRules; } catch (e) { if (sh.href) links.push(sh.href); continue; } if (sh.media && /^print$/.test(sh.media.mediaText || '')) { walk([{ media: { mediaText: 'print' }, cssRules: R }], sh.href || location.href); continue; } walk(R, sh.href || location.href); }
    return { links, css: out.join('\n') }; }
  function frame() { if (ready) return ready; return ready = new Promise(res => { const { links, css } = sheets();
    const cls = (document.body.className || '').replace(/\bpv-(on|min)\b/g, '');
    fr.onload = () => res(fr.contentDocument);
    fr.srcdoc = `<!DOCTYPE html><html dir="rtl" lang="ar" class="${document.documentElement.className}"><head><meta charset="utf-8">${links.map(h => `<link rel="stylesheet" href="${h}">`).join('')}<style>${css.replace(/<\/style/gi, '<\\/style')}
html,body{margin:0!important;padding:0!important;background:transparent!important;overflow:hidden!important;min-height:0!important}
#src{position:absolute;top:0;left:0;width:${CW}px;visibility:hidden}
.page-wrap{width:${CW}px!important;max-width:${CW}px!important;margin:0!important;padding:0!important}
.pg{position:relative;width:${PW}px;height:${PG_H}px;background:#fff;margin:0 0 ${GAP}px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.pg .clip{position:absolute;top:${PT}px;left:${PL}px;width:${CW}px;overflow:hidden}.pg .clip>.page-wrap{position:relative}
*{animation:none!important;transition:none!important}</style></head><body class="${cls} pv-hide"><div id="src"></div><div id="pages"></div></body></html>`; }); }
  function freeze(src) { const c = src.cloneNode(true);
    const a = src.querySelectorAll('input,textarea,select,canvas'), b = c.querySelectorAll('input,textarea,select,canvas');
    a.forEach((e, i) => { const d = b[i]; if (!d) return;
      if (e.tagName === 'TEXTAREA') d.textContent = e.value;
      else if (e.tagName === 'SELECT') [...d.options].forEach((o, j) => o.toggleAttribute('selected', j === e.selectedIndex));
      else if (e.tagName === 'CANVAS') { const im = document.createElement('img'); try { if (e.width && e.height) im.src = e.toDataURL(); } catch (x) { } im.className = e.className; im.style.cssText = e.style.cssText; d.replaceWith(im); }
      else if (e.type === 'checkbox' || e.type === 'radio') d.toggleAttribute('checked', e.checked);
      else d.setAttribute('value', e.value); });
    c.querySelectorAll('.pv-ui,.pv-ov,.no-pdf,script,input[type=hidden],input[type=file]').forEach(x => x.remove());
    c.querySelectorAll('[placeholder]').forEach(x => x.removeAttribute('placeholder')); c.querySelectorAll('img:not([src]),img[src=""]').forEach(x => x.remove());
    return c; }
  const loaded = (root, ms) => Promise.race([Promise.all([...root.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), sleep(ms)]);
  const cutsOf = cl => PS.pageCuts(cl, PH);
  async function build() { if (!on) return; if (busy) { again = true; return; } busy = true;
    try { const D = await frame(); const src = D.getElementById('src'), pages = D.getElementById('pages');
      const cl = freeze(wrap); src.replaceChildren(D.adoptNode(cl)); await loaded(cl, 1500); try { D.fonts && await Promise.race([D.fonts.ready, sleep(800)]); } catch (e) { }
      try { PS.freezeForms && PS.freezeForms(cl); } catch (e) { } await sleep(30);
      const cuts = cutsOf(cl), n = cuts.length - 1, t0 = cl.getBoundingClientRect().top, Y = e => e.getBoundingClientRect().top - t0;
      const fragK = D.createDocumentFragment();
      for (let k = 0; k < n; k++) { const pg = D.createElement('div'); pg.className = 'pg'; const clip = D.createElement('div'); clip.className = 'clip'; clip.style.height = (cuts[k + 1] - cuts[k]) + 'px'; const cc = cl.cloneNode(true); cc.style.top = -cuts[k] + 'px'; clip.appendChild(cc); pg.appendChild(clip); fragK.appendChild(pg); }
      pages.replaceChildren(fragK);
      const tot = n * (PG_H + GAP) - GAP; fr.style.width = PW + 'px'; fr.style.height = tot + 'px';
      const hs = [...cl.querySelectorAll('.section-header[data-sec]')].map(h => ({ id: +h.dataset.sec, y: Y(h), h }));
      const pageOf = y => { let i = 0; while (i < n - 1 && cuts[i + 1] <= y + 2) i++; return i; };
      // خطوط القطع في الصفحة نفسها: نفس العنصر في النسخة ⇒ نفس العنصر في الصفحة
      const Cm = [...cl.querySelectorAll(SEL)], Cl = [...wrap.querySelectorAll(SEL)].filter(e => !e.closest('.pv-ui'));
      M = { cl, cuts, n, tot, hs, pageOf, Y };
      place(); stamp(Cm, Cl); overlay(); focusSec(); }
    catch (e) { console.warn('pv', e); }
    finally { busy = false; if (again) { again = false; later(200); } } }
  function stamp(Cm, Cl) { const { cuts, n, hs } = M;
    const nt = n + (n === 1 ? ' صفحة' : n <= 10 ? ' صفحات' : ' صفحة'); document.getElementById('pvN').textContent = nt; document.getElementById('pvPh').textContent = '📄 ' + nt;
    hs.forEach(({ id, y }) => { const h = H(id); if (!h) return; const b = h.querySelector('.pv-pg'); if (b) b.textContent = 'صفحة ' + (M.pageOf(y) + 1); const k = h.querySelector('[data-p=brk]'); if (k) k.classList.toggle('on', h.classList.contains('pv-brk')); });
    const o = order(); card.querySelectorAll('.pv-ctl').forEach(c => { const id = +c.closest('.section-header').dataset.sec, i = o.indexOf(id); const u = c.querySelector('[data-p=up]'), d = c.querySelector('[data-p=dn]'); if (u) u.disabled = i <= 0; if (d) d.disabled = i < 0 || i >= o.length - 1; });
    const t0 = wrap.getBoundingClientRect().top, same = Cm.length === Cl.length, Lines = [];
    if (same) for (let i = 1; i < n; i++) { const c = cuts[i]; let j = -1, bt = 1e9; Cm.forEach((e, x) => { if (!e.offsetParent && e.tagName !== 'TR') return; const y = M.Y(e); if (y >= c - 3 && y < bt) { bt = y; j = x; } });
      let el = j >= 0 ? Cl[j] : null; while (el && !el.offsetParent && el.tagName !== 'TR' && j < Cl.length - 1) el = Cl[++j];
      if (el) Lines.push(`<div class="pv-cut" style="top:${Math.round(el.getBoundingClientRect().top - t0 - 7)}px"><span>✂ نهاية صفحة ${i} — بداية صفحة ${i + 1}</span></div>`); }
    ov.innerHTML = Lines.join(''); }
  // ── الرسم فوق الشاشة الصغيرة ──
  const m2p = y => { const k = M.pageOf(y); return (k * (PG_H + GAP) + PT + (y - M.cuts[k])) * S; };
  function overlay() { if (!M) return; let h = ''; for (let k = 0; k < M.n; k++) h += `<span class="lb" style="top:${Math.round((k * (PG_H + GAP) + 8) * S)}px">${k + 1}</span>`;
    if (hlSec >= 0) { const i = M.hs.findIndex(x => x.id === hlSec); if (i >= 0) { const y = M.hs[i].y, y2 = i + 1 < M.hs.length ? M.hs[i + 1].y : M.cl.scrollHeight, k = M.pageOf(y), e2 = Math.min(y2, M.cuts[k + 1]); h += `<div class="hl" style="top:${Math.round(m2p(y)) - 2}px;height:${Math.max(8, Math.round((e2 - y) * S)) + 4}px"></div>`; } }
    oo.innerHTML = h + (drag ? `<div class="dg" style="top:${Math.round(m2p(drag.y) + drag.v * S - drag.b * S)}px"><span>↓ ${Math.round(drag.v / MM)} مم</span></div>` : ''); }
  function focusSec(smooth) { if (!M || hlSec < 0) return; const s = M.hs.find(x => x.id === hlSec); if (!s) return; const y = m2p(s.y); if (y < sc.scrollTop + 10 || y > sc.scrollTop + sc.clientHeight - 30) sc.scrollTo({ top: Math.max(0, y - sc.clientHeight * .3), behavior: smooth ? 'smooth' : 'auto' }); }
  // البند اللي انت واقف عنده في الصفحة ⇒ متعلّم في الشاشة الصغيرة
  let st = 0; addEventListener('scroll', () => { if (!on || drag) return; clearTimeout(st); st = setTimeout(() => { const mid = innerHeight * .4; let id = -1; card.querySelectorAll('.section-header[data-sec]').forEach(h => { if (h.getBoundingClientRect().top < mid) id = +h.dataset.sec; }); if (id < 0) id = +(card.querySelector('.section-header[data-sec]') || { dataset: { sec: 0 } }).dataset.sec; if (id !== hlSec) { hlSec = id; overlay(); focusSec(true); } }, 120); }, { passive: true });
  document.addEventListener('focusin', e => { if (!on) return; const s = e.target.closest && e.target.closest('.page-wrap') && secOfLive(e.target); if (s != null && s !== hlSec) { hlSec = s; overlay(); focusSec(true); } });
  const secOfLive = el => { let id = null; card.querySelectorAll('.section-header[data-sec]').forEach(h => { if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) id = +h.dataset.sec; }); return id; };
  // نقطة في الشاشة الصغيرة ⇒ أنهي بند
  const secAt = cy => { if (!M) return null; const r = zz.getBoundingClientRect(), py = (cy - r.top) / S; let k = Math.min(M.n - 1, Math.max(0, Math.floor(py / (PG_H + GAP)))); const my = M.cuts[k] + Math.max(0, py - k * (PG_H + GAP) - PT); let s = M.hs[0]; M.hs.forEach(x => { if (x.y <= my + 1) s = x; }); return s; };
  // ── ضغطة مطوّلة واسحب ──
  let drag = null, lp = null;
  const start = (x, y) => { const s0 = { x, y, t: Date.now() }; lp = s0; s0.tm = setTimeout(() => { if (lp !== s0 || !M) return; const s = secAt(y); if (!s) return; const L = read(); const b = L.m[s.id] || 0; drag = { id: s.id, y: s.y, y0: y, b, v: b }; hlSec = s.id; ph.classList.add('drag'); try { navigator.vibrate && navigator.vibrate(15); } catch (e) { } overlay(); }, 380); };
  const move = (x, y, ev) => { if (drag) { ev && ev.cancelable && ev.preventDefault(); drag.v = Math.max(0, Math.min(400, Math.round(drag.b + (y - drag.y0) / S))); overlay(); return; } if (lp && (Math.abs(y - lp.y) > 8 || Math.abs(x - lp.x) > 8)) { clearTimeout(lp.tm); lp = null; } };
  const end = async (x, y) => { const p = lp; if (p) clearTimeout(p.tm); lp = null;
    if (drag) { const d = drag; drag = null; ph.classList.remove('drag'); await commit(d.id, d.v); return; }
    if (p && Date.now() - p.t < 380) { const s = secAt(y); if (s) { const h = H(s.id); if (h) { hlSec = s.id; overlay(); scrollTo({ top: h.getBoundingClientRect().top + scrollY - (tb ? tb.offsetHeight : 0) - 16, behavior: 'smooth' }); } } } };
  sc.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY); else { lp = null; } }, { passive: true });
  sc.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY, e); }, { passive: false });
  sc.addEventListener('touchend', e => { const t = e.changedTouches[0]; end(t.clientX, t.clientY); }); sc.addEventListener('touchcancel', () => { lp = null; if (drag) { drag = null; ph.classList.remove('drag'); overlay(); } });
  sc.addEventListener('contextmenu', e => e.preventDefault());
  sc.addEventListener('mousedown', e => { if (e.button) return; start(e.clientX, e.clientY); const mm = ev => move(ev.clientX, ev.clientY, ev), mu = ev => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); end(ev.clientX, ev.clientY); }; addEventListener('mousemove', mm); addEventListener('mouseup', mu); });
  // تثبيت المسافة: البند يفضل في نفس صفحته وعدد الصفحات مايزيدش
  async function commit(id, v) { if (!M) return; const h = M.cl.querySelector(`.section-header[data-sec="${id}"]`); if (!h) return;
    const L = read(), b = L.m[id] || 0, n0 = M.n, p0 = M.pageOf(M.hs.find(x => x.id === id).y);
    const ok = x => { setM(h, x); const c = cutsOf(M.cl); const y = h.getBoundingClientRect().top - M.cl.getBoundingClientRect().top; let i = 0; while (i < c.length - 2 && c[i + 1] <= y + 2) i++; return c.length - 1 === n0 && i === p0; };
    let x = v; if (x > b) { while (x > b && !ok(x)) x -= 6; if (x < b) x = b; }
    x = Math.max(0, Math.round(x)); if (x) L.m[id] = x; else delete L.m[id]; apply(L); write(L); hlSec = id; later(10); }
  return { build, setOn };
}
