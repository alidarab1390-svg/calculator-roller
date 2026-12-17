import { Link } from 'react-router-dom';
import { Heart, Trash2 } from 'lucide-react';
import { db } from '../store/db';
import { useLive } from '../store/live';
import { useL } from '../store/settings';
import { Card, Chip, Code, Empty, PageHead } from '../ui/kit';
import { PROFILES } from '../data';

export default function Favorites() {
  const L = useL(); const list = useLive(() => db.favorites.orderBy('at').reverse().toArray(), [], []) ?? [];
  const href = (k: string, kind: string) => { const parts = k.split('/'); if (kind === 'material') return `/m/${k.slice(2)}`; const id = parts.slice(2).join('/'); const p = PROFILES.find(x => x.id === id); return p ? `/section/${p.series}/${encodeURIComponent(p.id)}` : '/sections'; };
  return <>
    <PageHead icon={<Heart size={20} />} title={L('علاقه‌مندی‌ها', 'Favourites')} />
    {!list.length ? <Card><Empty icon={<Heart size={32} />} title={L('موردی ذخیره نشده', 'Nothing saved')} text={L('در صفحه هر متریال یا مقطع، دکمه قلب را بزنید.', 'Use the heart button on a material or section.')} /></Card>
      : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">{list.map(f => <div key={f.key} className="card p-3 flex items-center gap-3"><Chip tone={f.kind === 'material' ? 'acc' : 'steel'}>{f.kind === 'material' ? L('متریال', 'Material') : L('مقطع', 'Section')}</Chip>
        <Link to={href(f.key, f.kind)} className="flex-1 text-acc"><Code>{f.label}</Code></Link><button className="btn-ghost !px-2 !min-w-0" aria-label="remove" onClick={() => db.favorites.delete(f.key)}><Trash2 size={14} /></button></div>)}</div>}
  </>;
}
