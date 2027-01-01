// اتصال Firebase المشترك بين الموقع وبوابة الموظفين ولوحة التحكم
import * as CFG from '../../config.js?v=20.94';
const { firebaseConfig, OWNER_UID, EMAIL_DOMAIN } = CFG;
export const OWNER_UIDS = [OWNER_UID, ...((CFG.OWNER_UIDS || []).filter(Boolean))];
export const isOwnerUid = uid => !!uid && OWNER_UIDS.includes(uid);
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, setPersistence, indexedDBLocalPersistence, browserSessionPersistence, updatePassword, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, sendPasswordResetEmail, updateProfile, EmailAuthProvider, linkWithCredential, fetchSignInMethodsForEmail, reauthenticateWithCredential, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { persistentLocalCache, persistentMultipleTabManager, initializeFirestore, doc, getDoc, setDoc as _setDoc, updateDoc as _updateDoc, deleteDoc as _deleteDoc, addDoc as _addDoc, collection, getDocs, query, where, orderBy, limit, onSnapshot, serverTimestamp, arrayUnion, Timestamp, increment, runTransaction as _runTransaction, writeBatch as _writeBatch, deleteField, terminate, clearIndexedDbPersistence, FieldPath } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

import * as AC from './appcheck.js?v=20.94';
export const app = initializeApp(firebaseConfig);
// v20.81: App Check (لو مفتاحه متحط في config.js) — قبل Auth و Firestore
await AC.load(CFG.APPCHECK_SITE_KEY); AC.attach(app);
export const auth = getAuth(app);
// الاتصال بيتحوّل لوحده لطريقة بديلة لو المتصفح (زي متصفح واتساب الداخلي) قاطع الاتصال المباشر
// ذاكرة محلية دائمة: البيانات اللي اتفتحت قبل كده بتفتح فوراً وبتشتغل حتى لو النت ضعيف
function mkDb() { try { return initializeFirestore(app, { experimentalAutoDetectLongPolling: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); } catch (e) { return initializeFirestore(app, { experimentalAutoDetectLongPolling: true }); } }
export const db = mkDb();
export { reauthenticateWithCredential, reauthenticateWithPopup, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, sendPasswordResetEmail, updateProfile, EmailAuthProvider, linkWithCredential, fetchSignInMethodsForEmail };
export { OWNER_UID, EMAIL_DOMAIN, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, setPersistence, indexedDBLocalPersistence, browserSessionPersistence, updatePassword,
  doc, getDoc, collection, getDocs, query, where, orderBy, limit, onSnapshot, serverTimestamp, arrayUnion, Timestamp, increment, deleteField, FieldPath };
// v19.3: «👁 شوف كموظف» — المالك بيتفرّج بس: أي كتابة بتترفض في وضع المراقبة
export const viewAs = () => { try { return sessionStorage.getItem('sh.viewAs') || ''; } catch (e) { return ''; } };
const roErr = () => { const e = new Error('👁 وضع المراقبة — عرض فقط'); e.code = 'view-only'; return e; };
const ro = f => (...a) => viewAs() ? Promise.reject(roErr()) : f(...a);
// v19.82: «نبضة» — أي إجراء بيتحفظ في الموقع بيبعت إشارة صغيرة (pulse/all)، وكل الشاشات المفتوحة بتعمل رفرش لوحدها علشان تبان آخر حاجة
// (مش وقت الكتابة أو نافذة مفتوحة أو تعديل مش محفوظ — ساعتها بيظهر شريط «🔄 فيه تحديث جديد»)
const NOPULSE = new Set(['pulse', 'presence', 'visitors', 'stats', 'botlogs', 'pushTokens', 'chats', 'chatmedia', 'chatMeta', 'notifs', 'clientKeys', 'employees', 'svNotes', 'svNoteMeta', 'fiNotes', 'fiNoteMeta', 'customers', 'actlog', 'archiveLog', 'secrets', 'pwReset']);
let _pT = 0, _pQ = null;
const colOf = r => { try { return String(r && r.path || '').split('/')[0]; } catch (e) { return ''; } };
function bump(cols) { const c = [...new Set(cols)].filter(x => x && !NOPULSE.has(x) && !(x === 'meta')); const u = auth.currentUser; if (!c.length || !u) return;
  _pQ = [...new Set([...(_pQ || []), ...c])]; const now = Date.now(), wait = Math.max(0, _pT + 4000 - now);
  if (bump.t) return; bump.t = setTimeout(() => { bump.t = 0; _pT = Date.now(); const cc = (_pQ || []).slice(0, 6).join(','); _pQ = null;
    _setDoc(doc(db, 'pulse', 'all'), { at: Date.now(), by: u.uid, c: cc }).catch(() => { }); }, wait + 300); }
const wr = f => (...a) => { if (viewAs()) return Promise.reject(roErr()); return f(...a).then(r => { bump([colOf(a[0])]); return r; }); };
export const setDoc = wr(_setDoc), updateDoc = wr(_updateDoc), deleteDoc = wr(_deleteDoc), addDoc = wr(_addDoc), runTransaction = ro(_runTransaction);
export const writeBatch = (...a) => { const b = _writeBatch(...a); if (viewAs()) { b.commit = () => Promise.reject(roErr()); return b; }
  const C = []; ['set', 'update', 'delete'].forEach(k => { const f = b[k].bind(b); b[k] = (r, ...x) => { C.push(colOf(r)); return f(r, ...x); }; });
  const cm = b.commit.bind(b); b.commit = () => cm().then(r => { bump(C); return r; }); return b; };
// الاستماع: لو حد تاني عمل إجراء ⇒ رفرش هادي (بيرجع لنفس المكان في الصفحة)
(function live() { if (typeof window === 'undefined' || window.__shLive) return; window.__shLive = 1;
  try { const k = 'sh.ly.' + location.pathname + location.hash, y = +sessionStorage.getItem(k); if (y) { sessionStorage.removeItem(k); const go = () => scrollTo(0, y); setTimeout(go, 600); setTimeout(go, 1600); } } catch (e) { }
  let lastIn = 0, pend = false, bar = null, unsub = null, base = null; const T0 = Date.now();
  addEventListener('input', () => lastIn = Date.now(), true); addEventListener('change', () => lastIn = Date.now(), true);
  const typing = () => { const e = document.activeElement; return !!(e && (e.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(button|submit|checkbox|radio|range|file)$/.test(e.type || '')))); };
  const busy = () => window.SH_noReload === true || (typeof window.SH_dirty === 'function' && window.SH_dirty()) || typing() || Date.now() - lastIn < 180e3
    || document.body.classList.contains('fi-pdf') || [...document.querySelectorAll('.xl-ov,.sh-ov,.va-ov,.pp-ov,.fi-ov,.mf-ov,.xl-box,dialog[open],[role=dialog],#mbBox,.upd-bar')].some(e => !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0);
  const reload = () => { try { if (Date.now() - (+sessionStorage.getItem('sh.lr') || 0) < 45e3) return false; sessionStorage.setItem('sh.lr', Date.now()); sessionStorage.setItem('sh.ly.' + location.pathname + location.hash, String(scrollY | 0)); } catch (e) { } location.reload(); return true; };
  const showBar = () => { if (bar || !document.body) return; bar = document.createElement('button'); bar.type = 'button'; bar.className = 'live-bar'; bar.textContent = '🔄 فيه تحديث جديد — دوس علشان يظهر';
    bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));z-index:99997;background:#1d4ed8;color:#fff;border:0;border-radius:99px;padding:9px 18px;font:inherit;font-weight:800;font-size:13.5px;box-shadow:0 12px 26px -10px rgba(0,0,0,.45);cursor:pointer';
    bar.onclick = () => { try { sessionStorage.removeItem('sh.lr'); } catch (e) { } reload(); }; document.body.appendChild(bar); };
  const tryNow = () => { if (!pend) return; if (document.hidden) return; if (busy()) { showBar(); return; } pend = false; if (!reload()) { pend = true; setTimeout(tryNow, 46e3); } };
  setInterval(tryNow, 15e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(tryNow, 800); });
  onAuthStateChanged(auth, u => { if (unsub) { unsub(); unsub = null; } if (!u) return;
    try { unsub = onSnapshot(doc(db, 'pulse', 'all'), s => { const d = s.exists() ? s.data() : null; if (base == null) { base = d ? d.at || 0 : 0; return; } if (!d) return;
      if ((d.at || 0) <= base) return; base = d.at; if (d.by === u.uid || d.at < T0) return; pend = true; setTimeout(tryNow, 2500); }, () => { }); } catch (e) { } }); })();

// v20.94: «قراءة حيّة» — بدل ما الشاشات تعيد تحميل نفس البيانات من السيرفر كل 15 ثانية (ده اللي كان بيخلّص الحد اليومي المجاني لـ Firebase ويطلّع resource-exhausted)
// مستمع واحد لكل استعلام في الصفحة: أول مرة بيقرا المستندات، وبعد كده بيجيله اللي اتغيّر بس — والنداءات التانية بترجع من غير أي قراءة
const LQ = new Map();
export function liveQ(key, q) {
  let e = LQ.get(key); if (e) return e.ready;
  e = { snap: null, unsub: null }; LQ.set(key, e);
  const view = { get docs() { return e.snap ? e.snap.docs : []; }, get size() { return e.snap ? e.snap.size : 0; }, get empty() { return !e.snap || e.snap.empty; } };
  e.ready = new Promise((res, rej) => { let done = false, tm = 0; const ok = () => { if (done) return; done = true; clearTimeout(tm); res(view); };
    const fail = er => { LQ.delete(key); try { e.unsub && e.unsub(); } catch (x) { } if (!done) { done = true; clearTimeout(tm); rej(er); } };
    try { e.unsub = onSnapshot(q, { includeMetadataChanges: true }, s => { e.snap = s; if (!s.metadata.fromCache) ok(); else if (!tm) tm = setTimeout(ok, 4000); }, fail); } catch (er) { fail(er); } });
  return e.ready;
}
let secondary = null;
export function secondaryAuth() { if (!secondary) { const a = initializeApp(firebaseConfig, 'secondary'); AC.attach(a); secondary = getAuth(a); } return secondary; }

/* اسم المستخدم → إيميل داخلي (نفس كود البصمة حرفياً عشان الحسابات تشتغل في الاتنين) */
export const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
export const normUser = s => toEn(String(s ?? ''))
  .replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[\s_.\-]+/g, '').toLowerCase();
export const USER_OK = /^[a-z0-9ء-ي]{2,24}$/;
export function toEmail(user) {
  const n = normUser(user);
  if (/^[a-z0-9]+$/.test(n)) return n + '@' + EMAIL_DOMAIN;
  let host = n; try { host = new URL('http://' + n + '.x').hostname.slice(0, -2); } catch (e) { }
  return 'u.' + host.replace(/^xn--/, '') + '@' + EMAIL_DOMAIN;
}
// v17.1: لو ذاكرة الجهاز (Safari/الآيفون) اتقفلت وطلّعت failed-precondition: نمسحها ونفتح الصفحة تاني مرة واحدة
let healing = false;
export async function fsHeal() {
  if (healing) return; let n = 0; try { n = +sessionStorage.getItem('sh.fsHeal') || 0; } catch (e) { } if (n >= 1) return; healing = true;
  try { sessionStorage.setItem('sh.fsHeal', String(n + 1)); } catch (e) { }
  try { await terminate(db); } catch (e) { } try { await clearIndexedDbPersistence(db); } catch (e) { }
  try { const L = indexedDB.databases ? await indexedDB.databases() : []; L.filter(d => /firestore/i.test(d.name || '')).forEach(d => { try { indexedDB.deleteDatabase(d.name); } catch (e) { } }); } catch (e) { }
  setTimeout(() => location.reload(), 300);
}
const isCacheErr = e => { const c = String(e && e.code || ''), m = String(e && e.message || ''); return c.includes('failed-precondition') && !/index/i.test(m); };
export function authMsg(e) {
  const c = e && e.code || '';
  if (c === 'view-only') return '👁 وضع المراقبة — عرض فقط';
  if (isCacheErr(e)) { fsHeal(); return 'بنصلّح ذاكرة الجهاز — الصفحة هتفتح تاني لوحدها…'; }
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found') || c.includes('invalid-email')) return 'اسم المستخدم أو كلمة السر غير صحيحة';
  if (c.includes('too-many-requests')) return 'محاولات كثيرة، انتظر دقائق ثم حاول مرة أخرى';
  if (c.includes('network')) return 'لا يوجد اتصال بالإنترنت';
  if (c.includes('weak-password')) return 'كلمة السر لازم تكون ٦ حروف أو أرقام على الأقل';
  if (c.includes('email-already-in-use')) return 'الحساب ده مسجّل قبل كده — جرّب تسجيل الدخول';
  if (c.includes('popup-closed') || c.includes('cancelled-popup')) return 'اتقفلت نافذة جوجل قبل ما التسجيل يخلص';
  if (c.includes('unauthorized-domain')) return 'الدومين ده مش متضاف في Firebase ← Authentication ← Authorized domains';
  if (c.includes('operation-not-allowed')) return 'طريقة التسجيل دي مش متفعّلة في Firebase ← Authentication ← Sign-in method';
  if (c.includes('permission-denied')) return 'مفيش صلاحية — اتأكد إن قواعد الحماية اتحدّثت في Firebase';
  if (c.includes('invalid-argument')) return 'البيانات فيها حاجة مش مقبولة (' + ((e && e.message) || c).slice(0, 120) + ')';
  if (c.includes('resource-exhausted')) return 'الحد اليومي المجاني لقاعدة البيانات (Firebase) خلص النهارده — بيرجع لوحده حوالي الساعة 11 الصبح بتوقيت السعودية';
  if (c.includes('unavailable')) return 'الاتصال بقاعدة البيانات ضعيف — حاول تاني';
  return (e && e.msg) || ('حدث خطأ: ' + (c || (e && e.message) || 'غير معروف')).slice(0, 160);
}

/* ضغط صورة لـ webp/jpeg كـ dataURL */
export function compressImage(file, max = 1600, q = 0.8) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      let d = c.toDataURL('image/webp', q); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', q);
      let qq = q; while (d.length > 850000 && qq > 0.35) { qq -= 0.1; d = c.toDataURL('image/jpeg', qq); }
      res(d); }; im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}

/* وحدات النظام اللي المالك بيحددها لكل موظف */
export const MODULES = {
  basma: { t: 'البصمة', d: 'الحضور والانصراف', href: 'basma/', ic: 'finger' },
  report: { t: 'الإشراف', d: 'العملاء والتقارير الميدانية', href: 'supervision.html', ic: 'clip' },
  survey: { t: 'قسم المساحة', d: 'التقارير المساحية وكروكي القطعة', href: 'survey.html', ic: 'compass' },
  arch: { t: 'قسم المعماري', d: 'التقارير الفنية والتعهدات والنماذج', href: 'arch.html', ic: 'build' },
  inspect: { t: 'قسم الفحص', d: 'فحص العقارات والتقارير الفنية', href: 'inspect.html', ic: 'search' },
  acct: { t: 'قسم المحاسبة', d: 'المطالبات المالية والتحصيل وسندات القبض', href: 'accounting.html', ic: 'coin' }, // v19.51
  struct: { t: 'قسم الإتمام', d: 'طلبات المراحل ومتابعتها', href: 'supervision.html#struct', ic: 'beam' },
  reports: { t: 'كل تقارير المهندسين', d: 'صلاحية مشاهدة تقارير الكل', href: 'supervision.html', ic: 'folder', tile: false },
  support: { t: 'الدعم والمحادثات', d: 'طلبات العملاء والشات المباشر', href: 'portal.html#support', ic: 'chat' },
  cms: { t: 'لوحة التحكم', d: 'تعديل الموقع والإحصائيات', href: 'admin.html', ic: 'gear' }
};

/* المُلّاك: الأساسيين في config.js + اللي اتضافوا من لوحة التحكم (owners/{uid})، والأساسي ممكن يتوقف (ownersOff/{uid}) */
export async function ownerOf(uid) {
  if (!uid) return false;
  try { const s = await getDoc(doc(db, 'owners', uid)); if (s.exists()) return true; } catch (e) { }
  if (!OWNER_UIDS.includes(uid)) return false;
  try { const o = await getDoc(doc(db, 'ownersOff', uid)); return !o.exists(); } catch (e) { return true; }
}

try { addEventListener('unhandledrejection', ev => { if (isCacheErr(ev.reason)) fsHeal(); }); } catch (e) { }
