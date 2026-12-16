import { Link } from 'react-router-dom';
import { History, Trash2 } from 'lucide-react';
import { db } from '../store/db';
import { useLive } from '../store/live';
import { useL } from '../store/settings';
import { Card, Chip, Empty, PageHead } from '../ui/kit';

export default function HistoryPage() {
  const L = useL(); const list = useLive(() => db.history.orderBy('at').reverse().limit(300).toArray(), [], []) ?? [];
  const K = { search: [L('جستجو', 'Search'), 'acc'], calc: [L('محاسبه', 'Calc'), 'ok'], view: [L('مشاهده', 'View'), 'steel'] } as const;
  return <>
    <PageHead icon={<History size={20} />} title={L('تاریخچه', 'History')} sub={L('۵۰۰ مورد آخر، فقط روی همین دستگاه', 'Last 500 items, on this device')} actions={list.length ? <button className="btn-outline" onClick={() => confirm(L('کل تاریخچه پاک شود؟', 'Clear all history?')) && db.history.clear()}><Trash2 size={15} />{L('پاک‌کردن', 'Clear')}</button> : undefined} />
    {!list.length ? <Card><Empty icon={<History size={32} />} title={L('تاریخچه خالی است', 'No history')} /></Card> :
      <Card pad={false}><div className="divide-y divide-line/60">{list.map(h => <div key={h.id} className="flex items-center gap-3 px-4 py-2.5 text-sm"><Chip tone={K[h.kind][1]}>{K[h.kind][0]}</Chip>
        {h.route ? <Link to={h.route} className="flex-1 text-acc truncate">{h.label}</Link> : h.kind === 'search' ? <Link to={`/search?q=${encodeURIComponent(h.label)}`} className="flex-1 truncate hover:text-acc">{h.label}</Link> : <span className="flex-1 truncate">{h.label}</span>}
        <span className="text-xs text-tx2 num">{new Date(h.at).toLocaleString(L('fa-IR', 'en-GB'))}</span></div>)}</div></Card>}
  </>;
}
