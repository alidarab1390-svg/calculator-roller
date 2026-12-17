import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Copy, Plus, Trash2, ArrowUp, ArrowDown, FlipHorizontal } from 'lucide-react';
import { steppedShaft } from '../engine/weight';
import { CalcError } from '../engine/validate';
import { PROFILES } from '../data';
import { buildSection } from '../engine/shapes';
import { useL } from '../store/settings';
import { Card, Chip, Code, Field, KV, Note, PageHead, Tabs } from '../ui/kit';
import { MaterialPicker, densityOf } from '../ui/MaterialPicker';
import { useFmt } from '../ui/format';
import { Thumb } from '../ui/Thumb';
import { Lazy3D } from '../three/Lazy3D';
import { arc } from '../engine/geometry';

export default function Engineering() {
  const L = useL(); const [t, setT] = useState<'shaft' | 'rev'>('shaft');
  return <><PageHead icon={<Calculator size={20} />} title={L('محاسبات مهندسی', 'Engineering calculations')} sub={L('شفت پله‌ای، شناسایی معکوس مقطع — خواص مقطع در «محاسبه وزن» و «بانک مقاطع»', 'Stepped shaft and reverse section identification')} />
    <Tabs tabs={[{ v: 'shaft', l: L('شفت پله‌ای', 'Stepped shaft') }, { v: 'rev', l: L('شناسایی معکوس مقطع', 'Reverse section ID') }]} value={t} onChange={setT} />
    <div className="mt-4">{t === 'shaft' ? <Shaft /> : <ReverseSection />}</div></>;
}

interface Step { D: string; d: string; L: string; note: string }
function Shaft() {
  const L = useL(); const f = useFmt();
  const [steps, setSteps] = useState<Step[]>([{ D: '40', d: '', L: '60', note: '' }, { D: '50', d: '', L: '120', note: '' }, { D: '60', d: '', L: '300', note: '' }, { D: '50', d: '', L: '120', note: '' }, { D: '40', d: '', L: '60', note: '' }]);
  const [mat, setMat] = useState('g-steel'), [allow, setAllow] = useState('3'), [lAllow, setLAllow] = useState('5'), [rawD, setRawD] = useState(''), [ppk, setPpk] = useState('');
  const rho = densityOf(mat, 7850);
  const res = useMemo(() => { try {
    const s = steppedShaft(steps.map(x => ({ D: +x.D, d: x.d ? +x.d : 0, L: +x.L })));
    const Draw = +rawD > 0 ? +rawD : s.Dmax + 2 * +allow; const Lraw = s.L + 2 * +lAllow;
    if (Draw < s.Dmax) throw new CalcError('g', 'قطر خام کمتر از بزرگ‌ترین قطر شفت است', 'Raw Ø smaller than max shaft Ø');
    const net = s.V * rho * 1e-9, raw = Math.PI * Draw ** 2 / 4 * Lraw * rho * 1e-9;
    return { s, Draw, Lraw, net, raw };
  } catch (e) { return { e: e as Error }; } }, [steps, rho, allow, lAllow, rawD]);
  const upd = (i: number, k: keyof Step, v: string) => setSteps(steps.map((s, j) => j === i ? { ...s, [k]: v } : s));
  const mv = (i: number, d: number) => { const n = [...steps]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setSteps(n); };
  // side-view SVG
  const total = steps.reduce((s, x) => s + (+x.L || 0), 0); const Dm = Math.max(1, ...steps.map(x => +x.D || 0));
  let x0 = 0; const W = 1000, scale = W / Math.max(total, 1), H = Dm * scale;
  const loops = useMemo(() => { // 3D: revolve approximated by stacking cylinders — use one extrusion per step along z
    return null; }, []);
  void loops;
  return <div className="grid xl:grid-cols-[1fr_380px] gap-4 items-start">
    <div className="space-y-4">
      <Card title={L('نمای جانبی شفت', 'Shaft side view')}>
        <div className="rounded-lg overflow-hidden border border-line" style={{ background: 'var(--draw-bg)' }}>
          <svg viewBox={`-40 ${-H / 2 - 70} ${W + 80} ${H + 140}`} width="100%" style={{ maxHeight: 320 }}>
            <path d={`M-30 0H${W + 30}`} stroke="var(--draw-line)" strokeDasharray="14 4 2 4" strokeWidth={1} opacity=".6" />
            {steps.map((s, i) => { const l = (+s.L || 0) * scale, r = (+s.D || 0) * scale / 2, ri = (+s.d || 0) * scale / 2; const x = x0; x0 += l;
              return <g key={i}><rect x={x} y={-r} width={l} height={2 * r} fill="rgb(var(--acc) / .10)" stroke="var(--draw-line)" strokeWidth={1.6} />
                {ri > 0 && <rect x={x} y={-ri} width={l} height={2 * ri} fill="var(--draw-bg)" stroke="var(--draw-line)" strokeDasharray="6 4" strokeWidth={1} />}
                <text x={x + l / 2} y={-r - 10} fontSize={18} textAnchor="middle" fill="var(--draw-dim)" className="code">Ø{s.D}</text>
                <path d={`M${x} ${H / 2 + 22}H${x + l}`} stroke="var(--draw-dim)" strokeWidth={1} markerStart="url(#sa)" markerEnd="url(#sa)" />
                <text x={x + l / 2} y={H / 2 + 44} fontSize={16} textAnchor="middle" fill="var(--draw-dim)" className="code">{s.L}</text></g>; })}
            <path d={`M0 ${H / 2 + 56}H${W}`} stroke="var(--draw-dim)" strokeWidth={1} markerStart="url(#sa)" markerEnd="url(#sa)" opacity=".7" />
            <text x={W / 2} y={-H / 2 - 40} fontSize={18} textAnchor="middle" fill="var(--draw-line)" className="code">L = {total} mm</text>
            <defs><marker id="sa" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 1.5L10 5L0 8.5z" fill="var(--draw-dim)" /></marker></defs>
          </svg></div>
        <p className="text-[11px] text-tx2 mt-2">{L('مقیاس محوری و قطری یکسان است. پخ، رزوه و شیار خار در محاسبه حجم لحاظ نشده‌اند (اثر معمولاً کمتر از چند دهم درصد — در صورت اهمیت، پله جداگانه تعریف کنید).', 'Chamfers, threads and grooves are not modelled in the volume.')}</p>
      </Card>
      <Card title={L('پله‌ها', 'Steps')} pad={false}>
        <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>#</th><th>{L('قطر خارجی', 'OD')} mm</th><th>{L('قطر داخلی (سوراخ)', 'Bore')} mm</th><th>{L('طول', 'Length')} mm</th><th>{L('توضیح/تلرانس', 'Note/tol.')}</th><th /></tr></thead>
          <tbody>{steps.map((s, i) => <tr key={i}><td className="num">{i + 1}</td>
            {(['D', 'd', 'L'] as const).map(k => <td key={k}><input className="input !h-8 num w-24" dir="ltr" inputMode="decimal" value={s[k]} onChange={e => upd(i, k, e.target.value)} /></td>)}
            <td><input className="input !h-8 w-40" value={s.note} onChange={e => upd(i, 'note', e.target.value)} placeholder="h6, Ra 0.8…" /></td>
            <td className="flex gap-0.5"><button className="btn-ghost !h-8 !px-1 !min-w-0" onClick={() => mv(i, -1)}><ArrowUp size={14} /></button><button className="btn-ghost !h-8 !px-1 !min-w-0" onClick={() => mv(i, 1)}><ArrowDown size={14} /></button>
              <button className="btn-ghost !h-8 !px-1 !min-w-0" onClick={() => setSteps([...steps.slice(0, i + 1), { ...s }, ...steps.slice(i + 1)])}><Copy size={14} /></button><button className="btn-ghost !h-8 !px-1 !min-w-0" onClick={() => setSteps(steps.filter((_, j) => j !== i))}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div>
        <div className="flex gap-2 p-3"><button className="btn-outline" onClick={() => setSteps([...steps, { D: '50', d: '', L: '100', note: '' }])}><Plus size={15} />{L('افزودن پله', 'Add step')}</button>
          <button className="btn-outline" onClick={() => setSteps([...steps, ...[...steps].reverse()])}><FlipHorizontal size={15} />{L('ایجاد تقارن', 'Mirror')}</button></div>
      </Card>
    </div>
    <div className="space-y-4 xl:sticky xl:top-2">
      <Card title={L('متریال و مواد خام', 'Material & stock')}>
        <MaterialPicker value={mat} onChange={setMat} />
        <div className="grid grid-cols-2 gap-2 mt-2"><Field label={L('اضافه شعاعی', 'Radial allowance')} unit="mm" value={allow} onChange={setAllow} /><Field label={L('اضافه طول هر سر', 'Length allowance/end')} unit="mm" value={lAllow} onChange={setLAllow} />
          <Field label={L('قطر خام (اختیاری)', 'Raw Ø (optional)')} unit="mm" value={rawD} onChange={setRawD} /><Field label={L('قیمت هر kg', 'Price/kg')} value={ppk} onChange={setPpk} /></div>
      </Card>
      <Card title={L('نتایج', 'Results')}>{'e' in res ? <Note tone="bad">{res.e instanceof CalcError ? L(res.e.fa, res.e.en) : res.e!.message}</Note> : <>
        <KV k={L('طول کل', 'Total length')} v={f(res.s.L, 1)} unit="mm" /><KV k={L('حجم خالص', 'Net volume')} v={f(res.s.V / 1e3, 1)} unit="cm³" />
        <KV k={<b>{L('وزن خالص', 'Net mass')}</b>} v={<b>{f(res.net, 3)}</b>} unit="kg" />
        <KV k={L('قطر خام پیشنهادی', 'Suggested raw Ø')} v={f(res.Draw, 1)} unit="mm" /><KV k={L('طول خام', 'Raw length')} v={f(res.Lraw, 1)} unit="mm" />
        <KV k={<b>{L('وزن خام', 'Raw mass')}</b>} v={<b>{f(res.raw, 3)}</b>} unit="kg" />
        <KV k={L('وزن براده', 'Chip mass')} v={f(res.raw - res.net, 3)} unit="kg" /><KV k={L('درصد پرت', 'Waste %')} v={f((1 - res.net / res.raw) * 100, 1)} unit="%" />
        {+ppk > 0 && <KV k={<b>{L('هزینه مواد اولیه', 'Material cost')}</b>} v={<b className="text-acc">{f(res.raw * +ppk, 0)}</b>} />}
        <p className="text-[10px] text-tx2 mt-2">{L('قطر خام پیشنهادی = بزرگ‌ترین قطر + ۲ × اضافه شعاعی؛ نزدیک‌ترین سایز موجود در بازار را دستی وارد کنید.', 'Raw Ø = max Ø + 2·allowance; enter the nearest stock size.')}</p></>}</Card>
    </div>
  </div>;
}

function ReverseSection() {
  const L = useL(); const f = useFmt();
  const [series, setSeries] = useState('I'); const [h, setH] = useState('200'), [b, setB] = useState('100'), [tw, setTw] = useState('5.6'), [tf, setTf] = useState('8.5'), [tol, setTol] = useState('3');
  const meas: Record<string, number> = series === 'L' ? { a: +h, b: +b, t: +tw } : series === 'RHS' ? { H: +h, B: +b, t: +tw } : series === 'CHS' ? { D: +h, t: +tw } : { h: +h, b: +b, tw: +tw, tf: +tf };
  const cands = PROFILES.filter(p => p.family === (series === 'I' ? 'I' : series) || (series === 'I' && p.family === 'UPN'))
    .map(p => { const ds = Object.entries(meas).filter(([k, v]) => v > 0 && p.params[k2(k)] !== undefined).map(([k, v]) => ({ k, v, ref: p.params[k2(k)], pct: (v - p.params[k2(k)]) / p.params[k2(k)] * 100 }));
      const err = Math.sqrt(ds.reduce((s, d) => s + d.pct ** 2, 0) / Math.max(1, ds.length)); return { p, ds, err, ok: ds.every(d => Math.abs(d.pct) <= +tol) }; })
    .sort((a, b) => a.err - b.err).slice(0, 6);
  function k2(k: string) { return k; }
  return <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
    <Card title={L('ابعاد اندازه‌گیری‌شده', 'Measured dimensions')}>
      <div className="flex gap-1 mb-3">{[['I', 'I/H/U'], ['L', 'L'], ['RHS', 'SHS/RHS'], ['CHS', L('لوله', 'Pipe')]].map(([k, l]) => <button key={k} onClick={() => setSeries(k)} className={`chip !py-1 ${series === k ? 'border-acc text-acc' : 'border-line text-tx2'}`}>{l}</button>)}</div>
      <div className="grid grid-cols-2 gap-2">
        <Field label={series === 'CHS' ? 'OD' : series === 'L' ? 'a' : 'h / H'} unit="mm" value={h} onChange={setH} />
        {series !== 'CHS' && <Field label={series === 'RHS' ? 'B' : 'b'} unit="mm" value={b} onChange={setB} />}
        <Field label={series === 'I' ? 'tw' : 't'} unit="mm" value={tw} onChange={setTw} />
        {series === 'I' && <Field label="tf" unit="mm" value={tf} onChange={setTf} />}
        <Field label={L('تلرانس اندازه‌گیری', 'Tolerance')} unit="%" value={tol} onChange={setTol} />
      </div>
      <p className="text-[11px] text-tx2 mt-2">{L('شناسایی از روی عکس فقط با یک بعد مرجع معلوم ممکن است؛ در این نسخه ابعاد را دستی وارد کنید.', 'Photo-based ID requires a known reference dimension; enter dimensions manually.')}</p>
    </Card>
    <div className="space-y-3">{cands.map(({ p, ds, err, ok }, i) => { const r = buildSection(p.family, p.params);
      return <div key={p.id} className="card p-3 flex gap-4 items-center"><div className="rounded bg-bg2 p-1.5"><Thumb loops={r.built.loops} size={56} /></div>
        <div className="flex-1 min-w-0"><div className="flex items-center gap-2 flex-wrap"><span className="num text-tx2 text-xs">#{i + 1}</span><Link to={`/section/${p.series}/${encodeURIComponent(p.id)}`} className="text-acc font-medium"><Code>{p.name}</Code></Link><Chip tone={ok ? 'ok' : 'warn'}>{ok ? L('در تلرانس', 'within tol.') : L('خارج از تلرانس', 'outside tol.')}</Chip></div>
          <div className="flex flex-wrap gap-x-4 text-xs mt-1">{ds.map(d => <span key={d.k}><Code>{d.k}</Code> {d.ref} → {d.v} <span className={Math.abs(d.pct) > +tol ? 'text-bad' : 'text-tx2'}>({d.pct >= 0 ? '+' : ''}{f(d.pct, 1)}%)</span></span>)}</div></div>
        <div className="text-end text-xs"><div className="num">{p.catMass ?? f(r.props.A * 7.85e-3, 2)} kg/m</div><div className="text-tx2">RMS {f(err, 1)}%</div></div></div>; })}
      {!cands.length && <p className="muted">{L('مقطعی یافت نشد', 'No candidates')}</p>}
    </div>
  </div>;
}
void arc; void Lazy3D;
