// v19.13: تثبيت موقع صورة الموقع العام — إجباري مع الصورة
// «📍 أنا في الموقع دلوقتي» (GPS) أو «🗺 اختار الموقع بنفسي» (خريطة + لصق لينك/إحداثيات) — والإلغاء بيرجّع null
import { leaflet } from './sup-map.js?v=20.66';

const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g, '.').replace(/،/g, ',');
const okLL = (a, b) => isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0);
const RIYADH = [24.7136, 46.6753];

// لينك جوجل ماب / آبل ماب / إحداثيات ⇒ {lat, lng} · لينك قصير ⇒ {short:true}
export function parseLoc(raw) {
  let s = toEn(raw).trim(); if (!s) return null; try { s = decodeURIComponent(s); } catch (e) { }
  const pick = (a, b) => { a = +a; b = +b; return okLL(a, b) ? { lat: a, lng: b } : null; };
  let m = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(s); if (m && pick(m[1], m[2])) return pick(m[1], m[2]);
  m = /[?&](?:q|query|ll|sll|daddr|destination|center|coordinate|loc)=(?:loc:)?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/i.exec(s); if (m && pick(m[1], m[2])) return pick(m[1], m[2]);
  m = /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/.exec(s); if (m && pick(m[1], m[2])) return pick(m[1], m[2]);
  m = /^\s*\(?\s*(-?\d{1,3}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)\s*\)?\s*$/.exec(s); if (m && pick(m[1], m[2])) return pick(m[1], m[2]);
  m = /(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/.exec(s); if (m && pick(m[1], m[2])) return pick(m[1], m[2]);
  if (/goo\.gl|maps\.app|g\.co\/|maps\.apple\.com\/\?.*auid|bit\.ly/i.test(s)) return { short: true };
  return null;
}

const CSS = `.lp-ov{position:fixed;inset:0;z-index:99999;background:rgba(15,16,20,.6);display:grid;place-items:center;padding:14px;font-family:inherit;direction:rtl}
.lp-box{background:#fff;color:#16171A;border-radius:20px;width:min(440px,100%);padding:20px;box-shadow:0 30px 70px -30px rgba(0,0,0,.6);display:grid;gap:12px}
.lp-box h3{margin:0;font-size:19px}.lp-box p{margin:0;color:#5B5D66;font-size:14px;line-height:1.6}
.lp-b{display:flex;align-items:center;gap:12px;width:100%;text-align:start;font:inherit;font-weight:800;font-size:15.5px;padding:14px 16px;border-radius:14px;border:1.5px solid #E7E2DA;background:#fff;cursor:pointer;color:inherit}
.lp-b small{display:block;font-weight:600;font-size:12.5px;color:#5B5D66}.lp-b.gps{border-color:#22c55e;background:#f0fdf4}.lp-b.map{border-color:#3b82f6;background:#eff6ff}
.lp-b:disabled{opacity:.6}.lp-x{font:inherit;font-weight:800;padding:12px;border-radius:12px;border:0;background:#fee2e2;color:#991b1b;cursor:pointer}
.lp-st{font-weight:800;font-size:13.5px;padding:10px 12px;border-radius:12px}.lp-st.wait{background:#fef9c3;color:#854d0e}.lp-st.err{background:#fee2e2;color:#991b1b}
.lp-full{position:fixed;inset:0;z-index:100000;background:#fff;display:flex;flex-direction:column;direction:rtl;font-family:inherit}
.lp-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #E7E2DA;flex-wrap:wrap}.lp-top h4{margin:0;font-size:16px;flex:1;min-width:140px}
.lp-top button,.lp-ft button{font:inherit;font-weight:800;padding:10px 14px;border-radius:12px;border:1px solid #E7E2DA;background:#fff;cursor:pointer}
.lp-paste{display:flex;gap:8px;padding:10px 12px;background:#f6f3ee}.lp-paste input{flex:1;min-width:0;font:inherit;padding:11px 12px;border:1.5px solid #E7E2DA;border-radius:12px;direction:ltr;text-align:left}
.lp-paste button{font:inherit;font-weight:800;padding:10px 14px;border-radius:12px;border:0;background:#16171A;color:#fff;cursor:pointer;white-space:nowrap}
.lp-msg{padding:0 12px 8px;background:#f6f3ee;font-size:13px;font-weight:700;color:#991b1b}.lp-msg:empty{display:none}.lp-msg.ok{color:#14532d}
.lp-map{position:relative;flex:1;min-height:200px}.lp-map>div{position:absolute;inset:0}
.lp-pin{position:absolute;left:50%;top:50%;z-index:500;width:36px;height:36px;margin:-36px 0 0 -18px;pointer-events:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}
.lp-ft{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid #E7E2DA;flex-wrap:wrap}.lp-ft b{flex:1;direction:ltr;text-align:left;font-size:13px;color:#5B5D66;min-width:150px}
.lp-ft .go{background:#16a34a;color:#fff;border-color:#16a34a}`;
const css = () => { if (document.getElementById('lpCss')) return; const st = document.createElement('style'); st.id = 'lpCss'; st.textContent = CSS; document.head.appendChild(st); };
const gps = () => new Promise(res => { if (!navigator.geolocation) return res(null); navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) }), () => res(null), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); });

// الخريطة: العلامة في النص — حرّك الخريطة لحد ما تقع على المشروع · أو الصق لينك
export function mapPick(start, opt = {}) {
  css();
  return new Promise(async resolve => {
    const w = document.createElement('div'); w.className = 'lp-full';
    w.innerHTML = `<div class="lp-top"><h4>🗺 اختار موقع المشروع</h4><button type="button" data-a="back">→ رجوع</button></div>
      <div class="lp-paste"><input id="lpQ" placeholder="🔗 الصق لينك الموقع (جوجل ماب) أو الإحداثيات 24.88, 46.61" autocomplete="off" inputmode="url"><button type="button" data-a="go">روح</button></div><div class="lp-msg" id="lpM"></div>
      <div class="lp-map"><div id="lpMap"></div><svg class="lp-pin" viewBox="0 0 24 24"><path fill="#E1262B" stroke="#fff" stroke-width="1.5" d="M12 22s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="10" r="2.6" fill="#fff"/></svg></div>
      <div class="lp-ft"><b id="lpC"></b><button type="button" data-a="me">📍 موقعي</button><button type="button" class="go" data-a="ok">✅ تثبيت الموقع ده</button></div>`;
    document.body.appendChild(w); const $ = q => w.querySelector(q), msg = (t, ok) => { const m = $('#lpM'); m.textContent = t || ''; m.className = 'lp-msg' + (ok ? ' ok' : ''); };
    let L, map, src = 'map'; const done = v => { w.remove(); resolve(v); };
    try { L = await leaflet(); } catch (e) { msg('⚠️ ' + e.message + ' — تقدر تلصق اللينك أو الإحداثيات وتدوس «روح»'); }
    const c0 = start && okLL(start.lat, start.lng) ? [start.lat, start.lng] : RIYADH;
    let cur = { lat: c0[0], lng: c0[1] }; const showC = () => { $('#lpC').textContent = `${cur.lat.toFixed(6)}, ${cur.lng.toFixed(6)}`; }; showC();
    if (L) {
      map = L.map($('#lpMap'), { zoomControl: true, attributionControl: false }).setView(c0, start ? 18 : 12);
      const sat = L.layerGroup([L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }), L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 })]).addTo(map);
      const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });
      L.control.layers({ '🛰 قمر صناعي': sat, '🗺 شوارع': osm }, null, { position: 'topleft' }).addTo(map);
      map.on('move', () => { const c = map.getCenter(); cur = { lat: c.lat, lng: c.lng }; showC(); }); map.on('dragstart', () => { src = 'map'; });
      setTimeout(() => map.invalidateSize(), 60);
    }
    const goTo = (ll, s) => { cur = { lat: ll.lat, lng: ll.lng }; src = s; showC(); if (map) map.setView([ll.lat, ll.lng], 18); };
    const paste = () => { const v = $('#lpQ').value; const r = parseLoc(v); if (!v.trim()) return $('#lpQ').focus();
      if (!r) return msg('⚠️ مش لاقي إحداثيات في اللينك ده — افتحه في جوجل ماب وانسخ اللينك الطويل أو الإحداثيات (زي 24.88, 46.61)');
      if (r.short) return msg('⚠️ ده لينك مختصر والمتصفح مش بيقدر يفتحه — افتحه، ومن جوجل ماب انسخ اللينك الطويل أو اضغط مطوّل على المكان وانسخ الإحداثيات');
      goTo(r, 'link'); msg('✓ اتحدد الموقع من اللينك — اتأكد من العلامة ودوس «تثبيت»', true); };
    if (opt.paste) setTimeout(() => $('#lpQ').focus(), 80);
    $('#lpQ').addEventListener('paste', () => setTimeout(paste, 30)); $('#lpQ').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); paste(); } };
    w.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'back') return done(null);
      if (a === 'go') return paste();
      if (a === 'me') { b.disabled = true; b.textContent = '⏳ …'; const p = await gps(); b.disabled = false; b.textContent = '📍 موقعي'; if (!p) return msg('⚠️ مش قادر أجيب موقعك — شغّل الـ GPS واسمح للأبلكيشن'); return goTo(p, 'map'); }
      if (a === 'ok') return done({ lat: +cur.lat.toFixed(7), lng: +cur.lng.toFixed(7), acc: 0, src, at: Date.now() }); });
  });
}

// النافذة الإجبارية: GPS · خريطة · لأ (null)
export function askLoc({ current = null, title = '📍 ثبّت موقع الصورة', cancelLabel = '✕ لأ — شيل الصورة' } = {}) {
  css();
  return new Promise(resolve => {
    const ov = document.createElement('div'); ov.className = 'lp-ov';
    ov.innerHTML = `<div class="lp-box" role="dialog" aria-modal="true"><h3>${title}</h3><p>لازم موقع المشروع يتسجل مع صورة الموقع العام — بيظهر في التقرير وعلى «خريطة المواقع».</p>
      <button type="button" class="lp-b gps" data-a="gps">📍<span>أنا في الموقع دلوقتي<small>بياخد موقعك من الـ GPS</small></span></button>
      <button type="button" class="lp-b map" data-a="map">🗺<span>اختار الموقع بنفسي<small>لو مصوّر من مكان تاني — خريطة أو لصق لينك</small></span></button>
      <div class="lp-st" id="lpS" hidden></div><button type="button" class="lp-x" data-a="no">${cancelLabel}</button></div>`;
    document.body.appendChild(ov); const S = ov.querySelector('#lpS'), st = (t, c) => { S.hidden = !t; S.textContent = t || ''; S.className = 'lp-st ' + (c || ''); };
    const done = v => { ov.remove(); resolve(v); };
    ov.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'no') return done(null);
      if (a === 'gps') { ov.querySelectorAll('.lp-b').forEach(x => x.disabled = true); st('⏳ جارٍ تحديد موقعك…', 'wait'); const p = await gps(); ov.querySelectorAll('.lp-b').forEach(x => x.disabled = false);
        if (!p) return st('⚠️ مش قادر أجيب الموقع — شغّل الـ GPS واسمح للأبلكيشن، وجرّب تاني أو اختار من الخريطة', 'err'); return done({ ...p, src: 'gps', at: Date.now() }); }
      if (a === 'map') { ov.style.display = 'none'; const r = await mapPick(current); ov.style.display = ''; if (r) done(r); } });
  });
}
/* v20.5: خانة «📍 موقع المشروع» (الحجز / إضافة عميل / ملف العميل) — منفصلة عن خريطة مواقع الإشراف */
export const leafletLib = () => leaflet();
export const okGeo = g => !!g && okLL(+g.lat, +g.lng);
export const geoUrl = g => `https://www.google.com/maps/search/?api=1&query=${(+g.lat).toFixed(6)},${(+g.lng).toFixed(6)}`;
export const dirUrl = g => `https://www.google.com/maps/dir/?api=1&destination=${(+g.lat).toFixed(6)},${(+g.lng).toFixed(6)}&travelmode=driving`;
export const geoDist = (a, b) => { const R = 6371e3, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng); const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
export const geoClean = g => okGeo(g) ? { lat: +(+g.lat).toFixed(7), lng: +(+g.lng).toFixed(7), src: ['gps', 'map', 'link'].includes(g.src) ? g.src : 'map' } : null;
const LFCSS = `.lf{border:2px dashed #E1262B;border-radius:16px;padding:12px;background:#fff6f6;display:grid;gap:9px;text-align:right}.lf.has{border-style:solid;border-color:#bfe5cc;background:#f4fbf6}
.lf>b{font-size:13.5px}.lf-r{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.lf-r button{font:inherit;font-weight:800;font-size:12px;border:1px solid #e7e2da;background:#fff;border-radius:12px;padding:9px 4px;cursor:pointer;color:#16171A;line-height:1.5}
.lf-r button i{display:block;font-style:normal;font-size:20px}.lf-ok{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px}.lf-ok b{color:#1f7a3a}.lf-ok span{direction:ltr;color:#555}
.lf-ok a,.lf-ok button{font:inherit;font-weight:800;font-size:12px;color:#1d4ed8;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}.lf-st{font-size:12.5px;font-weight:700;color:#991b1b}.lf-st:empty{display:none}.lf-st.ok{color:#14532d}`;
export function locField(host, { value = null, onChange, note = 'حدد مكان المشروع عشان المهندس يوصلك على طول', readOnly = false } = {}) {
  if (!document.getElementById('lfCss')) { const st = document.createElement('style'); st.id = 'lfCss'; st.textContent = LFCSS; document.head.appendChild(st); }
  let v = geoClean(value);
  const paint = (msg, ok) => { host.innerHTML = `<div class="lf${v ? ' has' : ''}">${v ? '' : `<b>${note}</b>`}${readOnly ? '' : `<div class="lf-r"><button type="button" data-l="map"><i>🗺</i>اختار من الخريطة</button><button type="button" data-l="link"><i>🔗</i>الصق لينك</button><button type="button" data-l="gps"><i>📍</i>أنا في الموقع</button></div>`}
    ${v ? `<div class="lf-ok"><b>✓ اتحدد الموقع</b><span>${v.lat.toFixed(5)}, ${v.lng.toFixed(5)}</span><a href="${geoUrl(v)}" target="_blank" rel="noopener">🧭 فتح في جوجل ماب</a>${readOnly ? '' : '<button type="button" data-l="x">✕ شيل</button>'}</div>` : (readOnly ? '<span class="lf-st">مفيش موقع متسجّل</span>' : '')}<div class="lf-st${ok ? ' ok' : ''}">${msg || ''}</div></div>`; };
  const set = (g, msg) => { v = geoClean(g); paint(msg, true); onChange && onChange(v); };
  host.onclick = async e => { const b = e.target.closest('[data-l]'); if (!b) return; const a = b.dataset.l;
    if (a === 'x') return set(null);
    if (a === 'gps') { b.disabled = true; paint('⏳ جارٍ تحديد موقعك…'); const p = await gps(); if (!p) return paint('⚠️ مش قادر أجيب موقعك — شغّل الـ GPS واسمح للمتصفح، أو اختار من الخريطة'); return set({ ...p, src: 'gps' }, '✓ اتاخد موقعك الحالي'); }
    const r = await mapPick(v, { paste: a === 'link' }); if (r) set(r); };
  paint(); return { get: () => v, set: g => set(g) };
}
export const LOC_SRC = { gps: '📍 GPS', map: '🗺 اتحدد على الخريطة', link: '🔗 من لينك' };
