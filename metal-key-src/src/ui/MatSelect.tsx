import { useState } from 'react';
import { MATERIALS } from '../data';
import { searchAll } from '../data';
import { useL } from '../store/settings';
import { Code } from './kit';
/** Search-as-you-type material selector. */
export function MatSelect({ value, onChange, placeholder, exclude = [] }: { value?: string; onChange: (id: string) => void; placeholder?: string; exclude?: string[] }) {
  const L = useL(); const [q, setQ] = useState(''); const [open, setOpen] = useState(false);
  const cur = MATERIALS.find(m => m.id === value);
  const hits = q ? searchAll(q, 12).filter(h => h.item.kind === 'material').map(h => (h.item as any).m) : MATERIALS.slice(0, 40);
  return <div className="relative">
    <input className="input" value={open ? q : cur?.name ?? ''} placeholder={placeholder ?? L('انتخاب گرید…', 'Select grade…')} onFocus={() => { setOpen(true); setQ(''); }} onBlur={() => setTimeout(() => setOpen(false), 150)} onChange={e => setQ(e.target.value)} />
    {open && <div className="absolute z-30 inset-x-0 top-full mt-1 card shadow-xl max-h-72 overflow-y-auto scroll-thin">{hits.filter((m: any) => !exclude.includes(m.id)).map((m: any) =>
      <button key={m.id} onMouseDown={() => { onChange(m.id); setOpen(false); }} className="w-full text-start px-3 py-2 hover:bg-elev flex justify-between gap-2"><Code>{m.name}</Code><span className="text-xs text-tx2 code">{m.designations.find((d: any) => d.sys === 'W.Nr')?.value}</span></button>)}</div>}
  </div>;
}
