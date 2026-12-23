// v19.22: قسم الفحص — أنواع الفحص وبنودها والباقات (تقدر تختار أكتر من نوع في نفس التقرير)
export const TYPES = [
  { k: 'str', ic: '🧱', t: 'الإنشائي', items: ['الأعمدة والكمرات', 'الأسقف والبلاطات', 'تشققات الجدران', 'الهبوط وميول الأرضيات', 'السلالم والدرابزين', 'الأسوار والجدران الاستنادية', 'صدأ الحديد / تآكل الخرسانة'] },
  { k: 'ndt', ic: '🔬', t: 'فحص الخرسانة والحديد', items: ['مطرقة شميت (مقاومة سطحية)', 'سرعة الموجات فوق الصوتية UPV', 'كشف حديد التسليح والغطاء (Ferroscan)', 'قياس صدأ الحديد (Half-Cell)', 'عينات خرسانة (Core Test)', 'الكربنة والكلوريدات'] },
  { k: 'wet', ic: '💧', t: 'العزل والرطوبة', items: ['عزل السطح (اختبار غمر 48 ساعة)', 'عزل الحمامات', 'عزل المطبخ', 'رطوبة الجدران', 'رطوبة الأرضيات', 'الخزان العلوي', 'الخزان الأرضي', 'البيارة / الصرف'] },
  { k: 'ir', ic: '🌡', t: 'الكاميرا الحرارية', items: ['تسربات مياه مخفية', 'تسرب حراري في العزل', 'الشبابيك والأبواب', 'نقاط ساخنة في الكهرباء', 'مجاري التكييف'] },
  { k: 'ele', ic: '⚡', t: 'الكهرباء', items: ['اللوحة الرئيسية والقواطع', 'التأريض (قراءة المقاومة)', 'عزل الكابلات (Megger)', 'المقابس والمفاتيح', 'الإنارة', 'مطابقة الأحمال', 'الطاقة الشمسية'] },
  { k: 'plm', ic: '🚿', t: 'السباكة', items: ['اختبار ضغط مواسير التغذية', 'خطوط الصرف والميول', 'السخانات', 'المضخات وضغط المياه', 'الأطقم الصحية', 'تسريبات تحت المغاسل', 'فحص خطوط الصرف بالكاميرا'] },
  { k: 'hvac', ic: '❄️', t: 'التكييف', items: ['كفاءة الوحدات', 'مجاري الهواء (الدكت)', 'تصريف المكيفات', 'ثبات الوحدات الخارجية'] },
  { k: 'fire', ic: '🧯', t: 'السلامة والحريق', items: ['طفايات الحريق (العدد والصلاحية)', 'كواشف الدخان والإنذار', 'الرشاشات / شبكة الإطفاء', 'مخارج الطوارئ والسلالم', 'إنارة الطوارئ', 'تمديدات الغاز (اختبار تسرب)', 'اشتراطات الدفاع المدني'] },
  { k: 'lift', ic: '🛗', t: 'المصعد', items: ['حالة الكابينة والأبواب', 'أجهزة الأمان والفرامل', 'غرفة الماكينة', 'شهادة الفحص الدوري'] },
  { k: 'pool', ic: '🏊', t: 'المسبح', items: ['تسرب المسبح', 'العزل والتبليط', 'شبكة التشغيل والفلاتر', 'السلامة حول المسبح'] },
  { k: 'fin', ic: '🎨', t: 'التشطيبات', items: ['البلاط (التطبيل والاستواء)', 'الدهانات', 'الجبس والأسقف المعلقة', 'الأبواب', 'الشبابيك (الإحكام والتسرب)', 'المطبخ والخزائن'] },
  { k: 'fac', ic: '🏢', t: 'الواجهات', items: ['الحجر / الرخام', 'الكلادينج (التثبيت وقابلية الاشتعال)', 'تشققات الواجهة', 'الحلوق والفواصل'] },
  { k: 'site', ic: '🌍', t: 'التربة والموقع', items: ['تصريف مياه الأمطار', 'هبوط الأرضيات الخارجية', 'منسوب المياه الجوفية', 'المباني المجاورة'] },
  { k: 'eng', ic: '🔆', t: 'كفاءة الطاقة', items: ['العزل الحراري للجدران (SBC 602)', 'العزل الحراري للسطح', 'الزجاج والشبابيك'] }
];
export const TMAP = Object.fromEntries(TYPES.map(t => [t.k, t]));
export const PACKS = [
  { k: 'buy', ic: '🏠', t: 'شامل قبل الشراء', types: ['str', 'wet', 'ir', 'ele', 'plm', 'fin'] },
  { k: 'hand', ic: '🔑', t: 'استلام من المطوّر', types: ['wet', 'ele', 'plm', 'hvac', 'fin', 'fac'] },
  { k: 'struct', ic: '🏗', t: 'تقييم إنشائي', types: ['str', 'ndt', 'site'] },
  { k: 'leak', ic: '💦', t: 'كشف تسربات', types: ['wet', 'ir', 'plm'] }
];
export const PURPOSES = ['قبل الشراء', 'استلام من المطوّر', 'قبل الإيجار / بعد الإخلاء', 'تمويل عقاري / تقييم', 'ترميم أو إضافة دور', 'شكوى أو مشكلة (تسرب / تشقق)', 'أخرى'];
export const PTYPES = ['فيلا', 'فيلا دوبلكس', 'دور', 'شقة', 'عمارة سكنية', 'مبنى تجاري', 'مستودع', 'استراحة', 'أخرى'];
export const READINGS = [['hum', 'رطوبة الجدار', '%'], ['grd', 'مقاومة التأريض', 'Ω'], ['prs', 'ضغط المياه', 'bar'], ['tmp', 'فرق الحرارة', '°C'], ['shm', 'مطرقة شميت', 'MPa'], ['cov', 'الغطاء الخرساني', 'mm']];
export const VALS = { g: ['سليم', 'Good'], y: ['ملاحظة', 'Note'], r: ['خطر', 'Critical'] };
export const DECS = { ok: ['✅', 'صالح', 'Acceptable'], cond: ['⚠️', 'صالح بشروط', 'Conditional'], bad: ['❌', 'غير صالح', 'Not acceptable'] };
export const itemKey = (t, i) => `${t}-${i}`; // «-» مش «.» علشان المسار items.<key>.note
// الدرجة: سليم = 1 · ملاحظة = 0.5 · خطر = 0 (على البنود اللي اتقيّمت بس)
export function scoreOf(items, keys) { const V = keys.map(k => (items[k] || {}).v).filter(Boolean); if (!V.length) return null; return Math.round(V.reduce((s, v) => s + (v === 'g' ? 1 : v === 'y' ? .5 : 0), 0) / V.length * 100); }
export function counts(items, keys) { const c = { g: 0, y: 0, r: 0 }; keys.forEach(k => { const v = (items[k] || {}).v; if (c[v] != null) c[v]++; }); return c; }
export const keysOf = (types, custom = {}) => types.flatMap(t => [...(TMAP[t] ? TMAP[t].items.map((_, i) => itemKey(t, i)) : []), ...(custom[t] || []).map((_, i) => itemKey(t, 'c' + i))]);
export const titleOf = (types, fv) => { const n = types.map(t => TMAP[t] && TMAP[t].t).filter(Boolean); if (fv) return n.length ? 'تقرير فني عن أعمال التشطيب وفحص ' + (n.length > 3 ? 'شامل' : n.join(' و')) : 'تقرير فني عن أعمال التشطيب'; if (!n.length) return 'تقرير فحص عقار'; if (n.length > 3) return 'تقرير فحص عقار شامل'; return 'تقرير فحص ' + n.join(' و'); };
export const grade = s => s == null ? '' : s >= 85 ? 'حالة جيدة' : s >= 70 ? 'محتاج إصلاحات بسيطة' : s >= 50 ? 'محتاج إصلاحات' : 'حالة سيئة';
// v19.23: «تقرير فني عن أعمال التشطيب» — ملاحظات حسب المكان (مترقّمة) + تقييم مالي (المنفّذ · المعيب · اللي لم يُنفذ)
export const FV_T = 'تقرير فني عن أعمال التشطيب';
export const AREAS = [['📦', 'المستودع'], ['🛋', 'الصالة العائلية'], ['🛏', 'غرفة النوم الماستر'], ['🛏', 'غرف النوم'], ['🧺', 'غرفة الغسيل'], ['🍳', 'المطبخ'], ['🚿', 'دورات المياه'], ['🛋', 'المجلس'], ['🏠', 'القبو'], ['🪜', 'الدرج'], ['🪑', 'الأثاث / الطاولات'], ['🌳', 'الحوش / الخارج'], ['🧱', 'الواجهات']];
export const NST = { d: ['معيب', 'Defective'], u: ['لم يُنفذ', 'Not executed'], n: ['ملاحظة', 'Note'] };
// v19.93: الحالة بـ 3 دواير (ترتيبها في الشاشة والـ PDF) — «تم التنفيذ» جديدة
export const NST3 = [['x', 'تم التنفيذ', 'Done'], ['u', 'لم يُنفذ', 'Not executed'], ['d', 'معيب', 'Defective']]; // v19.94: أخضر ← أصفر ← أحمر
export const USES = ['سكني', 'تجاري', 'سكني تجاري', 'إداري', 'صناعي'];
export const OFFICE = { name: 'سعد مفرح الشمراني للاستشارات الهندسية', addr: '2837 حي العارض — الرياض 13338-8161', mob: '0570086833', cr: '1010786222', gm: 'م/ سعد مفرح الشمراني' };
export const num = s => { const v = parseFloat(String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫]/g, '.').replace(/[,،\s]/g, '')); return isFinite(v) ? v : null; };
export const money = v => v == null ? '—' : (Math.round(v * 100) / 100).toLocaleString('en-US');
// ترقيم الملاحظات على مستوى التقرير كله: ملحوظة رقم (1) … بالترتيب حسب المكان
export function noteNos(areas = []) { const M = {}; let n = 0; areas.forEach(a => (a.notes || []).forEach(x => { M[x.id] = ++n; })); return M; }
export function fvCalc(fv = {}, areas = []) {
  const N = noteNos(areas), all = areas.flatMap(a => a.notes || []);
  const pick = st => { const L = all.filter(x => x.st === st && (String(x.t || '').trim() || num(x.val) != null)); return { nos: L.map(x => N[x.id]), sum: L.reduce((s, x) => s + (num(x.val) || 0), 0), any: L.some(x => num(x.val) != null) }; };
  const D = pick('d'), U = pick('u');
  const contract = num(fv.contract), def = num(fv.def) ?? (D.any ? D.sum : null), un = num(fv.un) ?? (U.any ? U.sum : null);
  const exec = num(fv.exec) ?? (contract != null && un != null ? contract - un : null);
  const net = exec != null ? exec - (def || 0) : null, base = contract || exec || 0;
  const pct = contract && exec != null ? exec / contract * 100 : null;
  return { contract, exec, execAuto: num(fv.exec) == null && exec != null, def, defAuto: num(fv.def) == null, defNos: D.nos, un, unAuto: num(fv.un) == null, unNos: U.nos, net, pct, base, notes: all.length };
}
