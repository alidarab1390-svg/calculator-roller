import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Maximize2 } from 'lucide-react';
import { area } from '../engine/weight';
import { convert, UNITS } from '../engine/units';
import { useL } from '../store/settings';
import { SearchResults } from '../ui/SearchResults';
import { Logo } from '../ui/Logo';
import { MaterialPicker, densityOf } from '../ui/MaterialPicker';
import { useFmt } from '../ui/format';

// Compact mode (≈380–460 px) for a small always-on-top browser window or an installed PWA window.
export default function Widget() {
  const L = useL(); const f = useFmt();
  const [tab, setTab] = useState<'s' | 'w' | 'u'>('s'); const [q, setQ] = useState('');
  const [shape, setShape] = useState<'round' | 'tube' | 'plate'>('round'); const [a, setA] = useState('50'), [b, setB] = useState('5'), [c, setC] = useState('1000'); const [mat, setMat] = useState('g-steel');
  const [uv, setUv] = useState('1'); const [uq, setUq] = useState<'length' | 'mass' | 'stress' | 'force'>('length'); const [uf, setUf] = useState('mm');
  let mass: number | null = null; let err = '';
  try {
    const rho = densityOf(mat, 7850);
    const A = shape === 'round' ? area.round(+a) : shape === 'tube' ? area.tube(+a, +b) : area.rectSharp(+a, +b);
    mass = A * +c * rho * 1e-9; if (!(+c > 0)) throw new Error(L('طول نامعتبر', 'Invalid length'));
  } catch (e: any) { err = e?.fa ?? e?.message ?? 'error'; mass = null; }
  const keys = Object.keys(UNITS[uq]);
  return <div className="min-h-screen bg-bg p-3 max-w-[460px] mx-auto">
    <div className="flex items-center gap-2 mb-3"><Logo size={26} /><span className="font-semibold text-sm">ASAROLL METAL KEY</span><Link to="/" className="ms-auto btn-ghost !h-8 !px-2" aria-label="open full app"><Maximize2 size={15} /></Link></div>
    <div className="grid grid-cols-3 gap-1 mb-3">{([['s', L('جستجو', 'Search')], ['w', L('وزن', 'Weight')], ['u', L('واحد', 'Units')]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`h-9 rounded-md text-sm ${tab === k ? 'bg-acc text-white' : 'bg-card border border-line'}`}>{l}</button>)}</div>
    {tab === 's' && <><input autoFocus className="input" placeholder="42CrMo4, MO40, IPE 200…" value={q} onChange={e => setQ(e.target.value)} /><div className="card mt-2 max-h-[70vh] overflow-y-auto"><SearchResults q={q} limit={12} /></div></>}
    {tab === 'w' && <div className="card p-3 space-y-2">
      <div className="grid grid-cols-3 gap-1">{([['round', L('میلگرد', 'Round')], ['tube', L('لوله', 'Tube')], ['plate', L('تسمه/ورق', 'Flat')]] as const).map(([k, l]) => <button key={k} onClick={() => setShape(k)} className={`chip justify-center ${shape === k ? 'border-acc text-acc' : 'border-line text-tx2'}`}>{l}</button>)}</div>
      <div className="grid grid-cols-3 gap-2">
        <label><span className="label">{shape === 'plate' ? 'B' : 'Ø'} mm</span><input className="input num" dir="ltr" inputMode="decimal" value={a} onChange={e => setA(e.target.value)} /></label>
        {shape !== 'round' && <label><span className="label">t mm</span><input className="input num" dir="ltr" inputMode="decimal" value={b} onChange={e => setB(e.target.value)} /></label>}
        <label><span className="label">L mm</span><input className="input num" dir="ltr" inputMode="decimal" value={c} onChange={e => setC(e.target.value)} /></label></div>
      <MaterialPicker value={mat} onChange={setMat} />
      <div className="text-center py-2">{mass !== null ? <><div className="text-3xl font-semibold num text-acc">{f(mass, 3)}</div><div className="text-xs text-tx2">kg · {f(mass / (+c / 1000), 3)} kg/m</div></> : <span className="text-bad text-sm">{err}</span>}</div>
    </div>}
    {tab === 'u' && <div className="card p-3"><div className="grid grid-cols-4 gap-1 mb-2">{(['length', 'mass', 'stress', 'force'] as const).map(k => <button key={k} onClick={() => { setUq(k); setUf(Object.keys(UNITS[k])[0]); }} className={`chip justify-center !text-[11px] ${uq === k ? 'border-acc text-acc' : 'border-line text-tx2'}`}>{{ length: L('طول', 'Length'), mass: L('جرم', 'Mass'), stress: L('تنش', 'Stress'), force: L('نیرو', 'Force') }[k]}</button>)}</div>
      <div className="grid grid-cols-[1fr_110px] gap-2"><input className="input num" dir="ltr" inputMode="decimal" value={uv} onChange={e => setUv(e.target.value)} /><select className="input" value={uf} onChange={e => setUf(e.target.value)}>{keys.map(k => <option key={k}>{k}</option>)}</select></div>
      <div className="mt-2 text-sm">{keys.filter(k => k !== uf).map(k => <div key={k} className="flex justify-between py-1 border-b border-line/50"><span className="code">{k}</span><span className="num">{isFinite(+uv) && uv !== '' ? f(convert(uq, +uv, uf, k), 5) : '—'}</span></div>)}</div>
      <Link to="/units" className="btn-ghost mt-2 w-full"><ArrowLeftRight size={14} />{L('همه واحدها', 'All units')}</Link></div>}
  </div>;
}
