import { ReactNode, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GitCompare, X, Download, Share2, Save } from 'lucide-react';
import { getMat } from '../data';
import { cevMax } from '../engine/chemistry';
import { ELEMENT_ORDER } from '../data/elements';
import { useL } from '../store/settings';
import { db, logHistory } from '../store/db';
import { useLive } from '../store/live';
import { Card, Code, Field, Note, PageHead, StatusChip } from '../ui/kit';
import { MatSelect } from '../ui/MatSelect';
import { limitText } from '../ui/materialBits';
import { downloadText, fmt, toCSV } from '../ui/format';

const COLORS = ['#B0498F', '#C27A32', '#3694FF', '#22A06B', '#E0B020', '#7C5CC4', '#E05A6A', '#0EA5B7', '#8A6E4B', '#64748B'];
const PRESETS: [string, string, string][] = [
  ['استیل‌های رایج', 'Common stainless', '304,304l,316,316l,1.4541,1.4571'],
  ['زنگ‌نزن مارتنزیتی', 'Martensitic stainless', '1.4006,1.4021,1.4028,1.4057,1.4313,1.4418,1.4542'],
  ['دوپلکس', 'Duplex', '1.4362,1.4462,1.4410,1.4162'],
  ['لوله فولادی', 'Carbon steel pipe', 'a106b,a53b,api5l-b,p235tr2,e235,e355'],
  ['شفت و محور', 'Shafts', 'c45,42crmo4,34crnimo6,30crnimo8,36crnimo4,aisi4140'],
  ['ساختمانی', 'Structural', 's235jr,s275jr,s355j2,s355k2,a36,a572-50'],
  ['فولاد ابزار', 'Tool steel', '1.2379,1.2080,1.2510,1.2363,1.2344,1.3343'],
  ['آلومینیوم', 'Aluminium', 'al6061,al6063,al6082,al5083,al7075,al2024'],
  ['مس و برنز', 'Copper alloys', 'c11000,cw614n,cw508l,c93200,cw453k,cw307g'],
];
export default function Compare() {
  const L = useL(); const [sp, setSp] = useSearchParams();
  const [ids, setIds] = useState<string[]>(() => (sp.get('ids') ?? '42crmo4,aisi4140,scm440').split(',').filter(id => getMat(id)).slice(0, 10));
  const [onlyDiff, setOnlyDiff] = useState(false); const [D, setD] = useState('100'), [Len, setLen] = useState('1000');
  const mats = ids.map(id => getMat(id)!);
  const prices = useLive(() => db.prices.toArray(), [], []);
  const update = (n: string[]) => { setIds(n); setSp({ ids: n.join(',') }, { replace: true }); };
  const rows = useMemo(() => {
    const r: { k: ReactNode; key: string; vals: string[]; group: string }[] = [];
    r.push({ key: 'family', k: L('خانواده', 'Family'), vals: mats.map(m => m.family), group: 'g' });
    r.push({ key: 'wnr', k: 'W.Nr / UNS', vals: mats.map(m => m.designations.find(d => d.sys === 'W.Nr' || d.sys === 'UNS')?.value ?? '—'), group: 'g' });
    r.push({ key: 'rho', k: L('چگالی kg/m³', 'Density kg/m³'), vals: mats.map(m => m.density ? String(m.density.value) : '—'), group: 'p' });
    const els = ELEMENT_ORDER.filter(e => mats.some(m => m.chem?.limits[e]));
    for (const e of els) r.push({ key: 'el' + e, k: <Code>{e} %</Code>, vals: mats.map(m => limitText(m.chem?.limits[e])), group: 'c' });
    r.push({ key: 'cev', k: 'CEV max', vals: mats.map(m => { const c = cevMax(m); return c ? c.toFixed(2) : '—'; }), group: 'c' });
    const conds = [...new Set(mats.flatMap(m => (m.mech ?? []).map(x => `${x.condition} | ${x.size ?? ''}`)))];
    for (const c of conds) { const [cond, size] = c.split(' | ');
      const pick = (m: typeof mats[0]) => m.mech?.find(x => x.condition === cond && (x.size ?? '') === size);
      r.push({ key: 're' + c, k: <span>Re min <span className="text-tx2 text-[10px] code">{cond} {size}</span></span>, vals: mats.map(m => String(pick(m)?.Re ?? '—')), group: 'm' });
      r.push({ key: 'rm' + c, k: <span>Rm <span className="text-tx2 text-[10px] code">{cond} {size}</span></span>, vals: mats.map(m => { const x = pick(m)?.Rm; return x ? (x[1] ? `${x[0]}–${x[1]}` : `≥${x[0]}`) : '—'; }), group: 'm' });
      if (mats.some(m => pick(m)?.HBW)) r.push({ key: 'hb' + c, k: <span>HBW <span className="text-tx2 text-[10px] code">{cond}</span></span>, vals: mats.map(m => pick(m)?.HBW?.join('–') ?? '—'), group: 'm' });
    }
    r.push({ key: 'w', k: L(`وزن میلگرد Ø${D}×${Len}`, `Bar Ø${D}×${Len} mass`), vals: mats.map(m => m.density ? fmt(Math.PI * (+D) ** 2 / 4 * +Len * m.density.value * 1e-9, 2) + ' kg' : '—'), group: 'p' });
    r.push({ key: 'price', k: L('آخرین قیمت ثبت‌شده', 'Last recorded price'), vals: mats.map(m => { const n = [m.name, ...m.designations.map(d => d.value)].map(s => s.toLowerCase()); const p = (prices ?? []).filter(x => n.includes(x.grade.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date))[0]; return p ? `${fmt(p.price, 0)} ${p.currency}/${p.unit} (${p.date})` : '—'; }), group: 'p' });
    return r;
  }, [mats, D, Len, prices, L]); // eslint-disable-line
  const shown = rows.filter(r => !onlyDiff || new Set(r.vals).size > 1);
  const groups: Record<string, string> = { g: L('عمومی', 'General'), c: L('ترکیب شیمیایی (٪، آنالیز ذوب)', 'Chemistry (cast)'), m: L('خواص مکانیکی (فقط در شرایط یکسان)', 'Mechanical (same condition only)'), p: L('فیزیکی، وزن، قیمت', 'Physical, mass, price') };
  const els = ELEMENT_ORDER.filter(e => mats.some(m => { const l = m.chem?.limits[e]; return l && l.type !== 'balance' && (l.max ?? l.min ?? 0) >= 0.1; }));
  const mid = (m: typeof mats[0], e: string) => { const l = m.chem?.limits[e]; if (!l) return 0; return l.type === 'range' ? ((l.min! + l.max!) / 2) : l.type === 'max' ? 0 : l.min ?? 0; };
  const maxMid = Math.max(0.01, ...els.flatMap(e => mats.map(m => mid(m, e))));
  return <>
    <PageHead icon={<GitCompare size={20} />} title={L('مقایسه متریال‌ها', 'Material comparison')} sub={L('۲ تا ۱۰ گرید در یک جدول — شیمی، مکانیک، نام‌ها، وزن و قیمت', '2–10 grades in one table')} actions={<>
      <button className="btn-outline" onClick={() => downloadText('comparison.csv', toCSV([['Property', ...mats.map(m => m.name)], ...shown.map(r => [r.key, ...r.vals])]), 'text/csv')}><Download size={15} />Excel (CSV)</button>
      <button className="btn-outline" onClick={() => window.print()}>PDF</button>
      <button className="btn-outline" onClick={() => navigator.clipboard?.writeText(location.href)}><Share2 size={15} /></button>
      <button className="btn-outline" onClick={() => logHistory({ kind: 'calc', label: L('مقایسه: ', 'Compare: ') + mats.map(m => m.name).join(' / '), route: `/compare?ids=${ids.join(',')}` })}><Save size={15} />{L('ذخیره', 'Save')}</button></>} />
    <div className="flex flex-wrap gap-1.5 mb-3 no-print items-center"><span className="text-xs text-tx2 me-1">{L('مقایسه‌های آماده:', 'Presets:')}</span>
      {PRESETS.map(p => <button key={p[0]} onClick={() => update(p[2].split(','))} className="h-7 px-2.5 rounded-full border border-line text-xs hover:border-acc hover:text-acc">{L(p[0], p[1])}</button>)}</div>
    <div className="flex flex-wrap gap-2 mb-4 items-end">
      {mats.map((m, i) => <span key={m.id} className="chip !text-sm !py-1.5 border-line" style={{ borderColor: COLORS[i] }}><Code>{m.name}</Code><button onClick={() => update(ids.filter(x => x !== m.id))}><X size={13} /></button></span>)}
      {ids.length < 10 && <div className="w-56"><MatSelect onChange={id => !ids.includes(id) && update([...ids, id])} exclude={ids} placeholder={L('+ افزودن گرید', '+ add grade')} /></div>}
      <label className="flex items-center gap-2 text-sm ms-auto"><input type="checkbox" checked={onlyDiff} onChange={e => setOnlyDiff(e.target.checked)} />{L('فقط تفاوت‌ها', 'Differences only')}</label>
    </div>
    {mats.length < 2 ? <Note>{L('حداقل دو گرید انتخاب کنید.', 'Select at least two grades.')}</Note> : <div className="grid xl:grid-cols-[1fr_340px] gap-4 items-start">
      <Card pad={false}><div className="overflow-auto max-h-[75vh] scroll-thin"><table className="tbl">
        <thead><tr><th className="sticky start-0 z-20 bg-card">{L('مشخصه', 'Property')}</th>{mats.map((m, i) => <th key={m.id}><Link to={`/m/${m.id}`} style={{ color: COLORS[i] }}><Code>{m.name}</Code></Link><div className="mt-1"><StatusChip s={m.chem?.status ?? 'missing'} short /></div></th>)}</tr></thead>
        <tbody>{Object.keys(groups).map(g => { const gr = shown.filter(r => r.group === g); if (!gr.length) return null; return [<tr key={g}><td colSpan={mats.length + 1} className="!bg-elev/70 text-xs font-medium text-acc sticky start-0">{groups[g]}</td></tr>,
          ...gr.map(r => { const diff = new Set(r.vals).size > 1; return <tr key={r.key}><td className="sticky start-0 bg-card z-10 text-xs">{r.k}</td>{r.vals.map((v, i) => <td key={i} className={`num ltr text-xs ${diff ? 'bg-warn/5' : ''}`}>{v}</td>)}</tr>; })]; })}</tbody></table></div></Card>
      <div className="space-y-4">
        <Card title={L('نمودار عناصر اصلی (نقطه میانی محدوده)', 'Main elements (range mid-point)')}>
          <svg viewBox={`0 0 300 ${els.length * 26 + 10}`} width="100%">{els.map((e, j) => <g key={e} transform={`translate(0 ${j * 26 + 4})`}><text x="0" y="12" fontSize="11" fill="rgb(var(--tx2))" className="code">{e}</text>
            {mats.map((m, i) => <rect key={m.id} x="30" y={i * (20 / mats.length)} height={20 / mats.length - 1} width={Math.max(0.5, mid(m, e) / maxMid * 260)} fill={COLORS[i]} opacity=".85" />)}</g>)}</svg>
          <p className="text-[10px] text-tx2">{L('عناصر «فقط حداکثر» صفر نمایش داده می‌شوند. مقیاس خطی مشترک.', 'Max-only elements plotted as 0.')}</p>
        </Card>
        <Card title={L('وزن قطعه با ابعاد ثابت', 'Mass for fixed dimensions')}><div className="grid grid-cols-2 gap-2"><Field label="Ø" unit="mm" value={D} onChange={setD} /><Field label="L" unit="mm" value={Len} onChange={setLen} /></div></Card>
      </div>
    </div>}
  </>;
}
