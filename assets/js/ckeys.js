// v19.50: ربط العميل أوتوماتيك برقم الهوية (المسجّل بالرخصة) أو برقم الرخصة
// لكل رقم «مفتاح» مشفّر (SHA-256) في clientKeys/{key} = { nos: [أرقام العملاء] } — العميل بيقدر يجيب مفتاح بعينه بس (من غير قايمة)
// الإشراف بيحدّث المفاتيح لوحده من بيانات العملاء (meta/ckeys = آخر نسخة علشان يكتب اللي اتغيّر بس)
const toEn = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
export const normId = s => { const d = toEn(s).replace(/\D/g, ''); return d.length >= 8 && d.length <= 12 ? d : ''; };
export const normLic = s => { const d = toEn(s).replace(/\D/g, '').replace(/^0+/, ''); return d.length >= 3 ? d : ''; };
export async function keyOf(kind, v) { if (!v) return '';
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`shmr-ck|${kind}|${v}`));
  return kind + Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('').slice(0, 40); }
const idsOf = c => String(c.idNo || '').split(/[\/،,\s]+/).map(normId).filter(Boolean);
const licsOf = c => (c.licenses || []).map(l => normLic(l.no)).filter(Boolean);
export async function clientKeys(c) { const K = []; for (const v of idsOf(c)) K.push(await keyOf('i', v)); for (const v of licsOf(c)) K.push(await keyOf('l', v)); return [...new Set(K)]; }

let busy = null;
export function syncKeys(F, db, clients) { if (busy) return busy; busy = (async () => { try {
  const M = {}; for (const c of clients || []) { if (c.no == null) continue; for (const k of await clientKeys(c)) (M[k] = M[k] || []).push(+c.no); }
  Object.values(M).forEach(a => a.sort((x, y) => x - y));
  let P = {}; try { const s = await F.getDoc(F.doc(db, 'meta', 'ckeys')); if (s.exists()) P = s.data().m || {}; } catch (e) { return 0; }
  const ops = []; Object.entries(M).forEach(([k, nos]) => { if (JSON.stringify(P[k] || []) !== JSON.stringify(nos)) ops.push(wb => wb.set(F.doc(db, 'clientKeys', k), { nos, at: Date.now() })); });
  Object.keys(P).forEach(k => { if (!M[k]) ops.push(wb => wb.delete(F.doc(db, 'clientKeys', k))); });
  if (!ops.length) return 0;
  for (let i = 0; i < ops.length; i += 400) { const wb = F.writeBatch(db); ops.slice(i, i + 400).forEach(o => o(wb)); await wb.commit(); }
  await F.setDoc(F.doc(db, 'meta', 'ckeys'), { m: M, at: Date.now() });
  return ops.length; } catch (e) { console.warn('ckeys', e); return 0; } finally { setTimeout(() => busy = null, 0); } })(); return busy; }

// العميل: يدوّر على المفتاح ويربط حسابه (القواعد بتتأكد إن الأرقام هي نفس اللي في المفتاح)
export async function autoLink(F, uid, kind, raw) {
  const v = kind === 'i' ? normId(raw) : normLic(raw); if (!v) return { err: 'bad' };
  const key = await keyOf(kind, v); const s = await F.getDoc(F.doc(F.db, 'clientKeys', key));
  if (!s.exists() || !(s.data().nos || []).length) return { err: 'none' };
  const nos = s.data().nos;
  await F.updateDoc(F.doc(F.db, 'customers', uid), { clientNo: nos[0], clientNos: nos, linkKey: key, linkVia: kind === 'i' ? 'id' : 'lic', linkAt: Date.now(), linkSeen: false, upd: F.serverTimestamp() });
  return { nos };
}
