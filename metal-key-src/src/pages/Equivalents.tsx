import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Network } from 'lucide-react';
import { EQUIVALENCES, equivalentsOf, getMat } from '../data';
import { EQ_META } from '../data/types';
import { useL } from '../store/settings';
import { Card, Chip, Code, Empty, Note, PageHead } from '../ui/kit';
import { MatSelect } from '../ui/MatSelect';
import { chemDiff } from '../engine/chemistry';

export default function Equivalents() {
  const L = useL(); const [sp] = useSearchParams(); const [id, setId] = useState(sp.get('id') ?? '42crmo4'); const m = getMat(id);
  const eqs = m ? equivalentsOf(m.id) : [];
  return <>
    <PageHead icon={<Network size={20} />} title={L('معادل‌یابی جهانی', 'Global equivalents')} sub={L('روابط مستند با نوع شباهت و دلیل فنی — بدون ادغام خودکار استانداردها', 'Documented relations with type and technical reason')} />
    <div className="grid lg:grid-cols-[320px_1fr] gap-4">
      <div className="space-y-4">
        <Card title={L('گرید مرجع', 'Reference grade')}><MatSelect value={id} onChange={setId} />
          {m && <div className="mt-3 space-y-1">{m.designations.map(d => <div key={d.sys + d.value} className="flex justify-between text-sm"><span className="text-tx2 text-xs">{d.sys}</span><span title={d.note}><Code className={d.legacy ? 'text-tx2' : ''}>{d.value}</Code>{d.legacy && <Chip tone="warn">Legacy</Chip>}</span></div>)}</div>}
        </Card>
        <Card title={L('دسته‌بندی روابط', 'Relation types')}>{Object.entries(EQ_META).map(([k, v]) => <div key={k} className="flex items-center justify-between py-1 text-xs"><Chip tone={v.tone}>{L(v.fa, v.en)}</Chip><span className="num text-tx2">{EQUIVALENCES.filter(e => e.type === k).length}</span></div>)}</Card>
      </div>
      <div className="space-y-3">
        <Note>{L('شباهت نام یا درصد عناصر به‌تنهایی دلیل معادل بودن نیست. «نام‌گذاری یکسان» فقط برای نام‌های مختلف یک گرید (مثلاً 42CrMo4 = 1.7225 طبق EN 10027-2) به کار می‌رود و در ردیف نام‌گذاری‌ها نمایش داده می‌شود.', 'Name or composition similarity alone is not equivalence.')}</Note>
        {!eqs.length ? <Card><Empty title={L('رابطه مستندی برای این گرید ثبت نشده', 'No documented relation for this grade')} action={<Link className="btn-outline" to={`/finder?ref=${id}`}>{L('جستجوی نزدیک‌ترین گرید', 'Find closest grades')}</Link>} /></Card> :
          <Card pad={false}><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>{L('گرید', 'Grade')}</th><th>{L('سیستم/استاندارد', 'System')}</th><th>{L('نوع شباهت', 'Type')}</th><th>{L('عناصر ناهم‌پوشان', 'Non-overlap')}</th><th>{L('دلیل', 'Reason')}</th><th>{L('نیازمند تأیید', 'Verify')}</th></tr></thead>
            <tbody>{eqs.map(e => { const non = chemDiff(m!, e.other).filter(x => x.a && x.b && !x.overlap).map(x => x.el);
              return <tr key={e.other.id}><td><Link to={`/m/${e.other.id}`} className="text-acc"><Code>{e.other.name}</Code></Link></td><td className="text-xs">{e.other.designations[0].sys}</td>
                <td><Chip tone={EQ_META[e.type].tone}>{L(EQ_META[e.type].fa, EQ_META[e.type].en)}</Chip></td><td className="code text-xs">{non.join(', ') || '—'}</td>
                <td className="text-xs whitespace-normal min-w-[260px]">{e.why}</td><td className="text-xs text-warn whitespace-normal min-w-[140px]">{e.check}</td></tr>; })}</tbody></table></div></Card>}
        <p className="text-xs text-tx2">{L('قابلیت تهیه در بازار ایران فقط از روی قیمت‌ها و تأمین‌کنندگانی که خودتان ثبت کرده‌اید قابل ارزیابی است؛ داده بازار ساختگی تولید نمی‌شود.', 'Iran market availability is derived only from your own recorded prices and suppliers.')}</p>
      </div>
    </div>
  </>;
}
