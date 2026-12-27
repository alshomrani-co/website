// v17.2: جرس الإشعارات + التنبيه في نص الصفحة في أي صفحة للموظفين (المساحة · المعماري · لوحة التحكم)
import * as F from './fb.js?v=20.74';
import { mountBell } from './sup-task.js?v=20.74';
let ctx = null;
function ensure() { if (!ctx) return; const who = document.querySelector('.who'); let sl = document.getElementById('bellS');
  if (!sl) { sl = document.createElement('span'); sl.id = 'bellS'; if (who) who.prepend(sl); else { sl.className = 'bell-fl'; document.body.appendChild(sl); } }
  else if (who && sl.classList.contains('bell-fl')) { sl.className = ''; who.prepend(sl); } // v19.90: الجرس يطلع فوق في الهيدر أول ما يتبني (مايفضلش عايم تحت)
  else if (who && !who.contains(sl)) who.prepend(sl);
  if (!sl.firstChild) mountBell(sl, ctx); }
F.onAuthStateChanged(F.auth, async u => {
  ctx = null; if (!u) return; let isOwner = false; try { isOwner = await F.ownerOf(u.uid); } catch (e) { }
  let emp = null; if (!isOwner) { try { const s = await F.getDoc(F.doc(F.db, 'employees', u.uid)); if (s.exists()) emp = s.data(); } catch (e) { } if (!emp || emp.active === false) return; }
  ctx = { F, db: F.db, me: u, emp, isOwner }; ensure();
});
new MutationObserver(() => ensure()).observe(document.documentElement, { childList: true, subtree: true });
