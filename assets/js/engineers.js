// v20.54: أسماء المهندسين المشرفين — مجموعة engineers في Firestore
// بتتضاف من غرفة التحكم (الموظفين) أو من صفحة التقرير نفسها وبتتثبت على طول
export async function listEng(F, db) {
  try { const s = await F.getDocs(F.collection(db, 'engineers')); return s.docs.map(d => ({ id: d.id, ...d.data() })).filter(e => e.name).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar')); }
  catch (e) { console.warn('engineers', e); return []; }
}
export const cleanName = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 60);
export async function addEng(F, db, { name, title, by }) {
  name = cleanName(name); if (name.length < 3) throw new Error('الاسم قصير');
  const L = await listEng(F, db); const ex = L.find(e => e.name === name); if (ex) return ex;
  const d = { name, title: cleanName(title), by: by || '', at: Date.now() }; const r = await F.addDoc(F.collection(db, 'engineers'), d); return { id: r.id, ...d };
}
