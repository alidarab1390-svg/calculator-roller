import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import { MATERIALS } from '../data';
import { cevMax } from '../engine/chemistry';
import { useL } from '../store/settings';
import { Card, Chip, Code, Field, KV, Note, PageHead, StatusChip } from '../ui/kit';
import { useFmt } from '../ui/format';

const ELS = ['C', 'Si', 'Mn', 'Cr', 'Mo', 'V', 'Ni', 'Cu', 'B'] as const;
export const ceIIW = (c: Record<string, number>) => (c.C ?? 0) + (c.Mn ?? 0) / 6 + ((c.Cr ?? 0) + (c.Mo ?? 0) + (c.V ?? 0)) / 5 + ((c.Ni ?? 0) + (c.Cu ?? 0)) / 15;
export const pcm = (c: Record<string, number>) => (c.C ?? 0) + (c.Si ?? 0) / 30 + ((c.Mn ?? 0) + (c.Cu ?? 0) + (c.Cr ?? 0)) / 20 + (c.Ni ?? 0) / 60 + (c.Mo ?? 0) / 15 + (c.V ?? 0) / 10 + 5 * (c.B ?? 0);
export const cet = (c: Record<string, number>) => (c.C ?? 0) + ((c.Mn ?? 0) + (c.Mo ?? 0)) / 10 + ((c.Cr ?? 0) + (c.Cu ?? 0)) / 20 + (c.Ni ?? 0) / 40;

function band(v: number) { return v < 0.40 ? 'ok' : v <= 0.60 ? 'warn' : 'bad'; }

export default function Heat() {
  const L = useL(); const f = useFmt();
  const [c, setC] = useState<Record<string, string>>({ C: '0.20', Si: '0.25', Mn: '1.40', Cr: '', Mo: '', V: '', Ni: '', Cu: '', B: '' });
  const n = useMemo(() => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, +v || 0])), [c]);
  const bad = Object.values(c).some(v => v !== '' && !(+v >= 0 && +v < 100));
  const rows = useMemo(() => MATERIALS.filter(m => m.chem && m.chem.status !== 'missing' && m.chem.limits.C).map(m => ({ m, ce: cevMax(m)! })).filter(r => r.ce != null).sort((a, b) => a.ce - b.ce), []);
  const tone = (v: number) => band(v) as 'ok' | 'warn' | 'bad';
  return <>
    <PageHead icon={<Flame size={20} />} title={L('عملیات حرارتی و جوشکاری', 'Heat treatment & welding')} sub={L('کربن معادل و راهنمای کلی جوش‌پذیری — جایگزین دستورالعمل جوشکاری (WPS) نیست', 'Carbon equivalent & general weldability guidance — not a WPS')} />
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <Card title={L('محاسبه کربن معادل از آنالیز', 'Carbon equivalent from analysis')}>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">{ELS.map(e => <Field key={e} label={e} unit="%" value={c[e]} onChange={v => setC({ ...c, [e]: v })} />)}</div>
        {bad ? <Note tone="bad">{L('مقادیر باید عدد بین ۰ و ۱۰۰ باشند', 'Values must be 0–100')}</Note> : <div className="mt-3">
          <KV k={<span><Code>CE(IIW)</Code> = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15</span>} v={<Chip tone={tone(ceIIW(n))}>{f(ceIIW(n), 3)}</Chip>} />
          <KV k={<span><Code>Pcm</Code> (Ito–Bessyo)</span>} v={f(pcm(n), 3)} />
          <KV k={<span><Code>CET</Code> (EN 1011-2 روش B)</span>} v={f(cet(n), 3)} />
        </div>}
        <Note tone="warn"><b>{L('راهنمای کلی (نه حکم مهندسی):', 'General guidance only:')}</b> {L('CE(IIW) کمتر از حدود ۰٫۴۰ معمولاً جوش‌پذیری خوب؛ ۰٫۴۰ تا ۰٫۶۰ معمولاً نیاز به پیش‌گرم و کنترل هیدروژن؛ بیش از ۰٫۶۰ جوشکاری دشوار و نیازمند روش ویژه. دمای پیش‌گرم به ضخامت ترکیبی، حرارت ورودی، هیدروژن نفوذی و قید بستگی دارد و باید طبق EN 1011-2 / AWS D1.1 و WPS تأییدشده تعیین شود. این برنامه دمای پیش‌گرم پیشنهاد نمی‌کند.', 'CE<0.40 usually good; 0.40–0.60 preheat/low-H likely; >0.60 difficult. Preheat must follow EN 1011-2 / AWS D1.1 and a qualified WPS. No preheat temperature is suggested here.')}</Note>
      </Card>
      <Card title={L('CEV گریدهای ثبت‌شده (بر پایه حداکثر آنالیز)', 'CEV of recorded grades (at max analysis)')} pad={false}>
        <div className="max-h-[560px] overflow-y-auto scroll-thin"><table className="tbl"><thead><tr><th>{L('گرید', 'Grade')}</th><th>CEV max</th><th>{L('وضعیت داده', 'Data status')}</th></tr></thead>
          <tbody>{rows.map(({ m, ce }) => <tr key={m.id}><td><Link className="text-acc" to={`/m/${m.id}`}><Code>{m.name}</Code></Link></td><td><Chip tone={tone(ce)}>{f(ce, 2)}</Chip></td><td><StatusChip s={m.chem!.status} short /></td></tr>)}</tbody></table></div>
        <p className="text-[11px] text-tx2 p-3">{L('محاسبه با حداکثر مجاز هر عنصر — بدترین حالت؛ آنالیز واقعی ذوب معمولاً کمتر است. عناصر بدون حد، صفر فرض شده‌اند (ممکن است CEV واقعی بیشتر باشد).', 'Computed at maxima — worst case. Unspecified elements taken as 0.')}</p>
      </Card>
      <Card title={L('عملیات حرارتی', 'Heat treatment')} className="lg:col-span-2">
        <p className="text-sm leading-7">{L('دماهای آستنیته‌کردن، کوئنچ و تمپر برای گریدها در این نسخه ثبت نشده‌اند، چون منبع رسمی تأییدشده در دسترس نبود و درج مقادیر حدسی برای عملیات حرارتی می‌تواند به قطعه آسیب بزند. برای هر گرید، از برگه داده تولیدکننده فولاد یا ضمیمه استاندارد مربوط (مثلاً EN 10083-3 Annex) استفاده کنید و در «یادداشت» صفحه متریال ثبت کنید.', 'Austenitising/quench/temper temperatures are intentionally not provided (no verified source). Use mill datasheets or the standard annex.')}</p>
      </Card>
    </div>
  </>;
}
