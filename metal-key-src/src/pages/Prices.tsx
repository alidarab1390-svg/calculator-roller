import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, Plus, Trash2, Download } from 'lucide-react';
import { db, type PriceRec } from '../store/db';
import { useLive } from '../store/live';
import { useL } from '../store/settings';
import { Card, Chip, Code, Empty, Field, Note, PageHead, Select } from '../ui/kit';
import { downloadText, toCSV, useFmt } from '../ui/format';

const today = () => new Date().toISOString().slice(0, 10);
export default function Prices() {
  const L = useL(); const f = useFmt(); const [sp] = useSearchParams();
  const list = useLive(() => db.prices.orderBy('date').reverse().toArray(), [], []) ?? [];
  const sups = useLive(() => db.suppliers.toArray(), [], []) ?? [];
  const [r, setR] = useState<PriceRec>({ grade: sp.get('grade') ?? '', price: 0, currency: 'IRR', unit: 'kg', date: today(), at: 0 });
  const [pv, setPv] = useState(''); const [err, setErr] = useState(''); const [fg, setFg] = useState(sp.get('grade') ?? '');
  const add = async () => {
    const p = +pv; if (!r.grade.trim()) return setErr(L('گرید الزامی است', 'Grade required')); if (!(p > 0)) return setErr(L('قیمت باید عدد مثبت باشد', 'Price must be > 0'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return setErr(L('تاریخ نامعتبر', 'Invalid date'));
    await db.prices.add({ ...r, price: p, at: Date.now() }); setPv(''); setErr('');
  };
  const shown = list.filter(x => !fg || x.grade.toLowerCase().includes(fg.toLowerCase()));
  const series = useMemo(() => { const g = shown.filter(x => x.unit === shown[0]?.unit && x.currency === shown[0]?.currency).sort((a, b) => a.date.localeCompare(b.date)); return g; }, [shown]);
  const W = 600, H = 160; const ps = series.map(s => s.price); const lo = Math.min(...ps), hi = Math.max(...ps);
  const pts = series.map((s, i) => [series.length === 1 ? W / 2 : (i / (series.length - 1)) * (W - 40) + 20, hi === lo ? H / 2 : H - 20 - (s.price - lo) / (hi - lo) * (H - 40)]);
  const UNITS = [{ v: 'kg', l: L('کیلوگرم', 'kg') }, { v: 'ton', l: L('تن', 'ton') }, { v: 'm', l: L('متر', 'm') }, { v: 'branch', l: L('شاخه', 'bar') }, { v: 'piece', l: L('عدد', 'piece') }] as const;
  return <>
    <PageHead icon={<BarChart3 size={20} />} title={L('قیمت‌های ثبت‌شده', 'Recorded prices')} sub={L('فقط قیمت‌هایی که خودتان ثبت می‌کنید — هیچ قیمت روزی از پیش وارد نشده است', 'Only prices you record — none preloaded')}
      actions={list.length ? <button className="btn-outline" onClick={() => downloadText('prices.csv', toCSV([['date', 'grade', 'dims', 'condition', 'price', 'currency', 'unit', 'tax incl.', 'valid until', 'supplier', 'inquiry'], ...list.map(x => [x.date, x.grade, x.dims, x.condition, x.price, x.currency, x.unit, x.taxIncluded ? 'yes' : 'no', x.validUntil, sups.find(s => s.id === x.supplierId)?.name, x.inquiryNo])]), 'text/csv')}><Download size={15} />CSV</button> : undefined} />
    <Card title={L('ثبت قیمت', 'Record a price')} className="mb-4">
      <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <Field type="text" label={L('گرید', 'Grade')} value={r.grade} onChange={v => setR({ ...r, grade: v.slice(0, 60) })} />
        <Field type="text" label={L('ابعاد', 'Size')} value={r.dims ?? ''} onChange={v => setR({ ...r, dims: v.slice(0, 60) })} />
        <Field type="text" label={L('شرایط تحویل', 'Condition')} value={r.condition ?? ''} onChange={v => setR({ ...r, condition: v.slice(0, 60) })} />
        <Field label={L('قیمت', 'Price')} value={pv} onChange={setPv} />
        <Select label={L('ارز', 'Currency')} value={r.currency} onChange={v => setR({ ...r, currency: v })} options={[{ v: 'IRR', l: L('ریال', 'IRR') }, { v: 'IRT', l: L('تومان', 'Toman') }, { v: 'USD', l: 'USD' }, { v: 'EUR', l: 'EUR' }, { v: 'AED', l: 'AED' }, { v: 'CNY', l: 'CNY' }]} />
        <Select label={L('واحد', 'Unit')} value={r.unit} onChange={v => setR({ ...r, unit: v })} options={UNITS as any} />
        <Field type="date" label={L('تاریخ', 'Date')} value={r.date} onChange={v => setR({ ...r, date: v })} />
        <Field type="date" label={L('اعتبار تا', 'Valid until')} value={r.validUntil ?? ''} onChange={v => setR({ ...r, validUntil: v })} />
        <label><span className="label">{L('تأمین‌کننده', 'Supplier')}</span><select className="input" value={r.supplierId ?? ''} onChange={e => setR({ ...r, supplierId: e.target.value ? +e.target.value : undefined })}><option value="">—</option>{sups.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <Field type="text" label={L('شماره استعلام', 'Inquiry no.')} value={r.inquiryNo ?? ''} onChange={v => setR({ ...r, inquiryNo: v.slice(0, 40) })} />
        <label className="flex items-center gap-2 mt-6 text-sm"><input type="checkbox" checked={!!r.taxIncluded} onChange={e => setR({ ...r, taxIncluded: e.target.checked })} />{L('با مالیات', 'Tax incl.')}</label>
        <div className="flex items-end"><button className="btn-primary w-full" onClick={add}><Plus size={15} />{L('ثبت', 'Add')}</button></div>
      </div>
      {err && <p className="text-bad text-xs mt-2">{err}</p>}
    </Card>
    {!list.length ? <Card><Empty icon={<BarChart3 size={32} />} title={L('قیمتی ثبت نشده', 'No prices yet')} /></Card> : <>
      <input className="input mb-3 max-w-xs" placeholder={L('فیلتر گرید…', 'Filter grade…')} value={fg} onChange={e => setFg(e.target.value)} />
      {series.length > 1 && <Card className="mb-4" title={L(`روند قیمت (${series[0].unit} / ${series[0].currency})`, `Trend (${series[0].unit}/${series[0].currency})`)}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxHeight: 200 }}><path d={'M' + pts.map(p => p.join(' ')).join('L')} fill="none" stroke="rgb(var(--acc))" strokeWidth={2} />{pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={3.5} fill="rgb(var(--acc))"><title>{series[i].date}: {series[i].price}</title></circle>)}
          <text x={4} y={14} fontSize={11} fill="rgb(var(--tx2))">{f(hi, 0)}</text><text x={4} y={H - 4} fontSize={11} fill="rgb(var(--tx2))">{f(lo, 0)}</text></svg>
        <p className="text-[11px] text-tx2">{L('فقط رکوردهای هم‌واحد و هم‌ارز با اولین رکورد فیلترشده رسم شده‌اند؛ ابعاد و شرایط تحویل متفاوت ممکن است مقایسه را نامعتبر کند.', 'Only records with the same unit/currency are plotted.')}</p></Card>}
      <Card pad={false}><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>{L('تاریخ', 'Date')}</th><th>{L('گرید', 'Grade')}</th><th>{L('ابعاد', 'Size')}</th><th>{L('قیمت', 'Price')}</th><th>{L('تأمین‌کننده', 'Supplier')}</th><th>{L('اعتبار', 'Validity')}</th><th /></tr></thead>
        <tbody>{shown.map(x => { const exp = x.validUntil && x.validUntil < today(); return <tr key={x.id}><td className="num">{x.date}</td><td><Code>{x.grade}</Code></td><td className="text-xs">{x.dims} {x.condition}</td><td className="num">{f(x.price, 0)} <span className="text-xs text-tx2">{x.currency}/{x.unit}</span>{x.taxIncluded && <span className="text-[10px] text-tx2 ms-1">+tax</span>}</td>
          <td className="text-xs">{sups.find(s => s.id === x.supplierId)?.name ?? '—'}</td><td>{x.validUntil ? <Chip tone={exp ? 'bad' : 'ok'}>{exp ? L('منقضی', 'Expired') : x.validUntil}</Chip> : '—'}</td>
          <td><button className="btn-ghost !px-2 !min-w-0" aria-label="delete" onClick={() => db.prices.delete(x.id!)}><Trash2 size={14} /></button></td></tr>; })}</tbody></table></div></Card>
      <div className="mt-3"><Note tone="warn">{L('قیمت‌ها اطلاعات محرمانه شماست و فقط روی همین دستگاه ذخیره می‌شود. قیمت ثبت‌شده «داده کاربر» است، نه قیمت روز بازار.', 'Prices are confidential and stored locally. They are user data, not live market prices.')}</Note></div>
    </>}
  </>;
}
