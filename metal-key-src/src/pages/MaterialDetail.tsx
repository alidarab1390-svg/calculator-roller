import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calculator, Coins, GitCompare, Printer, Share2, Download } from 'lucide-react';
import { equivalentsOf, getMat, MATERIALS } from '../data';
import { familyPath } from '../data/families';
import { SOURCES } from '../data/sources';
import { ELEMENTS } from '../data/elements';
import { EQ_META, type Material } from '../data/types';
import { balanceRange, cevMax, chemDiff, similarity } from '../engine/chemistry';
import { buildSection } from '../engine/shapes';
import { useL } from '../store/settings';
import { db, logHistory } from '../store/db';
import { useLive } from '../store/live';
import { Card, Chip, Code, CopyBtn, Empty, KV, Note, StatusChip, Tabs } from '../ui/kit';
import { ChemBars, FavBtn, limitText, sortEls } from '../ui/materialBits';
import { downloadText, fmt, toCSV } from '../ui/format';
import { Lazy3D } from '../three/Lazy3D';
import { finishForFamily } from '../three/Viewer3D';

type Tab = 'summary' | 'eq' | 'chem' | 'mech' | 'phys' | 'process' | 'alt' | 'price' | 'src' | 'note';
const NA = ({ L }: { L: (a: string, b: string) => string }) => <span className="text-tx2 text-sm">{L('اطلاعات معتبر موجود نیست', 'No valid data available')}</span>;

export function MaterialHeader({ m }: { m: Material }) {
  const L = useL();
  const market = m.designations.filter(d => d.sys === 'Iran market');
  const wnr = m.designations.find(d => d.sys === 'W.Nr');
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="text-xs text-tx2 mb-1">{familyPath(m.family).map(f => L(f.fa, f.en)).join(' › ')}</div>
        <div className="flex items-center gap-3 flex-wrap"><h1 className="text-3xl md:text-4xl font-bold"><Code>{m.name}</Code></h1><CopyBtn text={m.name} />
          {wnr && <Code className="text-xl text-tx2">{wnr.value}</Code>}{market.map(d => <Chip key={d.value} tone="warn" title={d.note}>{d.value} · {L('بازار ایران', 'Iran market')}</Chip>)}</div>
        {m.nameFa && <div className="muted mt-1">{m.nameFa}</div>}
        <div className="flex gap-2 mt-2 flex-wrap">{m.trade && <Chip tone="acc">{L('نام تجاری — نه استاندارد', 'Trade name — not a standard')}</Chip>}<StatusChip s={m.chem?.status ?? 'missing'} /></div>
      </div>
    </div>
  );
}

export default function MaterialDetail() {
  const { id = '' } = useParams(); const m = getMat(id); const L = useL(); const [tab, setTab] = useState<Tab>('summary');
  useEffect(() => { if (m) logHistory({ kind: 'view', label: m.name, route: `/m/${m.id}` }); }, [m]);
  if (!m) return <Empty title={L('متریال پیدا نشد', 'Material not found')} action={<Link to="/materials" className="btn-outline">{L('بازگشت', 'Back')}</Link>} />;
  const share = async () => { const url = location.href; try { await (navigator as any).share?.({ title: m.name, url }) ?? navigator.clipboard.writeText(url); } catch { /* cancelled */ } };
  const exportCSV = () => {
    const rows: (string | number | undefined)[][] = [['ASAROLL METAL KEY — Material Data Sheet'], ['Grade', m.name], ...m.designations.map(d => [d.sys, d.value, d.legacy ? 'legacy' : '']), [], ['Element', 'Limit', 'Source', 'Status'],
      ...sortEls(Object.keys(m.chem?.limits ?? {})).map(e => [e, limitText(m.chem!.limits[e]), m.chem!.source, m.chem!.status]), [], ['Condition', 'Size', 'Re/Rp0.2 min MPa', 'Rm MPa', 'A %', 'HBW', 'Source', 'Status'],
      ...(m.mech ?? []).map(x => [x.condition, x.size, x.Re, x.Rm ? x.Rm.join('–') : '', x.A, x.HBW?.join('–'), x.source, x.status])];
    downloadText(`${m.name}-datasheet.csv`, toCSV(rows), 'text/csv');
  };
  const tabs: { v: Tab; l: string }[] = [
    { v: 'summary', l: L('خلاصه', 'Summary') }, { v: 'eq', l: L('معادل‌های جهانی', 'Equivalents') }, { v: 'chem', l: L('آنالیز شیمیایی', 'Chemistry') },
    { v: 'mech', l: L('خواص مکانیکی و سختی', 'Mechanical & hardness') }, { v: 'phys', l: L('خواص فیزیکی و حرارتی', 'Physical & thermal') },
    { v: 'process', l: L('عملیات حرارتی، جوش، ماشین‌کاری', 'Heat treat, weld, machining') }, { v: 'alt', l: L('جایگزین‌ها و کاربرد', 'Alternatives & use') },
    { v: 'price', l: L('قیمت و تأمین', 'Price & supply') }, { v: 'src', l: L('منابع', 'Sources') }, { v: 'note', l: L('یادداشت شخصی', 'Personal note') },
  ];
  return (
    <div className="space-y-4">
      <div className="card p-5 metal-grad">
        <div className="grid lg:grid-cols-[1fr_360px] gap-4">
          <div>
            <MaterialHeader m={m} />
            <div className="flex flex-wrap gap-2 mt-4 no-print">
              <FavBtn k={`m:${m.id}`} kind="material" label={m.name} />
              <Link to={`/compare?ids=${m.id}`} className="btn-outline"><GitCompare size={15} />{L('مقایسه', 'Compare')}</Link>
              <Link to={`/weight?mat=${m.id}`} className="btn-outline"><Calculator size={15} />{L('محاسبه وزن', 'Weight')}</Link>
              <Link to={`/prices?grade=${encodeURIComponent(m.name)}`} className="btn-outline"><Coins size={15} />{L('ثبت قیمت', 'Add price')}</Link>
              <button className="btn-outline" onClick={() => window.print()}><Printer size={15} />PDF</button>
              <button className="btn-outline" onClick={exportCSV}><Download size={15} />CSV</button>
              <button className="btn-outline" onClick={share}><Share2 size={15} /></button>
            </div>
          </div>
          <div><Lazy3D height={210} autoRotate parts={[{ loops: buildSection('ROUND', { D: 80 }).built.loops, length: 420, finish: finishForFamily(m.family), rotation: [0, Math.PI / 2, 0] }]} />
            <p className="text-[10px] text-tx2 mt-1">{L('تصویر نمایشی از فرم عرضه متداول (شفت) — نشان‌دهنده ظاهر واقعی گرید نیست.', 'Illustrative product form (shaft) — not the real appearance of the grade.')}</p></div>
        </div>
      </div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'summary' && <Summary m={m} />}
      {tab === 'eq' && <EqTab m={m} />}
      {tab === 'chem' && <ChemTab m={m} />}
      {tab === 'mech' && <MechTab m={m} />}
      {tab === 'phys' && <Card title={L('خواص فیزیکی و حرارتی', 'Physical & thermal')}>
        <KV k={L('چگالی', 'Density')} v={m.density ? <>{fmt(m.density.value, 0)} <span className="text-tx2 text-xs">kg/m³</span> <StatusChip s={m.density.status} short /> <span className="text-[11px] text-tx2">{m.density.note}</span></> : <NA L={L} />} mono={false} />
        {['Melting range', 'Thermal conductivity', 'Specific heat', 'Thermal expansion', "Young's modulus", 'Poisson ratio', 'Electrical resistivity', 'Max. service temperature'].map(k => <KV key={k} k={k} v={<NA L={L} />} mono={false} />)}
        <Note>{L('مقادیر فیزیکی و حرارتی در این نسخه فقط زمانی نمایش داده می‌شوند که منبع مستند ثبت شده باشد؛ مقدار ناموجود هرگز با صفر یا عدد عمومی پر نمی‌شود.', 'Physical values are shown only with a documented source; missing values are never filled.')}</Note>
      </Card>}
      {tab === 'process' && <ProcessTab m={m} />}
      {tab === 'alt' && <AltTab m={m} />}
      {tab === 'price' && <PriceTab m={m} />}
      {tab === 'src' && <SrcTab m={m} />}
      {tab === 'note' && <NoteTab m={m} />}
    </div>
  );
}

function Summary({ m }: { m: Material }) {
  const L = useL(); const cev = cevMax(m); const conds = [...new Set((m.mech ?? []).map(x => x.condition))];
  const [cond, setCond] = useState(conds[0]); const rows = (m.mech ?? []).filter(x => x.condition === cond);
  const eqs = equivalentsOf(m.id);
  return <div className="grid lg:grid-cols-3 gap-4">
    <Card title={L('اطلاعات کلیدی', 'Key data')}>
      <KV k={L('چگالی', 'Density')} v={m.density ? fmt(m.density.value, 0) : '—'} unit="kg/m³" />
      <KV k="CEV (IIW) max" v={cev ? fmt(cev, 2) : '—'} />
      {conds.length > 0 && <div className="mt-3"><span className="label">{L('وضعیت متریال را انتخاب کنید', 'Select delivery condition')}</span>
        <div className="flex flex-wrap gap-1">{conds.map(c => <button key={c} onClick={() => setCond(c)} className={`chip !text-xs !py-1 ${c === cond ? 'border-acc text-acc bg-acc/10' : 'border-line text-tx2'}`}><bdi className="code">{c}</bdi></button>)}</div>
        {rows.map((r, i) => <div key={i} className="mt-2 text-sm"><div className="text-[11px] text-tx2 code">{r.size ?? ''}</div>
          {r.Re && <KV k="Re / Rp0.2 min" v={r.Re} unit="MPa" />}{r.Rm && <KV k="Rm" v={r.Rm.length > 1 && r.Rm[1] ? `${r.Rm[0]}–${r.Rm[1]}` : `≥ ${r.Rm[0]}`} unit="MPa" />}{r.A && <KV k="A min" v={r.A} unit="%" />}{r.HBW && <KV k="HBW" v={r.HBW.join('–')} />}</div>)}</div>}
      {!conds.length && <p className="muted mt-2">{L('خواص مکانیکی مستند ثبت نشده است.', 'No documented mechanical data.')}</p>}
    </Card>
    <Card title={L('ترکیب شیمیایی', 'Chemical composition')} actions={<StatusChip s={m.chem?.status ?? 'missing'} short />}><ChemBars m={m} /></Card>
    <Card title={L('نام‌گذاری‌ها و معادل‌ها', 'Designations & equivalents')}>
      {m.designations.map(d => <KV key={d.sys + d.value} k={<span className="text-xs">{d.sys}{d.legacy && <Chip tone="warn">Legacy</Chip>}</span>} v={<span title={d.note}><Code>{d.value}</Code></span>} mono={false} />)}
      {eqs.length > 0 && <div className="mt-3 space-y-1">{eqs.slice(0, 5).map(e => <Link key={e.other.id} to={`/m/${e.other.id}`} className="flex items-center justify-between text-sm hover:text-acc"><Code>{e.other.name}</Code><Chip tone={EQ_META[e.type].tone}>{L(EQ_META[e.type].fa, EQ_META[e.type].en)}</Chip></Link>)}</div>}
      {m.app && <><div className="label mt-3">{L('کاربرد متداول (عمومی)', 'Typical use (general)')}</div><p className="text-sm">{m.app}</p></>}
    </Card>
  </div>;
}

function EqTab({ m }: { m: Material }) {
  const L = useL(); const eqs = equivalentsOf(m.id);
  if (!eqs.length) return <Card><Empty title={L('رابطه معادل مستندی ثبت نشده است', 'No documented equivalence')} text={L('برای جلوگیری از ادغام نادرست استانداردها، معادل فقط با دلیل فنی ثبت می‌شود. از «نزدیک‌ترین گرید» برای مقایسه شیمیایی استفاده کنید.', 'Use the Smart Grade Finder for a chemical comparison.')} action={<Link to={`/finder?ref=${m.id}`} className="btn-outline">{L('نزدیک‌ترین گرید', 'Smart finder')}</Link>} /></Card>;
  return <div className="space-y-3">
    <Note>{L('هیچ‌کدام از این روابط «جایگزینی قطعی» نیست. نوع رابطه، دلیل و مواردی که باید پیش از جایگزینی تأیید شوند ذکر شده است. اختلاف شیمیایی از روی داده‌های همین بانک محاسبه می‌شود.', 'None of these is an unconditional substitution.')}</Note>
    {eqs.map(e => { const d = chemDiff(m, e.other); const non = d.filter(x => x.a && x.b && !x.overlap);
      return <Card key={e.other.id} title={<span className="flex items-center gap-2 flex-wrap"><Link to={`/m/${e.other.id}`} className="text-acc"><Code>{e.other.name}</Code></Link>
        <span className="text-xs text-tx2">{e.other.designations.slice(0, 3).map(x => `${x.sys}: ${x.value}`).join(' · ')}</span><Chip tone={EQ_META[e.type].tone}>{L(EQ_META[e.type].fa, EQ_META[e.type].en)}</Chip></span>}>
        <p className="text-sm">{e.why}</p>
        {e.check && <p className="text-xs text-warn mt-1">{L('نیازمند تأیید: ', 'Verify: ')}{e.check}</p>}
        <div className="overflow-x-auto mt-3"><table className="tbl"><thead><tr><th>{L('عنصر', 'El.')}</th><th><Code>{m.name}</Code></th><th><Code>{e.other.name}</Code></th><th>{L('هم‌پوشانی', 'Overlap')}</th></tr></thead>
          <tbody>{sortEls(d.map(x => x.el)).map(el => { const x = d.find(y => y.el === el)!; return <tr key={el}><td className="code">{el}</td><td className="num ltr">{limitText(x.a)}</td><td className="num ltr">{limitText(x.b)}</td>
            <td>{!x.a || !x.b ? <Chip>{L('فقط در یکی', 'one side only')}</Chip> : x.overlap ? <Chip tone="ok">✓</Chip> : <Chip tone="bad">{L('ناهم‌پوشان', 'no overlap')}</Chip>}</td></tr>; })}</tbody></table></div>
        {non.length > 0 && <p className="text-xs text-bad mt-2">{L('محدوده‌های ناهم‌پوشان: ', 'Non-overlapping: ')}{non.map(x => x.el).join(', ')}</p>}
      </Card>; })}
  </div>;
}

function ChemTab({ m }: { m: Material }) {
  const L = useL(); const c = m.chem; const bal = balanceRange(m);
  if (!c || !Object.keys(c.limits).length) return <Card><Empty title={L('اطلاعات معتبر موجود نیست', 'No valid data')} text={c?.note} /></Card>;
  return <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4">
    <Card title={L('جدول ترکیب شیمیایی (٪ وزنی)', 'Composition (wt-%)')} actions={<StatusChip s={c.status} />}>
      <div className="text-xs text-tx2 mb-2">{L('مبنا: ', 'Basis: ')}{c.basis === 'cast' ? L('آنالیز ذوب (Cast / Heat analysis) — آنالیز محصول تلرانس جداگانه دارد', 'Cast (heat) analysis — product analysis has its own tolerances') : c.basis} · {SOURCES[c.source]?.title}</div>
      <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>{L('نماد', 'Sym.')}</th><th>{L('عنصر', 'Element')}</th><th>{L('نوع', 'Type')}</th><th>Min</th><th>Max</th><th>{L('نقش در آلیاژ', 'Role')}</th></tr></thead>
        <tbody>{sortEls(Object.keys(c.limits)).map(el => { const l = c.limits[el]; return <tr key={el}><td className="code font-medium">{el}</td><td>{L(ELEMENTS[el]?.fa ?? el, ELEMENTS[el]?.en ?? el)}</td>
          <td className="text-xs text-tx2">{{ range: 'Range', max: 'Maximum', min: 'Minimum', balance: 'Balance', nominal: 'Nominal' }[l.type]}</td><td className="num">{l.type === 'range' || l.type === 'min' ? l.min : '—'}</td><td className="num">{l.type === 'range' || l.type === 'max' ? l.max : '—'}</td>
          <td className="text-xs text-tx2 whitespace-normal min-w-[220px]">{ELEMENTS[el]?.role}</td></tr>; })}</tbody></table></div>
      {c.note && <p className="text-xs text-warn mt-2">{c.note}</p>}
      {bal && !Object.values(c.limits).some(l => l.type === 'balance') && <p className="text-xs text-tx2 mt-2">{L('عنصر پایه (Fe) تقریبی از تفاضل: ', 'Base element (Fe), approx. by difference: ')}<bdi className="num">{fmt(bal[0], 2)}–{fmt(bal[1], 2)}%</bdi> <Chip tone="warn">{L('تقریبی', 'approx.')}</Chip></p>}
    </Card>
    <Card title={L('نمودار محدوده مجاز', 'Allowed ranges')}><ChemBars m={m} /><Link to={`/reverse?ref=${m.id}`} className="btn-outline mt-4 w-full">{L('مقایسه با آنالیز آزمایشگاه', 'Compare with a lab analysis')}</Link></Card>
  </div>;
}

function MechTab({ m }: { m: Material }) {
  const L = useL(); const rows = m.mech ?? [];
  if (!rows.length) return <Card><Empty title={L('اطلاعات معتبر موجود نیست', 'No valid data')} text={L('خواص مکانیکی به وضعیت تحویل، ابعاد و عملیات حرارتی وابسته است و بدون مرجع وارد نمی‌شود.', 'Mechanical properties depend on condition and size; not entered without a source.')} /></Card>;
  return <Card title={L('خواص مکانیکی وابسته به وضعیت و ابعاد', 'Mechanical properties by condition and size')}>
    <Note>{L('مقادیر چند وضعیت مختلف در یک عدد ادغام نشده‌اند. اعداد حداقل/محدوده الزامی استاندارد هستند، نه مقدار معمول.', 'Conditions are never merged. Values are specified minima/ranges, not typical values.')}</Note>
    <div className="overflow-x-auto mt-3"><table className="tbl"><thead><tr><th>{L('وضعیت', 'Condition')}</th><th>{L('ابعاد', 'Size')}</th><th>Re/Rp0.2 min (MPa)</th><th>Rm (MPa)</th><th>A min (%)</th><th>KV</th><th>HBW</th><th>{L('منبع', 'Source')}</th><th>{L('وضعیت داده', 'Status')}</th></tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}><td className="code">{r.condition}</td><td className="code text-xs">{r.size ?? '—'}</td><td className="num">{r.Re ?? '—'}{r.ReMax ? `–${r.ReMax}` : ''}</td>
        <td className="num">{r.Rm ? (r.Rm[1] ? `${r.Rm[0]}–${r.Rm[1]}` : `≥ ${r.Rm[0]}`) : '—'}</td><td className="num">{r.A ?? '—'}</td><td className="text-xs code">{r.KV ?? '—'}</td><td className="num">{r.HBW ? r.HBW.join('–') : '—'}</td>
        <td className="text-xs">{SOURCES[r.source]?.title.split(' ').slice(0, 3).join(' ')}</td><td><StatusChip s={r.status} short /></td></tr>)}</tbody></table></div>
    {rows.some(r => r.note) && <ul className="text-xs text-tx2 mt-2 list-disc ps-5">{rows.filter(r => r.note).map((r, i) => <li key={i}>{r.condition}: {r.note}</li>)}</ul>}
    <p className="text-xs text-tx2 mt-2">{L('تبدیل سختی (HRC↔HBW↔HV) در این نسخه عمداً ارائه نشده است تا جداول ISO 18265 / ASTM E140 به‌صورت مستند وارد شوند.', 'Hardness conversion is intentionally not provided until ISO 18265 / ASTM E140 tables are entered from source.')}</p>
  </Card>;
}

function ProcessTab({ m }: { m: Material }) {
  const L = useL(); const cev = cevMax(m);
  return <div className="grid lg:grid-cols-3 gap-4">
    <Card title={L('جوشکاری', 'Welding')}>
      <KV k="CEV (IIW) — max limits" v={cev ? fmt(cev, 2) : '—'} />
      <p className="text-xs text-tx2 mt-2 leading-6">{L('CEV = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15 با بیشینه محدوده‌ها (حد بالا). برای تصمیم پیش‌گرم از آنالیز واقعی گواهی و روش EN 1011-2 استفاده کنید.', 'Upper-bound CEV from limit maxima. Use the certificate analysis and EN 1011-2 for preheat.')}</p>
      {cev !== null && <Chip tone={cev < 0.4 ? 'ok' : cev < 0.6 ? 'warn' : 'bad'}>{cev < 0.4 ? L('معمولاً جوش‌پذیری خوب', 'generally good weldability') : cev < 0.6 ? L('احتمالاً نیاز به پیش‌گرم', 'preheat likely') : L('جوشکاری نیازمند روش ویژه', 'special procedure required')}</Chip>}
      <p className="text-[10px] text-tx2 mt-2">{L('آستانه‌های 0.40/0.60 راهنمای عمومی هستند، نه الزام استاندارد.', 'Thresholds are general guidance.')}</p>
    </Card>
    <Card title={L('عملیات حرارتی', 'Heat treatment')}><NA L={L} /><p className="text-xs text-tx2 mt-2">{L('دماهای آستنیته، کوئنچ و بازپخت در این نسخه فقط از دیتاشیت تولیدکننده/استاندارد قابل ثبت هستند و هنوز وارد نشده‌اند.', 'Temperatures not yet entered from source.')}</p></Card>
    <Card title={L('ماشین‌کاری و سایش/خوردگی', 'Machining, wear, corrosion')}><NA L={L} /></Card>
  </div>;
}

function AltTab({ m }: { m: Material }) {
  const L = useL();
  const sims = useMemo(() => MATERIALS.filter(x => x.id !== m.id && x.chem && Object.keys(x.chem.limits).length).map(x => ({ x, s: similarity(m, x, { chem: 60, mech: 25, hard: 10, density: 5 }) }))
    .filter(r => r.s.score > 50).sort((a, b) => b.s.score - a.s.score).slice(0, 8), [m]);
  return <Card title={L('گریدهای شبیه از نظر داده‌های موجود', 'Similar grades by available data')}>
    <Note>{L('امتیاز شباهت مهندسی، احتمال موفقیت جایگزینی یا ایمنی نیست. پوشش داده نشان می‌دهد چه بخشی از معیارها قابل محاسبه بوده است.', 'Similarity score is not a probability of safe substitution.')}</Note>
    <table className="tbl mt-3"><thead><tr><th>{L('گرید', 'Grade')}</th><th>{L('امتیاز شباهت', 'Similarity')}</th><th>{L('پوشش داده', 'Data coverage')}</th></tr></thead>
      <tbody>{sims.map(({ x, s }) => <tr key={x.id}><td><Link className="text-acc" to={`/m/${x.id}`}><Code>{x.name}</Code></Link></td><td className="num">{fmt(s.score, 0)}</td><td className="num">{fmt(s.coverage * 100, 0)}%</td></tr>)}</tbody></table>
    {m.app && <p className="text-sm mt-4"><span className="label">{L('کاربرد متداول', 'Typical use')}</span>{m.app}</p>}
  </Card>;
}
function PriceTab({ m }: { m: Material }) {
  const L = useL(); const names = [m.name, ...m.designations.map(d => d.value)].map(s => s.toLowerCase());
  const prices = useLive(() => db.prices.filter(p => names.includes(p.grade.toLowerCase())).toArray(), [m.id], []);
  return <Card title={L('قیمت‌های ثبت‌شده برای این گرید', 'Recorded prices for this grade')} actions={<Link to={`/prices?grade=${encodeURIComponent(m.name)}`} className="btn-outline !h-8 text-xs">{L('ثبت قیمت', 'Add price')}</Link>}>
    {prices?.length ? <table className="tbl"><thead><tr><th>{L('تاریخ', 'Date')}</th><th>{L('ابعاد', 'Dims')}</th><th>{L('قیمت', 'Price')}</th><th>{L('اعتبار', 'Valid')}</th></tr></thead>
      <tbody>{prices.map(p => <tr key={p.id}><td className="num">{p.date}</td><td className="code">{p.dims}</td><td className="num">{fmt(p.price, 0)} {p.currency}/{p.unit}</td><td className="text-xs">{p.validUntil ?? '—'}</td></tr>)}</tbody></table>
      : <p className="muted">{L('قیمتی ثبت نشده است. برنامه هیچ قیمت روز یا پیش‌فرض ندارد.', 'No prices recorded.')}</p>}
  </Card>;
}
function SrcTab({ m }: { m: Material }) {
  const L = useL(); const ids = new Set([m.chem?.source, ...(m.mech ?? []).map(x => x.source)].filter(Boolean) as string[]);
  return <Card title={L('منابع و استانداردها', 'Sources & standards')}>
    {[...ids].map(id => { const s = SOURCES[id]; return <div key={id} className="py-2 border-b border-line/50 text-sm"><div className="font-medium">{s?.title ?? id}</div><div className="text-xs text-tx2">{s?.publisher} {s?.edition && `· ${s.edition}`} {s?.url && <a className="text-acc" href={s.url} target="_blank" rel="noreferrer">{s.url}</a>}</div></div>; })}
    <Note>{L('وضعیت «تأییدنشده» یعنی مقادیر از استاندارد ذکرشده نقل شده‌اند اما در این نسخه با نسخه رسمی و ویرایش جاری تطبیق داده نشده‌اند. برای تأیید، شماره صفحه/جدول و تاریخ بررسی در بخش مدیریت داده ثبت شود.', 'Unverified = transcribed but not yet checked against the official current edition.')}</Note>
  </Card>;
}
function NoteTab({ m }: { m: Material }) {
  const L = useL(); const n = useLive(() => db.notes.get('m:' + m.id), [m.id]); const [t, setT] = useState<string | null>(null);
  return <Card title={L('یادداشت شخصی (فقط روی این دستگاه)', 'Personal note (this device only)')}>
    <textarea className="input !h-40 py-2" value={t ?? n?.text ?? ''} onChange={e => setT(e.target.value)} />
    <button className="btn-primary mt-2" onClick={() => db.notes.put({ key: 'm:' + m.id, text: t ?? '', at: Date.now() })}>{L('ذخیره', 'Save')}</button>
  </Card>;
}
