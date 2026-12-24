// v20.60: «📄 عرض الصفحات» في تقرير الاستلام — خطوط نهاية كل صفحة زي الـ PDF بالظبط، رقم الصفحة على كل بند،
// وتحريك البند ▲▼ و«↧ صفحة جديدة». الترتيب بيتحفظ مع التقرير (خانة مخفية data-xf="pvl")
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
@media (max-width:600px){.pv-on .pv-ctl{width:100%;margin:0}.pv-ctl button{flex:1;padding:7px 4px}.pv-bar{top:96px;font-size:12.5px}}
.pv-hide .pv-ui,.pv-hide .pv-ov{display:none!important}
@media print{.pv-ui,.pv-ov{display:none!important}.pv-brk{break-before:page;page-break-before:always}}`;
const MOV = 5; // البنود 0..4 بتتحرك — «التوقيعات» والشريط الأحمر ثابتين في الآخر
export function initPV({ PS, save }) {
  const card = document.querySelector('.form-card'), wrap = document.querySelector('.page-wrap'), endB = card && card.querySelector('.end-block'); if (!card || !endB) return;
  if (!document.getElementById('pvCss')) { const s = document.createElement('style'); s.id = 'pvCss'; s.textContent = CSS; document.head.appendChild(s); }
  const heads = [...card.children].filter(e => e.classList.contains('section-header')); heads.forEach((h, i) => h.dataset.sec = i); const sh5 = endB.querySelector('.section-header'); if (sh5) sh5.dataset.sec = 5;
  const body = h => h.nextElementSibling && h.nextElementSibling.classList.contains('section-body') ? h.nextElementSibling : null;
  let inp = card.querySelector('[data-xf=pvl]'); if (!inp) { inp = document.createElement('input'); inp.type = 'hidden'; inp.dataset.xf = 'pvl'; card.appendChild(inp); }
  const H = id => card.querySelector(`.section-header[data-sec="${id}"]`), DEF = [...Array(MOV).keys()];
  const read = () => { try { const L = JSON.parse(inp.value || '{}'); const o = Array.isArray(L.o) && L.o.length === MOV && DEF.every(i => L.o.includes(i)) ? L.o : DEF; return { o, b: Array.isArray(L.b) ? L.b.filter(i => i >= 0 && i <= 5) : [] }; } catch (e) { return { o: DEF, b: [] }; } };
  const order = () => [...card.children].filter(e => e.classList.contains('section-header') && +e.dataset.sec < MOV).map(e => +e.dataset.sec);
  const apply = L => { L.o.forEach(id => { const h = H(id), b = h && body(h); if (!h) return; card.insertBefore(h, endB); if (b) card.insertBefore(b, endB); }); for (let i = 0; i <= 5; i++) { const h = H(i); if (h) h.classList.toggle('pv-brk', L.b.includes(i)); } };
  const write = L => { const def = L.o.join() === DEF.join() && !L.b.length; inp.value = def ? '' : JSON.stringify(L); try { save && save(); } catch (e) { } };
  window.pvApply = () => { apply(read()); if (on) draw(); };
  apply(read());
  // واجهة
  const bar = document.createElement('div'); bar.className = 'pv-bar pv-ui no-pdf no-state'; bar.innerHTML = `<span>📄 عرض الصفحات <span class="pg" id="pvN">…</span> <small>حرّك البنود بـ ▲ ▼ أو خلّي بند يبدأ صفحة جديدة</small></span><span style="display:flex;gap:6px"><button type="button" data-p="reset">↺ رجّع الترتيب</button><button type="button" class="x" data-p="off">✕ قفل العرض</button></span>`;
  card.prepend(bar);
  const ov = document.createElement('div'); ov.className = 'pv-ov pv-ui no-pdf'; wrap.appendChild(ov);
  [...heads, sh5].filter(Boolean).forEach(h => { const id = +h.dataset.sec, pg = document.createElement('span'); pg.className = 'pv-pg pv-ui no-pdf'; h.appendChild(pg);
    const c = document.createElement('span'); c.className = 'pv-ctl pv-ui no-pdf no-state'; c.innerHTML = (id < MOV ? `<button type="button" data-p="up" title="طلّعه فوق">▲</button><button type="button" data-p="dn" title="نزّله تحت">▼</button>` : '') + `<button type="button" data-p="brk" title="البند يبدأ في صفحة جديدة">↧ صفحة جديدة</button>`; h.appendChild(c); });
  const tb = document.querySelector('#toolbar'), pr = tb && tb.querySelector('[onclick="prepareAndPrint()"]');
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tb-ic'; btn.id = 'pvBtn'; btn.setAttribute('aria-label', 'عرض الصفحات'); btn.dataset.tip = 'عرض الصفحات';
  btn.innerHTML = '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 12h14" stroke-dasharray="2 2"/></svg>'; if (tb) tb.insertBefore(btn, pr || null);
  let on = false, tmr = 0;
  const setOn = v => { on = v; document.body.classList.toggle('pv-on', on); btn.classList.toggle('on', on); if (on) draw(); else ov.innerHTML = ''; };
  btn.onclick = () => setOn(!on);
  card.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b || !b.closest('.pv-ui')) return; e.preventDefault(); const p = b.dataset.p, L = read(); L.o = order();
    if (p === 'off') return setOn(false);
    if (p === 'reset') { if (!confirm('ترجّع البنود لترتيبها الأصلي وتشيل «صفحة جديدة»؟')) return; L.o = DEF.slice(); L.b = []; }
    else { const h = b.closest('.section-header'), id = +h.dataset.sec;
      if (p === 'brk') L.b = L.b.includes(id) ? L.b.filter(x => x !== id) : [...L.b, id];
      else { const i = L.o.indexOf(id), j = p === 'up' ? i - 1 : i + 1; if (j < 0 || j >= L.o.length) return; [L.o[i], L.o[j]] = [L.o[j], L.o[i]]; } }
    apply(L); write(L); draw(); if (p === 'up' || p === 'dn') { const h = b.closest('.section-header'); h.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
  const later = () => { if (!on) return; clearTimeout(tmr); tmr = setTimeout(draw, 500); };
  document.addEventListener('input', later, true); addEventListener('resize', later); new MutationObserver(m => { if (m.some(x => !x.target.closest || !x.target.closest('.pv-ui'))) later(); }).observe(card, { childList: true, subtree: true });
  // الحساب: الصفحة بتتحوّل لحظياً لشكل الـ PDF (عرض A4 + تنسيق الطباعة)، نعرف عند أنهي عنصر الصفحة بتتقطع، وبعدين ترجع
  function measure() {
    const css = []; for (const sh of document.styleSheets) { let R; try { R = sh.cssRules; } catch (e) { continue; } for (const r of R || []) if (r.media && /print/.test(r.media.mediaText) && !/screen/.test(r.media.mediaText)) for (const x of r.cssRules) css.push(x.cssText); }
    const st = document.createElement('style'); st.textContent = css.join('\n') + '\n#toolbar{display:none!important}.page-wrap{width:190mm!important;max-width:190mm!important;margin:0!important;padding:0!important}';
    const MQ = []; for (const sh of document.styleSheets) { let R; try { R = sh.cssRules; } catch (e) { continue; } for (const r of R || []) if (r.media && /screen/.test(r.media.mediaText) && /max-width|hover:\s*none|pointer:\s*coarse/.test(r.media.mediaText) || (r.media && /hover:\s*none/.test(r.media.mediaText))) { MQ.push([r, r.media.mediaText]); try { r.media.mediaText = 'not all'; } catch (e) { } } }
    document.body.classList.add('pv-hide'); document.head.appendChild(st); const sy = scrollY;
    try { const W = wrap.offsetWidth, PH = Math.floor(W * 281 / 190), cuts = PS.pageCuts(wrap, PH), t0 = wrap.getBoundingClientRect().top, Y = e => e.getBoundingClientRect().top - t0;
      const C = [...wrap.querySelectorAll('.section-header,.section-body > *,.field-group,tr,.photo-slot,.decision-card,.sig-box,.form-footer,.site-photo-wrapper > *')].filter(e => e.offsetParent && !e.closest('.pv-ui'));
      const at = cuts.slice(1, -1).map(c => { let best = null, bt = 1e9; C.forEach(e => { const y = Y(e); if (y >= c - 3 && y < bt) { bt = y; best = e; } }); return best; });
      const pg = y => { let i = 0; while (i < cuts.length - 1 && cuts[i + 1] <= y + 2) i++; return i + 1; };
      const hp = [...wrap.querySelectorAll('.section-header[data-sec]')].map(h => [h, pg(Y(h))]);
      return { n: cuts.length - 1, at, hp }; }
    finally { st.remove(); MQ.forEach(([r, t]) => { try { r.media.mediaText = t; } catch (e) { } }); document.body.classList.remove('pv-hide'); scrollTo(0, sy); }
  }
  function draw() { if (!on) return; let M; try { M = measure(); } catch (e) { console.warn('pv', e); return; }
    bar.querySelector('#pvN').textContent = M.n + (M.n === 1 ? ' صفحة' : M.n <= 10 ? ' صفحات' : ' صفحة');
    M.hp.forEach(([h, p]) => { const b = h.querySelector('.pv-pg'); if (b) b.textContent = 'صفحة ' + p; const k = h.querySelector('[data-p=brk]'); if (k) k.classList.toggle('on', h.classList.contains('pv-brk')); });
    const o = order(); card.querySelectorAll('.pv-ctl').forEach(c => { const h = c.closest('.section-header'), id = +h.dataset.sec, i = o.indexOf(id); const u = c.querySelector('[data-p=up]'), d = c.querySelector('[data-p=dn]'); if (u) u.disabled = i <= 0; if (d) d.disabled = i < 0 || i >= o.length - 1; });
    const t0 = wrap.getBoundingClientRect().top; ov.innerHTML = M.at.map((e, i) => e ? `<div class="pv-cut" style="top:${Math.round(e.getBoundingClientRect().top - t0 - 7)}px"><span>✂ نهاية صفحة ${i + 1} — بداية صفحة ${i + 2}</span></div>` : '').join(''); }
  return { draw, setOn };
}
