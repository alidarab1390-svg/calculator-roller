import { useState } from 'react';
import { AsarollWordmark } from '../ui/Logo';
import { FolderKanban, Plus, Trash2, Copy, Archive, Download, Printer, ArrowRight, History } from 'lucide-react';
import { db, type Project, type ProjectItem } from '../store/db';
import { useLive } from '../store/live';
import { useL, useSettings } from '../store/settings';
import { Card, Chip, Empty, Field, PageHead, Select } from '../ui/kit';
import { downloadText, toCSV, useFmt } from '../ui/format';

const today = () => new Date().toISOString().slice(0, 10);
const STAT = { draft: ['پیش‌نویس', 'Draft', 'steel'], quoted: ['پیشنهاد قیمت داده شد', 'Quoted', 'acc'], won: ['برنده', 'Won', 'ok'], lost: ['از دست رفته', 'Lost', 'bad'], archived: ['بایگانی', 'Archived', 'steel'] } as const;
export const projTotals = (p: Project) => p.items.reduce((a, i) => ({ mass: a.mass + (i.massKg ?? 0) * i.qty, price: a.price + (i.unitPrice ?? 0) * i.qty }), { mass: 0, price: 0 });

export default function Projects() {
  const L = useL(); const f = useFmt(); const company = useSettings(s => s.company);
  const list = useLive(() => db.projects.orderBy('at').reverse().toArray(), [], []) ?? [];
  const [cur, setCur] = useState<Project | null>(null); const [showArch, setShowArch] = useState(false); const [revNote, setRevNote] = useState('');
  const save = async (p: Project) => { const id = await db.projects.put({ ...p, at: Date.now() }); setCur({ ...p, id }); };
  const newP = () => setCur({ name: L('پروژه جدید', 'New project'), date: today(), status: 'draft', items: [{ name: '', qty: 1 }], revisions: [], at: Date.now() });
  if (cur) {
    const t = projTotals(cur); const up = (i: number, k: keyof ProjectItem, v: string) => setCur({ ...cur, items: cur.items.map((x, j) => j === i ? { ...x, [k]: ['qty', 'massKg', 'unitPrice'].includes(k) ? (v === '' ? undefined : Math.max(0, +v || 0)) : v.slice(0, 120) } : x) });
    const csv = () => downloadText(`${cur.name}.csv`, toCSV([['#', 'item', 'drawing', 'qty', 'material', 'section', 'dims', 'kg/each', 'kg total', 'unit price', 'total'], ...cur.items.map((i, k) => [k + 1, i.name, i.drawing, i.qty, i.material, i.section, i.dims, i.massKg, (i.massKg ?? 0) * i.qty, i.unitPrice, (i.unitPrice ?? 0) * i.qty]), ['', 'TOTAL', '', '', '', '', '', '', t.mass, '', t.price]]), 'text/csv');
    return <>
      <PageHead icon={<FolderKanban size={20} />} title={<input className="bg-transparent outline-none border-b border-transparent focus:border-acc w-full" value={cur.name} onChange={e => setCur({ ...cur, name: e.target.value.slice(0, 120) })} />}
        actions={<><button className="btn-ghost no-print" onClick={() => setCur(null)}><ArrowRight size={15} className="ltr:rotate-180" />{L('بازگشت', 'Back')}</button><button className="btn-primary no-print" onClick={() => save(cur)}>{L('ذخیره', 'Save')}</button><button className="btn-outline no-print" onClick={csv}><Download size={15} />CSV</button><button className="btn-outline no-print" onClick={() => window.print()}><Printer size={15} />PDF</button></>} />
      <div className="hidden print:flex items-center gap-3 mb-4 text-sm"><AsarollWordmark height={26} />{company} — {cur.name} — {cur.date}</div>
      <Card className="mb-4"><div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <Field type="text" label={L('مشتری', 'Customer')} value={cur.customer ?? ''} onChange={v => setCur({ ...cur, customer: v.slice(0, 120) })} />
        <Field type="text" label={L('شماره استعلام', 'Inquiry')} value={cur.inquiry ?? ''} onChange={v => setCur({ ...cur, inquiry: v.slice(0, 60) })} />
        <Field type="date" label={L('تاریخ', 'Date')} value={cur.date} onChange={v => setCur({ ...cur, date: v })} />
        <Field type="date" label={L('مهلت', 'Due')} value={cur.due ?? ''} onChange={v => setCur({ ...cur, due: v })} />
        <Select label={L('وضعیت', 'Status')} value={cur.status} onChange={v => setCur({ ...cur, status: v })} options={(Object.keys(STAT) as (keyof typeof STAT)[]).map(k => ({ v: k, l: L(STAT[k][0], STAT[k][1]) }))} />
      </div></Card>
      <Card pad={false} title={L('اقلام', 'Items')}><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>#</th><th>{L('قطعه', 'Item')}</th><th>{L('نقشه', 'Drawing')}</th><th>{L('تعداد', 'Qty')}</th><th>{L('متریال', 'Material')}</th><th>{L('مقطع/ابعاد', 'Section/dims')}</th><th>kg/{L('عدد', 'pc')}</th><th>{L('قیمت واحد', 'Unit price')}</th><th>{L('جمع', 'Total')}</th><th className="no-print" /></tr></thead>
        <tbody>{cur.items.map((i, k) => <tr key={k}><td className="num">{k + 1}</td>
          {(['name', 'drawing', 'qty', 'material', 'dims', 'massKg', 'unitPrice'] as const).map(c => <td key={c}><input className={`input !h-8 ${['qty', 'massKg', 'unitPrice'].includes(c) ? 'num w-24' : 'w-32'}`} dir={['qty', 'massKg', 'unitPrice', 'drawing', 'dims'].includes(c) ? 'ltr' : undefined} inputMode={['qty', 'massKg', 'unitPrice'].includes(c) ? 'decimal' : undefined} value={String(i[c] ?? '')} onChange={e => up(k, c, e.target.value)} /></td>)}
          <td className="num">{f((i.unitPrice ?? 0) * i.qty, 0)}</td><td className="no-print"><button className="btn-ghost !px-2 !min-w-0" aria-label="delete" onClick={() => setCur({ ...cur, items: cur.items.filter((_, j) => j !== k) })}><Trash2 size={14} /></button></td></tr>)}</tbody>
        <tfoot><tr className="font-semibold"><td colSpan={6}>{L('جمع کل', 'Total')}</td><td className="num">{f(t.mass, 2)} kg</td><td /><td className="num">{f(t.price, 0)}</td><td /></tr></tfoot></table></div>
        <div className="p-3 no-print"><button className="btn-outline" onClick={() => setCur({ ...cur, items: [...cur.items, { name: '', qty: 1 }] })}><Plus size={15} />{L('قلم جدید', 'Add item')}</button></div></Card>
      <div className="grid md:grid-cols-2 gap-4 mt-4 no-print">
        <Card title={L('یادداشت', 'Notes')}><textarea className="input !h-28" value={cur.notes ?? ''} onChange={e => setCur({ ...cur, notes: e.target.value.slice(0, 5000) })} /></Card>
        <Card title={L('بازنگری‌ها', 'Revisions')}>
          <div className="flex gap-2"><input className="input" placeholder={L('شرح بازنگری…', 'Revision note…')} value={revNote} onChange={e => setRevNote(e.target.value)} /><button className="btn-outline" onClick={() => { const snap = JSON.stringify({ ...cur, revisions: [] }); const p = { ...cur, revisions: [...cur.revisions, { at: Date.now(), note: revNote || `Rev ${cur.revisions.length + 1}`, snapshot: snap }] }; setRevNote(''); save(p); }}><History size={15} />{L('ثبت', 'Save rev.')}</button></div>
          {cur.revisions.slice().reverse().map((r, i) => <div key={i} className="flex justify-between items-center text-sm py-1.5 border-b border-line/50"><span>{r.note}</span><span className="text-xs text-tx2">{new Date(r.at).toLocaleString(L('fa-IR', 'en-GB'))}</span>
            <button className="btn-ghost !h-7 text-xs" onClick={() => confirm(L('این بازنگری بازیابی شود؟ تغییرات ذخیره‌نشده از دست می‌رود.', 'Restore this revision?')) && setCur({ ...JSON.parse(r.snapshot), id: cur.id, revisions: cur.revisions })}>{L('بازیابی', 'Restore')}</button></div>)}
        </Card></div>
    </>;
  }
  const shown = list.filter(p => showArch || p.status !== 'archived');
  return <>
    <PageHead icon={<FolderKanban size={20} />} title={L('پروژه‌های شخصی', 'Projects')} sub={L('استعلام‌ها و پیشنهادهای قیمت — فقط روی همین دستگاه', 'Inquiries & quotes — on this device only')}
      actions={<><button className="btn-primary" onClick={newP}><Plus size={15} />{L('پروژه جدید', 'New project')}</button><label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={showArch} onChange={e => setShowArch(e.target.checked)} />{L('نمایش بایگانی', 'Show archived')}</label></>} />
    {!shown.length ? <Card><Empty icon={<FolderKanban size={32} />} title={L('پروژه‌ای وجود ندارد', 'No projects')} action={<button className="btn-primary mt-2" onClick={newP}><Plus size={15} />{L('ایجاد پروژه', 'Create')}</button>} /></Card> :
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">{shown.map(p => { const t = projTotals(p); const s = STAT[p.status]; return <div key={p.id} className="card p-4 hover:border-acc cursor-pointer" onClick={() => setCur(p)}>
        <div className="flex items-start gap-2"><div className="flex-1 min-w-0"><div className="font-semibold truncate">{p.name}</div><div className="text-xs text-tx2">{p.customer} {p.inquiry && `· ${p.inquiry}`}</div></div><Chip tone={s[2]}>{L(s[0], s[1])}</Chip></div>
        <div className="flex gap-4 text-sm mt-3"><span className="num">{p.items.length} {L('قلم', 'items')}</span><span className="num">{f(t.mass, 1)} kg</span>{t.price > 0 && <span className="num text-acc">{f(t.price, 0)}</span>}</div>
        <div className="flex gap-1 mt-2 -mb-1" onClick={e => e.stopPropagation()}>
          <button className="btn-ghost !h-8 text-xs" onClick={() => db.projects.add({ ...p, id: undefined, name: p.name + L(' (کپی)', ' (copy)'), revisions: [], at: Date.now() })}><Copy size={13} />{L('کپی', 'Duplicate')}</button>
          <button className="btn-ghost !h-8 text-xs" onClick={() => db.projects.put({ ...p, status: p.status === 'archived' ? 'draft' : 'archived', at: Date.now() })}><Archive size={13} />{p.status === 'archived' ? L('خروج از بایگانی', 'Unarchive') : L('بایگانی', 'Archive')}</button>
          <button className="btn-ghost !h-8 text-xs ms-auto" onClick={() => confirm(L('پروژه حذف شود؟', 'Delete project?')) && db.projects.delete(p.id!)}><Trash2 size={13} /></button></div>
      </div>; })}</div>}
  </>;
}
