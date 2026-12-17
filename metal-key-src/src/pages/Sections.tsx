import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Shapes } from 'lucide-react';
import { SERIES, profilesOf } from '../data';
import { buildSection, FAMILIES } from '../engine/shapes';
import { useL } from '../store/settings';
import { Card, Code, PageHead } from '../ui/kit';
import { Thumb } from '../ui/Thumb';

const PARAMETRIC = ['ROUND', 'SQ', 'HEX', 'WI', 'C', 'RHS', 'CHS', 'L'];
export default function Sections() {
  const L = useL();
  const cards = useMemo(() => SERIES.map(s => { const sizes = profilesOf(s.id); const mid = sizes[Math.floor(sizes.length / 3)]; return { s, sizes, loops: buildSection(mid.family, mid.params).built.loops, mid }; }), []);
  return <>
    <PageHead icon={<Shapes size={20} />} title={L('بانک مقاطع و پروفیل‌ها', 'Industrial Sections & Profiles')} sub={L('هندسه واقعی و پارامتریک — خواص از هندسه محاسبه می‌شود؛ جرم کاتالوگ جداگانه نمایش داده می‌شود', 'True parametric geometry; properties computed from geometry')} />
    <h2 className="h2 mb-3">{L('مقاطع استاندارد', 'Standard series')}</h2>
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {cards.map(({ s, sizes, loops, mid }) => <Link key={s.id} to={`/section/${s.id}/${encodeURIComponent(mid.id)}`} className="card p-4 hover:border-acc/50 transition flex gap-4">
        <div className="shrink-0 rounded-lg bg-bg2 p-2"><Thumb loops={loops} size={72} /></div>
        <div className="min-w-0"><div className="font-medium">{L(s.fa, s.en)}</div><Code className="text-xs text-tx2">{s.std}</Code><div className="text-xs text-tx2 mt-1">{sizes.length} {L('سایز', 'sizes')} · <Code>{sizes[0].name}</Code> … <Code>{sizes[sizes.length - 1].name}</Code></div></div>
      </Link>)}
    </div>
    <h2 className="h2 mt-8 mb-3">{L('مقاطع پارامتریک (ابعاد دلخواه)', 'Parametric sections (any size)')}</h2>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {PARAMETRIC.map(f => { const F = FAMILIES[f]; const p = Object.fromEntries(F.params.map(x => [x.key, x.def])); const loops = buildSection(f, p).built.loops;
        return <Link key={f} to={`/weight?f=${f}`} className="card p-4 hover:border-acc/50 transition text-center"><div className="mx-auto w-fit rounded-lg bg-bg2 p-2"><Thumb loops={loops} size={64} /></div><div className="text-sm mt-2">{L(F.fa, F.en)}</div></Link>; })}
    </div>
    <Card className="mt-6" title={L('در نوبت توسعه', 'Planned')}>
      <p className="muted">{L('IPN، HEM، UPE، نبشی نامساوی، T، Z، ریل، ورق آجدار و جداول ASTM/AISC/JIS — پس از ورود از منبع معتبر اضافه می‌شوند. برای هر مقطع دلخواه از «ترسیم مقطع سفارشی» یا «تیر ورق جوشی» استفاده کنید.', 'More series will be added from verified sources. Use the custom section tool meanwhile.')}</p>
    </Card>
  </>;
}
