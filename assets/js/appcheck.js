// v20.81: Firebase App Check (reCAPTCHA v3) — بيثبت إن الطلبات جاية من موقعنا نفسه
// مفتاح الموقع (Site key) في config.js → APPCHECK_SITE_KEY. لو فاضي: مفيش أي حاجة بتتغيّر والموقع شغال زي ما هو
// القفل (Enforce) بيتعمل من Firebase Console بس — طول ما هو مش مفعّل محدش بيتمنع، Firebase بيعدّ بس
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js';
let M = null, KEY = '';
export async function load(key) {
  KEY = typeof key === 'string' ? key.trim() : '';
  if (!KEY) return null;
  try {
    // لو الملف اتأخر أكتر من 4 ثواني نكمّل من غيره (الموقع مايقفش)
    M = await Promise.race([import(SDK), new Promise(r => setTimeout(() => r(null), 4000))]);
    if (M && !document.getElementById('ac-css')) { const s = document.createElement('style'); s.id = 'ac-css'; s.textContent = '.grecaptcha-badge{visibility:hidden!important}'; document.head.appendChild(s); }
  } catch (e) { console.warn('appcheck load', e); M = null; }
  return M;
}
export function attach(app) {
  if (!M || !KEY || !app) return null;
  try { return M.initializeAppCheck(app, { provider: new M.ReCaptchaV3Provider(KEY), isTokenAutoRefreshEnabled: true }); }
  catch (e) { console.warn('appcheck', e); return null; }
}
