// Shared: properties table + quick weight/price panel for any built section.
import { useState } from 'react';
import type { SectionResult } from '../engine/shapes';
import { kgPerMetre } from '../engine/weight';
import { useL } from '../store/settings';
import { useFmt } from './format';
import { Chip, Field, KV, Note } from './kit';
import { MaterialPicker, densityOf, familyOf } from './MaterialPicker';

export function propRows(r: SectionResult, family: string) {
  const p = r.props; const rows: { k: string; sym: string; v: number; unit: string; note?: string }[] = [
    { k: 'سطح مقطع', sym: 'A', v: p.A / 100, unit: 'cm²' },
    { k: 'ممان دوم سطح حول x', sym: 'Ix', v: p.Ix / 1e4, unit: 'cm⁴' }, { k: 'ممان دوم سطح حول y', sym: 'Iy', v: p.Iy / 1e4, unit: 'cm⁴' },
    { k: 'مدول مقطع الاستیک x', sym: 'Wel,x', v: p.Wx / 1e3, unit: 'cm³' }, { k: 'مدول مقطع الاستیک y', sym: 'Wel,y', v: p.Wy / 1e3, unit: 'cm³' },
    { k: 'مدول پلاستیک x', sym: 'Wpl,x', v: p.Wplx / 1e3, unit: 'cm³' }, { k: 'مدول پلاستیک y', sym: 'Wpl,y', v: p.Wply / 1e3, unit: 'cm³' },
    { k: 'شعاع ژیراسیون x', sym: 'ix', v: p.ix / 10, unit: 'cm' }, { k: 'شعاع ژیراسیون y', sym: 'iy', v: p.iy / 10, unit: 'cm' },
    { k: 'سطح خارجی در متر', sym: 'AL', v: p.perimeterOuter / 1000, unit: 'm²/m' },
  ];
  if (family === 'L' || Math.abs(p.Ixy) > 1e-6 * (p.Ix + p.Iy)) rows.push({ k: 'ممان حاصل‌ضرب سطح', sym: 'Ixy', v: p.Ixy / 1e4, unit: 'cm⁴' }, { k: 'ممان اصلی بیشینه', sym: 'Iu', v: p.I1 / 1e4, unit: 'cm⁴' }, { k: 'ممان اصلی کمینه', sym: 'Iv', v: p.I2 / 1e4, unit: 'cm⁴' }, { k: 'زاویه محور اصلی', sym: 'α', v: p.alpha * 180 / Math.PI, unit: '°' });
  if (r.built.It) rows.push({ k: 'ثابت پیچشی', sym: 'It', v: r.built.It.value / 1e4, unit: 'cm⁴', note: r.built.It.method });
  rows.push({ k: 'مرکز سطح از لبه چپ', sym: 'ex', v: (p.Cx - p.bbox.x0) / 10, unit: 'cm' }, { k: 'مرکز سطح از لبه پایین', sym: 'ey', v: (p.Cy - p.bbox.y0) / 10, unit: 'cm' });
  return rows;
}

export function PropsTable({ r, family, highlight, onHover }: { r: SectionResult; family: string; highlight?: string | null; onHover?: (k: string | null) => void }) {
  const f = useFmt(); const L = useL();
  return <div>
    <table className="tbl"><tbody>{propRows(r, family).map(x => <tr key={x.sym} onMouseEnter={() => onHover?.(x.sym)} onMouseLeave={() => onHover?.(null)} className={highlight === x.sym ? 'bg-acc/10' : ''}>
      <td className="text-tx2 text-xs whitespace-normal" title={x.note}>{L(x.k, x.sym)}</td><td className="code font-medium">{x.sym}</td><td className="num text-end">{f(x.v, Math.abs(x.v) >= 100 ? 1 : 3)}</td><td className="code text-xs text-tx2">{x.unit}</td></tr>)}</tbody></table>
    <p className="text-[10px] text-tx2 mt-2">{L('همه خواص بالا «محاسباتی» از هندسه هستند (روش انتگرال چندضلعی؛ کمان‌ها با قطعات ریز تقریب زده شده‌اند).', 'All values above are CALCULATED from geometry (polygon integration).')}</p>
    {r.built.notes.map(n => <p key={n} className="text-[11px] text-warn mt-1">⚠ {n}</p>)}
  </div>;
}

export function QuickCalc({ r, catMass, rolledSteel, defaultLength = 6000, onLength, onMaterial }: { r: SectionResult; catMass?: number; rolledSteel?: boolean; defaultLength?: number; onLength?: (L: number) => void; onMaterial?: (id: string) => void }) {
  const L = useL(); const f = useFmt();
  const [len, setLen] = useState(String(defaultLength)), [qty, setQty] = useState('1'), [mat, setMat] = useState('g-steel'), [rho, setRho] = useState('7850'), [ppk, setPpk] = useState('');
  const density = densityOf(mat, +rho); const geo = kgPerMetre(r.props.A, density);
  const useCat = catMass !== undefined && density === 7850;
  const perM = useCat ? catMass! : geo; const Lm = +len / 1000; const n = Math.max(0, Math.floor(+qty));
  const total = perM * Lm * n; const price = +ppk > 0 ? total * +ppk : undefined;
  const fam = familyOf(mat);
  const bad = rolledSteel && (['aluminium', 'copper', 'titanium', 'gray', 'ductile'].includes(fam ?? '') || ['g-al', 'g-ci', 'g-cu', 'g-br'].includes(mat));
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <Field label={L('طول', 'Length')} unit="mm" value={len} onChange={v => { setLen(v); onLength?.(+v); }} error={+len <= 0 ? L('طول باید مثبت باشد', 'Must be > 0') : undefined} />
      <Field label={L('تعداد', 'Qty')} value={qty} onChange={setQty} step="1" error={!Number.isInteger(+qty) || +qty < 1 ? L('عدد صحیح مثبت', 'positive integer') : undefined} />
    </div>
    <label className="block"><span className="label">{L('جنس', 'Material')}</span><MaterialPicker value={mat} onChange={id => { setMat(id); onMaterial?.(id); }} /></label>
    {mat === 'custom' && <Field label={L('چگالی', 'Density')} unit="kg/m³" value={rho} onChange={setRho} />}
    {bad && <Note tone="bad">{L('این مقطع استاندارد نوردگرم فولادی است؛ جنس انتخاب‌شده با استاندارد فرم عرضه سازگار نیست. وزن فقط هندسی است.', 'This is a hot-rolled steel standard section; selected material is incompatible with the product standard.')}</Note>}
    <Field label={L('قیمت هر کیلوگرم (اختیاری)', 'Price per kg (optional)')} unit={L('تومان', 'IRT')} value={ppk} onChange={setPpk} />
    <div className="rounded-lg bg-bg2 p-3">
      <KV k={L('وزن واحد طول (هندسی)', 'Mass/m (geometric)')} v={f(geo, 3)} unit="kg/m" />
      {catMass !== undefined && <KV k={<span>{L('وزن کاتالوگ', 'Catalogue mass')} <Chip tone="warn">{L('تأییدنشده', 'unverified')}</Chip></span>} v={f(catMass, 2)} unit="kg/m" />}
      {catMass !== undefined && <KV k={L('اختلاف هندسی با کاتالوگ', 'Geometric vs catalogue')} v={`${f((geo / catMass - 1) * 100, 2)}%`} />}
      <KV k={<b>{L('وزن کل', 'Total mass')}</b>} v={<b className="text-acc text-base">{f(total, 2)}</b>} unit="kg" />
      {price !== undefined && <KV k={<b>{L('قیمت کل مواد', 'Material cost')}</b>} v={<b>{f(price, 0)}</b>} unit={L('تومان', 'IRT')} />}
      <p className="text-[10px] text-tx2 mt-1">{useCat ? L('مبنا: جرم کاتالوگ (چگالی ۷۸۵۰)', 'Basis: catalogue mass (ρ 7850)') : L(`مبنا: سطح مقطع × چگالی ${density}`, `Basis: area × ρ ${density}`)}</p>
    </div>
  </div>;
}
