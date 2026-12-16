import { useState } from 'react';
import { Layers, Plus, Trash2, Pencil, Download } from 'lucide-react';
import { db, type Supplier } from '../store/db';
import { useLive } from '../store/live';
import { useL } from '../store/settings';
import { Card, Empty, Field, PageHead } from '../ui/kit';
import { downloadText, toCSV } from '../ui/format';

const FIELDS: [keyof Supplier, string, string][] = [['name', 'نام', 'Name'], ['city', 'شهر', 'City'], ['country', 'کشور', 'Country'], ['contact', 'شخص رابط', 'Contact'], ['phone', 'تلفن', 'Phone'], ['email', 'ایمیل', 'Email'], ['website', 'وب‌سایت', 'Website'], ['materials', 'متریال‌ها/ابعاد', 'Materials/sizes'], ['payment', 'شرایط پرداخت', 'Payment'], ['leadTime', 'زمان تحویل', 'Lead time'], ['moq', 'حداقل سفارش', 'MOQ'], ['notes', 'یادداشت', 'Notes']];
const blank = (): Supplier => ({ name: '', at: Date.now() });
export default function Suppliers() {
  const L = useL(); const list = useLive(() => db.suppliers.orderBy('name').toArray(), [], []) ?? [];
  const [ed, setEd] = useState<Supplier | null>(null); const [q, setQ] = useState(''); const [err, setErr] = useState('');
  const save = async () => { if (!ed?.name.trim()) { setErr(L('نام الزامی است', 'Name required')); return; } if (ed.email && !/^\S+@\S+\.\S+$/.test(ed.email)) { setErr(L('ایمیل نامعتبر', 'Invalid email')); return; } await db.suppliers.put({ ...ed, at: Date.now() }); setEd(null); setErr(''); };
  const shown = list.filter(s => !q || JSON.stringify(s).toLowerCase().includes(q.toLowerCase()));
  return <>
    <PageHead icon={<Layers size={20} />} title={L('بانک تأمین‌کنندگان', 'Suppliers')} sub={L('محرمانه — فقط روی همین دستگاه ذخیره می‌شود', 'Confidential — stored on this device only')}
      actions={<><button className="btn-primary" onClick={() => setEd(blank())}><Plus size={15} />{L('تأمین‌کننده جدید', 'New supplier')}</button>{list.length > 0 && <button className="btn-outline" onClick={() => downloadText('suppliers.csv', toCSV([FIELDS.map(f => f[2]), ...list.map(s => FIELDS.map(f => String(s[f[0]] ?? '')))]), 'text/csv')}><Download size={15} />CSV</button>}</>} />
    {ed && <Card className="mb-4" title={ed.id ? L('ویرایش', 'Edit') : L('تأمین‌کننده جدید', 'New supplier')}>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">{FIELDS.map(([k, fa, en]) => <Field key={k} type="text" label={L(fa, en)} value={String(ed[k] ?? '')} onChange={v => setEd({ ...ed, [k]: v.slice(0, 300) })} />)}</div>
      {err && <p className="text-bad text-xs mt-2">{err}</p>}
      <div className="flex gap-2 mt-3"><button className="btn-primary" onClick={save}>{L('ذخیره', 'Save')}</button><button className="btn-ghost" onClick={() => setEd(null)}>{L('انصراف', 'Cancel')}</button></div>
    </Card>}
    {list.length > 0 && <input className="input mb-3 max-w-md" placeholder={L('جستجو…', 'Search…')} value={q} onChange={e => setQ(e.target.value)} />}
    {!list.length ? <Card><Empty icon={<Layers size={32} />} title={L('هنوز تأمین‌کننده‌ای ثبت نشده', 'No suppliers yet')} text={L('هیچ اطلاعات تأمین‌کننده‌ای از پیش در برنامه وجود ندارد؛ فقط داده‌های خودتان را وارد کنید.', 'No supplier data is preloaded.')} /></Card>
      : <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">{shown.map(s => <Card key={s.id} title={s.name} actions={<><button className="btn-ghost !px-2 !min-w-0" aria-label="edit" onClick={() => setEd(s)}><Pencil size={14} /></button><button className="btn-ghost !px-2 !min-w-0" aria-label="delete" onClick={() => confirm(L('حذف شود؟', 'Delete?')) && db.suppliers.delete(s.id!)}><Trash2 size={14} /></button></>}>
        {FIELDS.slice(1).filter(([k]) => s[k]).map(([k, fa, en]) => <div key={k} className="flex justify-between gap-3 text-sm py-0.5"><span className="text-tx2">{L(fa, en)}</span><span className="text-end break-all">{String(s[k])}</span></div>)}
      </Card>)}</div>}
  </>;
}
