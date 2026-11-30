// أجزاء لوحة التحكم المتقدمة: التصميم، الفيديو، ترتيب الصفحة، الإنجليزي، الإحصائيات، العملاء المحتملين
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function emptyWarnings(D) {
  const w = [];
  if (D.announce && D.announce.on && !String(D.announce.text || '').trim()) w.push('• شريط الإعلان مفعّل بس مفيش نص مكتوب، فمش هيظهر.');
  if (D.popup && D.popup.on && !String(D.popup.title || '').trim()) w.push('• نافذة العروض مفعّلة بس مفيش عنوان، فمش هتظهر.');
  if (D.offer && D.offer.on && !String(D.offer.title || '').trim()) w.push('• العرض مفعّل بس مفيش عنوان، فمش هيظهر.');
  if (D.offer && D.offer.on && D.offer.until && new Date(D.offer.until).getTime() < Date.now()) w.push('• تاريخ انتهاء العرض فات، فالعرض مش هيظهر.');
  return w.length ? 'تنبيه:\n' + w.join('\n') : '';
}

const SEC_NAMES = { offer: 'العرض الحالي', gallery: 'معرض صور الأعمال', strip: 'شريط الخدمات المتحرك', stats: 'الأرقام (العدّاد)', services: 'كروت الخدمات', steps: 'آلية العمل', packages: 'الباقات', social: 'السوشيال ميديا', why: 'ليش الشمراني + كلمة المدير', partners: 'الشركاء', faq: 'الأسئلة الشائعة', cta: 'صندوق دعوة التواصل' };
const CUR_ST = [['glow', 'توهّج', 'هالة ناعمة بلون الشركة'], ['ring', 'حلقة', 'دايرة بتلحق الماوس وتكبر على الأزرار'], ['magnet', 'مغناطيس', 'الحلقة بتلزق حوالين الزرار'], ['cross', 'مسطرة هندسية', 'خطوط إحداثيات X/Y زي الأوتوكاد'], ['blueprint', 'بلو برينت', 'شبكة مخطط بتظهر حوالين الماوس'], ['trail', 'شرار', 'نقط أحمر ودهبي ورا الماوس'], ['ripple', 'موجة', 'توهّج + موجة مع كل ضغطة'], ['none', 'بدون', 'من غير أي تأثير']];
const CUR_IC = [['default', 'العادي', '<svg viewBox="0 0 24 24"><path d="M5 3l14 7-6 2-2 6z" fill="#fff" stroke="#111" stroke-width="1.6"/></svg>'], ['pen', 'قلم هندسي', '<svg viewBox="0 0 32 32"><path d="M3 29l3-9L22 4l6 6-16 16z" fill="#fff" stroke="#16171A" stroke-width="2"/><path d="M19 7l6 6" stroke="#E1262B" stroke-width="3"/><path d="M3 29l3-9 3 6z" fill="#E1262B"/></svg>'], ['cross', 'نيشان', '<svg viewBox="0 0 32 32"><g stroke="#E1262B" stroke-width="2"><path d="M16 2v10M16 20v10M2 16h10M20 16h10"/></g><circle cx="16" cy="16" r="3" fill="none" stroke="#16171A" stroke-width="2"/></svg>'], ['arrow', 'سهم أحمر', '<svg viewBox="0 0 28 28"><path d="M3 2l20 9-8.5 2.5L11 22z" fill="#E1262B" stroke="#fff" stroke-width="2"/></svg>'], ['compass', 'برجل', '<svg viewBox="0 0 32 32"><circle cx="16" cy="6" r="3" fill="#16171A"/><path d="M15 8L6 29M17 8l9 21" stroke="#16171A" stroke-width="2.4" stroke-linecap="round"/><path d="M9 22h14" stroke="#E1262B" stroke-width="2"/></svg>'], ['dot', 'نقطة', '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5" fill="#E1262B" stroke="#fff" stroke-width="2"/></svg>']];
const FONTS = { kufi: 'نوتو كوفي + بلكس (الحالي)', cairo: 'Cairo', tajawal: 'Tajawal', almarai: 'Almarai', readex: 'Readex Pro', rubik: 'Rubik' };
const PRESETS = [['#E1262B', '#C9A24B', 'أحمر الشركة'], ['#B91D22', '#D4AF37', 'أحمر غامق'], ['#0F766E', '#C9A24B', 'أخضر'], ['#1D4ED8', '#E0B04B', 'أزرق'], ['#111827', '#C9A24B', 'أسود ودهبي']];

/* ---------- التصميم ---------- */
import { PAGE_BLOCKS } from './data.js';
import { SOUNDS, play, setCfg as sndCfg } from './click.js';
let dsPg = 'all';
const dsTabs = D => `<div class="ds-tabs">${[['all', 'كل الموقع (عام)'], ...Object.keys(PAGE_BLOCKS).map(k => [k, PAGE_BLOCKS[k].t])].map(([k, t]) => `<button data-ds="${k}" class="${k === dsPg ? 'on' : ''} ${k !== 'all' && D.design.pageStyle && D.design.pageStyle[k] ? 'mod' : ''}">${t}</button>`).join('')}</div>`;
function vDesignPage(mp, c) {
  const D = c.D(), g = D.design; g.pageStyle = g.pageStyle || {}; const pg = PAGE_BLOCKS[dsPg];
  const has = !!g.pageStyle[dsPg]; const d = g.pageStyle[dsPg] || { red: g.red || '#E1262B', gold: g.gold || '#C9A24B', font: g.font || 'kufi', fontScale: g.fontScale || 100 };
  const commit = () => { g.pageStyle[dsPg] = d; c.dirty(); };
  mp.innerHTML = `<h2>اللوجو والألوان والخطوط</h2><p class="desc">اختار صفحة علشان تديها ألوان أو خط مختلف عن باقي الموقع. أي صفحة متتعدلش بتاخد الإعدادات العامة. (الصفحات المعدّلة عليها •)</p>${dsTabs(D)}
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><a class="btn btn-ghost sm" href="index.html?preview=1#/${pg.hash}" target="_blank" rel="noopener">👁 معاينة «${pg.t}»</a>${has ? '<button class="btn btn-ghost sm" id="dsReset" style="color:var(--red)">↺ رجّع الصفحة دي للإعدادات العامة</button>' : '<span class="chip">بتاخد الإعدادات العامة دلوقتي</span>'}</div>
  <div class="grid2"><section class="card" style="display:grid;gap:14px"><h3 style="font-size:17px">ألوان «${pg.t}»</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${PRESETS.map(p => `<button class="btn btn-ghost sm" data-pre="${p[0]}|${p[1]}"><i style="width:14px;height:14px;border-radius:50%;background:${p[0]};display:inline-block"></i><i style="width:14px;height:14px;border-radius:50%;background:${p[1]};display:inline-block"></i> ${p[2]}</button>`).join('')}</div>
    <div class="row2"><div class="fld"><label>اللون الأساسي</label><input type="color" id="pRed" value="${c.esc(d.red)}" style="width:56px;height:42px"></div><div class="fld"><label>اللون الدهبي</label><input type="color" id="pGold" value="${c.esc(d.gold)}" style="width:56px;height:42px"></div></div></section>
  <section class="card" style="display:grid;gap:14px"><h3 style="font-size:17px">خط «${pg.t}»</h3><div class="fld"><label>نوع الخط</label><select id="pFont">${Object.keys(FONTS).map(k => `<option value="${k}" ${d.font === k ? 'selected' : ''}>${FONTS[k]}</option>`).join('')}</select></div>
    <div class="fld"><label>حجم الكلام: <b id="pFsV">${d.fontScale}%</b></label><input type="range" min="85" max="125" step="5" value="${d.fontScale}" id="pFs"></div></section></div>`;
  $$('[data-ds]', mp).forEach(b => b.onclick = () => { dsPg = b.dataset.ds; vDesign(mp, c); });
  const rs = $('#dsReset'); if (rs) rs.onclick = () => { delete g.pageStyle[dsPg]; c.dirty(); vDesign(mp, c); };
  $$('[data-pre]', mp).forEach(b => b.onclick = () => { const [r, gg] = b.dataset.pre.split('|'); d.red = r; d.gold = gg; commit(); vDesign(mp, c); });
  $('#pRed').oninput = e => { d.red = e.target.value; commit(); }; $('#pGold').oninput = e => { d.gold = e.target.value; commit(); };
  $('#pFont').onchange = e => { d.font = e.target.value; commit(); };
  $('#pFs').oninput = e => { d.fontScale = +e.target.value; $('#pFsV').textContent = e.target.value + '%'; commit(); };
}
function vDesign(mp, c) {
  if (dsPg !== 'all') return vDesignPage(mp, c);
  const D = c.D(); D.design = Object.assign({ scaleD: 100, scaleM: 100, logo: '', font: 'kufi', logoSize: 100, heroLogo: true, heroLogoSize: 100, fontScale: 100, red: '#E1262B', gold: '#C9A24B', glass: true, cursorGlow: true }, D.design || {});
  const d = D.design; const rng = (k, l, a, b) => `<div class="fld"><label>${l}: <b id="rv-${k}">${d[k]}%</b></label><input type="range" min="${a}" max="${b}" step="5" value="${d[k]}" data-rng="${k}"></div>`;
  const sw = (k, l) => `<label class="switch"><input type="checkbox" data-sw="${k}" ${d[k] !== false ? 'checked' : ''}><span></span> ${l}</label>`;
  mp.innerHTML = `<h2>اللوجو والألوان والخطوط</h2><p class="desc">أي تغيير بيبان على طول في «👁 معاينة». اضغط «حفظ ونشر» علشان يوصل للناس.</p>${dsTabs(D)}
  <div class="grid2"><section class="card" style="display:grid;gap:14px" id="lg"><h3 style="font-size:17px">اللوجو</h3>${c.field('logo', d.logo || '', ['design', 'logo'])}
    <p class="hint" style="color:var(--mut);font-size:12.5px">يفضّل PNG بخلفية شفافة. لو سبته فاضي بيظهر لوجو الشركة الأصلي (المكعب المتحرك).</p>
    ${rng('logoSize', 'حجم اللوجو في الشريط اللي فوق', 60, 160)}${sw('heroLogo', 'إظهار اللوجو الكبير في أول الصفحة')}${rng('heroLogoSize', 'حجم اللوجو الكبير', 50, 180)}</section>
  <section class="card" style="display:grid;gap:14px"><h3 style="font-size:17px">الألوان</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${PRESETS.map(p => `<button class="btn btn-ghost sm" data-pre="${p[0]}|${p[1]}"><i style="width:14px;height:14px;border-radius:50%;background:${p[0]};display:inline-block"></i><i style="width:14px;height:14px;border-radius:50%;background:${p[1]};display:inline-block"></i> ${p[2]}</button>`).join('')}</div>
    <div class="row2">${c.field('red', d.red, ['design', 'red'])}${c.field('gold', d.gold, ['design', 'gold'])}</div>
    <p class="hint" style="color:var(--mut);font-size:12.5px">الأول = اللون الأساسي للأزرار والعناوين. التاني = اللون الدهبي للباقة المميزة والعروض.</p></section>
  <section class="card" style="display:grid;gap:14px"><h3 style="font-size:17px">الخط</h3><div class="fld"><label>نوع الخط</label><select id="fontSel">${Object.keys(FONTS).map(k => `<option value="${k}" ${d.font === k ? 'selected' : ''}>${FONTS[k]}</option>`).join('')}</select></div>
    ${rng('fontScale', 'حجم الكلام في الموقع', 85, 125)}
    <div class="row2"><div class="fld"><label>الأرقام في الموقع العربي</label><select id="dgSel"><option value="ar" ${(d.digits || 'ar') === 'ar' ? 'selected' : ''}>عربي ٠١٢٣</option><option value="en" ${d.digits === 'en' ? 'selected' : ''}>إنجليزي 0123</option></select></div>
    <div class="fld"><label>سرعة عدّ الأرقام</label><select id="csSel"><option value="slow" ${(d.countSpeed || 'slow') === 'slow' ? 'selected' : ''}>بطيء (٣.٥ ثانية)</option><option value="normal" ${d.countSpeed === 'normal' ? 'selected' : ''}>عادي</option><option value="fast" ${d.countSpeed === 'fast' ? 'selected' : ''}>سريع</option></select></div></div></section>
  <section class="card tx-card" style="display:grid;gap:12px;grid-column:1/-1"><h3 style="font-size:17px">✍️ حجم وسُمك الكلام</h3>
    <div class="seg" id="txDev"><button type="button" data-v="d" class="on">💻 كمبيوتر</button><button type="button" data-v="m">📱 موبايل</button></div>
    <div class="tx-g"><div id="txCtl"></div><div class="tx-pv" id="txPv"><b>شركة هندسية سعودية، من فرع واحد إلى شبكة فروع</b><p>تأسست عام 2016 لتكون إحدى الشركات الرائدة في الاستشارات الهندسية.</p></div></div>
    <div><button type="button" class="btn btn-ghost sm" id="txRs">↺ رجوع للافتراضي</button></div></section>
  <section class="card" style="display:grid;gap:14px"><h3 style="font-size:17px">حجم الموقع للزوار</h3>${sw('glass', 'الكروت الزجاجية')}
    ${rng('scaleD', '🖥 حجم الموقع على الكمبيوتر', 70, 130)}${rng('scaleM', '📱 حجم الموقع على الفون', 80, 120)}
    <p class="hint" style="color:var(--mut);font-size:12.5px">100% = الحجم الطبيعي. اسحب واضغط «👁 معاينة» تشوف الشكل قبل «حفظ ونشر».</p></section></div>`;
  c.bindEditor(mp);
  $$('[data-ds]', mp).forEach(b => b.onclick = () => { dsPg = b.dataset.ds; vDesign(mp, c); });
  $('#dgSel', mp).onchange = e => { d.digits = e.target.value; c.dirty(); }; $('#csSel', mp).onchange = e => { d.countSpeed = e.target.value; c.dirty(); };
  // v16.5: حجم وسُمك الكلام (العناوين + الوصف) — كمبيوتر وموبايل منفصلين
  { d.txt = d.txt || {}; let dev = 'd'; const SZ = [[80, 'صغير'], [100, 'عادي'], [118, 'كبير'], [135, 'ضخم']], WT = [[300, 'رفيع'], [400, 'عادي'], [500, 'متوسط'], [700, 'عريض'], [900, 'تقيل']];
    const cur = () => (d.txt[dev] = Object.assign({ h: 100, hw: 0, p: 100, pw: 0 }, d.txt[dev] || {}));
    const paint = () => { const t = cur(), row = (k, w, l) => `<div class="tx-r"><b>${l}</b><div class="fld"><label>الحجم: <b>${t[k]}%</b></label><input type="range" min="70" max="150" step="2" value="${t[k]}" data-tx="${k}"><div class="qk">${SZ.map(([v, n]) => `<button type="button" data-txs="${k}:${v}" class="${t[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div></div><div class="fld"><label>السُمك</label><div class="seg">${WT.map(([v, n]) => `<button type="button" data-txw="${w}:${v}" class="${t[w] === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>`;
      $('#txCtl', mp).innerHTML = row('h', 'hw', 'العناوين') + row('p', 'pw', 'كلام الوصف (اللي تحت العناوين)');
      const pv = $('#txPv', mp); pv.style.setProperty('--th', t.h / 100); pv.style.setProperty('--tp', t.p / 100); pv.style.setProperty('--thw', t.hw || 800); pv.style.setProperty('--tpw', t.pw || 500); pv.classList.toggle('mob', dev === 'm'); };
    paint();
    $('#txDev', mp).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; dev = b.dataset.v; $$('#txDev button', mp).forEach(x => x.classList.toggle('on', x === b)); paint(); };
    $('#txCtl', mp).oninput = e => { const r = e.target.closest('[data-tx]'); if (!r) return; cur()[r.dataset.tx] = +r.value; c.dirty(); paint(); };
    $('#txCtl', mp).onclick = e => { const s2 = e.target.closest('[data-txs]'), w = e.target.closest('[data-txw]'); if (s2) { const [k, v] = s2.dataset.txs.split(':'); cur()[k] = +v; } else if (w) { const [k, v] = w.dataset.txw.split(':'); cur()[k] = +v; } else return; c.dirty(); paint(); };
    $('#txRs', mp).onclick = () => { d.txt[dev] = { h: 100, hw: 0, p: 100, pw: 0 }; c.dirty(); paint(); }; }
  $$('[data-rng]', mp).forEach(r => r.oninput = () => { d[r.dataset.rng] = +r.value; $('#rv-' + r.dataset.rng).textContent = r.value + '%'; c.dirty(); });
  $$('[data-sw]', mp).forEach(r => r.onchange = () => { d[r.dataset.sw] = r.checked; c.dirty(); });
  $('#fontSel').onchange = e => { d.font = e.target.value; c.dirty(); };
  $$('[data-cur]', mp).forEach(b => b.onclick = () => { d.cursor = b.dataset.cur; $$('[data-cur]', mp).forEach(x => x.classList.toggle('on', x === b)); c.dirty(); });
  $$('[data-ic]', mp).forEach(b => b.onclick = () => { d.cursorIcon = b.dataset.ic; $$('[data-ic]', mp).forEach(x => x.classList.toggle('on', x === b)); c.dirty(); });
  $$('[data-pre]', mp).forEach(b => b.onclick = () => { const [r, g] = b.dataset.pre.split('|'); d.red = r; d.gold = g; c.dirty(); c.rerender(); });
}

/* ---------- الفيديو ---------- */
try { localStorage.removeItem('sh.gh'); } catch (e) { } // v16: مفتاح GitHub القديم بيتمسح من الجهاز
// v16: الرفع من الكمبيوتر على طول (من غير GitHub) — الفيديو بيتقسم أجزاء في siteMedia، والصور بتتضغط
const SPEC = {
  videoSrc: { t: 'video', w: 1280, h: 720, maxMB: 3, dur: [6, 15], lbl: '1280×720 (عرضي 16:9)' },
  videoMobile: { t: 'video', w: 720, h: 1280, maxMB: 2, dur: [6, 15], lbl: '720×1280 (طولي 9:16)' },
  poster: { t: 'img', w: 1280, h: 720, maxKB: 300, lbl: '1280×720' },
  posterMobile: { t: 'img', w: 720, h: 1280, maxKB: 200, lbl: '720×1280' }
};
const vMeta = f => new Promise((res, rej) => { const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.onloadedmetadata = () => res({ w: v.videoWidth, h: v.videoHeight, dur: v.duration, url: v.src }); v.onerror = () => rej(new Error('الفيديو مش مقروء — جرّب MP4 (H.264)')); v.src = URL.createObjectURL(f); });
const iMeta = f => new Promise((res, rej) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight, im }); im.onerror = () => rej(new Error('الصورة مش مقروءة')); im.src = URL.createObjectURL(f); });
// تصغير الفيديو جوه المتصفح: 720p، من غير صوت، أقصى 15 ثانية (MP4 لو المتصفح بيدعم، زي كروم وإيدج)
async function shrinkVideo(f, sp, onp) {
  const mime = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!mime) throw new Error('المتصفح ده مش بيصغّر الفيديو — افتح لوحة التحكم من كروم أو إيدج، أو صغّره ببريمير (H.264، ' + sp.lbl + '، 2 ميجابت)');
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(f); await new Promise(r => v.onloadeddata = r);
  const dur = Math.min(sp.dur[1], v.duration || sp.dur[1]), cv = document.createElement('canvas'); cv.width = sp.w; cv.height = sp.h; const g = cv.getContext('2d');
  const sc = Math.max(sp.w / v.videoWidth, sp.h / v.videoHeight), dw = v.videoWidth * sc, dh = v.videoHeight * sc;
  const st = cv.captureStream(30), rec = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: Math.round(sp.maxMB * 8e6 * .85 / dur) }), ch = [];
  rec.ondataavailable = e => e.data.size && ch.push(e.data);
  const done = new Promise(r => rec.onstop = r); rec.start(500); v.currentTime = 0; await v.play();
  await new Promise(r => { const tick = () => { g.drawImage(v, (sp.w - dw) / 2, (sp.h - dh) / 2, dw, dh); onp(`جارٍ التصغير… ${Math.min(100, Math.round(v.currentTime / dur * 100))}%`); if (v.currentTime >= dur || v.ended) return r(); requestAnimationFrame(tick); }; tick(); });
  v.pause(); rec.stop(); await done; return new File([new Blob(ch, { type: 'video/mp4' })], 'hero.mp4', { type: 'video/mp4' });
}
const imgFit = (im, w, h, maxKB) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const sc = Math.max(w / im.naturalWidth, h / im.naturalHeight); g.drawImage(im, (w - im.naturalWidth * sc) / 2, (h - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
  let q = .85, d = cv.toDataURL('image/jpeg', q); while (d.length * .75 > maxKB * 1024 && q > .4) { q -= .07; d = cv.toDataURL('image/jpeg', q); } return d; };
const b64 = buf => { let s = '', u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
async function putVideo(c, file, meta, onp) {
  const F = c.F, db = c.db, buf = await file.arrayBuffer(), CH = 700000, n = Math.ceil(buf.byteLength / CH);
  const ref = F.doc(F.collection(db, 'siteMedia'));
  for (let i = 0; i < n; i++) { onp(`جارٍ الرفع… ${Math.round(i / n * 100)}%`); await F.setDoc(F.doc(db, 'siteMedia', ref.id + '_' + i), { data: b64(buf.slice(i * CH, (i + 1) * CH)), at: F.serverTimestamp(), part: i }); }
  await F.setDoc(ref, { data: '', kind: 'video', type: file.type || 'video/mp4', n, size: buf.byteLength, w: meta.w, h: meta.h, dur: Math.round(meta.dur * 10) / 10, at: F.serverTimestamp(), by: c.me().uid });
  return 'v:' + ref.id;
}
async function dropVideo(c, val) { if (!/^v:/.test(val || '')) return; const F = c.F, id = val.slice(2); try { const m = await F.getDoc(F.doc(c.db, 'siteMedia', id)); const n = m.exists() ? m.data().n || 0 : 0; for (let i = 0; i < n; i++) await F.deleteDoc(F.doc(c.db, 'siteMedia', id + '_' + i)); await F.deleteDoc(F.doc(c.db, 'siteMedia', id)); } catch (e) { } }
function vVideo(mp, c) {
  const D = c.D(), h = D.hero; if (h.videoMobile === undefined) h.videoMobile = ''; if (h.posterMobile === undefined) h.posterMobile = '';
  const ok = (b, t) => `<span class="${b ? 'ok' : 'no'}">${b ? '✓' : '✗'} ${t}</span>`;
  const slot = (k, label, note) => { const sp = SPEC[k]; return `<section class="card up-slot" style="display:grid;gap:12px"><h3 style="font-size:17px">${label}</h3>
    ${sp.t === 'video' ? `<video muted loop playsinline controls style="width:100%;max-height:280px;border-radius:14px;background:#000;display:none" id="pv-${k}"></video>` : `<img id="pv-${k}" alt="" style="width:100%;max-height:220px;object-fit:contain;border-radius:14px;background:#111;display:none">`}
    <div class="spec"><b>المسموح:</b> ${sp.lbl}${sp.t === 'video' ? ` · ${sp.dur[0]}–${sp.dur[1]} ثانية · أقصى ${sp.maxMB} ميجا · MP4 من غير صوت` : ` · JPG أقصى ${sp.maxKB} كيلو`}</div>
    <p class="hint" style="color:var(--mut);font-size:12.5px">${note}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn btn-red sm" style="cursor:pointer">⬆ اختار من الكمبيوتر<input type="file" accept="${sp.t === 'video' ? 'video/*' : 'image/*'}" hidden data-up="${k}"></label>${h[k] ? `<button type="button" class="btn btn-ghost sm" data-rm="${k}" style="color:var(--red)">إزالة</button>` : ''}</div>
    <div class="chk" id="ck-${k}"></div><p class="hint" id="st-${k}" style="font-weight:700"></p></section>`; };
  mp.innerHTML = `<h2>فيديو الواجهة</h2><p class="desc">اختار الفيديو أو الصورة من الكمبيوتر وبيترفعوا على طول. لو الملف أكبر من المسموح بيتظبط لوحده. بعدها اضغط «حفظ ونشر».</p>
  <div class="grid2">${slot('videoSrc', '🖥 فيديو الكمبيوتر', 'ده اللي بيظهر على الكمبيوتر، وعلى الفون لو مفيش فيديو طولي.')}${slot('videoMobile', '📱 فيديو الفون (اختياري)', 'لو موجود بيظهر على الفون بدل العرضي.')}${slot('poster', '🖼 صورة الغلاف', 'بتظهر لحد ما الفيديو يحمّل.')}${slot('posterMobile', '🖼 غلاف الفون (اختياري)', 'لو مش موجود بيظهر غلاف الكمبيوتر.')}</div>
  <label class="switch" style="margin-top:14px"><input type="checkbox" id="vOn" ${h.video ? 'checked' : ''}><span></span> تشغيل الفيديو في الواجهة (لو مقفول بتظهر صورة الغلاف بس)</label>
  <p class="hint" style="margin-top:8px;color:var(--mut)">الفيديو بيتحفظ على جهاز الزائر بعد أول مرة، فالمرات اللي بعدها بيفتح على طول.</p>`;
  $('#vOn').onchange = e => { h.video = e.target.checked; c.dirty(); };
  // المعاينة الحالية
  Object.keys(SPEC).forEach(async k => { const el = $('#pv-' + k), val = h[k]; if (!el || !val) return;
    try { if (/^v:/.test(val)) { const F = c.F, id = val.slice(2), m = await F.getDoc(F.doc(c.db, 'siteMedia', id)); const { n, type } = m.data(); const parts = await Promise.all(Array.from({ length: n }, (_, i) => F.getDoc(F.doc(c.db, 'siteMedia', id + '_' + i)).then(d => d.data().data))); el.src = URL.createObjectURL(new Blob(parts.map(b => Uint8Array.from(atob(b), x => x.charCodeAt(0))), { type })); }
      else el.src = /^m:/.test(val) ? await c.mediaURL(val) : val.split('?')[0]; el.style.display = ''; } catch (e) { } });
  $$('[data-rm]', mp).forEach(b => b.onclick = async () => { const k = b.dataset.rm; if (!confirm('تشيل الملف ده؟')) return; await dropVideo(c, h[k]); h[k] = ''; c.dirty(); vVideo(mp, c); });
  $$('[data-up]', mp).forEach(inp => inp.onchange = async () => {
    let f = inp.files[0]; inp.value = ''; if (!f) return; const k = inp.dataset.up, sp = SPEC[k], st = $('#st-' + k), ck = $('#ck-' + k), pv = $('#pv-' + k); const onp = x => st.textContent = x;
    try {
      if (sp.t === 'img') {
        const m = await iMeta(f); ck.innerHTML = ok(m.w >= sp.w * .9 && m.h >= sp.h * .9, `المقاس ${m.w}×${m.h}`) + ok(f.size <= sp.maxKB * 1024, `الحجم ${Math.round(f.size / 1024)} كيلو`);
        onp('جارٍ الضغط والرفع…'); const data = imgFit(m.im, sp.w, sp.h, sp.maxKB);
        const r = await c.F.addDoc(c.F.collection(c.db, 'siteMedia'), { data, at: c.F.serverTimestamp(), by: c.me().uid, name: f.name.slice(0, 80) });
        h[k] = 'm:' + r.id; pv.src = data; pv.style.display = ''; c.dirty(); onp(`✓ اترفعت (${Math.round(data.length * .75 / 1024)} كيلو) — اضغط «حفظ ونشر»`); return;
      }
      let m = await vMeta(f); const land = sp.w > sp.h, okRes = Math.min(m.w, m.h) >= 480 && (m.w > m.h) === land, okSize = f.size <= sp.maxMB * 1e6, okDur = m.dur <= sp.dur[1] + .5;
      ck.innerHTML = ok(okRes, `المقاس ${m.w}×${m.h}${(m.w > m.h) !== land ? (land ? ' (لازم عرضي)' : ' (لازم طولي)') : ''}`) + ok(okDur, `المدة ${m.dur.toFixed(1)} ث`) + ok(okSize, `الحجم ${(f.size / 1e6).toFixed(1)} ميجا`);
      if ((m.w > m.h) !== land && !confirm(land ? 'الفيديو ده طولي، والمكان ده للفيديو العرضي. هيتقص من النص. تكمل؟' : 'الفيديو ده عرضي، والمكان ده للفيديو الطولي. هيتقص من النص. تكمل؟')) return;
      if (!okSize || !okDur || Math.max(m.w, m.h) > Math.max(sp.w, sp.h) * 1.6) { f = await shrinkVideo(f, sp, onp); m = await vMeta(f); ck.innerHTML += ok(f.size <= sp.maxMB * 1e6 * 1.1, `بعد التصغير ${(f.size / 1e6).toFixed(1)} ميجا · ${m.w}×${m.h}`); }
      if (f.size > 8e6) throw new Error('الفيديو لسه كبير — قصّره أو صغّره الأول');
      const old = h[k]; h[k] = await putVideo(c, f, m, onp); await dropVideo(c, old); h.video = true; c.dirty();
      pv.src = URL.createObjectURL(f); pv.style.display = ''; pv.play().catch(() => { }); onp('✓ اترفع — اضغط «حفظ ونشر»'); c.toast('اترفع ✓');
    } catch (e) { onp('✗ ' + (e.message || e)); }
  });
}
/* ---------- ترتيب الصفحة الرئيسية ---------- */
function vLayout(mp, c) {
  const D = c.D(); const all = Object.keys(SEC_NAMES); let on = (D.design.sections || c.DEFAULT.design.sections).filter(k => SEC_NAMES[k]);
  if (!on.includes('stats') && !(D.design.hidden || []).includes('stats')) { const gi = on.indexOf('gallery'); on.splice(gi >= 0 ? gi + 1 : 0, 0, 'stats'); }
  const paint = () => {
    const off = all.filter(k => !on.includes(k));
    mp.innerHTML = `<h2>ترتيب الصفحة الرئيسية</h2><p class="desc">رتّب الأقسام بالأسهم، وشيل علامة أي قسم علشان يختفي. الفيديو دايماً أول حاجة.</p>
    <div class="list" id="lay">${on.map((k, i) => `<div class="li" style="cursor:default"><label class="switch" style="flex:1"><input type="checkbox" checked data-k="${k}"><span></span> <b>${i + 1}.</b> ${SEC_NAMES[k]}</label><span class="ops" style="display:flex;gap:4px"><button class="btn btn-ghost sm" data-mv="-1" data-i="${i}" ${i ? '' : 'disabled'}>↑</button><button class="btn btn-ghost sm" data-mv="1" data-i="${i}" ${i < on.length - 1 ? '' : 'disabled'}>↓</button></span></div>`).join('')}
    ${off.map(k => `<div class="li" style="opacity:.55;cursor:default"><label class="switch" style="flex:1"><input type="checkbox" data-k="${k}"><span></span> ${SEC_NAMES[k]} <small>(مخفي)</small></label></div>`).join('')}</div>`;
    $$('[data-mv]', mp).forEach(b => b.onclick = () => { const i = +b.dataset.i, j = i + (+b.dataset.mv); [on[i], on[j]] = [on[j], on[i]]; D.design.sections = [...on]; c.dirty(); paint(); });
    $$('input[data-k]', mp).forEach(x => x.onchange = () => { const k = x.dataset.k; on = x.checked ? [...on, k] : on.filter(y => y !== k); D.design.sections = [...on]; const hd = new Set(D.design.hidden || []); x.checked ? hd.delete(k) : hd.add(k); D.design.hidden = [...hd]; c.dirty(); paint(); });
  };
  paint();
}


/* ---------- الإنجليزي ---------- */
function vEn(mp, c) {
  const D = c.D(); const keys = ['brand', 'hero', 'stats', 'offer', 'services', 'gallery', 'cats', 'projects', 'packages', 'about', 'branches', 'faq', 'prepare', 'cta', 'media', 'contact', 'confidential', 'partners', 'seo'];
  mp.innerHTML = `<h2>النسخة الإنجليزية</h2><p class="desc">النصوص اللي بتظهر لما الزائر يضغط «EN». أي خانة فاضية بتظهر بالعربي.</p><div class="form-grid" id="ed">${keys.filter(k => D.en[k] !== undefined).map(k => { const v = D.en[k]; const inner = (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).map(kk => c.field(kk, v[kk], ['en', k, kk])).join('') : c.field(k, v, ['en', k]); return `<details class="card" style="display:block"><summary style="font-weight:800;cursor:pointer">${k}</summary><div style="display:grid;gap:12px;margin-top:12px">${inner}</div></details>`; }).join('')}</div>`;
  c.bindEditor($('#ed', mp));
}

/* ---------- الإحصائيات ---------- */
const CC = { SA: 'السعودية', AE: 'الإمارات', EG: 'مصر', KW: 'الكويت', QA: 'قطر', BH: 'البحرين', OM: 'عُمان', JO: 'الأردن', IQ: 'العراق', YE: 'اليمن', SD: 'السودان', SY: 'سوريا', LB: 'لبنان', PS: 'فلسطين', MA: 'المغرب', DZ: 'الجزائر', TN: 'تونس', LY: 'ليبيا', TR: 'تركيا', PK: 'باكستان', IN: 'الهند', BD: 'بنجلاديش', PH: 'الفلبين', ID: 'إندونيسيا', US: 'أمريكا', GB: 'بريطانيا', DE: 'ألمانيا', FR: 'فرنسا', NL: 'هولندا', CA: 'كندا', XX: 'غير معروف' };
const AR_RG = (() => { try { return new Intl.DisplayNames(['ar'], { type: 'region' }); } catch (e) { return null; } })();
const ccName = k => CC[k] || (k && k.length === 2 && k !== 'XX' && AR_RG ? (AR_RG.of(k.toUpperCase()) || k) : 'غير معروف');
const flag = cc => cc && cc.length === 2 && cc !== 'XX' ? String.fromCodePoint(...[...cc.toUpperCase()].map(ch => 127397 + ch.charCodeAt(0))) : '🌐';
const SRC = { direct: 'دخول مباشر / رابط', google: 'جوجل', instagram: 'إنستجرام', tiktok: 'تيك توك', snapchat: 'سناب شات', whatsapp: 'واتساب', x: 'إكس', facebook: 'فيسبوك', youtube: 'يوتيوب', search: 'محركات بحث أخرى', other: 'مواقع أخرى' };
const DEV = { iphone: '📱 آيفون', android: '🤖 أندرويد', ipad: '📲 آيباد', desktop: '💻 كمبيوتر' };
const PAGES = { home: 'الرئيسية', services: 'الخدمات', service: 'صفحة خدمة', projects: 'أعمالنا', packages: 'الباقات', about: 'من نحن', contact: 'تواصل معنا', support: 'الدعم الفني', request: 'اطلب خدمة', track: 'تتبع طلب', media: 'السوشيال' };
const EVS = { wa: '💬 ضغط واتساب', call: '📞 ضغط اتصال', bot: '🤖 فتح المساعد', chat: '🧑‍💼 بدأ محادثة مع موظف', req: '🎫 طلب خدمة', review: '⭐ كتب تقييم', 'app:bar': '📲 ضغط تثبيت التطبيق', 'app:android': '📲 تحميل التطبيق (أندرويد)', 'app:ios': '📲 تحميل التطبيق (آيفون)', 'soc:youtube': 'يوتيوب', 'soc:tiktok': 'تيك توك', 'soc:instagram': 'إنستجرام', 'soc:snapchat': 'سناب شات', 'soc:x': 'إكس' };
const dk = d => new Date(d.getTime() + 3 * 3600e3).toISOString().slice(0, 10);
/* تصفير كل الإحصائيات: بيتطلب باسورد حساب المالك، وبينزّل نسخة احتياطية قبل المسح */
function resetStats(c, done) {
  const F = c.F, u = F.auth.currentUser; if (!u) return;
  if (!c.isOwner()) return c.toast('التصفير للمالك بس', 1);
  const pw = (u.providerData || []).some(p => p.providerId === 'password');
  const box = document.createElement('div'); box.className = 'modal-back'; box.innerHTML = `<div class="card rs-card"><h3>🔒 تصفير كل الإحصائيات</h3><p class="desc" style="margin:6px 0 12px">هيتمسح كل اللي في الصفحة: الزيارات والدول والمدن والأجهزة والمصادر والصفحات والتفاعل، وتبدأ العدّ من الصفر. قبل المسح هتنزل عندك نسخة احتياطية (ملف JSON).</p>${pw ? `<div class="fld"><label>اكتب باسورد حسابك للتأكيد</label><input type="password" id="rsPw" autocomplete="current-password"></div>` : '<p class="hint">هيطلب منك تأكيد الدخول بحساب جوجل.</p>'}<p class="err" id="rsErr" style="color:#c0262b;min-height:18px"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-ghost sm" id="rsNo">إلغاء</button><button class="btn btn-red sm" id="rsGo">تصفير الكل</button></div></div>`;
  document.body.appendChild(box); const close = () => box.remove(); $('#rsNo', box).onclick = close; box.onclick = e => { if (e.target === box) close(); };
  const pi = $('#rsPw', box); if (pi) { pi.focus(); pi.onkeydown = e => { if (e.key === 'Enter') $('#rsGo', box).click(); }; }
  $('#rsGo', box).onclick = async () => {
    const b = $('#rsGo', box), er = $('#rsErr', box); er.textContent = ''; b.disabled = true; b.textContent = 'جارٍ التأكد…';
    try {
      if (pw) { const v = pi.value; if (!v) throw { code: 'empty' }; await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, v)); pi.value = ''; }
      else await F.reauthenticateWithPopup(u, new F.GoogleAuthProvider());
    } catch (e) { b.disabled = false; b.textContent = 'تصفير الكل'; er.textContent = e && e.code === 'empty' ? 'اكتب الباسورد' : (/wrong-password|invalid-credential|invalid-login/.test((e && e.code) || '') ? 'الباسورد غلط' : F.authMsg(e)); return; }
    b.textContent = 'جارٍ المسح…';
    try {
      const st = await F.getDocs(F.collection(c.db, 'stats')), pr = await F.getDocs(F.collection(c.db, 'presence'));
      const backup = {}; st.docs.forEach(d => { const x = { ...d.data() }; delete x.upd; backup[d.id] = x; });
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' })); a.download = 'shamrani-stats-backup-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); } catch (x) { }
      await Promise.all([...st.docs.map(d => F.deleteDoc(F.doc(c.db, 'stats', d.id))), ...pr.docs.map(d => F.deleteDoc(F.doc(c.db, 'presence', d.id)).catch(() => { }))]);
      await F.setDoc(F.doc(c.db, 'site', 'stats'), { from: '', resetAt: F.serverTimestamp(), at: F.serverTimestamp() });
      close(); c.toast('اتصفّر كل حاجة ✓ — الأرقام هتبدأ من جديد'); done();
    } catch (e) { b.disabled = false; b.textContent = 'تصفير الكل'; er.textContent = F.authMsg(e); }
  };
}
async function vStats(mp, c, days = 30) {
  const F = c.F;
  mp.innerHTML = `<h2>الإحصائيات والزوار</h2><p class="desc">الأرقام العامة للزوار (دولة، مدينة، جهاز، مصدر). تحت: قائمة كل الأجهزة بالتفصيل (للمالك بس) — اضغط على أي جهاز تعرف زياراته وداس فين وكلّم مين وكان عايز إيه. زيارات الموظفين مش بتتحسب.</p>
  <div class="seg" id="per" style="margin-bottom:16px">${[[1, 'النهارده'], [7, '٧ أيام'], [30, '٣٠ يوم'], [90, '٣ شهور']].map(([n, l]) => `<button data-n="${n}" class="${n === days ? 'on' : ''}">${l}</button>`).join('')}</div><div id="sv"><p class="empty">جارٍ التحميل…</p></div>`;
  $('#per').onclick = e => { const b = e.target.closest('button'); if (b) vStats(mp, c, +b.dataset.n); };
  // تصفير العدّاد: الأرقام بتبدأ من تاريخ معيّن، والقديمة بتستخبى من غير ما تتمسح
  let from = ''; try { const s = await F.getDoc(F.doc(c.db, 'site', 'stats')); from = s.exists() ? (s.data().from || '') : ''; } catch (e) { }
  $('#per').insertAdjacentHTML('afterend', `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:-6px 0 14px;align-items:center">${from ? `<span class="chip warn">العدّاد متصفّر من ${c.esc(from)}</span><button class="btn btn-ghost sm" id="stUndo">↩ إظهار الأرقام القديمة</button>` : ''}<button class="btn btn-ghost sm" id="stReset" style="color:var(--red)">🔒 تصفير كل الإحصائيات</button></div>`);
  $('#stReset').onclick = () => resetStats(c, () => vStats(mp, c, days));
  const su = $('#stUndo'); if (su) su.onclick = async () => { try { await F.setDoc(F.doc(c.db, 'site', 'stats'), { from: '', at: F.serverTimestamp() }); c.toast('رجعت ✓'); vStats(mp, c, days); } catch (e) { c.toast(F.authMsg(e), 1); } };
  const now = new Date(), keys = []; for (let i = days - 1; i >= 0; i--) { const k = dk(new Date(now.getTime() - i * 864e5)); if (!from || k >= from) keys.push(k); }
  let docs;
  try { docs = await Promise.all(keys.map(k => F.getDoc(F.doc(c.db, 'stats', k)).then(s => s.exists() ? s.data() : {}).catch(() => ({})))); } catch (e) { $('#sv').innerHTML = `<p class="empty">${c.esc(F.authMsg(e))}</p>`; return; }
  let live = '—'; try { const s = await F.getDocs(F.query(F.collection(c.db, 'presence'), F.where('at', '>', F.Timestamp.fromMillis(Date.now() - 150000)))); live = s.size; } catch (e) { }
  const sum = (field) => { const o = {}; docs.forEach(d => { const m = d[field] || {}; for (const k in m) o[k] = (o[k] || 0) + (+m[k] || 0); }); return o; };
  const tot = f => docs.reduce((a, d) => a + (+d[f] || 0), 0);
  const today = docs[docs.length - 1] || {};
  const svcName = id => { const v = c.D().services.find(x => x.id === id); return v ? v.title : id; };
  const bars = (o, name, max = 12) => { const arr = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, max); const m = arr.length ? arr[0][1] : 1; return arr.length ? arr.map(([k, v]) => `<div class="bar"><span>${name(k)}</span><i style="width:${Math.max(4, v / m * 100)}%"></i><b>${v}</b></div>`).join('') : '<p class="empty" style="padding:14px">لسه مفيش بيانات</p>'; };
  const vis = docs.map(d => +d.visits || 0), mx = Math.max(1, ...vis);
  const ev = sum('ev');
  $('#sv').innerHTML = `<div class="stats4"><div class="card"><b style="color:#1f9d55">${live}</b><span>🟢 موجودين على الموقع دلوقتي</span></div><div class="card"><b>${+today.visits || 0}</b><span>زيارات النهارده</span></div><div class="card"><b>${+today.uniq || 0}</b><span>زوار جدد النهارده</span></div><div class="card"><b>${tot('visits')}</b><span>زيارات الفترة</span></div><div class="card"><b>${tot('views')}</b><span>صفحات اتشافت</span></div><div class="card"><b>${(ev.wa || 0) + (ev.call || 0)}</b><span>ضغطوا واتساب أو اتصال</span></div></div>
  <div class="card" style="margin:16px 0"><h3 style="font-size:16px;margin-bottom:12px">الزيارات باليوم</h3><div class="chart">${vis.map((v, i) => `<div class="col" title="${keys[i]}: ${v}"><i style="height:${v / mx * 100}%"></i>${days <= 31 ? `<small>${keys[i].slice(8)}</small>` : ''}</div>`).join('')}</div></div>
  <div class="grid2"><div class="card"><h3>🌍 الدول</h3>${bars(sum('cc'), k => `${flag(k)} ${ccName(k)}`)}</div><div class="card"><h3>🏙 المدن</h3>${bars(sum('city'), k => k)}</div>
  <div class="card"><h3>🔗 جايين منين</h3>${bars(sum('src'), k => SRC[k] || k)}</div><div class="card"><h3>📱 الأجهزة</h3>${bars(sum('dev'), k => DEV[k] || k)}</div>
  <div class="card"><h3>📄 أكتر الصفحات</h3>${bars(sum('page'), k => PAGES[k] || k)}</div><div class="card"><h3>🛠 أكتر الخدمات اهتماماً</h3>${bars(sum('svc'), svcName)}</div>
  <div class="card"><h3>👆 التفاعل</h3>${bars(ev, k => EVS[k] || k)}</div><div class="card"><h3>🌐 اللغة</h3>${bars(sum('lang'), k => k === 'en' ? 'English' : 'عربي')}</div></div>`;
  if (c.isOwner()) vDevices($('#sv'), c);
}

/* ---------- v16.1: الأجهزة (للمالك بس) — كل جهاز وافق على شريط البيانات ---------- */
const waNum = p => { p = String(p || '').replace(/\D/g, ''); return p.startsWith('05') ? '966' + p.slice(1) : p.startsWith('5') && p.length === 9 ? '966' + p : p; };
const TYP = { phone: '📱 جوال', tablet: '📲 تابلت', pc: '💻 كمبيوتر' };
const tsMs = t => t && t.toMillis ? t.toMillis() : t && t.seconds ? t.seconds * 1000 : 0;
const ago = ms => { if (!ms) return '—'; const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'دلوقتي' : m < 60 ? `من ${m} د` : m < 1440 ? `من ${Math.round(m / 60)} س` : new Date(ms).toLocaleDateString('ar-SA', { day: 'numeric', month: 'short' }); };
async function vDevices(host, c) {
  const F = c.F, esc = c.esc;
  const box = document.createElement('div'); box.className = 'card dev-card'; box.style.marginTop = '16px';
  box.innerHTML = `<div class="dev-h"><h3>🖥 الأجهزة <small id="dvN"></small></h3><input id="dvQ" class="in" placeholder="بحث: اسم، رقم جوال، مدينة، مزوّد، جهاز…"><div class="seg" id="dvT"><button data-t="" class="on">الكل</button><button data-t="phone">📱 جوال</button><button data-t="pc">💻 كمبيوتر</button><button data-t="tablet">📲 تابلت</button><button data-t="on">🟢 متصل</button><button data-t="known">👤 عملاء معروفين</button></div><button class="btn btn-ghost sm" id="dvClean" title="يمسح الأجهزة اللي آخر زيارة ليها من أكتر من ٩٠ يوم">🧹 مسح الأقدم من ٩٠ يوم</button></div>
  <p class="hint" style="margin:6px 0 10px">كل زائر بيتسجل أوتوماتيك (ماعدا الموظفين). أول ما يكتب اسمه ورقمه في الشات أو طلب خدمة أو حسابه، الجهاز بيتربط بيه. معلومات المكان من ipapi (مجاني لحد ~١٠٠٠ زائر جديد في اليوم).</p><div id="dvL"><p class="empty">جارٍ التحميل…</p></div>`;
  host.appendChild(box);
  let L = [], online = new Set();
  try { (await F.getDocs(F.query(F.collection(c.db, 'visitors'), F.orderBy('last', 'desc'), F.limit(400)))).forEach(d => L.push({ id: d.id, ...d.data() })); }
  catch (e) { $('#dvL', box).innerHTML = `<p class="empty">${esc(F.authMsg ? F.authMsg(e) : e.message)} — لو أول مرة: انشر قواعد Firestore الجديدة (v16.1).</p>`; return; }
  try { (await F.getDocs(F.query(F.collection(c.db, 'presence'), F.where('at', '>', F.Timestamp.fromMillis(Date.now() - 150000))))).forEach(d => { const x = d.data(); if (x.did) online.add(x.did); }); } catch (e) { }
  let ty = '';
  const byPh = {}; L.forEach(v => { if (v.phone) byPh[v.phone] = (byPh[v.phone] || 0) + 1; });
  const paint = () => {
    const q = $('#dvQ', box).value.trim().toLowerCase();
    const R = L.filter(v => (!ty || (ty === 'on' ? online.has(v.id) : ty === 'known' ? !!v.phone : v.type === ty)) && (!q || [v.name, v.phone, v.ip, v.city, v.region, v.country, v.org, v.os, v.br, v.model, v.id].join(' ').toLowerCase().includes(q)));
    $('#dvN', box).textContent = `(${R.length} من ${L.length} · ${online.size} متصل)`;
    $('#dvL', box).innerHTML = R.length ? `<div class="dv-tbl"><div class="dv-r dv-hd"><span>الجهاز</span><span>العميل</span><span>النظام / المتصفح</span><span>المكان</span><span>مزوّد الإنترنت</span><span>أول زيارة</span><span>آخر زيارة</span><span>زيارات</span></div>${R.map(v => `<button type="button" class="dv-r" data-id="${esc(v.id)}"><span><i class="dv-dot ${online.has(v.id) ? 'on' : ''}"></i>${TYP[v.type] || '❔'}${v.model ? `<small>${esc(v.model)}</small>` : ''}</span><span class="dv-who">${v.phone ? `<b>${esc(v.name || 'عميل')}${byPh[v.phone] > 1 ? ` <em class="dv-mul" title="نفس الرقم على ${byPh[v.phone]} أجهزة">📱×${byPh[v.phone]}</em>` : ''}</b><small dir="ltr">${esc(v.phone)}</small>` : '<small>زائر</small>'}${v.vpn ? ' <em class="dv-vp" title="' + esc(v.vpn) + '">VPN?</em>' : ''}</span><span>${esc(v.os || '—')}<small>${esc(v.br || '')}</small></span><span>${flag(v.cc)} ${esc(v.city || ccName(v.cc))}<small>${esc(v.country || '')}</small></span><span class="dv-org">${esc(v.org || '—')}</span><span>${ago(tsMs(v.first))}</span><span>${online.has(v.id) ? '<b style="color:#1f9d55">🟢 متصل</b>' : ago(tsMs(v.last))}</span><span><b>${+v.visits || 1}</b>${(Array.isArray(v.chats) ? v.chats : []).length ? ' 💬' : ''}${(Array.isArray(v.tickets) ? v.tickets : []).length ? ' 🎫' : ''}</span></button>`).join('')}</div>` : '<p class="empty">لسه مفيش أجهزة (بتظهر بعد ما الزائر يوافق على شريط البيانات).</p>';
  };
  $('#dvQ', box).oninput = paint;
  $('#dvClean', box).onclick = async () => {
    const lim = Date.now() - 90 * 864e5, old = L.filter(v => tsMs(v.last) && tsMs(v.last) < lim);
    if (!old.length) return c.toast('مفيش أجهزة أقدم من ٩٠ يوم ✓');
    if (!confirm(`هيتمسح ${old.length} جهاز (آخر زيارة ليهم من أكتر من ٩٠ يوم) مع رحلة صفحاتهم. مفيش رجوع. تكمّل؟`)) return;
    let n = 0; for (const v of old) { try { const hs = await F.getDocs(F.collection(c.db, 'visitors', v.id, 'hits')); await Promise.all(hs.docs.map(d => F.deleteDoc(d.ref))); await F.deleteDoc(F.doc(c.db, 'visitors', v.id)); n++; } catch (e) { } }
    const gone = new Set(old.map(v => v.id)); L = L.filter(v => !gone.has(v.id)); paint(); c.toast(`اتمسح ${n} جهاز ✓`);
  };
  $('#dvT', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; ty = b.dataset.t; $$('#dvT button', box).forEach(x => x.classList.toggle('on', x === b)); paint(); };
  $('#dvL', box).onclick = e => { const r = e.target.closest('.dv-r[data-id]'); if (r) devDetail(c, L.find(v => v.id === r.dataset.id), online, () => { L = L.filter(v => v.id !== r.dataset.id); paint(); }); };
  paint();
}
function ovAuto(ov) { const k = e => { if (e.type === 'hashchange' || e.key === 'Escape') { ov.remove(); off(); } }, off = () => { removeEventListener('hashchange', k); removeEventListener('keydown', k); }; addEventListener('hashchange', k); addEventListener('keydown', k); }
async function devDetail(c, v, online, onDel) {
  const F = c.F, esc = c.esc; if (!v) return;
  const ov = document.createElement('div'); ov.className = 'dv-ov';
  const row = (k, val, raw) => `<div><small>${k}</small><b>${raw ? val : esc(val || '—')}</b></div>`;
  const dt = t => { const ms = tsMs(t); return ms ? new Date(ms).toLocaleString('ar-SA') : '—'; };
  ov.innerHTML = `<div class="dv-m"><header><h3>${TYP[v.type] || '❔'} ${esc(v.name || v.model || v.os || 'جهاز')} ${online.has(v.id) ? '<span class="chip ok">🟢 متصل دلوقتي</span>' : ''}</h3><button class="x" aria-label="إغلاق">✕</button></header>
  <div class="dv-sec"><h4>👤 العميل</h4>${v.phone ? `<div class="dv-g">${row('الاسم', v.name || '—')}${row('رقم الجوال', `<span dir="ltr">${esc(v.phone)}</span>`, 1)}</div><div class="dv-links" style="margin-top:10px"><a class="btn btn-ghost sm" href="tel:${esc(v.phone)}">📞 اتصال</a><a class="btn btn-ghost sm" target="_blank" rel="noopener" href="https://wa.me/${esc(waNum(v.phone))}">🟢 واتساب</a></div>` : '<p class="hint" style="margin:0">زائر — لسه مكتبش اسمه ولا رقمه.</p>'}</div>
  <div class="dv-sec"><h4>📍 المكان والاتصال</h4><div class="dv-g">${row('الدولة', `${flag(v.cc)} ${esc(v.country || ccName(v.cc))}`, 1)}${row('المدينة / المنطقة', [v.city, v.region].filter(Boolean).join(' — '))}${v.ip ? row('الـ IP', `<span dir="ltr">${esc(v.ip)}</span>`, 1) : ''}${row('مزوّد الإنترنت', v.org)}${row('منطقة الـ IP الزمنية', v.iptz)}${row('منطقة الجهاز الزمنية', v.tz)}</div>${v.vpn ? `<p class="dv-vpn">⚠ احتمال VPN / بروكسي: ${esc(v.vpn)}</p>` : ''}</div>
  <div class="dv-sec"><h4>📱 الجهاز</h4><div class="dv-g">${row('النوع', TYP[v.type] || '—', 1)}${row('الموديل', v.model)}${row('النظام', v.os)}${row('المتصفح', v.br)}${row('الشاشة', v.scr)}${row('لغة الجهاز', v.lang)}</div><details><summary>User-Agent كامل</summary><code dir="ltr">${esc(v.ua || '')}</code></details></div>
  <div class="dv-sec"><h4>📊 الزيارات</h4><div class="dv-g">${row('أول زيارة', dt(v.first))}${row('آخر زيارة', dt(v.last))}${row('عدد الزيارات', String(+v.visits || 1))}${row('جاي منين', SRC[v.src] || v.src)}${row('آخر صفحة', PAGES[(v.page || '').split('/')[0]] || v.page)}${row('حساب عميل', v.cust ? 'عميل مسجّل' : 'زائر')}</div></div>
  <div class="dv-sec"><h4>💬 كلّم مين وكان عايز إيه</h4><div id="dvCT"><p class="hint" style="margin:0">${(Array.isArray(v.chats) ? v.chats : []).length || (Array.isArray(v.tickets) ? v.tickets : []).length ? 'جارٍ التحميل…' : 'مفيش محادثات ولا طلبات من الجهاز ده.'}</p></div></div>
  <div class="dv-sec"><h4>🧭 الزيارات ورحلة الصفحات</h4><div id="dvJ"><p class="hint">جارٍ التحميل…</p></div></div>
  <footer><span class="hint">كود الجهاز: <code dir="ltr">${esc(v.id)}</code></span><button class="btn btn-ghost sm" id="dvDel" style="color:var(--red)">🗑 مسح بيانات الجهاز</button></footer></div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove(); ovAuto(ov); ov.onclick = e => { if (e.target === ov || e.target.closest('.x')) close(); };
  $('#dvDel', ov).onclick = async () => { if (!confirm('تمسح كل بيانات الجهاز ده (الزيارات والرحلة)؟ مفيش رجوع.')) return;
    try { const hs = await F.getDocs(F.collection(c.db, 'visitors', v.id, 'hits')); await Promise.all(hs.docs.map(d => F.deleteDoc(d.ref))); await F.deleteDoc(F.doc(c.db, 'visitors', v.id)); c.toast('اتمسح ✓'); close(); onDel(); } catch (e) { c.toast(F.authMsg ? F.authMsg(e) : e.message, 1); } };
  try {
    const hs = await F.getDocs(F.query(F.collection(c.db, 'visitors', v.id, 'hits'), F.orderBy('at', 'desc'), F.limit(300)));
    const H = hs.docs.map(d => d.data()).reverse(), S = [];
    H.forEach(h => { let x = S[S.length - 1]; if (!x || x.sid !== h.sid) { x = { sid: h.sid, src: '', hs: [] }; S.push(x); } if (h.src && !x.src) x.src = h.src; x.hs.push(h); });
    const pg = h => { const p = (h.page || 'home'); if (p.startsWith('ev:')) { const e = p.slice(3), [k, a] = e.split(':'); return `<b class="dv-ev">${esc(EVS[e] || EVS[k] || ('👆 ' + k))}${a && !EVS[e] ? ' · ' + esc(a) : ''}</b>`; } const q = p.split('/'); return esc(PAGES[q[0]] || q[0]) + (q[1] ? ' · ' + esc(q[0] === 'service' ? ((c.D().services.find(x => x.id === q[1]) || {}).title || q[1]) : q[1]) : ''); };
    const tm = t => { const ms = tsMs(t); return ms ? new Date(ms).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }) : ''; };
    $('#dvJ', ov).innerHTML = S.length ? S.reverse().map((x, i) => { const a = tsMs(x.hs[0].at), z = tsMs(x.hs[x.hs.length - 1].at), mins = a && z ? Math.max(1, Math.round((z - a) / 60000)) : 0;
      return `<details class="dv-ss" ${i ? '' : 'open'}><summary><b>زيارة ${S.length - i}</b><span>${a ? new Date(a).toLocaleDateString('ar-SA', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + tm(x.hs[0].at) : ''}</span><span>⏱ ${mins} د</span><span>${esc(SRC[x.src] || x.src || '')}</span><span>${x.hs.filter(h => !String(h.page).startsWith('ev:')).length} صفحة${x.hs.some(h => String(h.page).startsWith('ev:')) ? ' · 👆 ' + x.hs.filter(h => String(h.page).startsWith('ev:')).length : ''}</span></summary><ol class="dv-j">${x.hs.map(h => `<li><span>${pg(h)}</span><small>${tm(h.at)}</small></li>`).join('')}</ol></details>`; }).join('') : '<p class="hint">مفيش صفحات متسجلة.</p>';
    // كلّم مين وكان عايز إيه
    const box = $('#dvCT', ov), out = [];
    for (const id of (Array.isArray(v.chats) ? v.chats : []).slice(-10)) { try { const d = await F.getDoc(F.doc(c.db, 'chats', id)); if (!d.exists()) continue; const ch = d.data(), M = ch.msgs || [], cm = M.filter(m => m.from === 'c'), by = [...new Set(M.filter(m => m.from === 's').map(m => m.by).filter(Boolean))];
      out.push(`<div class="dv-ct"><div><b>💬 محادثة</b> <small>${esc(ch.name || '')} · ${M.length} رسالة</small></div><p>${cm.slice(0, 3).map(m => esc((m.text || (m.file ? '📎 ملف' : '')).slice(0, 160))).join('<br>') || '—'}</p><small>${by.length ? 'رد عليه: <b>' + esc(by.join('، ')) + '</b>' : 'لسه محدش رد'}</small> <a class="btn btn-ghost sm" href="portal.html#chats">فتح</a></div>`); } catch (e) { } }
    for (const code of (Array.isArray(v.tickets) ? v.tickets : []).slice(-10)) { try { const d = await F.getDoc(F.doc(c.db, 'tickets', code)); if (!d.exists()) continue; const t = d.data();
      out.push(`<div class="dv-ct"><div><b>🎫 طلب ${esc(code)}</b> <small>${esc(t.dept || '')}${t.city ? ' · ' + esc(t.city) : ''} · ${esc(t.status || '')}</small></div><p>${esc((t.msg || '').slice(0, 260)) || '—'}</p><a class="btn btn-ghost sm" href="portal.html#support">فتح</a></div>`); } catch (e) { } }
    if (out.length) box.innerHTML = out.join('');
    else if ((v.chats || []).length || (v.tickets || []).length) box.innerHTML = '<p class="hint" style="margin:0">المحادثات أو الطلبات دي اتمسحت.</p>';
  } catch (e) { $('#dvJ', ov).innerHTML = `<p class="hint">${esc(e.message)}</p>`; }
}


/* ---------- العملاء المحتملين (طلبات + محادثات) ---------- */
/* ---------- v16.4: 👥 العملاء — كل اللي ساب اسمه ورقمه، مجمّعين بالرقم + تصدير Excel ---------- */
const phKey = p => { p = String(p || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); return p.length >= 9 ? p.slice(-9) : ''; };
const phNice = p => { const k = phKey(p); return k ? '0' + k : String(p || ''); };
const SRCN = { direct: 'مباشر', google: 'جوجل', instagram: 'إنستجرام', tiktok: 'تيك توك', snapchat: 'سناب شات', x: 'X / تويتر', twitter: 'X / تويتر', facebook: 'فيسبوك', whatsapp: 'واتساب', youtube: 'يوتيوب', linkedin: 'لينكدإن', other: 'موقع آخر', qr: 'QR', app: 'التطبيق' };
async function vLeads(mp, c) {
  const F = c.F, esc = c.esc;
  mp.innerHTML = `<h2>👥 العملاء</h2><p class="desc">كل اللي ساب اسمه ورقمه من الشات أو طلب الخدمة أو التقييمات أو حسابه — متجمّعين بالرقم من غير تكرار، ومعاهم أجهزتهم وزياراتهم. صدّرهم Excel للعروض والدعاية.</p>
  <div class="cu-bar"><input id="lq" class="in" placeholder="بحث: اسم، جوال، مدينة، خدمة…"><select id="lsv" class="in"><option value="">كل الخدمات</option></select><select id="lct" class="in"><option value="">كل المدن</option></select><select id="lpd" class="in"><option value="">كل الفترات</option><option value="7">آخر ٧ أيام</option><option value="30">آخر ٣٠ يوم</option><option value="90">آخر ٣ شهور</option><option value="365">آخر سنة</option></select><button class="btn btn-red sm" id="lx">📥 تصدير Excel</button></div>
  <div class="cu-sum" id="lsum"></div><div id="ll"><p class="empty">جارٍ التحميل…</p></div>`;
  const M = new Map(), get = (ph, name) => { const k = phKey(ph); if (!k) return null; let x = M.get(k); if (!x) { x = { k, phone: phNice(ph), names: new Map(), city: '', district: '', country: '', svcs: new Set(), src: new Set(), first: 0, last: 0, visits: 0, devices: new Set(), chats: [], tickets: [], reviews: [], acct: false, email: '', notes: [] }; M.set(k, x); } if (name) { const n = String(name).trim(); if (n) x.names.set(n, (x.names.get(n) || 0) + 1); } return x; };
  const ms = t => t && t.toMillis ? t.toMillis() : t && t.seconds ? t.seconds * 1000 : typeof t === 'number' ? t : 0;
  const see = (x, t) => { t = ms(t); if (!t) return; if (!x.first || t < x.first) x.first = t; if (t > x.last) x.last = t; };
  const svcName = id => { const s = (c.D().services || []).find(z => z.id === id); return s ? s.title : id; };
  const load = async (col, ord, fn) => { try { (await F.getDocs(ord ? F.query(F.collection(c.db, col), F.orderBy(ord, 'desc'), F.limit(1000)) : F.query(F.collection(c.db, col), F.limit(1000)))).forEach(d => fn({ id: d.id, ...d.data() })); } catch (e) { } };
  await Promise.all([
    load('tickets', 'at', t => { const x = get(t.phone, t.name); if (!x) return; x.tickets.push({ code: t.code || t.id, dept: t.dept, msg: t.msg, status: t.status, at: ms(t.at) }); if (t.dept) x.svcs.add(t.dept); if (t.city && !x.city) x.city = t.city; see(x, t.at); x.src.add('طلب خدمة'); }),
    load('chats', 'upd', ch => { const x = get(ch.phone, ch.name); if (!x) return; const cm = (ch.msgs || []).filter(m => m.from === 'c'), sm = (ch.msgs || []).filter(m => m.from === 's'); x.chats.push({ id: ch.id, first: (cm[0] || {}).text || '', n: (ch.msgs || []).length, by: [...new Set(sm.map(m => m.by).filter(Boolean))].join('، '), at: ms(ch.upd || ch.at) }); see(x, ch.upd || ch.at); (ch.msgs || []).forEach(m => see(x, m.at)); x.src.add('محادثة'); }),
    load('reviews', 'at', r => { const x = get(r.phone, r.name); if (!x) return; x.reviews.push({ stars: r.stars, text: r.text, svc: r.svc }); if (r.svc) x.svcs.add(r.svc); see(x, r.at); x.src.add('تقييم'); }),
    load('customers', '', u => { const x = get(u.phone, u.name); if (!x) return; x.acct = true; if (u.email) x.email = u.email; if (u.city && !x.city) x.city = u.city; see(x, u.upd); x.src.add('حساب عميل'); }),
    load('visitors', 'last', v => { const x = get(v.phone, v.name); if (!x) return; x.devices.add(v.id); x.visits += +v.visits || 1; if (!x.city && v.city) x.city = v.city; if (!x.country && v.country) x.country = v.country; if (v.src0 || v.src) x.src.add(SRCN[v.src0 || v.src] || v.src0 || v.src); see(x, v.first); see(x, v.last); })]);
  const L = [...M.values()].map(x => { const nm = [...x.names.entries()].sort((a, b) => b[1] - a[1])[0]; x.name = nm ? nm[0] : '—'; x.svcL = [...x.svcs].map(svcName); return x; }).sort((a, b) => b.last - a.last);
  const fill = (sel, arr) => { [...new Set(arr.filter(Boolean))].sort().forEach(v => { const o = document.createElement('option'); o.value = o.textContent = v; $(sel, mp).appendChild(o); }); };
  fill('#lsv', L.flatMap(x => x.svcL)); fill('#lct', L.map(x => x.city));
  const fdate = t => t ? new Date(t).toLocaleDateString('ar-SA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  let R = [];
  const paint = () => {
    const q = $('#lq', mp).value.trim().toLowerCase(), sv = $('#lsv', mp).value, ct = $('#lct', mp).value, pd = +$('#lpd', mp).value || 0, lim = pd ? Date.now() - pd * 864e5 : 0;
    R = L.filter(x => (!sv || x.svcL.includes(sv)) && (!ct || x.city === ct) && (!lim || x.last >= lim) && (!q || [x.name, x.phone, x.city, x.email, ...x.svcL].join(' ').toLowerCase().includes(q)));
    $('#lsum', mp).innerHTML = `<span><b>${R.length}</b> عميل</span><span><b>${R.filter(x => x.chats.length).length}</b> كلّموا الشات</span><span><b>${R.filter(x => x.tickets.length).length}</b> طلبوا خدمة</span><span><b>${R.filter(x => x.devices.size).length}</b> متربطين بأجهزة</span>`;
    $('#ll', mp).innerHTML = R.length ? `<div class="cu-tbl"><div class="cu-r cu-hd"><span>العميل</span><span>المدينة</span><span>مهتم بـ</span><span>جه منين</span><span>أول تواصل</span><span>آخر تواصل</span><span>نشاطه</span><span></span></div>${R.map((x, i) => `<div class="cu-r" data-i="${i}"><span><b>${esc(x.name)}</b><small dir="ltr">${esc(x.phone)}</small></span><span>${esc(x.city || '—')}</span><span class="cu-sv">${x.svcL.slice(0, 3).map(v => `<em>${esc(v)}</em>`).join('') || '—'}</span><span>${esc([...x.src].join('، '))}</span><span>${fdate(x.first)}</span><span>${fdate(x.last)}</span><span class="cu-ac">${x.visits ? `👁 ${x.visits}` : ''}${x.chats.length ? ` 💬 ${x.chats.length}` : ''}${x.tickets.length ? ` 🎫 ${x.tickets.length}` : ''}${x.reviews.length ? ' ⭐' : ''}</span><span class="cu-bt"><a class="btn btn-ghost sm" href="tel:${esc(x.phone)}" title="اتصال">📞</a><a class="btn btn-ghost sm" target="_blank" rel="noopener" href="https://wa.me/966${esc(x.k)}" title="واتساب">🟢</a></span></div>`).join('')}</div>` : '<p class="empty">لسه مفيش عملاء بالفلتر ده.</p>';
  };
  $$('#lq,#lsv,#lct,#lpd', mp).forEach(e => e.oninput = e.onchange = paint);
  $('#ll', mp).onclick = e => { if (e.target.closest('a')) return; const r = e.target.closest('.cu-r[data-i]'); if (r) cuDetail(c, R[+r.dataset.i], fdate); };
  $('#lx', mp).onclick = async () => {
    const { xlsx, download } = await import('./xlsx.js?v=16.5');
    const rows = [['الاسم', 'الجوال', 'واتساب', 'المدينة', 'الدولة', 'الإيميل', 'الخدمات اللي مهتم بيها', 'جه منين', 'أول تواصل', 'آخر تواصل', 'عدد الزيارات', 'عدد المحادثات', 'عدد طلبات الخدمة', 'آخر طلب', 'المهندس اللي رد', 'عنده حساب', 'كل الأسماء اللي كتبها']];
    R.forEach(x => { const tk = x.tickets.sort((a, b) => b.at - a.at)[0], ch = x.chats.sort((a, b) => b.at - a.at)[0]; rows.push([x.name, x.phone, 'https://wa.me/966' + x.k, x.city, x.country, x.email, x.svcL.join('، '), [...x.src].join('، '), x.first ? new Date(x.first).toLocaleDateString('en-GB') : '', x.last ? new Date(x.last).toLocaleDateString('en-GB') : '', x.visits, x.chats.length, x.tickets.length, tk ? [tk.dept, tk.msg].filter(Boolean).join(' — ').slice(0, 300) : (ch ? ch.first.slice(0, 300) : ''), ch ? ch.by : '', x.acct ? 'نعم' : '', [...x.names.keys()].join(' / ')]); });
    download(xlsx(rows, { sheet: 'العملاء', widths: [22, 14, 26, 14, 14, 24, 34, 22, 13, 13, 11, 11, 13, 50, 18, 10, 30] }), `Alshomrani-Customers-${new Date().toISOString().slice(0, 10)}.xlsx`);
    c.toast(`اتصدّر ${R.length} عميل ✓`);
  };
  paint();
}
function cuDetail(c, x, fdate) {
  const esc = c.esc, ov = document.createElement('div'); ov.className = 'dv-ov';
  const dt = t => t ? new Date(t).toLocaleString('ar-SA') : '—';
  ov.innerHTML = `<div class="dv-m"><header><h3>👤 ${esc(x.name)}</h3><a class="btn btn-ghost sm" href="tel:${esc(x.phone)}">📞 اتصال</a><a class="btn btn-ok sm" target="_blank" rel="noopener" href="https://wa.me/966${esc(x.k)}">🟢 واتساب</a><button class="x" aria-label="إغلاق">✕</button></header>
  <div class="dv-sec"><div class="dv-g"><div><small>الجوال</small><b dir="ltr">${esc(x.phone)}</b></div><div><small>المدينة</small><b>${esc(x.city || '—')}</b></div><div><small>الإيميل</small><b>${esc(x.email || '—')}</b></div><div><small>أول تواصل</small><b>${fdate(x.first)}</b></div><div><small>آخر تواصل</small><b>${fdate(x.last)}</b></div><div><small>الزيارات / الأجهزة</small><b>${x.visits} / ${x.devices.size}</b></div></div>
  ${x.names.size > 1 ? `<p class="hint" style="margin:10px 0 0">كتب اسمه بأكتر من شكل: ${esc([...x.names.keys()].join(' / '))}</p>` : ''}</div>
  <div class="dv-sec"><h4>🎯 مهتم بـ</h4><div class="dv-links">${x.svcL.map(v => `<span class="chip">${esc(v)}</span>`).join('') || '<span class="hint">—</span>'}</div></div>
  ${x.tickets.length ? `<div class="dv-sec"><h4>🎫 طلبات الخدمة</h4><ol class="dv-j">${x.tickets.map(t => `<li><span><b>${esc(t.code)}</b> · ${esc(t.dept || '')}${t.msg ? ' — ' + esc(t.msg.slice(0, 140)) : ''}</span><small>${esc(t.status || '')} · ${dt(t.at)}</small></li>`).join('')}</ol><a class="btn btn-ghost sm" href="portal.html#support" style="margin-top:8px">فتح الطلبات</a></div>` : ''}
  ${x.chats.length ? `<div class="dv-sec"><h4>💬 المحادثات</h4><ol class="dv-j">${x.chats.map(h => `<li><span>${esc((h.first || '').slice(0, 120) || '—')}${h.by ? ` <small>· رد عليه: ${esc(h.by)}</small>` : ' <small>· لسه محدش رد</small>'}</span><small>${h.n} رسالة · ${dt(h.at)}</small></li>`).join('')}</ol><a class="btn btn-ghost sm" href="portal.html#chats" style="margin-top:8px">فتح المحادثات</a></div>` : ''}
  ${x.reviews.length ? `<div class="dv-sec"><h4>⭐ تقييماته</h4><ol class="dv-j">${x.reviews.map(r => `<li><span>${'★'.repeat(+r.stars || 0)} ${esc((r.text || '').slice(0, 140))}</span><small>${esc(r.svc || '')}</small></li>`).join('')}</ol></div>` : ''}</div>`;
  document.body.appendChild(ov); ovAuto(ov); ov.onclick = e => { if (e.target === ov || e.target.closest('.x')) ov.remove(); };
}

function vSound(mp, c) {
  const D = c.D(); D.sound = Object.assign({ s: 'mouse', v: 0.7, site: true, app: true }, D.sound || {}); const o = D.sound;
  const upd = () => { c.dirty(); sndCfg(o); };
  mp.innerHTML = `<h2>الأصوات</h2><p class="desc">صوت الضغط على الأزرار في الموقع والبوابة والتطبيق. اضغط ▶ تسمع، واختار الصوت، وبعدين «حفظ ونشر» — بيتطبق على كل الزوار والموظفين.</p>
  <div class="card" style="display:grid;gap:14px">
    <label class="switch"><input type="checkbox" id="sdSite" ${o.site !== false ? 'checked' : ''}><span></span> صوت الضغط في <b>الموقع</b></label>
    <label class="switch"><input type="checkbox" id="sdApp" ${o.app !== false ? 'checked' : ''}><span></span> صوت الضغط في <b>البوابة والتطبيق ولوحة التحكم</b></label>
    <div class="fld"><label>علو الصوت: <b id="sdVv">${Math.round(o.v * 100)}%</b></label><input type="range" id="sdV" min="0.1" max="1.5" step="0.05" value="${o.v}" data-nosnd></div>
  </div>
  <div class="snd-grid" data-nosnd>${Object.entries(SOUNDS).map(([k, x]) => `<div class="snd-card ${o.s === k ? 'on' : ''}" data-k="${k}"><button type="button" class="snd-play" data-p="${k}" aria-label="اسمع">▶</button><b>${x.ar}</b><button type="button" class="btn sm ${o.s === k ? 'btn-red' : 'btn-ghost'}" data-pick="${k}">${o.s === k ? '✓ المختار' : 'اختار'}</button></div>`).join('')}</div>
  <p class="hint">أي زائر يقدر يكتم الصوت عنده من زرار الكتم، ده مش بيأثر على الباقيين.</p>`;
  mp.onclick = e => { const p = e.target.closest('[data-p]'); if (p) { play(p.dataset.p, o.v); return; } const k = e.target.closest('[data-pick]'); if (k) { o.s = k.dataset.pick; upd(); play(o.s, o.v); vSound(mp, c); c.toast('اتختار — اضغط حفظ ونشر'); } };
  $('#sdSite').onchange = e => { o.site = e.target.checked; upd(); };
  $('#sdApp').onchange = e => { o.app = e.target.checked; upd(); };
  $('#sdV').oninput = e => { o.v = +e.target.value; $('#sdVv').textContent = Math.round(o.v * 100) + '%'; };
  $('#sdV').onchange = () => { upd(); play(o.s, o.v); };
}
export const VIEWS = { sound: vSound, design: vDesign, video: vVideo, layout: vLayout, en: vEn, stats: (mp, c) => vStats(mp, c), leads: vLeads };
