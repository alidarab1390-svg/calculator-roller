import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, ChevronDown, GitCompare, X } from 'lucide-react';
import { MATERIALS } from '../data';
import { FAMILY_TREE, familyPath, type FamilyNode } from '../data/families';
import { PENDING_NAMES } from '../data/materials';
import { useL } from '../store/settings';
import { Card, Chip, Code, PageHead, StatusChip } from '../ui/kit';
import { normalize } from '../engine/search';
import { cevMax } from '../engine/chemistry';
import { fmt } from '../ui/format';

const leafIds = (n: FamilyNode): string[] => [n.id, ...(n.children ?? []).flatMap(leafIds)];
export default function Materials() {
  const L = useL(); const [fam, setFam] = useState<string | null>(null); const [q, setQ] = useState(''); const [open, setOpen] = useState<Record<string, boolean>>({ ferrous: true });
  const [sel, setSel] = useState<string[]>([]); const nav = useNavigate();
  const toggle = (id: string) => setSel(x => x.includes(id) ? x.filter(y => y !== id) : x.length < 10 ? [...x, id] : x);
  const list = useMemo(() => {
    const allowed = fam ? new Set(leafIds(findNode(FAMILY_TREE, fam)!)) : null; const nq = normalize(q);
    return MATERIALS.filter(m => (!allowed || allowed.has(m.family)) && (!nq || normalize([m.name, ...m.designations.map(d => d.value), ...(m.aliases ?? [])].join(' ')).includes(nq)));
  }, [fam, q]);
  const full = MATERIALS.filter(m => m.chem && Object.keys(m.chem.limits).length && m.mech?.length).length;
  const partial = MATERIALS.length - full;
  const Tree = ({ nodes, depth = 0 }: { nodes: FamilyNode[]; depth?: number }) => <>{nodes.map(n => {
    const count = MATERIALS.filter(m => leafIds(n).includes(m.family)).length;
    return <div key={n.id}>
      <button onClick={() => { setFam(fam === n.id ? null : n.id); if (n.children) setOpen(o => ({ ...o, [n.id]: !o[n.id] })); }} style={{ paddingInlineStart: 8 + depth * 14 }}
        className={`w-full flex items-center gap-1.5 h-8 rounded-md text-[13px] pe-2 ${fam === n.id ? 'bg-acc/12 text-acc' : 'text-tx2 hover:bg-elev hover:text-tx'} ${count ? '' : 'opacity-50'}`}>
        {n.children ? <ChevronDown size={13} className={`transition ${open[n.id] ? '' : 'ltr:-rotate-90 rtl:rotate-90'}`} /> : <span className="w-[13px]" />}
        <span className="flex-1 text-start truncate">{L(n.fa, n.en)}</span><span className="num text-[10px]">{count}</span></button>
      {n.children && open[n.id] && <Tree nodes={n.children} depth={depth + 1} />}
    </div>; })}</>;
  return (
    <>
      <PageHead icon={<KeyRound size={20} />} title={L('کلید فلزات', 'Metal Key')} sub={L('طبقه‌بندی درختی و فهرست گریدها', 'Family tree and grade list')} />
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="card p-3"><div className="text-2xl num">{full}</div><div className="text-xs text-tx2">{L('شناسنامه کامل‌تر (شیمی + مکانیک)', 'Fuller records (chem + mech)')}</div></div>
        <div className="card p-3"><div className="text-2xl num">{partial}</div><div className="text-xs text-tx2">{L('شناسنامه ناقص', 'Partial records')}</div></div>
        <div className="card p-3"><div className="text-2xl num">{PENDING_NAMES.length}</div><div className="text-xs text-tx2">{L('فقط نام (در انتظار داده معتبر)', 'Name only (pending data)')}</div></div>
      </div>
      <div className="grid lg:grid-cols-[260px_1fr] gap-4">
        <Card pad={false} className="p-2 h-fit lg:sticky lg:top-2"><Tree nodes={FAMILY_TREE} /></Card>
        <Card pad={false}>
          <div className="p-3 border-b border-line flex flex-wrap gap-2 items-center"><input className="input flex-1 min-w-[180px]" placeholder={L('فیلتر در این فهرست…', 'Filter…')} value={q} onChange={e => setQ(e.target.value)} />
            {sel.length > 0 && <><button className="btn-primary" disabled={sel.length < 2} onClick={() => nav(`/compare?ids=${sel.join(',')}`)}><GitCompare size={15} />{L(`مقایسه ${sel.length} گرید`, `Compare ${sel.length}`)}</button>
              <button className="btn-ghost" onClick={() => setSel([])} aria-label="clear"><X size={15} /></button></>}
            {!sel.length && <span className="text-[11px] text-tx2">{L('برای جدول مقایسه، تا ۱۰ گرید را تیک بزنید.', 'Tick up to 10 grades to compare.')}</span>}</div>
          <div className="overflow-x-auto scroll-thin"><table className="tbl">
            <thead><tr><th className="!px-2 w-8" title={L('انتخاب برای مقایسه (حداکثر ۱۰)', 'Select to compare (max 10)')}><GitCompare size={13} /></th><th>{L('گرید', 'Grade')}</th><th>W.Nr / UNS</th><th>{L('سایر نام‌ها', 'Other names')}</th><th>{L('خانواده', 'Family')}</th><th>CEV max</th><th>{L('وضعیت داده', 'Data')}</th></tr></thead>
            <tbody>{list.map(m => { const c = cevMax(m); return <tr key={m.id} className={sel.includes(m.id) ? '[&>td]:!bg-acc/8' : ''}>
              <td className="!px-2"><input type="checkbox" aria-label={`compare ${m.name}`} checked={sel.includes(m.id)} disabled={!sel.includes(m.id) && sel.length >= 10} onChange={() => toggle(m.id)} /></td>
              <td><Link to={`/m/${m.id}`} className="text-acc hover:underline"><Code>{m.name}</Code></Link></td>
              <td><Code className="text-tx2">{m.designations.find(d => d.sys === 'W.Nr' || d.sys === 'UNS')?.value ?? '—'}</Code></td>
              <td className="max-w-[260px] truncate">{m.designations.filter(d => !['W.Nr', 'UNS'].includes(d.sys) && d.value !== m.name).map(d => <span key={d.value} className="me-1.5"><Code className={d.legacy ? 'text-tx2 line-through decoration-tx2/40' : ''}>{d.value}</Code></span>)}</td>
              <td className="text-tx2 text-xs">{familyPath(m.family).slice(-1).map(f => L(f.fa, f.en))}</td>
              <td className="num">{c ? fmt(c, 2) : '—'}</td>
              <td>{m.trade ? <Chip tone="acc">{L('برند تجاری', 'Trade name')}</Chip> : <StatusChip s={m.chem?.status ?? 'missing'} short />}</td>
            </tr>; })}</tbody></table></div>
          {!list.length && <p className="muted p-6 text-center">{L('موردی در این دسته وجود ندارد.', 'Nothing in this category yet.')}</p>}
        </Card>
      </div>
      <Card className="mt-4" title={L('گریدهای فهرست اولویت که هنوز داده معتبر برایشان ثبت نشده', 'Priority grades still without validated data')}>
        <p className="muted mb-2">{L('این نام‌ها عمداً بدون داده رها شده‌اند تا اطلاعات ساختگی وارد نشود. از بخش تنظیمات → مدیریت داده یا با منبع معتبر تکمیل شوند.', 'Intentionally left empty to avoid fabricated data.')}</p>
        <div className="flex flex-wrap gap-1.5">{PENDING_NAMES.map(n => <span key={n} className="code text-[11px] px-2 py-0.5 rounded bg-elev text-tx2">{n}</span>)}</div>
      </Card>
    </>
  );
}
function findNode(nodes: FamilyNode[], id: string): FamilyNode | undefined { for (const n of nodes) { if (n.id === id) return n; const c = n.children && findNode(n.children, id); if (c) return c; } }
