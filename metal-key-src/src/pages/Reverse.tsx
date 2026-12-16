import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FlaskConical, ClipboardPaste, Upload } from 'lucide-react';
import { getMat, MATERIALS } from '../data';
import { identify, XRF_UNRELIABLE, type Method } from '../engine/chemistry';
import { ELEMENTS } from '../data/elements';
import { useL } from '../store/settings';
import { Card, Chip, Code, Note, PageHead, Select } from '../ui/kit';
import { ChemBars, limitText } from '../ui/materialBits';
import { fmt } from '../ui/format';

const DEFAULT_EL = ['C', 'Si', 'Mn', 'P', 'S', 'Cr', 'Ni', 'Mo', 'V', 'Cu', 'Al', 'Ti', 'Nb', 'W', 'Co', 'N'];
export function parseAnalysis(text: string): Record<string, string> {
  const out: Record<string, string> = {}; const tokens = text.replace(/[,;\t|]/g, ' ').replace(/%/g, ' ').split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length - 1; i++) { const el = tokens[i].replace(/[^A-Za-z]/g, ''); const k = Object.keys(ELEMENTS).find(e => e.toLowerCase() === el.toLowerCase());
    const v = tokens[i + 1].replace(/[^\d.<]/g, ''); if (k && /^<?\d*\.?\d+$/.test(v)) { out[k] = v.replace('<', ''); i++; } }
  return out;
}
export default function Reverse() {
  const L = useL(); const [sp] = useSearchParams();
  const ref = sp.get('ref') ? getMat(sp.get('ref')!) : undefined;
  const [vals, setVals] = useState<Record<string, string>>(() => ref ? ({} as Record<string, string>) : { C: '0.41', Si: '0.24', Mn: '0.78', P: '0.012', S: '0.021', Cr: '1.02', Mo: '0.19', Ni: '0.08', Cu: '0.12' });
  const [unc, setUnc] = useState<Record<string, string>>({}); const [method, setMethod] = useState<Method>('OES'); const [extra, setExtra] = useState<string[]>([]); const [sel, setSel] = useState(0); const [msg, setMsg] = useState('');
  const els = [...DEFAULT_EL, ...extra];
  const meas = useMemo(() => Object.entries(vals).filter(([, v]) => v !== '' && Number.isFinite(+v)).map(([el, v]) => ({ el, value: +v, unc: unc[el] ? +unc[el] : 0 })), [vals, unc]);
  const res = useMemo(() => meas.length >= 2 ? identify(meas, MATERIALS, method).slice(0, 10) : [], [meas, method]);
  const cur = res[sel];
  const loadText = (t: string) => { const p = parseAnalysis(t); if (!Object.keys(p).length) { setMsg(L('عنصری در متن تشخیص داده نشد. قالب: «C 0.42 Mn 0.75 …» یا دو ستون Element / %', 'No elements recognised')); return; }
    setVals(p); setExtra(Object.keys(p).filter(e => !DEFAULT_EL.includes(e))); setMsg(L(`${Object.keys(p).length} عنصر وارد شد — لطفاً مقادیر را بازبینی کنید.`, `${Object.keys(p).length} elements loaded — please review.`)); };
  const onFile = async (f?: File) => { if (!f) return; if (f.size > 2e6) return setMsg(L('حجم فایل بیش از ۲ مگابایت است', 'File > 2 MB'));
    if (!/\.(csv|txt)$/i.test(f.name)) return setMsg(L('در این نسخه فقط CSV/TXT پشتیبانی می‌شود. فایل XLSX را در Excel به CSV ذخیره کنید یا ستون‌ها را کپی و Paste کنید. PDF/تصویر: بخش «شناسایی از تصویر».', 'Only CSV/TXT in this version.'));
    loadText(await f.text()); };
  return <>
    <PageHead icon={<FlaskConical size={20} />} title="Reverse Material Identification" sub={L('شناسایی معکوس گرید از آنالیز آزمایشگاه', 'Identify the grade from a lab analysis')} />
    <div className="grid lg:grid-cols-[380px_1fr] gap-4 items-start">
      <Card title={L('آنالیز اندازه‌گیری‌شده (٪ وزنی)', 'Measured analysis (wt-%)')}>
        <div className="flex gap-2 mb-3"><button className="btn-outline flex-1" onClick={async () => { try { loadText(await navigator.clipboard.readText()); } catch { setMsg(L('دسترسی به کلیپ‌بورد ممکن نشد', 'Clipboard unavailable')); } }}><ClipboardPaste size={15} />Paste</button>
          <label className="btn-outline flex-1 cursor-pointer"><Upload size={15} />CSV<input type="file" accept=".csv,.txt,.xlsx" className="hidden" onChange={e => onFile(e.target.files?.[0])} /></label></div>
        <Select label={L('روش آزمون', 'Test method')} value={method} onChange={setMethod} options={[{ v: 'OES', l: 'OES (Spark)' }, { v: 'XRF', l: 'XRF' }, { v: 'ICP', l: 'ICP' }, { v: 'other', l: L('سایر', 'Other') }]} />
        {method === 'XRF' && <Note>{L(`XRF دستی معمولاً ${XRF_UNRELIABLE.join('، ')} را معتبر اندازه نمی‌گیرد؛ این عناصر در رتبه‌بندی لحاظ نمی‌شوند و تفکیک فولادهای کربنی/آلیاژی با کربن متفاوت ممکن نیست.`, 'Handheld XRF cannot reliably measure light elements like C; they are excluded.')}</Note>}
        {msg && <p className="text-xs text-acc my-2">{msg}</p>}
        <table className="tbl mt-2"><thead><tr><th>Element</th><th>Measured %</th><th>± Uncertainty</th></tr></thead>
          <tbody>{els.map(el => <tr key={el}><td className="code" title={ELEMENTS[el]?.fa}>{el}{method === 'XRF' && XRF_UNRELIABLE.includes(el) && <span className="text-warn"> *</span>}</td>
            <td><input className="input !h-8 num" dir="ltr" inputMode="decimal" value={vals[el] ?? ''} onChange={e => setVals({ ...vals, [el]: e.target.value })} /></td>
            <td><input className="input !h-8 num" dir="ltr" inputMode="decimal" value={unc[el] ?? ''} onChange={e => setUnc({ ...unc, [el]: e.target.value })} /></td></tr>)}</tbody></table>
        <div className="flex gap-2 mt-2"><select className="input" value="" onChange={e => e.target.value && setExtra([...extra, e.target.value])}><option value="">{L('+ افزودن عنصر', '+ add element')}</option>{Object.keys(ELEMENTS).filter(e => !els.includes(e)).map(e => <option key={e}>{e}</option>)}</select>
          <button className="btn-ghost" onClick={() => { setVals({}); setUnc({}); }}>{L('پاک کردن', 'Clear')}</button></div>
        <p className="text-[11px] text-tx2 mt-2">{L('عنصر اندازه‌گیری‌نشده را خالی بگذارید (صفر وارد نکنید).', 'Leave unmeasured elements empty — not zero.')}</p>
      </Card>
      <div className="space-y-4">
        {!res.length ? <Card><p className="muted text-center py-8">{L('حداقل دو عنصر وارد کنید.', 'Enter at least two elements.')}</p></Card> : <>
          <Card pad={false} title={L('نزدیک‌ترین گریدها', 'Closest grades')}><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>{L('رتبه', 'Rank')}</th><th>{L('گرید', 'Grade')}</th><th>{L('استاندارد', 'Standard')}</th><th>{L('پوشش عناصر', 'Coverage')}</th><th>{L('خارج از محدوده', 'Out')}</th><th>{L('اندازه‌گیری‌نشده', 'Unmeasured')}</th><th>{L('سطح اطمینان', 'Confidence')}</th></tr></thead>
            <tbody>{res.map((r, i) => <tr key={r.material.id} onClick={() => setSel(i)} className={`cursor-pointer ${i === sel ? '!bg-acc/10' : ''}`}><td className="num">{i + 1}</td><td><Code>{r.material.name}</Code></td><td className="text-xs">{r.material.chem?.source}</td>
              <td className="num">{fmt(r.coverage * 100, 0)}%</td><td>{r.outCount ? <Chip tone="bad">{r.checks.filter(c => c.status === 'out' || c.status === 'unspecified').map(c => c.el).join(', ')}</Chip> : <Chip tone="ok">0</Chip>}</td>
              <td className="code text-xs">{r.checks.filter(c => c.status === 'unmeasured' || c.status === 'unreliable').map(c => c.el).join(', ') || '—'}</td>
              <td><Chip tone={r.confidence === 'high' ? 'ok' : r.confidence === 'medium' ? 'warn' : 'bad'}>{{ high: L('بالا', 'high'), medium: L('متوسط', 'medium'), low: L('پایین', 'low') }[r.confidence]}</Chip></td></tr>)}</tbody></table></div></Card>
          {cur && <div className="grid xl:grid-cols-2 gap-4">
            <Card title={<span>{L('مقایسه عنصر به عنصر با ', 'Element check vs ')}<Link to={`/m/${cur.material.id}`} className="text-acc"><Code>{cur.material.name}</Code></Link></span>}>
              <table className="tbl"><thead><tr><th>El</th><th>{L('اندازه‌گیری', 'Measured')}</th><th>{L('محدوده', 'Limit')}</th><th>{L('اختلاف', 'Δ')}</th><th>{L('وضعیت', 'Status')}</th></tr></thead>
                <tbody>{cur.checks.map(c => <tr key={c.el}><td className="code">{c.el}</td><td className="num">{c.measured ?? '—'}</td><td className="num ltr">{limitText(c.limit)}</td><td className="num">{c.delta ? fmt(c.delta, 3) : '—'}</td>
                  <td><Chip tone={{ in: 'ok', out: 'bad', unmeasured: 'steel', unspecified: 'warn', unreliable: 'warn' }[c.status] as any}>{{ in: L('منطبق', 'in range'), out: L('خارج', 'out'), unmeasured: L('اندازه‌گیری‌نشده', 'not measured'), unspecified: L('در گرید تعریف نشده', 'not in grade'), unreliable: L('نامعتبر با این روش', 'unreliable') }[c.status]}</Chip></td></tr>)}</tbody></table>
              {cur.tests.length > 0 && <div className="mt-3"><div className="label">{L('آزمایش تکمیلی پیشنهادی', 'Further tests')}</div><ul className="text-xs list-disc ps-5 space-y-1">{cur.tests.map(t => <li key={t}>{t}</li>)}<li>{L('برای تأیید نهایی: آزمون کشش/سختی طبق وضعیت تحویل', 'Final: tensile/hardness per delivery condition')}</li></ul></div>}
            </Card>
            <Card title={L('آنالیز روی محدوده‌های گرید', 'Analysis over grade limits')}><ChemBars m={cur.material} measured={Object.fromEntries(meas.map(x => [x.el, x.value]))} /><p className="text-[10px] text-tx2 mt-2">▮ {L('خط نارنجی = مقدار اندازه‌گیری‌شده', 'orange = measured')}</p></Card>
          </div>}
          <Note>{L('نتیجه شناسایی معکوس «پیشنهاد» است و جایگزین گواهی متریال یا آزمون کامل نیست. تطابق شیمیایی، خواص مکانیکی و عملیات حرارتی را تضمین نمی‌کند.', 'Reverse identification is a suggestion, not a certificate.')}</Note>
        </>}
      </div>
    </div>
  </>;
}
