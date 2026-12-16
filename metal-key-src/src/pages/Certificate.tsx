import { useMemo, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { getMat } from '../data';
import { outside } from '../engine/chemistry';
import { useL } from '../store/settings';
import { Card, Chip, Code, Field, Note, PageHead, StatusChip } from '../ui/kit';
import { MatSelect } from '../ui/MatSelect';
import { limitText, sortEls } from '../ui/materialBits';
import { useFmt } from '../ui/format';
import { parseAnalysis } from './Reverse';

const TYPES = [
  { v: '2.1', fa: 'اظهارنامه انطباق — بدون نتایج آزمون', en: 'Declaration of compliance — no test results' },
  { v: '2.2', fa: 'گزارش آزمون — نتایج آزمون غیراختصاصی (non-specific)', en: 'Test report — non-specific inspection' },
  { v: '3.1', fa: 'گواهی بازرسی — آزمون اختصاصی، تأیید نماینده مستقل از تولید سازنده', en: 'Inspection certificate — specific inspection, manufacturer’s independent representative' },
  { v: '3.2', fa: 'گواهی بازرسی — تأیید مشترک سازنده و نماینده خریدار یا بازرس شخص ثالث', en: 'Inspection certificate — also validated by purchaser’s rep or third party' },
];

export default function Certificate() {
  const L = useL(); const f = useFmt();
  const [grade, setGrade] = useState('42crmo4'); const [type, setType] = useState('3.1');
  const [meta, setMeta] = useState({ heat: '', maker: '', no: '', date: '', size: '' });
  const [txt, setTxt] = useState('C 0.41 Si 0.25 Mn 0.78 P 0.012 S 0.020 Cr 1.05 Mo 0.19');
  const [mech, setMech] = useState({ Re: '', Rm: '', A: '', HB: '' }); const [mi, setMi] = useState(0);
  const m = getMat(grade);
  const meas = useMemo(() => Object.fromEntries(Object.entries(parseAnalysis(txt)).map(([k, v]) => [k, +v])), [txt]);
  const chemRows = m?.chem ? sortEls([...new Set([...Object.keys(m.chem.limits), ...Object.keys(meas)])]).filter(e => e !== 'Fe').map(el => {
    const l = m.chem!.limits[el]; const v = meas[el];
    const st = v === undefined ? (l && l.type !== 'balance' ? 'missing' : 'na') : !l ? 'unspec' : outside(v, l) > 1e-9 ? 'out' : 'in';
    return { el, l, v, st };
  }) : [];
  const mt = m?.mech?.[mi];
  const mechRows = mt ? [
    { k: 'Re', fa: 'تنش تسلیم', unit: 'MPa', v: +mech.Re || undefined, ok: (v: number) => mt.Re === undefined ? null : v >= mt.Re, lim: mt.Re !== undefined ? `≥ ${mt.Re}` : '—' },
    { k: 'Rm', fa: 'استحکام کششی', unit: 'MPa', v: +mech.Rm || undefined, ok: (v: number) => !mt.Rm ? null : v >= mt.Rm[0] && (mt.Rm[1] === undefined || v <= mt.Rm[1]), lim: mt.Rm ? `${mt.Rm[0]}${mt.Rm[1] ? ' – ' + mt.Rm[1] : '+'}` : '—' },
    { k: 'A', fa: 'ازدیاد طول', unit: '%', v: +mech.A || undefined, ok: (v: number) => mt.A === undefined ? null : v >= mt.A, lim: mt.A !== undefined ? `≥ ${mt.A}` : '—' },
    { k: 'HBW', fa: 'سختی', unit: 'HBW', v: +mech.HB || undefined, ok: (v: number) => !mt.HBW ? null : v >= mt.HBW[0] && (mt.HBW[1] === undefined || v <= mt.HBW[1]), lim: mt.HBW ? `${mt.HBW[0]}${mt.HBW[1] ? ' – ' + mt.HBW[1] : ''}` : '—' },
  ] : [];
  const nOut = chemRows.filter(r => r.st === 'out').length + mechRows.filter(r => r.v !== undefined && r.ok(r.v!) === false).length;
  const nMiss = chemRows.filter(r => r.st === 'missing').length;
  const ST: Record<string, [string, 'ok' | 'bad' | 'warn' | 'steel']> = { in: [L('در محدوده', 'Within'), 'ok'], out: [L('خارج از محدوده', 'Outside'), 'bad'], missing: [L('گزارش نشده', 'Not reported'), 'warn'], unspec: [L('حد ندارد', 'No limit'), 'steel'], na: ['—', 'steel'] };
  return <>
    <PageHead icon={<ClipboardCheck size={20} />} title={L('بررسی گواهی متریال (EN 10204)', 'Material certificate checker (EN 10204)')} sub={L('مقایسه اعداد گواهی با حدود ثبت‌شده — اصالت گواهی را تأیید نمی‌کند', 'Compares certificate values with recorded limits — does not verify authenticity')} />
    <div className="grid xl:grid-cols-[380px_1fr] gap-4 items-start">
      <div className="space-y-4">
        <Card title={L('مشخصات گواهی', 'Certificate data')}>
          <span className="label">{L('گرید ادعاشده', 'Claimed grade')}</span><MatSelect value={grade} onChange={g => { setGrade(g); setMi(0); }} />
          <span className="label mt-3">{L('نوع سند', 'Document type')}</span>
          <div className="grid grid-cols-4 gap-1">{TYPES.map(t => <button key={t.v} onClick={() => setType(t.v)} className={`chip justify-center !py-1.5 ${type === t.v ? 'border-acc text-acc' : 'border-line text-tx2'}`}>{t.v}</button>)}</div>
          <p className="text-xs text-tx2 mt-1.5 leading-5">{L(TYPES.find(t => t.v === type)!.fa, TYPES.find(t => t.v === type)!.en)}</p>
          <div className="grid grid-cols-2 gap-2 mt-3">{([['heat', L('شماره ذوب', 'Heat no.')], ['maker', L('تولیدکننده', 'Mill')], ['no', L('شماره گواهی', 'Cert. no.')], ['date', L('تاریخ', 'Date')], ['size', L('ابعاد', 'Size')]] as const).map(([k, l]) =>
            <Field key={k} type="text" label={l} value={meta[k]} onChange={v => setMeta({ ...meta, [k]: v.slice(0, 80) })} />)}</div>
        </Card>
        <Card title={L('آنالیز شیمیایی گواهی', 'Certificate chemistry')}>
          <textarea className="input !h-28 code text-xs" dir="ltr" value={txt} onChange={e => setTxt(e.target.value.slice(0, 4000))} />
          <p className="text-[11px] text-tx2 mt-1">{L('قالب: «C 0.41 Mn 0.78 …» یا جدول کپی‌شده (عنصر و درصد)', 'Format: "C 0.41 Mn 0.78 …" or pasted table')}</p>
        </Card>
        <Card title={L('خواص مکانیکی گواهی', 'Certificate mechanical')}>
          {m?.mech?.length ? <><span className="label">{L('شرایط مرجع', 'Reference condition')}</span><select className="input" value={mi} onChange={e => setMi(+e.target.value)}>{m.mech.map((x, i) => <option key={i} value={i}>{x.condition}{x.size ? ` · ${x.size}` : ''}</option>)}</select></> : <p className="muted text-xs">{L('برای این گرید خواص مکانیکی ثبت نشده است.', 'No mechanical data recorded for this grade.')}</p>}
          <div className="grid grid-cols-2 gap-2 mt-2"><Field label="Re" unit="MPa" value={mech.Re} onChange={v => setMech({ ...mech, Re: v })} /><Field label="Rm" unit="MPa" value={mech.Rm} onChange={v => setMech({ ...mech, Rm: v })} /><Field label="A" unit="%" value={mech.A} onChange={v => setMech({ ...mech, A: v })} /><Field label="HBW" value={mech.HB} onChange={v => setMech({ ...mech, HB: v })} /></div>
        </Card>
      </div>
      <div className="space-y-4">
        {!m ? <Note tone="bad">{L('گرید انتخاب نشده', 'No grade')}</Note> : <>
          <Card><div className="flex flex-wrap gap-3 items-center"><Code className="text-lg font-semibold">{m.name}</Code>{m.chem && <StatusChip s={m.chem.status} />}
            <span className="ms-auto flex gap-2">{nOut ? <Chip tone="bad">{nOut} {L('مورد خارج از حد', 'out of limits')}</Chip> : <Chip tone="ok">{L('موردی خارج از حد ثبت‌شده نیست', 'No value outside recorded limits')}</Chip>}{nMiss > 0 && <Chip tone="warn">{nMiss} {L('عنصر گزارش نشده', 'not reported')}</Chip>}</span></div>
            {(type === '2.1') && <div className="mt-3"><Note tone="warn">{L('سند نوع 2.1 هیچ نتیجه آزمونی ندارد؛ اعداد واردشده را نمی‌توان به آن نسبت داد.', 'Type 2.1 contains no test results.')}</Note></div>}
          </Card>
          {m.chem ? <Card title={L('شیمی', 'Chemistry')} pad={false}><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>{L('عنصر', 'El.')}</th><th>{L('حد ثبت‌شده', 'Recorded limit')} %</th><th>{L('مقدار گواهی', 'Certificate')} %</th><th>{L('نتیجه', 'Result')}</th></tr></thead>
            <tbody>{chemRows.map(r => <tr key={r.el}><td className="code font-medium">{r.el}</td><td className="num">{limitText(r.l)}</td><td className="num">{r.v !== undefined ? f(r.v, 3) : '—'}</td><td><Chip tone={ST[r.st][1]}>{ST[r.st][0]}</Chip></td></tr>)}</tbody></table></div>
            <p className="text-[11px] text-tx2 p-3">{L(`مبنای حدود: ${m.chem.basis === 'cast' ? 'آنالیز ذوب (cast)' : m.chem.basis === 'product' ? 'آنالیز محصول' : 'اسمی'}. آنالیز محصول طبق استاندارد تلرانس اضافه دارد که در این مقایسه اعمال نشده است.`, `Limits basis: ${m.chem.basis}. Product-analysis tolerances are not applied.`)}</p></Card>
            : <Note tone="warn">{L('حدود شیمیایی معتبر برای این گرید ثبت نشده است.', 'No chemistry limits recorded.')}</Note>}
          {mechRows.length > 0 && <Card title={L('مکانیکی', 'Mechanical')} pad={false}><table className="tbl"><thead><tr><th /><th>{L('حد ثبت‌شده', 'Limit')}</th><th>{L('گواهی', 'Certificate')}</th><th>{L('نتیجه', 'Result')}</th></tr></thead>
            <tbody>{mechRows.map(r => { const ok = r.v === undefined ? undefined : r.ok(r.v); return <tr key={r.k}><td><Code>{r.k}</Code> <span className="text-tx2 text-xs">{r.fa}</span></td><td className="num">{r.lim} <span className="text-tx2 text-xs">{r.unit}</span></td><td className="num">{r.v ?? '—'}</td>
              <td>{ok === undefined ? <Chip tone="warn">{L('وارد نشده', 'Not entered')}</Chip> : ok === null ? <Chip tone="steel">{L('حد ثبت نشده', 'No limit')}</Chip> : <Chip tone={ok ? 'ok' : 'bad'}>{ok ? L('مطابق', 'Meets') : L('مغایر', 'Fails')}</Chip>}</td></tr>; })}</tbody></table>
            <p className="text-[11px] text-tx2 p-3">{L('حدود مکانیکی به ابعاد مقطع و شرایط تحویل وابسته است؛ ردیف شرایط مرجع را متناسب با ابعاد گواهی انتخاب کنید.', 'Mechanical limits depend on size and condition.')}</p></Card>}
          <Note tone="warn"><b>{L('محدودیت:', 'Limitation:')}</b> {L('این بررسی فقط سازگاری عددی اعداد واردشده با حدود ثبت‌شده در برنامه را نشان می‌دهد (که خود «تأییدنشده» هستند). اصالت گواهی، امضا، مهر، ارتباط شماره ذوب با کالای تحویلی و صحت آزمون‌ها را تأیید نمی‌کند. برای اطمینان، آزمون مستقل (مثلاً اسپکترومتری OES روی نمونه) و استعلام از تولیدکننده لازم است.', 'This only checks numeric consistency. It does not confirm authenticity, signatures, heat traceability or test validity.')}</Note>
        </>}
      </div>
    </div>
  </>;
}
