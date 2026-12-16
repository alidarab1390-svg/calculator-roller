import { useState } from 'react';
import { Ruler } from 'lucide-react';
import { convert, rpmToSurface, surfaceToRpm, UNITS, type Qty } from '../engine/units';
import { useL } from '../store/settings';
import { Card, Field, Note, PageHead, Select } from '../ui/kit';
import { useFmt } from '../ui/format';

const Q: [Qty, string, string][] = [['length', 'طول', 'Length'], ['area', 'سطح', 'Area'], ['volume', 'حجم', 'Volume'], ['mass', 'جرم', 'Mass'], ['density', 'چگالی', 'Density'], ['stress', 'تنش و فشار', 'Stress/pressure'], ['force', 'نیرو', 'Force'], ['torque', 'گشتاور', 'Torque'], ['power', 'توان', 'Power'], ['temperature', 'دما', 'Temperature'], ['speed', 'سرعت', 'Speed']];
export default function Units() {
  const L = useL(); const f = useFmt();
  return <>
    <PageHead icon={<Ruler size={20} />} title={L('تبدیل واحدهای مهندسی', 'Engineering units')} sub={L('ضرایب دقیق (g₀ = 9.80665، lb = 0.45359237 kg، in = 25.4 mm)', 'Exact factors')} />
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{Q.map(([q, fa, en]) => <Conv key={q} q={q} title={L(fa, en)} f={f} />)}
      <RpmCard /><Card title={L('سختی', 'Hardness')}><Note>{L('تبدیل HBW/HRC/HRB/HV فقط بر اساس جداول ISO 18265 یا ASTM E140 و برای خانواده ماده مناسب معتبر است. این جداول هنوز از منبع رسمی وارد نشده‌اند؛ برای جلوگیری از خطا، تبدیل سختی در این نسخه غیرفعال است.', 'Hardness conversion disabled until ISO 18265 / ASTM E140 tables are entered from source.')}</Note></Card></div>
  </>;
}
function Conv({ q, title, f }: { q: Qty; title: string; f: (v: number, dp?: number) => string }) {
  const units = q === 'temperature' ? ['°C', '°F', 'K'] : Object.keys(UNITS[q]);
  const [v, setV] = useState('1'), [from, setFrom] = useState(units[q === 'stress' ? 2 : 0]);
  let err = ''; const out = units.map(u => { try { return [u, convert(q, +v, from, u)] as const; } catch (e) { err = (e as Error).message; return [u, NaN] as const; } });
  return <Card title={title}><div className="grid grid-cols-[1fr_120px] gap-2"><Field label="" value={v} onChange={setV} /><Select label="" value={from} onChange={setFrom} options={units.map(u => ({ v: u, l: u }))} /></div>
    {err && <p className="text-xs text-bad mt-1">{err}</p>}
    <div className="mt-2">{out.filter(([u]) => u !== from).map(([u, x]) => <div key={u} className="flex justify-between py-1 text-sm border-b border-line/40"><span className="num ltr">{f(x, Math.abs(x) < 1 ? 6 : 4)}</span><span className="code text-tx2 text-xs">{u}</span></div>)}</div></Card>;
}
function RpmCard() {
  const L = useL(); const f = useFmt(); const [D, setD] = useState('100'), [rpm, setRpm] = useState('500'), [vc, setVc] = useState('');
  return <Card title={L('دور ↔ سرعت سطحی', 'rpm ↔ surface speed')}><div className="grid grid-cols-2 gap-2"><Field label="Ø" unit="mm" value={D} onChange={setD} /><Field label="rpm" value={rpm} onChange={setRpm} /></div>
    <p className="text-sm mt-2">v = <bdi className="num">{f(rpmToSurface(+rpm, +D), 2)}</bdi> m/min · <bdi className="num">{f(rpmToSurface(+rpm, +D) / 60, 3)}</bdi> m/s</p>
    <Field className="mt-2" label="vc" unit="m/min" value={vc} onChange={setVc} />{+vc > 0 && <p className="text-sm mt-1">n = <bdi className="num">{f(surfaceToRpm(+vc, +D), 1)}</bdi> rpm</p>}</Card>;
}
