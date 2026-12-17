export interface FamilyNode { id: string; fa: string; en: string; children?: FamilyNode[] }
const n = (id: string, fa: string, en: string, children?: FamilyNode[]): FamilyNode => ({ id, fa, en, children });
export const FAMILY_TREE: FamilyNode[] = [
  n('ferrous', 'فلزات آهنی', 'Ferrous metals', [
    n('carbon', 'فولادهای کربنی', 'Carbon steels', [n('structural', 'فولاد ساختمانی', 'Structural steel'), n('qt-carbon', 'کربنی عملیات‌حرارتی‌پذیر', 'Carbon steel for Q&T'), n('plain-carbon', 'کربنی عمومی (SAE/AISI)', 'Plain carbon (SAE)'), n('pipe', 'لوله، اتصالات و پروفیل توخالی', 'Pipe, fittings & hollow sections'), n('pressure', 'ورق مخزن تحت فشار', 'Pressure vessel plate'), n('sheet', 'ورق سردنورد', 'Cold rolled sheet'), n('free-cut', 'خوش‌تراش', 'Free-cutting steel')]),
    n('alloy', 'فولادهای آلیاژی', 'Alloy steels', [n('qt-alloy', 'آلیاژی عملیات‌حرارتی‌پذیر', 'Alloy Q&T steel'), n('case', 'سمانته', 'Case hardening'), n('bearing', 'بلبرینگ', 'Bearing steel'), n('spring', 'فنر', 'Spring steel'), n('nitriding', 'نیتروره‌شونده', 'Nitriding steel'), n('creep', 'کروم‌مولیبدن دمای بالا (لوله و دیگ بخار)', 'Cr-Mo creep resistant')]),
    n('special', 'فولادهای خاص', 'Special steels', [n('wear', 'ضدسایش', 'Wear resistant'), n('mn', 'منگنزی آستنیتی', 'Austenitic manganese')]),
    n('tool', 'فولادهای ابزار', 'Tool steels', [n('cold-work', 'سردکار', 'Cold work'), n('hot-work', 'گرمکار', 'Hot work'), n('mold', 'قالب پلاستیک', 'Plastic mould'), n('hss', 'تندبر (HSS)', 'High speed steel')]),
    n('stainless', 'فولادهای زنگ‌نزن', 'Stainless steels', [n('austenitic', 'آستنیتی', 'Austenitic'), n('ferritic', 'فریتی', 'Ferritic'), n('martensitic', 'مارتنزیتی', 'Martensitic'), n('duplex', 'دوفازی', 'Duplex'), n('ph', 'رسوب‌سخت‌شونده', 'Precipitation hardening'), n('heat-res', 'نسوز / مقاوم به حرارت', 'Heat resistant')]),
    n('cast-iron', 'چدن‌ها', 'Cast irons', [n('gray', 'چدن خاکستری', 'Grey cast iron'), n('ductile', 'چدن نشکن', 'Ductile cast iron')]),
  ]),
  n('nonferrous', 'فلزات غیرآهنی', 'Non-ferrous', [n('aluminium', 'آلومینیوم', 'Aluminium alloys'), n('copper', 'مس و آلیاژها', 'Copper & alloys'), n('titanium', 'تیتانیوم', 'Titanium'), n('nickel', 'نیکل و سوپرآلیاژ', 'Nickel alloys')]),
  n('nonmetal', 'سایر مواد صنعتی (قابل توسعه)', 'Other industrial materials (extensible)', [n('polymer', 'پلیمرهای مهندسی', 'Engineering plastics'), n('rubber', 'لاستیک‌ها', 'Rubbers'), n('ceramic', 'سرامیک فنی / کاربید', 'Ceramics & carbides')]),
];
export function familyPath(id: string): FamilyNode[] {
  const walk = (nodes: FamilyNode[], path: FamilyNode[]): FamilyNode[] | null => {
    for (const x of nodes) { const p = [...path, x]; if (x.id === id) return p; if (x.children) { const r = walk(x.children, p); if (r) return r; } }
    return null;
  };
  return walk(FAMILY_TREE, []) ?? [];
}
