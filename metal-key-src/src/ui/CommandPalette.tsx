import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NAV } from '../nav';
import { useL } from '../store/settings';
import { SearchResults } from './SearchResults';
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState(''); const L = useL(); const ref = useRef<HTMLInputElement>(null); const nav = useNavigate();
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  const pages = q ? NAV.filter(n => (n.fa + n.en).toLowerCase().includes(q.toLowerCase())).slice(0, 5) : [];
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-3" onClick={onClose}>
      <div className="card w-full max-w-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 h-14 border-b border-line"><Search size={18} className="text-acc" />
          <input ref={ref} value={q} onChange={e => setQ(e.target.value)} className="flex-1 bg-transparent outline-none text-base" placeholder={L('نام متریال، شماره استاندارد، آنالیز یا مقطع…', 'Material, standard number or section…')} />
          <button className="btn-ghost !h-8 !px-2" onClick={onClose}><X size={16} /></button></div>
        <div className="max-h-[60vh] overflow-y-auto scroll-thin">
          {pages.map(p => <button key={p.to} onClick={() => { nav(p.to); onClose(); }} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-elev text-sm"><p.icon size={15} className="text-tx2" />{L(p.fa, p.en)}</button>)}
          <SearchResults q={q} onPick={onClose} />
          {!q && <div className="p-6 text-center muted">{L('مثال: MO40 · 1.7225 · CK45 · 304L · Hardox 450 · IPE 200 · SHS 100x100x5 · CHS 168.3x6.3', 'e.g. MO40 · 1.7225 · CK45 · IPE 200 · SHS 100x100x5')}</div>}
        </div>
      </div>
    </div>
  );
}
