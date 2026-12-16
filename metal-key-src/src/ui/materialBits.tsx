import { Heart } from 'lucide-react';
import type { Limit, Material } from '../data/types';
import { ELEMENTS, ELEMENT_ORDER } from '../data/elements';
import { db } from '../store/db';
import { useLive } from '../store/live';
import { useL } from '../store/settings';
import { fmt } from './format';

export const limitText = (l?: Limit) => !l ? '—' : l.type === 'balance' ? 'Bal.' : l.type === 'max' ? `≤ ${l.max}` : l.type === 'min' ? `≥ ${l.min}` : l.type === 'nominal' ? `~${l.min}` : `${l.min} – ${l.max}`;
export const sortEls = (els: string[]) => [...els].sort((a, b) => (ELEMENT_ORDER.indexOf(a) + 99 * +(ELEMENT_ORDER.indexOf(a) < 0)) - (ELEMENT_ORDER.indexOf(b) + 99 * +(ELEMENT_ORDER.indexOf(b) < 0)));

export function FavBtn({ k, kind, label }: { k: string; kind: 'material' | 'profile'; label: string }) {
  const on = useLive(() => db.favorites.get(k), [k]); const L = useL();
  return <button className={`btn-outline ${on ? '!text-bad !border-bad/40' : ''}`} onClick={() => (on ? db.favorites.delete(k) : db.favorites.put({ key: k, kind, label, at: Date.now() }))} title={L('علاقه‌مندی', 'Favourite')}>
    <Heart size={15} fill={on ? 'currentColor' : 'none'} /><span className="hidden sm:inline">{on ? L('حذف از علاقه‌مندی', 'Unfavourite') : L('علاقه‌مندی', 'Favourite')}</span></button>;
}

/** Horizontal range bars for chemical limits; optional measured values overlaid. */
export function ChemBars({ m, measured }: { m: Material; measured?: Record<string, number> }) {
  const L = useL(); const lim = m.chem?.limits ?? {};
  const els = sortEls(Object.keys(lim).filter(e => lim[e].type !== 'balance'));
  if (!els.length) return <p className="muted">{L('اطلاعات معتبر موجود نیست', 'No valid data')}</p>;
  return (
    <div className="space-y-2">
      {els.map(el => {
        const l = lim[el]; const hi = l.max ?? l.min ?? 1; const scale = Math.max(hi * 1.35, measured?.[el] ?? 0, 0.01);
        const a = (l.type === 'max' ? 0 : l.min ?? 0) / scale * 100, b = (l.type === 'min' ? scale : l.max ?? 0) / scale * 100;
        const mv = measured?.[el];
        return <div key={el} className="grid grid-cols-[38px_1fr_92px] items-center gap-2 text-xs">
          <span className="code font-medium" title={ELEMENTS[el]?.fa}>{el}</span>
          <div className="relative h-4 rounded bg-elev overflow-hidden ltr">
            <div className={`absolute inset-y-0 ${l.type === 'max' ? 'bg-steel/35' : 'bg-acc/45'} rounded`} style={{ left: `${a}%`, width: `${Math.max(1.2, b - a)}%` }} />
            {mv !== undefined && <div className="absolute inset-y-[-2px] w-[3px] bg-eng" style={{ left: `calc(${Math.min(100, mv / scale * 100)}% - 1px)` }} title={String(mv)} />}
          </div>
          <span className="num text-tx2 text-end ltr">{limitText(l)}</span>
        </div>;
      })}
      <p className="text-[10px] text-tx2">{L('▮ تیره: محدوده مجاز · ▯ خاکستری: فقط حداکثر · مقیاس هر عنصر جداگانه', 'filled: allowed range · grey: max only · per-element scale')}</p>
    </div>
  );
}
export const pct = (v?: number) => (v === undefined ? '—' : fmt(v, 3));
