// v19.17: الإرسال للعميل — «📱 رقم العميل» أو «👥 جروب / محادثة تانية» (واتساب بيفتح قايمة المحادثات وتختار الجروب)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const waNo = p => { const d = String(p || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''); return d ? '966' + d.replace(/^966/, '').replace(/^0/, '') : ''; };
// رقم ⇒ محادثة العميل على طول · من غير رقم ⇒ واتساب بيفتح قايمة المحادثات (الجروبات منها)
export const url = (phone, text) => phone ? `https://wa.me/${waNo(phone)}?text=${encodeURIComponent(text)}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
export function html(id, { phone = '', group = '' } = {}) { const g = !String(phone).replace(/\D/g, '') && !!group;
  return `<div class="wt" id="${id}"><div class="seg wt-seg"><button type="button" data-wt="p" class="${g ? '' : 'on'}">📱 رقم العميل</button><button type="button" data-wt="g" class="${g ? 'on' : ''}">👥 جروب / محادثة تانية</button></div><small class="wt-h" ${g ? '' : 'hidden'}>واتساب هيفتح قايمة المحادثات — اختار ${group ? `الجروب: <b>${esc(group)}</b>` : 'الجروب أو المحادثة'}</small></div>`; }
// بيرجّع دالة: 'g' لو الجروب متختار · و onChange(v) لإخفاء/إظهار خانة الرقم
export function bind(root, id, onChange) { const el = root.querySelector('#' + id); if (!el) return () => 'p'; let v = el.querySelector('.on') ? el.querySelector('.on').dataset.wt : 'p';
  el.onclick = e => { const b = e.target.closest('[data-wt]'); if (!b) return; v = b.dataset.wt; el.querySelectorAll('[data-wt]').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('.wt-h').hidden = v !== 'g'; onChange && onChange(v); };
  onChange && onChange(v); return () => v; }
