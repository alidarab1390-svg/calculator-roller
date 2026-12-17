// Material records. Every chemistry/mechanical value cites the standard it is defined in and carries
// status 'unverified' until a person checks it against the official edition (see DATA_SOURCES.md).
// Unknown values are omitted — never filled with zero.
import type { Chem, Limit, Material, Mech, Status } from './types';

/** "C .38-.45|Si -.40|Cr 16-" → limits. "-x" = max, "x-" = min, "x-y" = range, "bal" = balance, "~x" = nominal. */
export function parseChem(s: string): Record<string, Limit> {
  const out: Record<string, Limit> = {};
  for (const part of s.split('|')) {
    const [el, v] = part.trim().split(/\s+/);
    if (v === 'bal') out[el] = { type: 'balance' };
    else if (v.startsWith('~')) { const x = +v.slice(1); out[el] = { type: 'nominal', min: x, max: x }; }
    else if (v.startsWith('-')) out[el] = { type: 'max', max: +v.slice(1) };
    else if (v.endsWith('-')) out[el] = { type: 'min', min: +v.slice(0, -1) };
    else { const [a, b] = v.split('-'); out[el] = { type: 'range', min: +a, max: +b }; }
  }
  return out;
}
const U: Status = 'unverified';
const chem = (source: string, s: string, note?: string, basis: Chem['basis'] = 'cast'): Chem => ({ basis, source, status: U, limits: parseChem(s), note });
const dens = (value: number, note = 'typical value') => ({ value, status: U, note });
const qt = (size: string, Re: number, Rm: [number, number], A: number, source: string, condition = '+QT'): Mech => ({ condition, size, Re, Rm, A, source, status: U });
const D = (sys: string, value: string, extra: { note?: string; legacy?: boolean } = {}) => ({ sys, value, ...extra });

export const MATERIALS: Material[] = [
  // ───── Structural (EN 10025-2) — ladle analysis, products ≤ 16 mm unless noted
  { id: 's235jr', name: 'S235JR', family: 'structural', designations: [D('EN', 'S235JR'), D('W.Nr', '1.0038'), D('DIN 17100', 'St37-2', { legacy: true }), D('Iran market', 'ST37', { note: 'نام رایج بازار' })],
    aliases: ['st37', 'st 37', 'st37-2', 'آهن ۳۷', 'اس تی ۳۷'], density: dens(7850),
    chem: chem('EN10025-2', 'C -.17|Mn -1.40|P -.035|S -.035|N -.012|Cu -.55', 'C max applies to t ≤ 16 mm; higher values for thicker products'),
    mech: [{ condition: '+AR / +N', size: 't ≤ 16 mm', Re: 235, Rm: [360, 510], A: 26, KV: '27 J @ +20 °C', source: 'EN10025-2', status: U, note: 'Rm range for 3 ≤ t ≤ 100 mm; A on long. specimens 3 < t ≤ 40' }],
    app: 'سازه‌های فولادی عمومی، شاسی، ورق و پروفیل ساختمانی', forms: ['plate', 'profile', 'bar'] },
  { id: 's235j2', name: 'S235J2', family: 'structural', designations: [D('EN', 'S235J2'), D('W.Nr', '1.0117')], density: dens(7850),
    chem: chem('EN10025-2', 'C -.17|Mn -1.40|P -.025|S -.025|Cu -.55'),
    mech: [{ condition: '+AR / +N', size: 't ≤ 16 mm', Re: 235, Rm: [360, 510], A: 24, KV: '27 J @ −20 °C', source: 'EN10025-2', status: U }] },
  { id: 's275jr', name: 'S275JR', family: 'structural', designations: [D('EN', 'S275JR'), D('W.Nr', '1.0044'), D('DIN 17100', 'St44-2', { legacy: true })], aliases: ['st44', 'st 44'], density: dens(7850),
    chem: chem('EN10025-2', 'C -.21|Mn -1.50|P -.035|S -.035|N -.012|Cu -.55'),
    mech: [{ condition: '+AR / +N', size: 't ≤ 16 mm', Re: 275, Rm: [410, 560], A: 23, KV: '27 J @ +20 °C', source: 'EN10025-2', status: U }] },
  { id: 's355jr', name: 'S355JR', family: 'structural', designations: [D('EN', 'S355JR'), D('W.Nr', '1.0045')], density: dens(7850),
    chem: chem('EN10025-2', 'C -.24|Si -.55|Mn -1.60|P -.035|S -.035|N -.012|Cu -.55'),
    mech: [{ condition: '+AR / +N', size: 't ≤ 16 mm', Re: 355, Rm: [470, 630], A: 22, KV: '27 J @ +20 °C', source: 'EN10025-2', status: U }] },
  { id: 's355j2', name: 'S355J2', family: 'structural', designations: [D('EN', 'S355J2'), D('W.Nr', '1.0577'), D('DIN 17100', 'St52-3', { legacy: true }), D('Iran market', 'ST52')],
    aliases: ['st52', 'st 52', 'st52-3', 'آهن ۵۲'], density: dens(7850),
    chem: chem('EN10025-2', 'C -.20|Si -.55|Mn -1.60|P -.025|S -.025|Cu -.55', 'C ≤ 0.20 for t ≤ 30 mm (0.22 above)'),
    mech: [{ condition: '+AR / +N', size: 't ≤ 16 mm', Re: 355, Rm: [470, 630], A: 22, KV: '27 J @ −20 °C', source: 'EN10025-2', status: U }],
    app: 'سازه‌های پراستحکام، شاسی ماشین‌آلات، سازه کانوایر' },
  { id: 'a36', name: 'ASTM A36', family: 'structural', designations: [D('ASTM', 'A36'), D('UNS', 'K02600')], density: dens(7850),
    chem: chem('TYPICAL', 'C -.26|P -.04|S -.05|Cu .20-', 'chemistry varies with product form/thickness in ASTM A36 — enter from mill certificate'),
    mech: [{ condition: 'as rolled', size: 'plates', Re: 250, Rm: [400, 550], source: 'TYPICAL', status: U, note: 'ASTM A36 specified min yield 36 ksi (250 MPa), Rm 58–80 ksi' }] },

  // ───── Pipe, fittings & hollow sections (ASTM / API / EN). Values entered from the standards' tables, status unverified.
  { id: 'a106a', name: 'ASTM A106 Gr.A', family: 'pipe', designations: [D('ASTM', 'A106 Gr.A'), D('UNS', 'K02501')], aliases: ['a106', 'a 106', 'a106a', 'a106 a', 'a106 grade a'], density: dens(7850),
    chem: chem('ASTM-A106', 'C -.25|Mn .27-.93|P -.035|S -.035|Si .10-|Cr -.40|Cu -.40|Mo -.15|Ni -.40|V -.08', 'Cr+Cu+Mo+Ni+V ≤ 1.00; Mn increase allowed per 0.01 % C below max'),
    mech: [{ condition: 'seamless pipe', Re: 205, Rm: [330], source: 'ASTM-A106', status: U, note: 'elongation depends on wall thickness and specimen (formula in standard)' }],
    app: 'لوله بدون درز (مانیسمان) برای دمای بالا — کمتر رایج از Gr.B', forms: ['pipe'] },
  { id: 'a106b', name: 'ASTM A106 Gr.B', family: 'pipe', designations: [D('ASTM', 'A106 Gr.B'), D('UNS', 'K03006'), D('ASME', 'SA-106 Gr.B')], aliases: ['a106', 'a 106', 'a106b', 'a106 b', 'a106 grade b', 'a106gr.b', 'sa106b', 'لوله مانیسمان'], density: dens(7850),
    chem: chem('ASTM-A106', 'C -.30|Mn .29-1.06|P -.035|S -.035|Si .10-|Cr -.40|Cu -.40|Mo -.15|Ni -.40|V -.08', 'Cr+Cu+Mo+Ni+V ≤ 1.00; Mn increase allowed per 0.01 % C below max'),
    mech: [{ condition: 'seamless pipe', Re: 240, Rm: [415], source: 'ASTM-A106', status: U, note: '35 ksi / 60 ksi; elongation depends on wall thickness (formula in standard)' }],
    app: 'رایج‌ترین گرید لوله بدون درز (مانیسمان) برای خطوط فرآیندی، بخار و دمای بالا؛ پوسته و محور رولیک', forms: ['pipe'] },
  { id: 'a106c', name: 'ASTM A106 Gr.C', family: 'pipe', designations: [D('ASTM', 'A106 Gr.C'), D('UNS', 'K03501')], aliases: ['a106', 'a 106', 'a106c', 'a106 c'], density: dens(7850),
    chem: chem('ASTM-A106', 'C -.35|Mn .29-1.06|P -.035|S -.035|Si .10-|Cr -.40|Cu -.40|Mo -.15|Ni -.40|V -.08', 'Cr+Cu+Mo+Ni+V ≤ 1.00'),
    mech: [{ condition: 'seamless pipe', Re: 275, Rm: [485], source: 'ASTM-A106', status: U }], forms: ['pipe'] },
  { id: 'a53a', name: 'ASTM A53 Gr.A', family: 'pipe', designations: [D('ASTM', 'A53 Gr.A'), D('UNS', 'K02504')], aliases: ['a53', 'a 53', 'a53a'], density: dens(7850),
    chem: chem('ASTM-A53', 'C -.25|Mn -.95|P -.05|S -.045|Cu -.40|Ni -.40|Cr -.40|Mo -.15|V -.08', 'Type S (seamless) and Type E (ERW) limits; Cu+Ni+Cr+Mo+V ≤ 1.00'),
    mech: [{ condition: 'pipe', Re: 205, Rm: [330], source: 'ASTM-A53', status: U }], forms: ['pipe'] },
  { id: 'a53b', name: 'ASTM A53 Gr.B', family: 'pipe', designations: [D('ASTM', 'A53 Gr.B'), D('UNS', 'K03005')], aliases: ['a53', 'a 53', 'a53b', 'a53 b', 'a53 grade b'], density: dens(7850),
    chem: chem('ASTM-A53', 'C -.30|Mn -1.20|P -.05|S -.045|Cu -.40|Ni -.40|Cr -.40|Mo -.15|V -.08', 'Type S (seamless) and Type E (ERW); Type F (furnace welded) is Gr.A only. Cu+Ni+Cr+Mo+V ≤ 1.00'),
    mech: [{ condition: 'pipe', Re: 240, Rm: [415], source: 'ASTM-A53', status: U }],
    app: 'لوله عمومی آب، گاز، هوا و سازه؛ درزدار (ERW) یا بدون درز', forms: ['pipe'] },
  { id: 'api5l-b', name: 'API 5L Gr.B (L245)', family: 'pipe', designations: [D('API 5L', 'Gr.B'), D('ISO 3183', 'L245'), D('EN 10208-2', 'L245NB', { note: 'PSL2 normalised variant' })], aliases: ['api 5l', 'api5l', '5l b', 'api 5l b', 'l245', 'x35'], density: dens(7850),
    chem: chem('API-5L', 'C -.28|Mn -1.20|P -.030|S -.030', 'PSL1 seamless; welded C ≤ 0.26. PSL2 is stricter (e.g. C ≤ 0.24, S ≤ 0.015, CE limit)'),
    mech: [{ condition: 'PSL1', Re: 245, Rm: [415], source: 'API-5L', status: U, note: 'PSL2: Rt0.5 245–450, Rm 415–655 (check edition)' }],
    app: 'لوله خط انتقال نفت و گاز', forms: ['pipe'] },
  { id: 'api5l-x42', name: 'API 5L X42 (L290)', family: 'pipe', designations: [D('API 5L', 'X42'), D('ISO 3183', 'L290')], aliases: ['x42', 'api 5l x42', 'l290'], density: dens(7850),
    chem: chem('API-5L', 'C -.28|Mn -1.30|P -.030|S -.030', 'PSL1 seamless; Nb+V+Ti ≤ 0.15'),
    mech: [{ condition: 'PSL1', Re: 290, Rm: [415], source: 'API-5L', status: U }], forms: ['pipe'] },
  { id: 'api5l-x52', name: 'API 5L X52 (L360)', family: 'pipe', designations: [D('API 5L', 'X52'), D('ISO 3183', 'L360')], aliases: ['x52', 'api 5l x52', 'l360'], density: dens(7850),
    chem: chem('API-5L', 'C -.28|Mn -1.40|P -.030|S -.030', 'PSL1 seamless; Nb+V+Ti ≤ 0.15'),
    mech: [{ condition: 'PSL1', Re: 360, Rm: [460], source: 'API-5L', status: U }], forms: ['pipe'] },
  { id: 'api5l-x60', name: 'API 5L X60 (L415)', family: 'pipe', designations: [D('API 5L', 'X60'), D('ISO 3183', 'L415')], aliases: ['x60', 'api 5l x60', 'l415'], density: dens(7850),
    mech: [{ condition: 'PSL1', Re: 415, Rm: [520], source: 'API-5L', status: U, note: 'chemistry not entered — check standard / mill certificate' }], forms: ['pipe'] },
  { id: 'api5l-x65', name: 'API 5L X65 (L450)', family: 'pipe', designations: [D('API 5L', 'X65'), D('ISO 3183', 'L450')], aliases: ['x65', 'api 5l x65', 'l450'], density: dens(7850),
    mech: [{ condition: 'PSL1', Re: 450, Rm: [535], source: 'API-5L', status: U, note: 'chemistry not entered — check standard / mill certificate' }], forms: ['pipe'] },
  { id: 'api5l-x70', name: 'API 5L X70 (L485)', family: 'pipe', designations: [D('API 5L', 'X70'), D('ISO 3183', 'L485')], aliases: ['x70', 'api 5l x70', 'l485'], density: dens(7850),
    mech: [{ condition: 'PSL1', Re: 485, Rm: [570], source: 'API-5L', status: U, note: 'chemistry not entered — check standard / mill certificate' }], forms: ['pipe'] },
  { id: 'a333-6', name: 'ASTM A333 Gr.6', family: 'pipe', designations: [D('ASTM', 'A333 Gr.6')], aliases: ['a333', 'a 333', 'a333 gr6', 'a333-6'], density: dens(7850),
    chem: chem('ASTM-A333', 'C -.30|Mn .29-1.06|P -.025|S -.025|Si .10-'),
    mech: [{ condition: 'normalised', Re: 240, Rm: [415], KV: '18 J avg @ −45 °C (full size)', source: 'ASTM-A333', status: U }],
    app: 'لوله دمای پایین (تا −45 °C)', forms: ['pipe'] },
  { id: 'a105', name: 'ASTM A105', family: 'pipe', designations: [D('ASTM', 'A105'), D('UNS', 'K03504'), D('ASME', 'SA-105')], aliases: ['a 105', 'sa105', 'فلنج a105'], density: dens(7850),
    chem: chem('ASTM-A105', 'C -.35|Mn .60-1.05|P -.035|S -.040|Si .10-.35|Cu -.40|Ni -.40|Cr -.30|Mo -.12|V -.08', 'Cu+Ni+Cr+Mo+V ≤ 1.00; Cr+Mo ≤ 0.32'),
    mech: [{ condition: 'forged', Re: 250, Rm: [485], A: 22, source: 'ASTM-A105', status: U, note: 'A on 50 mm gauge; hardness max 187 HBW' }],
    app: 'فلنج، اتصالات و شیرآلات فورج‌شده', forms: ['forging'] },
  { id: 'a234-wpb', name: 'ASTM A234 WPB', family: 'pipe', designations: [D('ASTM', 'A234 WPB'), D('ASME', 'SA-234 WPB')], aliases: ['wpb', 'a234', 'a 234'], density: dens(7850),
    chem: chem('ASTM-A234', 'C -.30|Mn .29-1.06|P -.050|S -.058|Si .10-|Cr -.40|Mo -.15|Ni -.40|Cu -.40|V -.08'),
    mech: [{ condition: 'fitting', Re: 240, Rm: [415, 585], source: 'ASTM-A234', status: U }],
    app: 'زانو، سه‌راهی، تبدیل جوشی', forms: ['fitting'] },
  { id: 'p235tr2', name: 'P235TR2', family: 'pipe', designations: [D('EN', 'P235TR2'), D('W.Nr', '1.0255'), D('DIN 1629', 'St37.0', { legacy: true })], aliases: ['st37.0', 'st 37.0', 'p235tr1'], density: dens(7850),
    chem: chem('EN10216-1', 'C -.16|Si -.35|Mn -1.20|P -.025|S -.020|Cr -.30|Cu -.30|Mo -.08|Ni -.30', 'TR2 also requires Al ≥ 0.020 and impact test; TR1 (1.0254) has no impact requirement'),
    mech: [{ condition: 'seamless tube', size: 'T ≤ 16 mm', Re: 235, Rm: [360, 500], A: 25, source: 'EN10216-1', status: U, note: 'A longitudinal' }], forms: ['pipe'] },
  { id: 'e235', name: 'E235', family: 'pipe', designations: [D('EN', 'E235'), D('W.Nr', '1.0308'), D('DIN 2391', 'St35', { legacy: true })], aliases: ['st35', 'st 35', 'لوله دقیق'], density: dens(7850),
    chem: chem('EN10305-1', 'C -.17|Si -.35|Mn -1.20|P -.025|S -.025'),
    mech: [{ condition: '+N', Re: 235, Rm: [340, 480], A: 25, source: 'EN10305-1', status: U, note: 'other delivery conditions (+C, +LC, +SR, +A) have different values' }],
    app: 'لوله دقیق سردکشیده — بوش، سیلندر، پوسته رولیک', forms: ['pipe'] },
  { id: 'e355', name: 'E355', family: 'pipe', designations: [D('EN', 'E355'), D('W.Nr', '1.0580'), D('DIN 2391', 'St52', { legacy: true })], aliases: ['st52 لوله', 'st52.4'], density: dens(7850),
    chem: chem('EN10305-1', 'C -.22|Si -.55|Mn -1.60|P -.025|S -.025'),
    mech: [{ condition: '+N', Re: 355, Rm: [490, 630], A: 22, source: 'EN10305-1', status: U, note: 'other delivery conditions have different values' }],
    app: 'لوله دقیق پراستحکام — سیلندر هیدرولیک، پوسته رولیک', forms: ['pipe'] },
  { id: 's355j2h', name: 'S355J2H', family: 'pipe', designations: [D('EN', 'S355J2H'), D('W.Nr', '1.0576')], aliases: ['s355j2h', 'قوطی s355'], density: dens(7850),
    chem: chem('EN10210-1', 'C -.22|Si -.55|Mn -1.60|P -.030|S -.030', 'EN 10210 hot finished; cold formed EN 10219 has slightly different limits'),
    mech: [{ condition: 'hot finished', size: 'T ≤ 16 mm', Re: 355, Rm: [470, 630], A: 22, KV: '27 J @ −20 °C', source: 'EN10210-1', status: U }], forms: ['hollow'] },
  { id: 'a500b', name: 'ASTM A500 Gr.B', family: 'pipe', designations: [D('ASTM', 'A500 Gr.B')], aliases: ['a500', 'a 500'], density: dens(7850),
    mech: [{ condition: 'round', Re: 290, Rm: [400], source: 'ASTM-A500', status: U, note: 'shaped (square/rect.) tubing: Re 315, Rm 400 — check edition; chemistry not entered' }], forms: ['hollow'] },
  { id: 'a500c', name: 'ASTM A500 Gr.C', family: 'pipe', designations: [D('ASTM', 'A500 Gr.C')], aliases: ['a500', 'a 500'], density: dens(7850),
    mech: [{ condition: 'round', Re: 315, Rm: [425], source: 'ASTM-A500', status: U, note: 'shaped tubing: Re 345, Rm 425 — check edition; chemistry not entered' }], forms: ['hollow'] },

  // ───── Pressure vessel plate (EN 10028-2 / ASTM A516)
  { id: 'p235gh', name: 'P235GH', family: 'pressure', designations: [D('EN', 'P235GH'), D('W.Nr', '1.0345'), D('DIN 17155', 'HI', { legacy: true }), D('DIN 17175', 'St35.8', { legacy: true, note: 'tube' })], aliases: ['h1', 'hi', 'st35.8', 'st 35.8'], density: dens(7850),
    chem: chem('EN10028-2', 'C -.16|Si -.35|Mn .60-1.20|P -.025|S -.010|Al .020-|Cr -.30|Cu -.30|Mo -.08|Ni -.30|Nb -.02|Ti -.03|V -.02', 'Cr+Cu+Mo+Ni ≤ 0.70; tube grade in EN 10216-2 has similar limits'),
    mech: [{ condition: '+N', size: 't ≤ 16 mm', Re: 235, Rm: [360, 500], A: 24, KV: '27 J @ 0 °C (check)', source: 'EN10028-2', status: U }],
    app: 'ورق و لوله دیگ بخار و مخزن تحت فشار', forms: ['plate', 'pipe'] },
  { id: 'p265gh', name: 'P265GH', family: 'pressure', designations: [D('EN', 'P265GH'), D('W.Nr', '1.0425'), D('DIN 17155', 'HII', { legacy: true }), D('DIN 17175', 'St45.8', { legacy: true, note: 'tube' })], aliases: ['h2', 'hii', 'st45.8', 'st 45.8'], density: dens(7850),
    chem: chem('EN10028-2', 'C -.20|Si -.40|Mn .80-1.40|P -.025|S -.010|Al .020-|Cr -.30|Cu -.30|Mo -.08|Ni -.30|Nb -.02|Ti -.03|V -.02', 'Cr+Cu+Mo+Ni ≤ 0.70'),
    mech: [{ condition: '+N', size: 't ≤ 16 mm', Re: 265, Rm: [410, 530], A: 22, source: 'EN10028-2', status: U }],
    app: 'ورق و لوله دیگ بخار و مخزن تحت فشار', forms: ['plate', 'pipe'] },
  { id: 'p355gh', name: 'P355GH', family: 'pressure', designations: [D('EN', 'P355GH'), D('W.Nr', '1.0473'), D('DIN 17155', '19Mn6', { legacy: true })], aliases: ['19mn6'], density: dens(7850),
    chem: chem('EN10028-2', 'C .10-.22|Si -.60|Mn 1.10-1.70|P -.025|S -.010|Al .020-|Cr -.30|Cu -.30|Mo -.08|Ni -.30', 'Cr+Cu+Mo+Ni ≤ 0.70'),
    mech: [{ condition: '+N', size: 't ≤ 16 mm', Re: 355, Rm: [510, 650], A: 20, source: 'EN10028-2', status: U }], forms: ['plate'] },
  { id: 'a516-60', name: 'ASTM A516 Gr.60', family: 'pressure', designations: [D('ASTM', 'A516 Gr.60'), D('UNS', 'K02100'), D('ASME', 'SA-516 Gr.60')], aliases: ['a516', 'a 516', 'a516-60', 'a516 60'], density: dens(7850),
    chem: chem('ASTM-A516', 'C -.21|Mn .60-.90|P -.025|S -.025|Si .15-.40', 'values for t ≤ 12.5 mm; C and Mn limits rise with thickness'),
    mech: [{ condition: 'as rolled / N', Re: 220, Rm: [415, 550], source: 'ASTM-A516', status: U }], forms: ['plate'] },
  { id: 'a516-70', name: 'ASTM A516 Gr.70', family: 'pressure', designations: [D('ASTM', 'A516 Gr.70'), D('UNS', 'K02700'), D('ASME', 'SA-516 Gr.70')], aliases: ['a516', 'a 516', 'a516-70', 'a516 70', 'sa516'], density: dens(7850),
    chem: chem('ASTM-A516', 'C -.27|Mn .85-1.20|P -.025|S -.025|Si .15-.40', 'values for t ≤ 12.5 mm; C limit rises with thickness'),
    mech: [{ condition: 'as rolled / N', Re: 260, Rm: [485, 620], source: 'ASTM-A516', status: U }],
    app: 'رایج‌ترین ورق مخزن تحت فشار', forms: ['plate'] },

  // ───── Cr-Mo creep resistant (pipe/boiler)
  { id: '16mo3', name: '16Mo3', family: 'creep', designations: [D('EN', '16Mo3'), D('W.Nr', '1.5415'), D('DIN 17175', '15Mo3', { legacy: true, note: 'tube' })], aliases: ['15mo3', '16 mo3'], density: dens(7850),
    chem: chem('EN10028-2', 'C .12-.20|Si -.35|Mn .40-.90|P -.025|S -.010|Cr -.30|Mo .25-.35|Ni -.30|Cu -.30'),
    mech: [{ condition: '+N', size: 't ≤ 16 mm', Re: 275, Rm: [440, 590], A: 24, source: 'EN10028-2', status: U, note: 'tube values (EN 10216-2) differ slightly' }], forms: ['plate', 'pipe'] },
  { id: '13crmo4-5', name: '13CrMo4-5', family: 'creep', designations: [D('EN', '13CrMo4-5'), D('W.Nr', '1.7335'), D('DIN 17175', '13CrMo44', { legacy: true })], aliases: ['13crmo44', '13crmo45'], density: dens(7850),
    chem: chem('EN10028-2', 'C .08-.18|Si -.35|Mn .40-1.00|P -.025|S -.010|Cr .70-1.15|Mo .40-.60|Cu -.30'),
    mech: [{ condition: '+NT', size: 't ≤ 16 mm', Re: 300, Rm: [450, 600], A: 19, source: 'EN10028-2', status: U }], forms: ['plate', 'pipe'] },
  { id: '10crmo9-10', name: '10CrMo9-10', family: 'creep', designations: [D('EN', '10CrMo9-10'), D('W.Nr', '1.7380')], aliases: ['10crmo910'], density: dens(7850),
    chem: chem('EN10028-2', 'C .08-.14|Si -.50|Mn .40-.80|P -.020|S -.010|Cr 2.00-2.50|Mo .90-1.10'),
    mech: [{ condition: '+NT', size: 't ≤ 16 mm', Re: 310, Rm: [480, 630], A: 18, source: 'EN10028-2', status: U }], forms: ['plate', 'pipe'] },
  { id: 'a335-p11', name: 'ASTM A335 P11', family: 'creep', designations: [D('ASTM', 'A335 P11'), D('UNS', 'K11597')], aliases: ['p11', 'a335', 'a335 p11'], density: dens(7850),
    chem: chem('ASTM-A335', 'C .05-.15|Mn .30-.60|P -.025|S -.025|Si .50-1.00|Cr 1.00-1.50|Mo .44-.65'),
    mech: [{ condition: 'N+T', Re: 205, Rm: [415], source: 'ASTM-A335', status: U }], forms: ['pipe'] },
  { id: 'a335-p22', name: 'ASTM A335 P22', family: 'creep', designations: [D('ASTM', 'A335 P22'), D('UNS', 'K21590')], aliases: ['p22', 'a335', 'a335 p22'], density: dens(7850),
    chem: chem('ASTM-A335', 'C .05-.15|Mn .30-.60|P -.025|S -.025|Si -.50|Cr 1.90-2.60|Mo .87-1.13'),
    mech: [{ condition: 'N+T', Re: 205, Rm: [415], source: 'ASTM-A335', status: U }], forms: ['pipe'] },
  { id: 'a335-p91', name: 'ASTM A335 P91', family: 'creep', designations: [D('ASTM', 'A335 P91'), D('UNS', 'K90901'), D('EN', 'X10CrMoVNb9-1', { note: '1.4903 — close, not identical limits' })], aliases: ['p91', 'a335', 'a335 p91', '1.4903'], density: dens(7770),
    chem: chem('ASTM-A335', 'C .08-.12|Mn .30-.60|P -.020|S -.010|Si .20-.50|Cr 8.00-9.50|Mo .85-1.05|V .18-.25|Nb .06-.10|N .030-.070|Ni -.40|Al -.02', 'Type 1 limits; newer editions add Type 2 with tighter limits'),
    mech: [{ condition: 'N+T', Re: 415, Rm: [585], source: 'ASTM-A335', status: U }], forms: ['pipe'] },

  // ───── Carbon steels for Q&T (EN 10083-2)
  { id: 'c22', name: 'C22', family: 'qt-carbon', designations: [D('EN', 'C22'), D('W.Nr', '1.0402')], density: dens(7850), chem: chem('EN10083-2', 'C .17-.24|Si -.40|Mn .40-.70|P -.045|S -.045|Cr -.40|Mo -.10|Ni -.40') },
  { id: 'c35', name: 'C35', family: 'qt-carbon', designations: [D('EN', 'C35'), D('W.Nr', '1.0501')], density: dens(7850), chem: chem('EN10083-2', 'C .32-.39|Si -.40|Mn .50-.80|P -.045|S -.045|Cr -.40|Mo -.10|Ni -.40') },
  { id: 'c40', name: 'C40', family: 'qt-carbon', designations: [D('EN', 'C40'), D('W.Nr', '1.0511')], density: dens(7850), chem: chem('EN10083-2', 'C .37-.44|Si -.40|Mn .50-.80|P -.045|S -.045|Cr -.40|Mo -.10|Ni -.40') },
  { id: 'c45', name: 'C45', family: 'qt-carbon', designations: [D('EN', 'C45'), D('W.Nr', '1.0503')], aliases: ['c 45'], density: dens(7850),
    chem: chem('EN10083-2', 'C .42-.50|Si -.40|Mn .50-.80|P -.045|S -.045|Cr -.40|Mo -.10|Ni -.40', 'Cr+Mo+Ni ≤ 0.63'),
    mech: [
      { condition: '+N', size: 'd ≤ 16 mm', Re: 340, Rm: [620], A: 14, source: 'EN10083-2', status: U },
      { condition: '+N', size: '16 < d ≤ 100 mm', Re: 305, Rm: [580], A: 16, source: 'EN10083-2', status: U },
      qt('d ≤ 16 mm', 490, [700, 850], 14, 'EN10083-2'), qt('16 < d ≤ 40 mm', 430, [650, 800], 16, 'EN10083-2'), qt('40 < d ≤ 100 mm', 370, [630, 780], 17, 'EN10083-2'),
    ], app: 'شفت، محور، چرخ‌دنده با بار متوسط، پین' },
  { id: 'c45e', name: 'C45E', family: 'qt-carbon', designations: [D('EN', 'C45E'), D('W.Nr', '1.1191'), D('DIN 17200', 'Ck45', { legacy: true }), D('Iran market', 'CK45')],
    aliases: ['ck45', 'ck 45', 'سی کا ۴۵'], density: dens(7850),
    chem: chem('EN10083-2', 'C .42-.50|Si -.40|Mn .50-.80|P -.030|S -.035|Cr -.40|Mo -.10|Ni -.40', 'Cr+Mo+Ni ≤ 0.63'),
    mech: [qt('d ≤ 16 mm', 490, [700, 850], 14, 'EN10083-2'), qt('16 < d ≤ 40 mm', 430, [650, 800], 16, 'EN10083-2'), qt('40 < d ≤ 100 mm', 370, [630, 780], 17, 'EN10083-2')],
    app: 'شفت و قطعات ماشین با کنترل دقیق‌تر P/S نسبت به C45' },
  { id: 'c45r', name: 'C45R', family: 'qt-carbon', designations: [D('EN', 'C45R'), D('W.Nr', '1.1201')], density: dens(7850), chem: chem('EN10083-2', 'C .42-.50|Si -.40|Mn .50-.80|P -.030|S .020-.040|Cr -.40|Mo -.10|Ni -.40') },
  { id: 'c55', name: 'C55', family: 'qt-carbon', designations: [D('EN', 'C55'), D('W.Nr', '1.0535')], density: dens(7850), chem: chem('EN10083-2', 'C .52-.60|Si -.40|Mn .60-.90|P -.045|S -.045|Cr -.40|Mo -.10|Ni -.40') },
  { id: 'c60', name: 'C60', family: 'qt-carbon', designations: [D('EN', 'C60'), D('W.Nr', '1.0601')], density: dens(7850), chem: chem('EN10083-2', 'C .57-.65|Si -.40|Mn .60-.90|P -.045|S -.045|Cr -.40|Mo -.10|Ni -.40') },

  // ───── SAE carbon
  { id: 'sae1018', name: 'SAE 1018', family: 'plain-carbon', designations: [D('SAE/AISI', '1018'), D('UNS', 'G10180')], aliases: ['aisi 1018'], density: dens(7870), chem: chem('SAE-J403', 'C .15-.20|Mn .60-.90|P -.030|S -.050', 'P/S maxima differ between revisions — verify') },
  { id: 'sae1020', name: 'SAE 1020', family: 'plain-carbon', designations: [D('SAE/AISI', '1020'), D('UNS', 'G10200')], aliases: ['aisi 1020'], density: dens(7870), chem: chem('SAE-J403', 'C .18-.23|Mn .30-.60|P -.030|S -.050', 'P/S maxima differ between revisions — verify') },
  { id: 'sae1045', name: 'SAE 1045', family: 'plain-carbon', designations: [D('SAE/AISI', '1045'), D('UNS', 'G10450')], aliases: ['aisi 1045'], density: dens(7850), chem: chem('SAE-J403', 'C .43-.50|Mn .60-.90|P -.030|S -.050', 'P/S maxima differ between revisions — verify') },

  // ───── Alloy Q&T (EN 10083-3)
  { id: '25crmo4', name: '25CrMo4', family: 'qt-alloy', designations: [D('EN', '25CrMo4'), D('W.Nr', '1.7218')], density: dens(7850), chem: chem('EN10083-3', 'C .22-.29|Si -.40|Mn .60-.90|P -.025|S -.035|Cr .90-1.20|Mo .15-.30') },
  { id: '34crmo4', name: '34CrMo4', family: 'qt-alloy', designations: [D('EN', '34CrMo4'), D('W.Nr', '1.7220')], density: dens(7850), chem: chem('EN10083-3', 'C .30-.37|Si -.40|Mn .60-.90|P -.025|S -.035|Cr .90-1.20|Mo .15-.30') },
  { id: '42crmo4', name: '42CrMo4', nameFa: 'فولاد کروم‌مولیبدن عملیات‌حرارتی‌پذیر', family: 'qt-alloy',
    designations: [D('EN', '42CrMo4'), D('W.Nr', '1.7225'), D('Iran market', 'MO40', { note: 'نام رایج بازار ایران؛ در عمل ممکن است به 42CrMo4 یا AISI 4140 اطلاق شود — گرید و استاندارد را در فاکتور مشخص کنید' })],
    aliases: ['mo40', 'mo 40', 'mo-40', 'مو۴۰', 'مو ۴۰', 'مو40', '42 cr mo 4', '17225', 'فولاد ۷۲۲۵', '7225'], density: dens(7850),
    chem: chem('EN10083-3', 'C .38-.45|Si -.40|Mn .60-.90|P -.025|S -.035|Cr .90-1.20|Mo .15-.30'),
    mech: [qt('d ≤ 16 mm', 900, [1100, 1300], 10, 'EN10083-3'), qt('16 < d ≤ 40 mm', 750, [1000, 1200], 11, 'EN10083-3'), qt('40 < d ≤ 100 mm', 650, [900, 1100], 12, 'EN10083-3'),
      qt('100 < d ≤ 160 mm', 550, [800, 950], 13, 'EN10083-3'), qt('160 < d ≤ 250 mm', 500, [750, 900], 14, 'EN10083-3')],
    app: 'شفت‌های پربار، چرخ‌دنده، اکسل، پیچ پراستحکام، محور رولیک و درام', forms: ['bar', 'shaft', 'forging', 'plate'] },
  { id: '42crmo4-mod', name: '42CrMoS4', family: 'qt-alloy', designations: [D('EN', '42CrMoS4'), D('W.Nr', '1.7227')], density: dens(7850), chem: chem('EN10083-3', 'C .38-.45|Si -.40|Mn .60-.90|P -.025|S .020-.040|Cr .90-1.20|Mo .15-.30') },
  { id: '50crmo4', name: '50CrMo4', family: 'qt-alloy', designations: [D('EN', '50CrMo4'), D('W.Nr', '1.7228')], density: dens(7850), chem: chem('EN10083-3', 'C .46-.54|Si -.40|Mn .50-.80|P -.025|S -.035|Cr .90-1.20|Mo .15-.30') },
  { id: '41cr4', name: '41Cr4', family: 'qt-alloy', designations: [D('EN', '41Cr4'), D('W.Nr', '1.7035')], density: dens(7850), chem: chem('EN10083-3', 'C .38-.45|Si -.40|Mn .60-.90|P -.025|S -.035|Cr .90-1.20') },
  { id: '34crnimo6', name: '34CrNiMo6', family: 'qt-alloy', designations: [D('EN', '34CrNiMo6'), D('W.Nr', '1.6582'), D('Iran market', 'VCN', { note: 'نام تجاری/بازاری رایج (از نام تجاری قدیمی تولیدکننده)؛ گرید دقیق را استعلام کنید' })],
    aliases: ['vcn', 'vcn150', 'وی سی ان', '16582'], density: dens(7850),
    chem: chem('EN10083-3', 'C .30-.38|Si -.40|Mn .50-.80|P -.025|S -.035|Cr 1.30-1.70|Mo .15-.30|Ni 1.30-1.70'),
    mech: [qt('d ≤ 16 mm', 1000, [1200, 1400], 9, 'EN10083-3'), qt('16 < d ≤ 40 mm', 900, [1100, 1300], 10, 'EN10083-3'), qt('40 < d ≤ 100 mm', 800, [1000, 1200], 11, 'EN10083-3'),
      qt('100 < d ≤ 160 mm', 700, [900, 1100], 12, 'EN10083-3'), qt('160 < d ≤ 250 mm', 600, [800, 950], 13, 'EN10083-3')],
    app: 'شفت‌های سنگین با مقطع بزرگ، قطعات تحت بار ضربه‌ای' },
  { id: '30crnimo8', name: '30CrNiMo8', family: 'qt-alloy', designations: [D('EN', '30CrNiMo8'), D('W.Nr', '1.6580')], density: dens(7850), chem: chem('EN10083-3', 'C .26-.34|Si -.40|Mn .50-.80|P -.025|S -.035|Cr 1.80-2.20|Mo .30-.50|Ni 1.80-2.20') },
  { id: 'aisi4130', name: 'AISI 4130', family: 'qt-alloy', designations: [D('SAE/AISI', '4130'), D('UNS', 'G41300')], aliases: ['4130', 'sae 4130'], density: dens(7850), chem: chem('SAE-J404', 'C .28-.33|Si .15-.35|Mn .40-.60|Cr .80-1.10|Mo .15-.25|P -.035|S -.040', 'P/S maxima per AISI; SAE J404 revisions differ — verify') },
  { id: 'aisi4140', name: 'AISI 4140', family: 'qt-alloy', designations: [D('SAE/AISI', '4140'), D('UNS', 'G41400')], aliases: ['4140', 'sae 4140'], density: dens(7850), chem: chem('SAE-J404', 'C .38-.43|Si .15-.35|Mn .75-1.00|Cr .80-1.10|Mo .15-.25|P -.035|S -.040', 'P/S maxima per AISI; SAE J404 revisions differ — verify') },
  { id: 'aisi4340', name: 'AISI 4340', family: 'qt-alloy', designations: [D('SAE/AISI', '4340'), D('UNS', 'G43400')], aliases: ['4340', 'sae 4340'], density: dens(7850), chem: chem('SAE-J404', 'C .38-.43|Si .15-.35|Mn .60-.80|Cr .70-.90|Mo .20-.30|Ni 1.65-2.00|P -.035|S -.040', 'P/S maxima per AISI — verify') },
  { id: 'scm440', name: 'SCM440', family: 'qt-alloy', designations: [D('JIS', 'SCM440')], density: dens(7850), chem: chem('JIS-G4053', 'C .38-.43|Si .15-.35|Mn .60-.90|P -.030|S -.030|Cr .90-1.20|Mo .15-.30|Ni -.25|Cu -.30') },

  // ───── Case hardening (EN 10084)
  { id: '16mncr5', name: '16MnCr5', family: 'case', designations: [D('EN', '16MnCr5'), D('W.Nr', '1.7131')], aliases: ['17131'], density: dens(7850), chem: chem('EN10084', 'C .14-.19|Si -.40|Mn 1.00-1.30|P -.025|S -.035|Cr .80-1.10'), app: 'چرخ‌دنده و شفت‌های سمانته‌شونده' },
  { id: '20mncr5', name: '20MnCr5', family: 'case', designations: [D('EN', '20MnCr5'), D('W.Nr', '1.7147')], density: dens(7850), chem: chem('EN10084', 'C .17-.22|Si -.40|Mn 1.10-1.40|P -.025|S -.035|Cr 1.00-1.30') },
  { id: '18crnimo7-6', name: '18CrNiMo7-6', family: 'case', designations: [D('EN', '18CrNiMo7-6'), D('W.Nr', '1.6587'), D('DIN', '17CrNiMo6', { legacy: true, note: 'old designation — check delivery standard' })], aliases: ['17crnimo6'], density: dens(7850),
    chem: chem('EN10084', 'C .15-.21|Si -.40|Mn .50-.90|P -.025|S -.035|Cr 1.50-1.80|Mo .25-.35|Ni 1.40-1.70') },
  { id: 'aisi8620', name: 'AISI 8620', family: 'case', designations: [D('SAE/AISI', '8620'), D('UNS', 'G86200')], aliases: ['8620'], density: dens(7850), chem: chem('SAE-J404', 'C .18-.23|Si .15-.35|Mn .70-.90|Ni .40-.70|Cr .40-.60|Mo .15-.25|P -.035|S -.040', 'P/S maxima per AISI — verify') },

  // ───── Bearing
  { id: '100cr6', name: '100Cr6', family: 'bearing', designations: [D('ISO/EN', '100Cr6'), D('W.Nr', '1.3505')], aliases: ['13505'], density: dens(7810),
    chem: chem('ISO683-17', 'C .93-1.05|Si .15-.35|Mn .25-.45|P -.025|S -.015|Cr 1.35-1.60|Mo -.10'), app: 'حلقه و ساچمه بلبرینگ، غلتک' },
  { id: 'aisi52100', name: 'AISI 52100', family: 'bearing', designations: [D('SAE/AISI', '52100'), D('UNS', 'G52986')], aliases: ['52100'], density: dens(7810), chem: chem('ASTM-A295', 'C .93-1.05|Si .15-.35|Mn .25-.45|Cr 1.35-1.60|P -.025|S -.015') },
  { id: 'suj2', name: 'SUJ2', family: 'bearing', designations: [D('JIS', 'SUJ2')], density: dens(7810), chem: chem('JIS-G4805', 'C .95-1.10|Si .15-.35|Mn -.50|P -.025|S -.025|Cr 1.30-1.60') },

  // ───── Spring
  { id: '51crv4', name: '51CrV4', family: 'spring', designations: [D('EN', '51CrV4'), D('W.Nr', '1.8159'), D('DIN', '50CrV4', { legacy: true })], aliases: ['50crv4'], density: dens(7850),
    chem: chem('EN10089', 'C .47-.55|Si -.40|Mn .70-1.10|P -.025|S -.025|Cr .90-1.20|V .10-.25') },

  // ───── Tool steels (ISO 4957 / ASTM A681)
  { id: '1.2379', name: 'X153CrMoV12', family: 'cold-work', designations: [D('ISO/EN', 'X153CrMoV12'), D('W.Nr', '1.2379'), D('Iran market', '2379')], aliases: ['12379', 'd2 آلمانی'], density: dens(7700),
    chem: chem('ISO4957', 'C 1.45-1.60|Si .10-.60|Mn .20-.60|P -.030|S -.030|Cr 11.0-13.0|Mo .70-1.00|V .70-1.00') },
  { id: '1.2080', name: 'X210Cr12', family: 'cold-work', designations: [D('ISO/EN', 'X210Cr12'), D('W.Nr', '1.2080'), D('Iran market', 'SPK', { note: 'نام تجاری رایج؛ برند را استعلام کنید' })], aliases: ['12080', 'spk'], density: dens(7700),
    chem: chem('ISO4957', 'C 1.90-2.20|Si .10-.60|Mn .20-.60|P -.030|S -.030|Cr 11.0-13.0') },
  { id: 'd2', name: 'AISI D2', family: 'cold-work', designations: [D('AISI', 'D2'), D('UNS', 'T30402')], density: dens(7700), chem: chem('ASTM-A681', 'C 1.40-1.60|Mn .10-.60|Si .10-.60|Cr 11.0-13.0|Mo .70-1.20|V .50-1.10', 'verify V and Mn ranges against current A681') },
  { id: '1.2344', name: 'X40CrMoV5-1', family: 'hot-work', designations: [D('ISO/EN', 'X40CrMoV5-1'), D('W.Nr', '1.2344')], aliases: ['12344'], density: dens(7800),
    chem: chem('ISO4957', 'C .35-.42|Si .80-1.20|Mn .25-.50|P -.030|S -.020|Cr 4.80-5.50|Mo 1.20-1.50|V .85-1.15') },
  { id: 'h13', name: 'AISI H13', family: 'hot-work', designations: [D('AISI', 'H13'), D('UNS', 'T20813')], density: dens(7800), chem: chem('ASTM-A681', 'C .32-.45|Mn .20-.50|Si .80-1.20|Cr 4.75-5.50|Mo 1.10-1.75|V .80-1.20') },
  { id: '1.2311', name: '40CrMnMo7', family: 'mold', designations: [D('ISO/EN', '40CrMnMo7'), D('W.Nr', '1.2311')], aliases: ['12311'], density: dens(7850),
    chem: chem('ISO4957', 'C .35-.45|Si .20-.40|Mn 1.30-1.60|P -.030|S -.030|Cr 1.80-2.10|Mo .15-.25') },

  // ───── Wear resistant (manufacturer data, hardness only — chemistry is thickness-dependent)
  ...[['400', 370, 430], ['450', 425, 475], ['500', 470, 530]].map(([g, lo, hi]) => ({
    id: `hardox${g}`, name: `Hardox ${g}`, family: 'wear', trade: true,
    designations: [D('Trade name (SSAB)', `Hardox ${g}`, { note: 'برند تجاری؛ استاندارد عمومی معادل ندارد' })], aliases: [`hardox${g}`, `هاردوکس ${g}`], density: dens(7850),
    mech: [{ condition: 'as delivered (Q)', HBW: [lo as number, hi as number], source: 'SSAB-HARDOX', status: U as Status, note: 'nominal hardness range per manufacturer — thickness limits and chemistry: see current SSAB data sheet' }],
    app: 'لاینر شوت و قیف، تیغه، بدنه کامیون معدنی', forms: ['plate'],
  } as Material)),
  { id: 'x120mn12', name: 'X120Mn12', family: 'mn', designations: [D('W.Nr', '1.3401'), D('common', 'Hadfield steel')], aliases: ['13401', 'هادفیلد', 'منگنز ۱۲'], density: dens(7900),
    chem: chem('TYPICAL', 'C 1.10-1.30|Mn 12.0-13.0', 'only C/Mn given; Si/P/S/Cr limits depend on the delivery standard — verify'), app: 'فک سنگ‌شکن، لاینر، قطعات ضربه‌ای' },

  // ───── Stainless
  { id: '1.4301', name: 'X5CrNi18-10', family: 'austenitic', designations: [D('EN', 'X5CrNi18-10'), D('W.Nr', '1.4301')], aliases: ['14301', 'v2a'], density: dens(7900),
    chem: chem('EN10088', 'C -.07|Si -1.00|Mn -2.00|P -.045|S -.015|N -.10|Cr 17.5-19.5|Ni 8.0-10.5', 'S max for flat products; long products differ') },
  { id: '304', name: 'AISI 304', family: 'austenitic', designations: [D('AISI', '304'), D('UNS', 'S30400'), D('ASTM A312', 'TP304', { note: 'pipe' }), D('ASTM A240', '304', { note: 'plate/sheet' }), D('ASTM A182', 'F304', { note: 'forging' })], aliases: ['tp304', 'f304', 'ss304', 'استیل ۳۰۴', 'استیل 304', 'sus304'], density: dens(8000),
    chem: chem('ASTM-A240', 'C -.07|Mn -2.00|P -.045|S -.030|Si -.75|Cr 17.5-19.5|Ni 8.0-10.5|N -.10'),
    mech: [{ condition: 'annealed', size: 'plate/sheet', Re: 205, Rm: [515], A: 40, source: 'ASTM-A240', status: U }], app: 'تجهیزات غذایی، مخازن، لوله‌کشی عمومی' },
  { id: '304l', name: 'AISI 304L', family: 'austenitic', designations: [D('AISI', '304L'), D('UNS', 'S30403'), D('ASTM A312', 'TP304L', { note: 'pipe' }), D('ASTM A240', '304L', { note: 'plate/sheet' }), D('ASTM A182', 'F304L', { note: 'forging' })], aliases: ['tp304l', 'f304l', 'ss304l', 'استیل ۳۰۴ ال'], density: dens(8000),
    chem: chem('ASTM-A240', 'C -.030|Mn -2.00|P -.045|S -.030|Si -.75|Cr 17.5-19.5|Ni 8.0-12.0|N -.10'),
    mech: [{ condition: 'annealed', size: 'plate/sheet', Re: 170, Rm: [485], A: 40, source: 'ASTM-A240', status: U }] },
  { id: '1.4307', name: 'X2CrNi18-9', family: 'austenitic', designations: [D('EN', 'X2CrNi18-9'), D('W.Nr', '1.4307')], aliases: ['14307'], density: dens(7900), chem: chem('EN10088', 'C -.030|Si -1.00|Mn -2.00|P -.045|S -.015|N -.10|Cr 17.5-19.5|Ni 8.0-10.5') },
  { id: '316', name: 'AISI 316', family: 'austenitic', designations: [D('AISI', '316'), D('UNS', 'S31600'), D('ASTM A312', 'TP316', { note: 'pipe' }), D('ASTM A240', '316', { note: 'plate/sheet' }), D('ASTM A182', 'F316', { note: 'forging' })], aliases: ['tp316', 'f316', 'ss316', 'استیل ۳۱۶'], density: dens(8000),
    chem: chem('ASTM-A240', 'C -.08|Mn -2.00|P -.045|S -.030|Si -.75|Cr 16.0-18.0|Ni 10.0-14.0|Mo 2.00-3.00|N -.10'),
    mech: [{ condition: 'annealed', size: 'plate/sheet', Re: 205, Rm: [515], A: 40, source: 'ASTM-A240', status: U }] },
  { id: '316l', name: 'AISI 316L', family: 'austenitic', designations: [D('AISI', '316L'), D('UNS', 'S31603'), D('ASTM A312', 'TP316L', { note: 'pipe' }), D('ASTM A240', '316L', { note: 'plate/sheet' }), D('ASTM A182', 'F316L', { note: 'forging' })], aliases: ['tp316l', 'f316l', 'ss316l', 'استیل ۳۱۶ ال'], density: dens(8000),
    chem: chem('ASTM-A240', 'C -.030|Mn -2.00|P -.045|S -.030|Si -.75|Cr 16.0-18.0|Ni 10.0-14.0|Mo 2.00-3.00|N -.10'),
    mech: [{ condition: 'annealed', size: 'plate/sheet', Re: 170, Rm: [485], A: 40, source: 'ASTM-A240', status: U }] },
  { id: '1.4401', name: 'X5CrNiMo17-12-2', family: 'austenitic', designations: [D('EN', 'X5CrNiMo17-12-2'), D('W.Nr', '1.4401')], aliases: ['14401'], density: dens(8000), chem: chem('EN10088', 'C -.07|Si -1.00|Mn -2.00|P -.045|S -.015|N -.10|Cr 16.5-18.5|Mo 2.00-2.50|Ni 10.0-13.0') },
  { id: '1.4404', name: 'X2CrNiMo17-12-2', family: 'austenitic', designations: [D('EN', 'X2CrNiMo17-12-2'), D('W.Nr', '1.4404')], aliases: ['14404'], density: dens(8000), chem: chem('EN10088', 'C -.030|Si -1.00|Mn -2.00|P -.045|S -.015|N -.10|Cr 16.5-18.5|Mo 2.00-2.50|Ni 10.0-13.0') },
  { id: '430', name: 'AISI 430', family: 'ferritic', designations: [D('AISI', '430'), D('UNS', 'S43000')], aliases: ['ss430'], density: dens(7700), chem: chem('ASTM-A240', 'C -.12|Mn -1.00|P -.040|S -.030|Si -1.00|Cr 16.0-18.0|Ni -.75') },
  { id: '410', name: 'AISI 410', family: 'martensitic', designations: [D('AISI', '410'), D('UNS', 'S41000')], aliases: ['ss410'], density: dens(7700), chem: chem('ASTM-A240', 'C .08-.15|Mn -1.00|P -.040|S -.030|Si -1.00|Cr 11.5-13.5|Ni -.75') },
  { id: '2205', name: 'Duplex 2205', family: 'duplex', designations: [D('UNS', 'S32205'), D('W.Nr', '1.4462', { note: '1.4462 is close, not identical, to S32205' })], aliases: ['2205', 'دوپلکس'], density: dens(7800),
    chem: chem('ASTM-A240', 'C -.030|Mn -2.00|P -.030|S -.020|Si -1.00|Cr 22.0-23.0|Ni 4.5-6.5|Mo 3.0-3.5|N .14-.20') },

  // ───── Cast irons (mechanical designation — chemistry not specified by the standard)
  ...[['150', 150, 250], ['200', 200, 300], ['250', 250, 350], ['300', 300, 400]].map(([g, lo, hi]) => ({
    id: `en-gjl-${g}`, name: `EN-GJL-${g}`, family: 'gray', designations: [D('EN 1561', `EN-GJL-${g}`), D('DIN 1691', `GG${+g / 10}`, { legacy: true })], aliases: [`gg${+g / 10}`, `gg-${+g / 10}`, `چدن ${+g / 10}`], density: dens(7200, 'typical; varies with graphite content'),
    chem: { basis: 'nominal', source: 'EN1561', status: 'missing', limits: {}, note: 'EN 1561 grades are defined by mechanical properties; chemistry is at the foundry’s discretion' },
    mech: [{ condition: 'as cast (separately cast sample)', Rm: [lo as number, hi as number], source: 'EN1561', status: U as Status }],
  } as Material)),
  ...[['400-15', 400, 250, 15, 'GGG40'], ['450-10', 450, 310, 10, ''], ['500-7', 500, 320, 7, 'GGG50'], ['600-3', 600, 370, 3, 'GGG60'], ['700-2', 700, 420, 2, 'GGG70']].map(([g, Rm, Rp, A, old]) => ({
    id: `en-gjs-${g}`, name: `EN-GJS-${g}`, family: 'ductile', designations: [D('EN 1563', `EN-GJS-${g}`), ...(old ? [D('DIN 1693', old as string, { legacy: true })] : [])],
    aliases: old ? [(old as string).toLowerCase(), (old as string).toLowerCase().replace('ggg', 'ggg-')] : [], density: dens(7100, 'typical'),
    chem: { basis: 'nominal', source: 'EN1563', status: 'missing', limits: {}, note: 'defined by mechanical properties; chemistry not specified by the standard' },
    mech: [{ condition: 'separately cast sample', Re: Rp as number, Rm: [Rm as number], A: A as number, source: 'EN1563', status: U as Status, note: 'Re = Rp0.2 minimum' }],
  } as Material)),

  // ───── Aluminium (EN 573-3 / AA)
  { id: 'al6061', name: 'EN AW-6061', family: 'aluminium', designations: [D('AA', '6061'), D('EN', 'EN AW-6061'), D('EN chem.', 'AlMg1SiCu')], aliases: ['6061', 'آلومینیوم ۶۰۶۱'], density: dens(2700),
    chem: chem('EN573-3', 'Si .40-.8|Fe -.7|Cu .15-.40|Mn -.15|Mg .8-1.2|Cr .04-.35|Zn -.25|Ti -.15|Al bal') },
  { id: 'al6063', name: 'EN AW-6063', family: 'aluminium', designations: [D('AA', '6063'), D('EN', 'EN AW-6063'), D('EN chem.', 'AlMg0,7Si')], aliases: ['6063'], density: dens(2700), chem: chem('EN573-3', 'Si .20-.6|Fe -.35|Cu -.10|Mn -.10|Mg .45-.9|Cr -.10|Zn -.10|Ti -.10|Al bal') },
  { id: 'al6082', name: 'EN AW-6082', family: 'aluminium', designations: [D('AA', '6082'), D('EN', 'EN AW-6082'), D('EN chem.', 'AlSi1MgMn')], aliases: ['6082'], density: dens(2710), chem: chem('EN573-3', 'Si .7-1.3|Fe -.50|Cu -.10|Mn .40-1.0|Mg .6-1.2|Cr -.25|Zn -.20|Ti -.10|Al bal') },
  { id: 'al5083', name: 'EN AW-5083', family: 'aluminium', designations: [D('AA', '5083'), D('EN', 'EN AW-5083'), D('EN chem.', 'AlMg4,5Mn0,7')], aliases: ['5083'], density: dens(2660), chem: chem('EN573-3', 'Si -.40|Fe -.40|Cu -.10|Mn .40-1.0|Mg 4.0-4.9|Cr .05-.25|Zn -.25|Ti -.15|Al bal') },
  { id: 'al7075', name: 'EN AW-7075', family: 'aluminium', designations: [D('AA', '7075'), D('EN', 'EN AW-7075'), D('EN chem.', 'AlZn5,5MgCu')], aliases: ['7075'], density: dens(2810), chem: chem('EN573-3', 'Si -.40|Fe -.50|Cu 1.2-2.0|Mn -.30|Mg 2.1-2.9|Cr .18-.28|Zn 5.1-6.1|Ti -.20|Al bal') },

  // ───── Copper
  { id: 'c11000', name: 'C11000 (ETP)', family: 'copper', designations: [D('UNS', 'C11000'), D('EN', 'Cu-ETP / CW004A', { note: 'close; limits differ in detail' })], aliases: ['c11000', 'مس الکترولیتی'], density: dens(8890), chem: chem('ASTM-B152', 'Cu 99.90-', 'Cu includes Ag') },
  { id: 'cw614n', name: 'CuZn39Pb3', family: 'copper', designations: [D('EN', 'CuZn39Pb3'), D('EN no.', 'CW614N'), D('UNS', 'C38500', { note: 'similar, not identical' })], aliases: ['cw614n', 'برنج تراشکاری'], density: dens(8470),
    chem: chem('EN12164', 'Cu 57.0-59.0|Pb 2.5-3.5|Zn bal', 'other elements (Fe, Ni, Sn, Al) have small maxima — verify') },

  // ───── Titanium
  { id: 'ti-gr2', name: 'Titanium Grade 2', family: 'titanium', designations: [D('ASTM', 'Grade 2'), D('UNS', 'R50400'), D('W.Nr', '3.7035', { note: 'close' })], aliases: ['ti gr2', 'grade 2'], density: dens(4510),
    chem: chem('ASTM-B265', 'N -.03|C -.08|H -.015|Fe -.30|O -.25|Ti bal'), mech: [{ condition: 'annealed', Re: 275, ReMax: 450, Rm: [345], A: 20, source: 'ASTM-B265', status: U }] },
  { id: 'ti-gr5', name: 'Titanium Grade 5 (Ti-6Al-4V)', family: 'titanium', designations: [D('ASTM', 'Grade 5'), D('UNS', 'R56400'), D('W.Nr', '3.7165', { note: 'close' })], aliases: ['ti6al4v', 'ti-6al-4v', 'grade 5'], density: dens(4430),
    chem: chem('ASTM-B265', 'Al 5.5-6.75|V 3.5-4.5|Fe -.40|O -.20|C -.08|N -.05|H -.015|Ti bal'), mech: [{ condition: 'annealed', Re: 828, Rm: [895], A: 10, source: 'ASTM-B265', status: U }] },
];

/** Grades from the priority list that exist only as names (no record yet) — reported, never invented. */
export const PENDING_NAMES = ['S275J0', 'S275J2', 'S355J0', 'S355K2', 'S420 (sub-grade?)', 'S460', 'ASTM A572 Gr.50', 'C10', 'C15', 'C25', 'C30', 'C50', 'C75', 'C85', 'SAE 1010', 'SAE 1030', 'SAE 1035', 'SAE 1040', 'SAE 1050', 'SAE 1060', 'SAE 1080', '36CrNiMo4', '40Cr', 'AISI 4142', 'SCM435', 'SNCM439', '20MoCr4', '15CrNi6', 'AISI 9310', '100CrMnSi6-4', '60SiCr7', '55Si7', 'SAE 5160', 'SAE 6150', '1.2510', '1.2714', '1.2343', '1.2738', '1.3343 (M2)', 'D3', 'H11', 'O1', 'P20', 'M35', 'M42', '201', '202', '301', '303', '304H', '309/309S', '310/310S', '316Ti', '317L', '321', '347', '420 (sub-grade?)', '440C', '630 / 17-4PH', 'Super Duplex 2507', '904L', 'Hardox 550/600/HiTuf', 'Dillidur 400/450/500', 'Raex 400/450/500', 'Creusabro 4800/8000', 'GG20/GG30 legacy mapping', '1050', '1060', '1100', '2014', '2024', '3003', '5052', '5754', '6060', 'C10100', 'C26000', 'C36000', 'C51000', 'C93200', 'C95400', 'CuZn37', 'CuSn8', 'CuSn12', 'CuAl10Ni5Fe4', 'Titanium Grade 1/7', 'Inconel 600/625/718', 'Monel 400', 'Hastelloy C276', 'ASTM A285 Gr.C', 'ASTM A515 Gr.70', 'ASTM A387 Gr.11/12/22', 'ASTM A335 P5/P9', 'ASTM A179/A192 boiler tube', 'ASTM A252', 'ASTM A350 LF2', 'ASTM A182 F11/F22', 'API 5L X80', 'P355N / P355NL1 (DIN 1629 St52.0)', 'EN 10219 S355J2H (cold formed)', 'ASTM A513', 'DC01 / SPCC'];
