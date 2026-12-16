import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library } from 'lucide-react';
import { SOURCES } from '../data/sources';
import { MATERIALS } from '../data';
import { PENDING_NAMES } from '../data/materials';
import { useL } from '../store/settings';
import { Card, Chip, Code, Note, PageHead } from '../ui/kit';

export default function Standards() {
  const L = useL(); const [q, setQ] = useState('');
  const usage = useMemo(() => { const u: Record<string, string[]> = {}; for (const m of MATERIALS) { const s = new Set([m.chem?.source, ...(m.mech ?? []).map(x => x.source)].filter(Boolean) as string[]); s.forEach(id => (u[id] ??= []).push(m.id)); } return u; }, []);
  const list = Object.values(SOURCES).filter(s => !q || (s.id + s.title + s.publisher).toLowerCase().includes(q.toLowerCase()));
  const K = { standard: [L('استاندارد', 'Standard'), 'acc'], manufacturer: [L('تولیدکننده', 'Manufacturer'), 'steel'], calc: [L('محاسباتی', 'Calculation'), 'ok'], market: [L('بازار', 'Market'), 'warn'] } as const;
  return <>
    <PageHead icon={<Library size={20} />} title={L('بانک استانداردها و منابع', 'Standards & sources')} sub={L('فهرست منابعی که داده‌های برنامه به آن‌ها ارجاع می‌دهند', 'Sources referenced by the data')} />
    <Note tone="warn">{L('متن استانداردها دارای حق نشر است و در برنامه بازنشر نمی‌شود. فقط نام‌گذاری و حدود عددی ثبت شده و تا تطبیق با نسخه رسمی، وضعیت «تأییدنشده» دارند. برای استفاده قراردادی، نسخه رسمی را از ناشر (CEN/ISO/ASTM/SAE/JSA یا سازمان ملی استاندارد ایران) تهیه کنید.', 'Standard texts are copyrighted and not reproduced. Only designations and limits are stored, marked unverified.')}</Note>
    <input className="input my-4 max-w-md" placeholder={L('جستجو در منابع…', 'Search sources…')} value={q} onChange={e => setQ(e.target.value)} />
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">{list.map(s => <Card key={s.id}>
      <div className="flex items-center gap-2 mb-1"><Code className="font-semibold">{s.id}</Code><Chip tone={K[s.kind][1]}>{K[s.kind][0]}</Chip>{s.edition && <span className="text-xs text-tx2 ms-auto">{s.edition}</span>}</div>
      <p className="text-sm leading-6" dir="ltr">{s.title}</p><p className="text-xs text-tx2 mt-1">{s.publisher}</p>
      {usage[s.id] && <div className="flex flex-wrap gap-1 mt-2">{usage[s.id].slice(0, 12).map(id => <Link key={id} to={`/m/${id}`} className="chip border-line text-tx2 hover:text-acc !text-[11px]"><Code>{MATERIALS.find(m => m.id === id)?.name}</Code></Link>)}{usage[s.id].length > 12 && <span className="text-xs text-tx2">+{usage[s.id].length - 12}</span>}</div>}
    </Card>)}</div>
    <Card className="mt-6" title={L('گریدهای اولویت‌دار که هنوز داده ندارند', 'Priority grades still without data')}>
      <p className="muted text-xs mb-2">{L('این گریدها عمداً بدون داده ساختگی اضافه نشده‌اند و پس از دسترسی به منبع معتبر وارد می‌شوند.', 'Deliberately not added without a verified source.')}</p>
      <div className="flex flex-wrap gap-1.5">{PENDING_NAMES.map(n => <span key={n} className="chip border-line text-tx2"><Code>{n}</Code></span>)}</div>
    </Card>
  </>;
}
