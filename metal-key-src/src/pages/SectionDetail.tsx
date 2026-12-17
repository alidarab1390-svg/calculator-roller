import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { PROFILES, SERIES, profilesOf } from '../data';
import { SOURCES } from '../data/sources';
import { buildSection, FAMILIES } from '../engine/shapes';
import { useL } from '../store/settings';
import { logHistory } from '../store/db';
import { Card, Chip, Code, Empty, StatusChip, Tabs } from '../ui/kit';
import { SectionDrawing, svgToString } from '../ui/Drawing';
import { Lazy3D } from '../three/Lazy3D';
import { PropsTable, QuickCalc } from '../ui/SectionPanel';
import { FavBtn } from '../ui/materialBits';
import { downloadText, fmt, toCSV } from '../ui/format';
import { familyOf } from '../ui/MaterialPicker';
import { finishForFamily } from '../three/Viewer3D';

export default function SectionDetail() {
  const { series = 'IPE', size } = useParams(); const L = useL(); const nav = useNavigate();
  const S = SERIES.find(s => s.id === series); const sizes = profilesOf(series);
  const p = sizes.find(x => x.id === size) ?? sizes[0];
  const [hl, setHl] = useState<string | null>(null); const [len, setLen] = useState(1500); const [mat, setMat] = useState('g-steel'); const [mtab, setMtab] = useState<'list' | 'view' | 'props'>('view');
  const [filter, setFilter] = useState('');
  const r = useMemo(() => p && buildSection(p.family, p.params), [p]);
  useEffect(() => { if (p) logHistory({ kind: 'view', label: p.name, route: `/section/${series}/${encodeURIComponent(p.id)}` }); }, [p, series]);
  if (!S || !p || !r) return <Empty title={L('مقطع پیدا نشد', 'Section not found')} />;
  const F = FAMILIES[p.family];
  const finish = mat.startsWith('g-') ? ({ 'g-ss': 'brushed', 'g-al': 'aluminium', 'g-ci': 'castiron', 'g-cu': 'copper', 'g-br': 'brass' } as any)[mat] ?? 'carbon' : finishForFamily(familyOf(mat));
  const exportTable = () => downloadText(`${S.id}-table.csv`, toCSV([[S.std, 'unverified dimensions; properties calculated'], ['Size', ...F.params.map(x => x.key + ' mm'), 'A cm2', 'G cat kg/m', 'G geo kg/m', 'Ix cm4', 'Iy cm4', 'Wx cm3', 'Wy cm3', 'Wplx cm3', 'ix cm', 'iy cm'],
    ...sizes.map(z => { const q = buildSection(z.family, z.params).props; return [z.name, ...F.params.map(x => z.params[x.key]), +(q.A / 100).toFixed(2), z.catMass, +(q.A * 7.85e-3).toFixed(2), +(q.Ix / 1e4).toFixed(1), +(q.Iy / 1e4).toFixed(1), +(q.Wx / 1e3).toFixed(1), +(q.Wy / 1e3).toFixed(1), +(q.Wplx / 1e3).toFixed(1), +(q.ix / 10).toFixed(2), +(q.iy / 10).toFixed(2)]; })]), 'text/csv');
  const list = <Card pad={false} title={<span className="flex items-center gap-2">{L(S.fa, S.en)}</span>} actions={<button className="btn-ghost !h-8 !px-2" onClick={exportTable} title="CSV"><Download size={15} /></button>}>
    <div className="px-3 pb-2"><input className="input !h-9" placeholder={L('فیلتر سایز…', 'Filter…')} value={filter} onChange={e => setFilter(e.target.value)} /></div>
    <div className="max-h-[560px] overflow-auto scroll-thin"><table className="tbl"><thead><tr><th>{L('سایز', 'Size')}</th>{F.params.slice(0, 2).map(x => <th key={x.key} className="code">{x.key}</th>)}<th>kg/m</th></tr></thead>
      <tbody>{sizes.filter(z => z.name.toLowerCase().includes(filter.toLowerCase())).map(z => <tr key={z.id} onClick={() => { nav(`/section/${series}/${encodeURIComponent(z.id)}`, { replace: true }); setMtab('view'); }} className={`cursor-pointer ${z.id === p.id ? '!bg-acc/12 text-acc' : ''}`}>
        <td className="code">{z.name.replace(series + ' ', '')}</td>{F.params.slice(0, 2).map(x => <td key={x.key} className="num">{z.params[x.key]}</td>)}<td className="num">{z.catMass ?? fmt(buildSection(z.family, z.params).props.A * 7.85e-3, 2)}</td></tr>)}</tbody></table></div>
  </Card>;
  const view = <div className="space-y-3">
    <SectionDrawing id="sec-main" built={r.built} props={r.props} values={p.params} highlight={hl} onHover={setHl} onPick={setHl} showPrincipal={p.family === 'L'} height={380} />
    <div className="flex gap-2 no-print"><button className="btn-outline !h-8 text-xs" onClick={() => downloadText(`${p.name}.svg`, svgToString('sec-main'), 'image/svg+xml')}>SVG</button></div>
    <Lazy3D parts={[{ loops: r.built.loops, length: len, finish }]} height={300} />
  </div>;
  const props = <div className="space-y-4">
    <Card title={L('ابعاد', 'Dimensions')}><table className="tbl"><tbody>{F.params.map(x => <tr key={x.key} onMouseEnter={() => setHl(x.key)} onMouseLeave={() => setHl(null)} className={hl === x.key ? 'bg-acc/10' : ''}>
      <td className="text-xs text-tx2">{L(x.fa, x.en)}</td><td className="code font-medium">{x.key}</td><td className="num text-end">{p.params[x.key] || (x.key === 'ro' ? L('طبق EN 10219', 'per EN 10219') : 0)}</td><td className="code text-xs text-tx2">mm</td></tr>)}
      {p.family === 'I' && <tr><td className="text-xs text-tx2">{L('ارتفاع آزاد جان', 'Clear web depth')}</td><td className="code">d</td><td className="num text-end">{fmt(p.params.h - 2 * p.params.tf - 2 * p.params.r, 1)}</td><td className="code text-xs text-tx2">mm</td></tr>}
      {p.family === 'CHS' && <tr><td className="text-xs text-tx2">{L('قطر داخلی', 'Inside diameter')}</td><td className="code">ID</td><td className="num text-end">{fmt(p.params.D - 2 * p.params.t, 2)}</td><td className="code text-xs text-tx2">mm</td></tr>}
    </tbody></table></Card>
    <Card title={L('محاسبه سریع', 'Quick calculation')}><QuickCalc r={r} catMass={p.catMass} rolledSteel={['IPE', 'HEA', 'HEB', 'UPN', 'L'].includes(series)} defaultLength={6000} onLength={v => v > 0 && setLen(Math.min(v, 12000))} onMaterial={setMat} /></Card>
    <Card title={L('مشخصات هندسی', 'Section properties')}><PropsTable r={r} family={p.family} highlight={hl} onHover={setHl} /></Card>
  </div>;
  return <div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><div className="text-xs text-tx2"><Link to="/sections" className="hover:text-acc">{L('مقاطع', 'Sections')}</Link> › {L(S.fa, S.en)}</div>
        <h1 className="text-3xl font-bold mt-1"><Code>{p.name}</Code></h1>
        <div className="flex flex-wrap gap-2 mt-1 items-center text-xs text-tx2"><Code>{S.std}</Code> · {SOURCES[p.source]?.title} <StatusChip s="unverified" short />{p.nps && <Chip>NPS {p.nps} · DN {sizesDN(p.nps)} · OD {p.params.D} mm</Chip>}</div>
        {S.note && <p className="text-[11px] text-warn mt-1">⚠ {S.note}</p>}
      </div>
      <FavBtn k={`p/${series}/${p.id}`} kind="profile" label={p.name} />
    </div>
    <div className="lg:hidden"><Tabs tabs={[{ v: 'list', l: L('سایزها', 'Sizes') }, { v: 'view', l: L('نما', 'View') }, { v: 'props', l: L('مشخصات و محاسبه', 'Properties') }]} value={mtab} onChange={setMtab} /></div>
    <div className="hidden lg:grid grid-cols-[250px_1fr_340px] 2xl:grid-cols-[320px_1fr_400px] gap-4 items-start">{list}{view}{props}</div>
    <div className="lg:hidden">{mtab === 'list' ? list : mtab === 'view' ? view : props}</div>
  </div>;
}
import { PIPE_TABLE } from '../data/profiles';
const sizesDN = (nps: string) => PIPE_TABLE.find(x => x.nps === nps)?.dn;
