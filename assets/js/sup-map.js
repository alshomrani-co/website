// v19: 🗺️ خريطة مواقع الإشراف — نفس فكرة خريطة البصمة، بكل الطبقات (خريطة · قمر صناعي · هجين · تضاريس)
// كل موقع = آخر تقرير اتعمل للعميل (اللوكيشن بيتاخد مرة واحدة مع صورة الموقع — من غير لايف)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let leafP = null;
export const leaflet = () => leafP || (leafP = new Promise((res, rej) => {
  const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(c);
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload = () => res(window.L); s.onerror = () => { leafP = null; rej(new Error('تعذّر تحميل الخريطة — اتأكد من النت')); }; document.head.appendChild(s); }));
const DEC = { approved: ['معتمد', '#16a34a'], conditional: ['معتمد بشروط', '#d97706'], rejected: ['مرفوض', '#E1262B'] };
const decOf = d => DEC[d] || ['جديد', '#1d4ed8'];
const ms = x => (x && x.toMillis ? x.toMillis() : (+x || 0));

export async function vMap(host, ctx) {
  const { F, db, toast, isOwner, SM } = ctx;
  host.innerHTML = `<a class="glass-back" href="#" data-back>→ رجوع للإشراف</a>
  <div class="hello"><div><h1>🗺️ خريطة المواقع</h1><p>كل موقع عليه آخر تقرير إشراف اتعمل فيه. اضغط على الدبوس تشوف الصورة والعميل والتقرير.</p></div></div>
  <div class="mp-tools"><input class="in" id="mpQ" placeholder="🔍 ابحث باسم العميل أو رقم الملف"><span class="mp-leg">${Object.values(DEC).map(([l, c]) => `<i style="background:${c}"></i>${l}`).join(' ')} <i style="background:#1d4ed8"></i>جديد</span><span class="chip" id="mpN">…</span></div>
  <div class="mp-box" id="mpBox"><div id="mpMap" class="mp-map"><p class="empty">جارٍ تحميل الخريطة…</p></div><button class="mp-fs" id="mpFs" title="ملء الشاشة" type="button">⛶</button></div>
  <div class="list mp-list" id="mpL"></div>`;
  let L, S = [];
  try { [L, S] = await Promise.all([leaflet(), F.getDocs(F.collection(db, 'sites')).then(s => s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => isFinite(x.lat) && isFinite(x.lng)).sort((a, b) => (ms(b.at) || ms(b.upd)) - (ms(a.at) || ms(a.upd))))]); } // v19.52: آخر موقع اتعمل فوق دايمًا
  catch (e) { host.querySelector('#mpMap').innerHTML = `<p class="empty">${esc(e.message || F.authMsg(e))}</p>`; return; }
  host.querySelector('#mpMap').innerHTML = '';
  // طبقات زي البصمة + قمر صناعي وهجين وتضاريس
  const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© Esri' });
  const lbl = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });
  const roads = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });
  const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenTopoMap' });
  const BASE = { '🗺️ خريطة': osm, '🛰️ قمر صناعي': sat, '🌍 هجين (قمر + شوارع)': L.layerGroup([L.tileLayer(sat._url, { maxZoom: 19 }), L.tileLayer(roads._url, { maxZoom: 19 }), L.tileLayer(lbl._url, { maxZoom: 19 })]), '⛰️ تضاريس': topo };
  let pref = '🗺️ خريطة'; try { pref = localStorage.getItem('sh.mapLayer') || pref; } catch (e) { } if (!BASE[pref]) pref = '🗺️ خريطة';
  const map = L.map('mpMap', { zoomControl: true, layers: [BASE[pref]] }).setView([24.7136, 46.6753], 11);
  L.control.layers(BASE, null, { position: 'topleft', collapsed: false }).addTo(map);
  map.on('baselayerchange', e => { try { localStorage.setItem('sh.mapLayer', e.name); } catch (x) { } });
  // 📍 موقعي
  const Me = L.Control.extend({ options: { position: 'topleft' }, onAdd: () => { const b = L.DomUtil.create('button', 'mp-me'); b.type = 'button'; b.title = 'موقعي'; b.textContent = '📍'; L.DomEvent.on(b, 'click', ev => { L.DomEvent.stop(ev); navigator.geolocation && navigator.geolocation.getCurrentPosition(p => { map.setView([p.coords.latitude, p.coords.longitude], 15); L.circleMarker([p.coords.latitude, p.coords.longitude], { radius: 8, color: '#fff', weight: 3, fillColor: '#1d4ed8', fillOpacity: 1 }).addTo(map); }, () => toast('مش قادر أجيب موقعك', 1), { enableHighAccuracy: true, timeout: 15000 }); }); return b; } });
  map.addControl(new Me());
  const pin = c => L.divIcon({ className: '', html: `<span class="mp-pin" style="--c:${c}"></span>`, iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] });
  const pop = x => { const [dl, dc] = decOf(x.decision); return `<div class="mp-pop">${x.thumb ? `<img src="${x.thumb}" alt="">` : ''}<b>${esc(x.name || 'عميل')}</b><small>ملف ${esc(x.code || x.clientNo || '')}${x.license ? ' · رخصة ' + esc(x.license) : ''}</small>
    <small>آخر تقرير: <b dir="ltr">${esc(x.irNo || '')}</b>${x.type ? ' · ' + esc(x.type) : ''}</small><small>المهندس: ${esc(x.byName || '')} · ${new Date(ms(x.at) || Date.now()).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
    <span class="mp-dec" style="background:${dc}">${dl}</span><div class="mp-act">${x.rid ? `<a class="btn btn-red sm" href="report/?id=${encodeURIComponent(x.rid)}">📄 التقرير</a>` : ''}${x.clientNo != null ? `<a class="btn btn-ghost sm" href="#c/${encodeURIComponent(x.clientNo)}">📁 ملف العميل</a>` : ''}<a class="btn btn-ghost sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lng}">🧭 اتجاهات</a>${isOwner ? `<button type="button" class="btn btn-ghost sm mp-del" data-mpdel="${esc(x.id)}">🗑 حذف الموقع</button>` : ''}</div></div>`; };
  const M = S.map(x => { const m = L.marker([x.lat, x.lng], { icon: pin(decOf(x.decision)[1]), title: x.name || '' }).bindPopup(pop(x), { maxWidth: 280, minWidth: 240 }); m._x = x; return m; });
  const grp = L.featureGroup(M).addTo(map);
  if (M.length) map.fitBounds(grp.getBounds().pad(.2), { maxZoom: 16 });
  const norm = s => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();
  const list = () => { const q = norm(host.querySelector('#mpQ').value.trim()); const V = M.filter(m => !q || norm(`${m._x.name} ${m._x.code} ${m._x.clientNo} ${m._x.irNo}`).includes(q));
    M.forEach(m => V.includes(m) ? grp.addLayer(m) : grp.removeLayer(m)); host.querySelector('#mpN').textContent = `${V.length} موقع`;
    host.querySelector('#mpL').innerHTML = V.length ? V.slice(0, 60).map(m => { const x = m._x, [dl, dc] = decOf(x.decision); return `<div class="li" data-go="${esc(x.id)}" data-sid="${esc(x.id)}"><span class="cno" style="background:${dc}">📍</span><div class="main"><b>${esc(x.name || '')}</b><span>${esc(x.code || '')} · ${esc(x.irNo || '')} · ${dl}</span></div><span class="btn btn-ghost sm">على الخريطة</span></div>`; }).join('') : '<p class="empty">لسه مفيش مواقع متسجّلة — أول ما المهندس يعمل تقرير بصورة الموقع هيظهر هنا.</p>';
    if (q && V.length === 1) { map.setView(V[0].getLatLng(), 16); V[0].openPopup(); } };
  host.querySelector('#mpQ').oninput = list; list();
  // v19.24: حذف موقع (المالك) — من الدبوس أو بالتحديد من القايمة · التقارير نفسها مابتتمسحش
  const delSites = async ids => { try { const wb = F.writeBatch(db); ids.forEach(id => wb.delete(F.doc(db, 'sites', id))); await wb.commit(); } catch (e) { toast(F.authMsg(e), 1); return false; }
    for (let i = M.length - 1; i >= 0; i--) if (ids.includes(M[i]._x.id)) { grp.removeLayer(M[i]); M.splice(i, 1); } map.closePopup(); list(); toast(`اتحذف ${ids.length} موقع من الخريطة ✓`); return true; };
  if (isOwner) {
    map.on('popupopen', e => { const b = e.popup.getElement() && e.popup.getElement().querySelector('[data-mpdel]'); if (b) b.onclick = () => { const x = (M.find(m => m._x.id === b.dataset.mpdel) || {})._x || {}; if (confirm(`تحذف موقع «${x.name || ''}» من الخريطة؟ (التقارير مش هتتمسح)`)) delSites([b.dataset.mpdel]); }; });
    if (SM) SM.attach({ list: host.querySelector('#mpL'), noun: 'موقع متعلّم', actions: [{ l: '🗑 حذف من الخريطة', cls: 'd', run: async ids => confirm(`تحذف ${ids.length} موقع من الخريطة؟ (التقارير مش هتتمسح)`) && delSites(ids) }] });
  }
  host.querySelector('#mpL').onclick = e => { const r = e.target.closest('[data-go]'); if (!r) return; const m = M.find(y => y._x.id === r.dataset.go); if (m) { host.querySelector('#mpBox').scrollIntoView({ behavior: 'smooth' }); map.setView(m.getLatLng(), 17); m.openPopup(); } };
  // ملء الشاشة: Fullscreen API الحقيقي (التصغير بـ zoom على <html> كان بيبوّظ position:fixed)، والكلاس احتياطي للمتصفحات اللي ما بتدعمهوش
  const box = host.querySelector('#mpBox'), fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fit = () => setTimeout(() => map.invalidateSize(), 200);
  host.querySelector('#mpFs').onclick = async () => {
    const req = box.requestFullscreen || box.webkitRequestFullscreen, ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (req) { try { if (fsEl()) await ex.call(document); else await req.call(box); return; } catch (e) { } }
    box.classList.toggle('fs'); document.body.classList.toggle('mp-lock'); fit();
  };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { box.classList.toggle('is-fs', fsEl() === box); fit(); }));
  setTimeout(() => map.invalidateSize(), 300);
}
