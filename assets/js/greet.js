// v19.15: صيغة المخاطبة — شركة ⇐ «السادة/ … المحترمين» · مهندس ⇐ «المهندس/» · دكتور ⇐ «الدكتور/» · غير كده ⇐ «الأستاذ/»
// mode: '' تلقائي · 'ust' الأستاذ · 'eng' المهندس · 'dr' الدكتور · 'co' السادة (شركة)
export const SALUT = { '': 'تلقائي (من الاسم)', ust: 'الأستاذ المكرم/', eng: 'المهندس المكرم/', dr: 'الدكتور المكرم/', co: 'السادة/ … المحترمين (شركة)' };
const CO = /(^|[\s(])(ال)?(شرك[ةه]|مؤسس[ةه]|مكتب|مصنع|مجموع[ةه]|مجمع|القابض[ةه]|مقاولات|للمقاولات|المقاولات|التجاري[ةه]|للتجار[ةه]|التجار[ةه]|للاستثمار|الاستثماري[ةه]|العقاري[ةه]|للتطوير|المحدود[ةه]|كونتراكتينج|كونتراكتنج|هولدنج|جروب|ذ\.?م\.?م)(?=$|[\s).،,])|\b(co|company|corp|est|establishment|contracting|trading|holding|group|llc|ltd|inc)\b\.?/i;
const ENG = /^\s*(م\s*[.\/]|م\s+(?=\S)|مهندس[ةه]?\s|المهندس[ةه]?\s|المهندس[ةه]?\/|مهندس[ةه]?\/|eng\.?\s|engr\.?\s)\s*/i;
const DR = /^\s*(د\s*[.\/]|دكتور[ةه]?\s|الدكتور[ةه]?\s|الدكتور[ةه]?\/|dr\.?\s)\s*/i;
const UST = /^\s*(الأستاذ[ةه]?|الاستاذ[ةه]?|أستاذ|استاذ|أ\s*[.\/])(\s*المكرم[ةه]?)?\s*\/?\s*/;
export function kind(name, mode) { const n = String(name || '').trim(); if (mode && SALUT[mode]) return mode; if (CO.test(n)) return 'co'; if (DR.test(n)) return 'dr'; if (ENG.test(n)) return 'eng'; return 'ust'; }
// الاسم من غير اللقب اللي مكتوب فيه (علشان «المهندس/ م. أحمد» ما تتكررش)
export const bare = name => String(name || '').trim().replace(DR, '').replace(ENG, '').replace(UST, '').trim();
export function greet(name, mode) { const n = String(name || '').trim(); if (!n) return ''; const k = kind(n, mode), b = bare(n) || n;
  return k === 'co' ? `السادة/ ${b} المحترمين` : k === 'eng' ? `المهندس المكرم/ ${b}` : k === 'dr' ? `الدكتور المكرم/ ${b}` : `الأستاذ المكرم/ ${b}`; } // v19.17: «المكرم»
