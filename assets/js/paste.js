// v19.60: خانة صورة بتقبل «لصق» — من أداة القص (Snipping Tool) أو أي صورة منسوخة (Ctrl+V) · سحب وإفلات · أو اختيار ملف
// الاستخدام: pasteZone(inputFile) — الكود اللي بيقرا input.files[0] بيفضل زي ما هو
export function pasteZone(inp) {
  if (!inp || inp._pz) return; inp._pz = 1; inp.hidden = true;
  const z = document.createElement('div'); z.className = 'pz'; z.tabIndex = 0;
  z.innerHTML = `<div class="pz-in"><span class="pz-ic">📋</span><div><b>الصق الصورة هنا <kbd>Ctrl</kbd> + <kbd>V</kbd></b><small>من أداة القص أو أي صورة منسوخة — أو اسحبها وارميها هنا</small></div></div>
    <div class="pz-b"><button type="button" data-pz="clip">📋 لصق</button><button type="button" data-pz="pick">📁 اختار ملف</button></div>
    <div class="pz-pv" hidden><img alt=""><div><b class="pz-n"></b><button type="button" data-pz="x">✕ شيل الصورة</button></div></div><small class="pz-e"></small>`;
  inp.after(z);
  const $ = s => z.querySelector(s), err = t => { $('.pz-e').textContent = t || ''; };
  const show = f => { const pv = $('.pz-pv'); pv.hidden = false; const im = pv.querySelector('img'); if (im._u) URL.revokeObjectURL(im._u); im._u = im.src = URL.createObjectURL(f); $('.pz-n').textContent = '✓ ' + (f.name || 'صورة'); z.classList.add('has'); err(); };
  const clear = () => { inp.value = ''; $('.pz-pv').hidden = true; z.classList.remove('has'); };
  const set = (f, nm) => { if (!f || !/^image\//.test(f.type)) return err('ده مش صورة'); const file = new File([f], nm || f.name || `لقطة-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.png`, { type: f.type });
    try { const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; } catch (e) { return err('المتصفح ده مش بيدعم اللصق — اختار الملف'); }
    show(file); z.classList.add('pop'); setTimeout(() => z.classList.remove('pop'), 500); };
  inp.addEventListener('change', () => inp.files[0] ? show(inp.files[0]) : clear());
  const onPaste = e => { if (!z.isConnected) { document.removeEventListener('paste', onPaste); return; } if (z.closest('[hidden]')) return;
    const L = [...((e.clipboardData && e.clipboardData.items) || [])], im = L.find(i => i.kind === 'file' && /^image\//.test(i.type)); if (!im) return;
    const t = e.target, txt = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type !== 'file')); if (txt && L.some(i => i.kind === 'string')) return; // لصق كلام في خانة كتابة
    e.preventDefault(); set(im.getAsFile()); };
  document.addEventListener('paste', onPaste);
  z.addEventListener('click', async e => { const b = e.target.closest('[data-pz]'); if (!b) return; const k = b.dataset.pz;
    if (k === 'pick') return inp.click(); if (k === 'x') return clear();
    if (k === 'clip') { if (!navigator.clipboard || !navigator.clipboard.read) return err('دوس Ctrl + V على طول بعد ما تقص الصورة');
      try { const items = await navigator.clipboard.read(); for (const it of items) { const ty = it.types.find(t => /^image\//.test(t)); if (ty) return set(await it.getType(ty)); } err('مفيش صورة منسوخة — قص الصورة الأول وبعدين دوس لصق'); }
      catch (x) { err('اسمح بالوصول للحافظة، أو دوس Ctrl + V'); } } });
  z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('drag'); });
  z.addEventListener('dragleave', () => z.classList.remove('drag'));
  z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('drag'); const f = [...(e.dataTransfer.files || [])].find(f => /^image\//.test(f.type)); if (f) set(f, f.name); else err('ارمي صورة بس'); });
}
