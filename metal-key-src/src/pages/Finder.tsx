import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Target } from 'lucide-react';
import { getMat, MATERIALS } from '../data';
import { cevMax, similarity, type SimWeights } from '../engine/chemistry';
import { useL } from '../store/settings';
import { db } from '../store/db';
import { useLive } from '../store/live';
import { Card, Chip, Code, Field, Note, PageHead } from '../ui/kit';
import { MatSelect } from '../ui/MatSelect';
import { fmt } from '../ui/format';

export default function Finder() {
  const L = useL(); const [sp] = useSearchParams(); const [ref, setRef] = useState(sp.get('ref') ?? '42crmo4'); const m = getMat(ref)!;
  const [w, setW] = useState<SimWeights>({ chem: 35, mech: 25, hard: 10, density: 5 });
  const [minRe, setMinRe] = useState(''), [maxCev, setMaxCev] = useState(''), [needStainless, setNeedStainless] = useState(false), [needWeld, setNeedWeld] = useState(false);
  const prices = useLive(() => db.prices.toArray(), [], []); const sups = useLive(() => db.suppliers.toArray(), [], []);
  const rows = useMemo(() => MATERIALS.filter(x => x.id !== ref).map(x => {
    const s = similarity(m, x, w); const cev = cevMax(x); const reMax = Math.max(0, ...(x.mech ?? []).map(y => y.Re ?? 0));
    const fails: string[] = []; const unknown: string[] = [];
    if (+minRe > 0) { if (!x.mech?.some(y => y.Re)) unknown.push('Re'); else if (reMax < +minRe) fails.push(`Re ${reMax} < ${minRe}`); }
    if (+maxCev > 0 || needWeld) { const lim = +maxCev > 0 ? +maxCev : 0.45; if (cev === null) unknown.push('CEV'); else if (cev > lim) fails.push(`CEV ${cev.toFixed(2)} > ${lim}`); }
    if (needStainless && !['austenitic', 'ferritic', 'martensitic', 'duplex'].includes(x.family)) fails.push(L('زنگ‌نزن نیست', 'not stainless'));
    const names = [x.name, ...x.designations.map(d => d.value)].map(s => s.toLowerCase());
    const pr = (prices ?? []).filter(p => names.includes(p.grade.toLowerCase())); const supN = new Set(pr.map(p => p.supplierId).filter(Boolean)).size;
    return { x, s, fails, unknown, market: pr.length, supN, last: pr.sort((a, b) => b.date.localeCompare(a.date))[0] };
  }).sort((a, b) => (a.fails.length - b.fails.length) || (b.s.rank - a.s.rank)), [m, ref, w, minRe, maxCev, needStainless, needWeld, prices, L]);
  const technical = rows.find(r => !r.fails.length && !r.unknown.length && r.s.coverage >= 0.5);
  const common = [...rows].filter(r => !r.fails.length && r.market > 0).sort((a, b) => b.market - a.market)[0];
  const cheapest = [...rows].filter(r => !r.fails.length && r.last).sort((a, b) => (a.last!.price) - (b.last!.price))[0];
  return <>
    <PageHead icon={<Target size={20} />} title="Smart Grade Finder" sub={L('نزدیک‌ترین گرید فنی، رایج‌ترین در بازار (از داده‌های خودتان) و گزینه اقتصادی واجد شرایط', 'Closest technical grade, most common (from your data) and cheapest qualified')} />
    <div className="grid lg:grid-cols-[340px_1fr] gap-4">
      <div className="space-y-4">
        <Card title={L('۱. گرید مرجع', '1. Reference grade')}><MatSelect value={ref} onChange={setRef} /></Card>
        <Card title={L('۲. شروط ضروری (رد قطعی)', '2. Hard requirements')}>
          <div className="space-y-2">
            <Field label={L('حداقل استحکام تسلیم', 'Min. yield')} unit="MPa" value={minRe} onChange={setMinRe} />
            <Field label={L('حداکثر CEV مجاز', 'Max. CEV')} value={maxCev} onChange={setMaxCev} hint="IIW" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={needWeld} onChange={e => setNeedWeld(e.target.checked)} />{L('نیاز به جوشکاری (CEV ≤ 0.45 اگر خالی)', 'Welding needed (CEV ≤ 0.45 default)')}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={needStainless} onChange={e => setNeedStainless(e.target.checked)} />{L('محیط خورنده — زنگ‌نزن لازم است', 'Corrosive — stainless required')}</label>
          </div>
          <p className="text-[11px] text-tx2 mt-2">{L('گریدی که شرط ضروری را رد کند، با امتیاز بالا هم پیشنهاد نمی‌شود. اگر داده موردنیاز موجود نباشد «نامعلوم» علامت می‌خورد.', 'Grades failing a hard requirement are never recommended.')}</p>
        </Card>
        <Card title={L('۳. وزن معیارها (قابل تنظیم)', '3. Weights')}>
          {(Object.keys(w) as (keyof SimWeights)[]).map(k => <label key={k} className="flex items-center gap-2 text-xs py-1"><span className="w-28">{{ chem: L('ترکیب شیمیایی', 'Chemistry'), mech: L('خواص مکانیکی', 'Mechanical'), hard: L('سختی', 'Hardness'), density: L('خواص فیزیکی', 'Physical') }[k]}</span>
            <input type="range" min={0} max={60} value={w[k]} onChange={e => setW({ ...w, [k]: +e.target.value })} className="flex-1 accent-[rgb(var(--acc))]" /><span className="num w-8">{w[k]}</span></label>)}
          <p className="text-[10px] text-tx2">{L('معیارهای عملیات حرارتی، کاربرد و فرم محصول (۲۵٪ پیش‌فرض) تا ورود داده معتبر غیرفعال‌اند.', 'Heat-treatment/application/form criteria disabled until data exists.')}</p>
        </Card>
      </div>
      <div className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          {[{ t: L('نزدیک‌ترین گرید فنی', 'Closest technical'), r: technical }, { t: L('رایج‌ترین در بازار (داده شما)', 'Most common (your data)'), r: common }, { t: L('اقتصادی‌ترین واجد شرایط', 'Cheapest qualified'), r: cheapest }].map(({ t, r }) =>
            <div key={t} className="card p-4"><div className="text-xs text-tx2">{t}</div>{r ? <Link to={`/m/${r.x.id}`} className="text-xl font-bold text-acc block mt-1"><Code>{r.x.name}</Code></Link> : <div className="text-sm text-tx2 mt-2">{L('داده کافی نیست', 'Insufficient data')}</div>}
              {r && <div className="text-xs text-tx2 mt-1">{L('امتیاز', 'score')} {fmt(r.s.score, 0)} · {L('پوشش', 'coverage')} {fmt(r.s.coverage * 100, 0)}%</div>}</div>)}
        </div>
        <Note>{L('امتیاز شباهت مهندسی ≠ احتمال ایمنی یا موفقیت جایگزینی. نتایج با پوشش داده پایین غیرقطعی‌اند. ترتیب بر اساس امتیاز با درنظرگرفتن معیارهای نامعلوم به‌صورت خنثی (۵۰٪) است. اگر گریدی عنصری مثل Cr یا Mo را مشخص نکرده باشد، برای مقایسه فقط سقف باقیمانده فرضی (مثلاً Cr ≤ 0.40، Mo ≤ 0.10) در نظر گرفته می‌شود — این یک فرض محاسباتی است، نه داده استاندارد.', 'Similarity ≠ probability of safe substitution. Ranking treats unknown criteria as neutral (50%). Unspecified alloying elements are compared as assumed residual ceilings (e.g. Cr ≤ 0.40) — an assumption, not standard data.')}</Note>
        <Card pad={false}><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>#</th><th>{L('گرید', 'Grade')}</th><th>{L('امتیاز شباهت', 'Similarity')}</th><th>{L('پوشش داده', 'Coverage')}</th><th>CEV</th><th>{L('شروط', 'Requirements')}</th><th>{L('سوابق بازار شما', 'Your market data')}</th></tr></thead>
          <tbody>{rows.slice(0, 30).map((r, i) => <tr key={r.x.id} className={r.fails.length ? 'opacity-50' : ''}><td className="num">{i + 1}</td><td><Link to={`/m/${r.x.id}`} className="text-acc"><Code>{r.x.name}</Code></Link></td>
            <td><div className="flex items-center gap-2"><div className="w-20 h-1.5 rounded bg-elev overflow-hidden ltr"><div className="h-full bg-acc" style={{ width: `${r.s.score}%` }} /></div><span className="num text-xs">{fmt(r.s.score, 0)}</span></div></td>
            <td className="num text-xs">{fmt(r.s.coverage * 100, 0)}%</td><td className="num text-xs">{cevMax(r.x)?.toFixed(2) ?? '—'}</td>
            <td>{r.fails.length ? <Chip tone="bad">{r.fails.join('; ')}</Chip> : r.unknown.length ? <Chip tone="warn">{L('نامعلوم: ', 'unknown: ')}{r.unknown.join(', ')}</Chip> : <Chip tone="ok">✓</Chip>}</td>
            <td className="text-xs">{r.market ? `${r.market} ${L('قیمت', 'prices')} · ${r.supN} ${L('تأمین‌کننده', 'suppliers')}` : '—'}</td></tr>)}</tbody></table></div></Card>
        <p className="text-[11px] text-tx2">{sups?.length ? '' : L('برای فعال شدن ستون «رایج در بازار»، قیمت‌ها و تأمین‌کنندگان را ثبت کنید. داده بازار ساختگی تولید نمی‌شود.', 'Record prices/suppliers to enable market ranking.')}</p>
      </div>
    </div>
  </>;
}
