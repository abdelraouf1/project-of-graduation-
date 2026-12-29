// Offline matching engine: understands English and common Arabic industrial terms.
export const isArabic = (s) => /[\u0600-\u06FF]/.test(s);

const STOP = new Set(('the and for with from that this need needs looking want have has our are can who any per month year supplier factory company find me some ' +
  'احتاج أحتاج نحتاج اريد أريد نريد ابحث أبحث نبحث عن على الى إلى من في مع مورد مصنع شركة شهريا سنويا').split(' '));

// Unify Arabic spelling variants and drop the definite article
const normalise = (w) => w.replace(/[\u064B-\u065F]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة$/, 'ه').replace(/ى$/, 'ي').replace(/^(و|ل|ب)?ال/, '');

const SYNONYMS = Object.fromEntries(Object.entries({
  'حديد': 'steel iron rebar', 'صلب': 'steel', 'معادن': 'metals mining', 'بلاستيك': 'plastics plastic injection extrusion polypropylene',
  'حقن': 'injection moulding', 'قوالب': 'moulds moulding', 'كيماويات': 'chemicals solvents resins', 'دهانات': 'coatings', 'طلاء': 'coatings',
  'راتنج': 'resins epoxy', 'مذيبات': 'solvents', 'تغليف': 'packaging boxes pallets', 'تعبئه': 'packaging', 'كرتون': 'corrugated boxes cartons',
  'بالتات': 'pallets', 'ملصقات': 'labels', 'خراطه': 'cnc turning machining', 'تشغيل': 'cnc machining milling', 'غيار': 'spare parts',
  'نسيج': 'textiles weaving spinning fabric', 'قماش': 'fabric cotton', 'اقمشه': 'fabric cotton textiles', 'قطن': 'cotton', 'صباغه': 'dyeing',
  'الكترونيات': 'electronics pcb', 'دوائر': 'pcb assembly', 'كابلات': 'cable harness', 'حساسات': 'sensors iot', 'تحكم': 'plc controllers automation',
  'رمل': 'silica sand', 'جبس': 'gypsum', 'جير': 'limestone', 'محاجر': 'mining quarry',
}).map(([k, v]) => [normalise(k), v.split(' ')]));

const EXTRA = { cartons: ['corrugated', 'boxes'], mold: ['moulds'], molds: ['moulds'], molding: ['moulding'], machining: ['cnc'], cloth: ['fabric'], pcbs: ['pcb'] };

export const tokens = (s) => String(s || '').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u)
  .map(normalise).filter((w) => w.length > 2 && !STOP.has(w));

// Words match when equal or when one is a close prefix of the other (resin/resins, mould/moulding)
const similar = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

export function rank(need, companies) {
  const terms = [...new Set(tokens(need))].map((t) => ({ word: t, variants: [t, ...(SYNONYMS[t] || EXTRA[t] || [])] }));
  return companies.map((c) => {
    const fields = [[c.capabilities.join(' '), 3], [c.industry, 2], [c.name, 1.5], [c.description, 1]].map(([text, w]) => [tokens(text), w]);
    let total = 0; const hits = [];
    for (const term of terms) {
      const best = Math.max(0, ...fields.map(([words, w]) => (words.some((x) => term.variants.some((v) => similar(x, v))) ? w : 0)));
      if (best) { total += best; hits.push(term.word); }
    }
    // Blend how much of the need is covered with how strong the evidence is
    const score = hits.length ? Math.min(100, Math.round(60 * (hits.length / terms.length) + 35 * (total / (hits.length * 3))) + (c.verified ? 5 : 0)) : 0;
    return { ...c, score, hits };
  }).sort((a, b) => b.score - a.score || Number(b.verified) - Number(a.verified));
}

export const matchReason = (c, language) => language === 'ar'
  ? `يطابق احتياجك في: ${c.hits.slice(0, 5).join('، ')}.`
  : `Matches your need on: ${c.hits.slice(0, 5).join(', ')}.`;
