// v16.9: إعلان «سجّل دخولك لمتابعة مشروعك» — بيظهر للعميل اللي جه من صفحة حجز الإشراف (ومعاه «تجاهل»)
(() => {
  const g = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, s = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const fromBook = /[?&]from=book\b/.test(location.search) || g('sh.bookAd') === '1';
  if (!fromBook || g('sh.adNo') === '1' || g('sh.cust')) return;
  const en = (document.documentElement.lang || '') === 'en';
  const css = `.bk-ad{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:18px;background:rgba(10,11,14,.55);backdrop-filter:blur(4px);animation:bkF .3s ease}
  .bk-ad .bx{width:min(420px,100%);background:#fff;color:#16171A;border-radius:22px;padding:24px 20px 18px;text-align:center;box-shadow:0 30px 70px -20px rgba(0,0,0,.5);animation:bkU .35s cubic-bezier(.2,.8,.2,1);font-family:inherit}
  .bk-ad .ic{width:64px;height:64px;margin:0 auto 10px;border-radius:18px;background:#fde8e8;display:grid;place-items:center;font-size:32px}
  .bk-ad h3{margin:0 0 6px;font-size:19px;line-height:1.5}.bk-ad p{margin:0 0 16px;color:#5B5D66;font-size:14px;line-height:1.7}
  .bk-ad a,.bk-ad button{display:block;width:100%;font:inherit;font-weight:800;padding:13px;border-radius:14px;text-decoration:none;cursor:pointer;margin-top:8px;border:0}
  .bk-ad a{background:#E1262B;color:#fff;box-shadow:0 12px 26px -12px rgba(225,38,43,.8)}.bk-ad button{background:#f3f1ec;color:#5B5D66}
  @keyframes bkF{from{opacity:0}}@keyframes bkU{from{transform:translateY(24px);opacity:0}}`;
  const show = () => {
    if (location.hash.startsWith('#/account') || location.hash.startsWith('#/my')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const d = document.createElement('div'); d.className = 'bk-ad'; d.setAttribute('role', 'dialog');
    d.innerHTML = `<div class="bx"><div class="ic">📂</div><h3>${en ? 'Follow your project step by step' : 'عايز تتابع مشروعك خطوة بخطوة؟'}</h3><p>${en ? 'Sign in to see your supervision reports, project files and talk to your engineer.' : 'سجّل دخولك في الموقع الآن، وشوف تقارير الإشراف وملفات مشروعك وكلّم المهندس من جوالك.'}</p><a href="#/account" data-go>${en ? 'Sign in now' : 'سجّل الآن'}</a><button type="button" data-no>${en ? 'Skip' : 'تجاهل'}</button></div>`;
    document.body.appendChild(d);
    d.onclick = e => { if (e.target.closest('[data-go]')) { s('sh.bookAd', '0'); d.remove(); } else if (e.target.closest('[data-no]') || e.target === d) { s('sh.adNo', '1'); s('sh.bookAd', '0'); d.remove(); } };
  };
  setTimeout(show, 1800);
})();
