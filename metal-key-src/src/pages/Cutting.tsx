import { useMemo, useState } from 'react';
import { Plus, Scissors, Trash2 } from 'lucide-react';
import { optimiseCuts } from '../engine/cutting';
import { CalcError } from '../engine/validate';
import { useL } from '../store/settings';
import { Card, Chip, Field, KV, Note, PageHead } from '../ui/kit';
import { downloadText, toCSV, useFmt } from '../ui/format';

const COLORS = ['#B0498F', '#C27A32', '#3694FF', '#22A06B', '#E0B020', '#7C5CC4', '#E05A6A', '#94A3B8'];
export default function Cutting() {
  const L = useL(); const f = useFmt();
  const [stock, setStock] = useState('6000'), [kerf, setKerf] = useState('3'), [trim, setTrim] = useState('0'), [offcuts, setOffcuts] = useState(''), [price, setPrice] = useState(''), [kgm, setKgm] = useState('');
  const [reqs, setReqs] = useState([{ length: '1250', qty: '7', label: 'A' }, { length: '800', qty: '5', label: 'B' }, { length: '430', qty: '12', label: 'C' }]);
  const res = useMemo(() => { try { return { r: optimiseCuts(+stock, reqs.map(x => ({ length: +x.length, qty: +x.qty, label: x.label })), +kerf, +trim, offcuts.split(/[\s,،]+/).filter(Boolean).map(Number)) }; } catch (e) { return { e: e as Error }; } }, [stock, kerf, trim, offcuts, reqs]);
  const r = res.r; const pieceCount = reqs.reduce((s, x) => s + (+x.qty || 0), 0);
  const cost = r && +price > 0 ? r.newBars * +price : undefined;
  return <>
    <PageHead icon={<Scissors size={20} />} title="Cutting Optimization" sub={L('بهینه‌سازی برش شاخه — میلگرد، شفت، تیرآهن، نبشی، ناودانی، لوله و پروفیل', '1D cutting stock for bars and profiles')} />
    <div className="grid lg:grid-cols-[360px_1fr] gap-4 items-start">
      <div className="space-y-4">
        <Card title={L('شاخه موجود', 'Stock')}><div className="grid grid-cols-2 gap-2">
          <Field label={L('طول شاخه', 'Bar length')} unit="mm" value={stock} onChange={setStock} /><Field label={L('عرض برش', 'Kerf')} unit="mm" value={kerf} onChange={setKerf} />
          <Field label={L('پرت ابتدا و انتها (هر طرف)', 'End trim (each)')} unit="mm" value={trim} onChange={setTrim} /><Field label={L('قیمت هر شاخه', 'Price/bar')} value={price} onChange={setPrice} />
          <Field label={L('وزن هر متر (اختیاری)', 'kg/m (optional)')} unit="kg/m" value={kgm} onChange={setKgm} />
        </div><Field className="mt-2" type="text" label={L('تکه‌های موجود از قبل (طول‌ها با کاما)', 'Existing offcuts (comma separated)')} unit="mm" value={offcuts} onChange={setOffcuts} /></Card>
        <Card title={L('قطعات موردنیاز', 'Required pieces')}>
          {reqs.map((x, i) => <div key={i} className="grid grid-cols-[48px_1fr_80px_36px] gap-2 mb-2 items-end">
            <Field type="text" label={L('برچسب', 'Tag')} value={x.label} onChange={v => setReqs(reqs.map((y, j) => j === i ? { ...y, label: v } : y))} />
            <Field label={L('طول', 'Length')} unit="mm" value={x.length} onChange={v => setReqs(reqs.map((y, j) => j === i ? { ...y, length: v } : y))} />
            <Field label={L('تعداد', 'Qty')} value={x.qty} onChange={v => setReqs(reqs.map((y, j) => j === i ? { ...y, qty: v } : y))} />
            <button className="btn-ghost !px-0" onClick={() => setReqs(reqs.filter((_, j) => j !== i))}><Trash2 size={15} /></button></div>)}
          <button className="btn-outline w-full" onClick={() => setReqs([...reqs, { length: '', qty: '1', label: String.fromCharCode(65 + reqs.length) }])}><Plus size={15} />{L('افزودن قطعه', 'Add piece')}</button>
        </Card>
      </div>
      <div className="space-y-4">
        {res.e ? <Note tone="bad">{res.e instanceof CalcError ? L(res.e.fa, res.e.en) : res.e.message}</Note> : r && <>
          <div className="grid sm:grid-cols-4 gap-3">
            <div className="card p-4"><div className="text-2xl num">{r.newBars}</div><div className="text-xs text-tx2">{L('شاخه جدید موردنیاز', 'New bars')}</div></div>
            <div className="card p-4"><div className="text-2xl num">{f(r.utilisation * 100, 1)}%</div><div className="text-xs text-tx2">{L('درصد مصرف', 'Utilisation')}</div></div>
            <div className="card p-4"><div className="text-2xl num">{f(r.totalWaste, 0)}</div><div className="text-xs text-tx2">{L('مجموع باقیمانده (mm)', 'Total remnant (mm)')}</div></div>
            <div className="card p-4"><div className="text-2xl num">{cost !== undefined ? f(cost, 0) : '—'}</div><div className="text-xs text-tx2">{L('هزینه خرید', 'Purchase cost')}{cost !== undefined && pieceCount ? ` · ${f(cost / pieceCount, 0)}/${L('قطعه', 'pc')}` : ''}</div></div>
          </div>
          <Note tone={r.proven ? 'acc' : 'warn'}>{r.proven ? L(`جواب بهینه است: تعداد شاخه برابر حد پایین نظری (${r.lowerBound}) است.`, `Optimal: equals the theoretical lower bound (${r.lowerBound}).`)
            : L(`بهترین جواب یافت‌شده (${r.method}). حد پایین نظری ${r.lowerBound} شاخه است؛ بهینه بودن اثبات نشده است.`, `Best solution found (${r.method}). Lower bound ${r.lowerBound}; optimality not proven.`)}</Note>
          <Card title={L('الگوی برش', 'Cutting pattern')} actions={<button className="btn-outline !h-8 text-xs" onClick={() => downloadText('cutting.csv', toCSV([['Bar', 'Stock mm', 'Cuts', 'Remnant mm'], ...r.bars.map((b, i) => [i + 1, b.stock, b.cuts.map(c => `${c.label ?? ''}${c.length}`).join(' | '), Math.round(b.waste)])]), 'text/csv')}>CSV</button>}>
            <div className="space-y-2">{r.bars.map((b, i) => <div key={i}>
              <div className="flex justify-between text-[11px] text-tx2 mb-0.5"><span>#{i + 1} {b.fromOffcut && <Chip tone="acc">{L('تکه موجود', 'offcut')}</Chip>}</span><span className="num">{b.stock} mm · {L('باقیمانده', 'remnant')} {f(b.waste, 0)}{kgm ? ` (${f(b.waste / 1000 * +kgm, 2)} kg)` : ''}</span></div>
              <div className="flex h-8 rounded overflow-hidden bg-elev ltr">{+trim > 0 && !b.fromOffcut && <div style={{ width: `${+trim / b.stock * 100}%` }} className="bg-bad/30" />}
                {b.cuts.map((c, j) => <div key={j} title={`${c.label} ${c.length}`} className="h-full grid place-items-center text-[10px] text-white/95 code border-e-2 border-bg overflow-hidden" style={{ width: `${c.length / b.stock * 100}%`, background: COLORS[reqs.findIndex(x => x.label === c.label) % COLORS.length] }}>{c.length / b.stock > 0.06 ? `${c.label} ${c.length}` : ''}</div>)}
                <div className="flex-1 bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgb(var(--line))_4px,rgb(var(--line))_6px)]" /></div></div>)}</div>
          </Card></>}
      </div>
    </div>
  </>;
}
