// v19.55: 🗺️ خريطة تقارير الفحص — كل تقرير اتسجل له موقع بيظهر دبوس، والصورة من بره (الواجهة) في الـ popup
import { leaflet } from './sup-map.js?v=20.41';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ms = x => x && x.toMillis ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : +x || 0;
const colOf = r => r.draft ? '#6b7280' : r.score == null ? '#1d4ed8' : r.score >= 85 ? '#16a34a' : r.score >= 50 ? '#d97706' : '#E1262B';
const norm = s => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();

export async function vMap(host, { F, db, toast, isOwner, SM, ownerGuard }) {
  host.innerHTML = `<a class="glass-back" href="#">→ رجوع لقسم الفحص</a>
  <div class="hello"><div><h1>🗺️ خريطة تقارير الفحص</h1><p>كل تقرير اتسجل له موقع بيظهر هنا. اضغط على الدبوس تشوف صورة العقار من بره والعميل والتقرير.</p></div></div>
  <div class="mp-tools"><input class="in" id="mpQ" placeholder="🔍 ابحث باسم العميل أو رقم التقرير أو الحي"><span class="mp-leg"><i style="background:#16a34a"></i>85+ <i style="background:#d97706"></i>50–84 <i style="background:#E1262B"></i>أقل من 50 <i style="background:#1d4ed8"></i>بدون تقييم <i style="background:#6b7280"></i>مسودة</span><span class="chip" id="mpN">…</span></div>
  <div class="mp-box" id="mpBox"><div id="mpMap" class="mp-map"><p class="empty">جارٍ تحميل الخريطة…</p></div><button class="mp-fs" id="mpFs" title="ملء الشاشة" type="button">⛶</button></div>
  <p class="hint" id="mpNo"></p><div class="list mp-list" id="mpL"></div>`;
  let L, S = [], all = 0;
  try {
    const q = F.getDocs(F.query(F.collection(db, 'freports'), F.orderBy('at', 'desc'), F.limit(600))).then(s => { const A = s.docs.map(d => ({ id: d.id, ...d.data() })); all = A.length; return A.filter(r => r.loc && isFinite(r.loc.lat) && isFinite(r.loc.lng)); });
    [L, S] = await Promise.all([leaflet(), q]);
  } catch (e) { host.querySelector('#mpMap').innerHTML = `<p class="empty">${esc(e.message || F.authMsg(e))}</p>`; return; }
  S.sort((a, b) => ms(b.at) - ms(a.at)); // الأحدث فوق
  if (all > S.length) host.querySelector('#mpNo').textContent = `ℹ️ فيه ${all - S.length} تقرير لسه من غير موقع — افتح التقرير ودوس «📍 حفظ موقع العقار» عشان يظهر على الخريطة.`;
  host.querySelector('#mpMap').innerHTML = '';
  const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© Esri' });
  const roads = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });
  const lbl = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });
  const BASE = { '🗺️ خريطة': osm, '🛰️ قمر صناعي': sat, '🌍 هجين (قمر + شوارع)': L.layerGroup([L.tileLayer(sat._url, { maxZoom: 19 }), roads, lbl]) };
  let pref = '🗺️ خريطة'; try { pref = localStorage.getItem('sh.mapLayer') || pref; } catch (e) { } if (!BASE[pref]) pref = '🗺️ خريطة';
  const map = L.map('mpMap', { layers: [BASE[pref]] }).setView([24.7136, 46.6753], 11);
  L.control.layers(BASE, null, { position: 'topleft', collapsed: false }).addTo(map);
  map.on('baselayerchange', e => { try { localStorage.setItem('sh.mapLayer', e.name); } catch (x) { } });
  const pin = c => L.divIcon({ className: '', html: `<span class="mp-pin" style="--c:${c}"></span>`, iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] });
  const pop = r => `<div class="mp-pop"><div class="fm-th" data-th="${esc(r.id)}">⏳ صورة العقار…</div><b>${esc((r.client && r.client.name) || 'بدون اسم')}</b><small>تقرير <b dir="ltr">${esc(r.no || '')}</b>${r.title ? ' · ' + esc(r.title) : ''}</small>
    <small>${esc([(r.prop || {}).type, (r.prop || {}).district].filter(Boolean).join(' · '))}</small><small>المهندس: ${esc(r.byName || '')} · ${new Date(ms(r.at) || Date.now()).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
    ${r.score != null ? `<span class="mp-dec" style="background:${colOf(r)}">${r.score}/100</span>` : r.draft ? '<span class="mp-dec" style="background:#6b7280">مسودة</span>' : ''}
    <div class="mp-act"><a class="btn btn-red sm" href="#r/${encodeURIComponent(r.id)}">📄 التقرير</a>${isOwner ? `<button type="button" class="btn btn-ghost sm mp-del" data-mpdel="${esc(r.id)}" title="حذف">🗑</button>` : ''}<a class="btn btn-ghost sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${r.loc.lat},${r.loc.lng}">🧭 اتجاهات</a></div></div>`;
  const M = S.map(r => { const m = L.marker([r.loc.lat, r.loc.lng], { icon: pin(colOf(r)), title: (r.client && r.client.name) || '' }).bindPopup(pop(r), { maxWidth: 280, minWidth: 240 }); m._x = r; return m; });
  const grp = L.featureGroup(M).addTo(map); if (M.length) map.fitBounds(grp.getBounds().pad(.2), { maxZoom: 16 });
  // صورة الواجهة بتتجاب أول ما الـ popup يفتح (مش كل الصور مرة واحدة)
  const TH = {};
  map.on('popupopen', async e => { const el = e.popup.getElement(), b = el && el.querySelector('[data-th]'); if (!b) return; const id = b.dataset.th;
    if (!(id in TH)) { try { const s = await F.getDocs(F.query(F.collection(db, 'fmedia'), F.where('rid', '==', id))); const f = s.docs.map(d => d.data()).filter(m => m.item === 'facade').sort((a, b) => (a.t || 0) - (b.t || 0))[0] || s.docs.map(d => d.data())[0]; TH[id] = f ? f.src : ''; } catch (x) { TH[id] = ''; } }
    b.innerHTML = TH[id] ? `<img src="${TH[id]}" alt="">` : '<span>📷 مفيش صورة من بره</span>'; b.classList.add('ok'); });
  const list = () => { const q = norm(host.querySelector('#mpQ').value.trim());
    const V = M.filter(m => { const r = m._x; return !q || norm(`${(r.client || {}).name} ${r.no} ${(r.prop || {}).district} ${r.title} ${(r.client || {}).phone}`).includes(q); });
    M.forEach(m => V.includes(m) ? grp.addLayer(m) : grp.removeLayer(m)); host.querySelector('#mpN').textContent = `${V.length} تقرير على الخريطة`;
    host.querySelector('#mpL').innerHTML = V.length ? V.slice(0, 80).map(m => { const r = m._x; return `<div class="li" data-go="${esc(r.id)}" data-sid="${esc(r.id)}"><span class="cno" style="background:${colOf(r)}">📍</span><div class="main"><b>${esc((r.client && r.client.name) || 'بدون اسم')}</b><span>${esc(r.no || '')} · ${esc(r.title || '')} · ${esc((r.prop || {}).district || '')} · ${new Date(ms(r.at) || Date.now()).toLocaleDateString('ar-SA')}</span></div><span class="btn btn-ghost sm">على الخريطة</span></div>`; }).join('')
      : `<p class="empty">${M.length ? 'مفيش نتايج' : 'لسه مفيش تقارير عليها موقع — أول ما تصوّر واجهة العقار في تقرير بيتطلب منك الموقع ويظهر هنا.'}</p>`;
    if (q && V.length === 1) { map.setView(V[0].getLatLng(), 16); V[0].openPopup(); } };
  host.querySelector('#mpQ').oninput = list; list();
  // v19.87: حذف من الخريطة — «شيل من الخريطة» (التقرير بيفضل) أو «حذف التقرير نهائي» — تأكيد مرتين
  const nm = ids => ids.map(id => { const r = (M.find(m => m._x.id === id) || {})._x || {}; return r.no || (r.client || {}).name || id; }).slice(0, 8).join('، ') + (ids.length > 8 ? '…' : '');
  const twice = (a1, a2) => confirm(a1) && confirm('⚠️ تأكيد تاني — ' + a2);
  const drop = ids => { ids.forEach(id => { const m = M.find(y => y._x.id === id); if (m) { grp.removeLayer(m); M.splice(M.indexOf(m), 1); } }); map.closePopup(); list(); };
  const unmap = async ids => { if (!twice(`تشيل ${ids.length} تقرير من الخريطة؟\n${nm(ids)}\n(التقرير نفسه بيفضل موجود)`, `متأكد إنك عايز تشيل ${ids.length} من الخريطة؟`)) return false;
    try { for (const id of ids) await F.updateDoc(F.doc(db, 'freports', id), { loc: F.deleteField() }); drop(ids); toast('✓ اتشال من الخريطة'); return true; } catch (e) { toast('⚠️ ' + (e.message || e)); return false; } };
  const kill = async ids => { if (!twice(`تحذف ${ids.length} تقرير نهائي بالصور؟\n${nm(ids)}\n(مش هيرجع تاني)`, `الحذف نهائي — متأكد إنك عايز تحذف ${ids.length} تقرير؟`)) return false;
    if (ownerGuard && !await ownerGuard({ F, toast, isOwner }, `حذف ${ids.length} تقرير فحص نهائي بالصور: ${nm(ids)}`)) return false;
    try { for (const id of ids) { const m = await F.getDocs(F.query(F.collection(db, 'fmedia'), F.where('rid', '==', id))); const wb = F.writeBatch(db); m.docs.forEach(d => wb.delete(d.ref)); wb.delete(F.doc(db, 'freports', id)); await wb.commit(); } drop(ids); toast('🗑 اتحذف'); return true; } catch (e) { toast('⚠️ ' + (e.message || e)); return false; } };
  if (isOwner) {
    map.on('popupopen', e => { const b = e.popup.getElement() && e.popup.getElement().querySelector('[data-mpdel]'); if (!b) return; b.onclick = () => { const id = b.dataset.mpdel; const ov = document.createElement('div'); ov.className = 'mp-dlg';
      ov.innerHTML = `<div><b>🗑 تعمل إيه في التقرير ده؟</b><button type="button" class="btn btn-ghost" data-k="u">📍 شيله من الخريطة بس</button><button type="button" class="btn btn-red" data-k="d">🗑 احذف التقرير نهائي</button><button type="button" class="btn btn-ghost sm" data-k="x">إلغاء</button></div>`;
      ov.onclick = async ev => { const k = (ev.target.closest('[data-k]') || {}).dataset?.k; if (!k && ev.target !== ov) return; ov.remove(); if (k === 'u') unmap([id]); else if (k === 'd') kill([id]); }; document.body.appendChild(ov); }; });
    if (SM) SM.attach({ list: host.querySelector('#mpL'), noun: 'تقرير متعلّم', actions: [{ l: '📍 شيل من الخريطة', run: unmap }, { l: '🗑 حذف نهائي', cls: 'd', run: kill }] });
  }
  host.querySelector('#mpL').onclick = e => { const r = e.target.closest('[data-go]'); if (!r) return; const m = M.find(y => y._x.id === r.dataset.go); if (m) { host.querySelector('#mpBox').scrollIntoView({ behavior: 'smooth' }); map.setView(m.getLatLng(), 17); m.openPopup(); } };
  const box = host.querySelector('#mpBox'), fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  host.querySelector('#mpFs').onclick = async () => { const req = box.requestFullscreen || box.webkitRequestFullscreen, ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (req) { try { if (fsEl()) await ex.call(document); else await req.call(box); } catch (e) { box.classList.toggle('mp-fsx'); } } else box.classList.toggle('mp-fsx'); setTimeout(() => map.invalidateSize(), 250); };
  document.addEventListener('fullscreenchange', () => setTimeout(() => map.invalidateSize(), 250));
}
