import { useMemo, useState } from 'react';
import { Factory, Download } from 'lucide-react';
import { useL } from '../store/settings';
import { Card, Field, KV, Note, PageHead } from '../ui/kit';
import { MaterialPicker, densityOf } from '../ui/MaterialPicker';
import { downloadText, toCSV, useFmt } from '../ui/format';
import { Lazy3D } from '../three/Lazy3D';
import { circleLoop } from '../engine/geometry';

// Roller / drum bill-of-materials estimator. Geometry → masses only; no strength or deflection check is made.
export default function Asaroll() {
  const L = useL(); const f = useFmt();
  const [v, setV] = useState({ OD: '219.1', t: '6.3', Ls: '1000', te: '15', disc: 'in', bore: '50', D: '50', Lsh: '1200', qty: '1', ppk: '', ppkSh: '', cutAllow: '5' });
  const [mShell, setMShell] = useState('g-steel'), [mShaft, setMShaft] = useState('g-steel');
  const s = (k: keyof typeof v) => (x: string) => setV({ ...v, [k]: x });
  const r = useMemo(() => {
    const OD = +v.OD, t = +v.t, Ls = +v.Ls, te = +v.te, bore = +v.bore, D = +v.D, Lsh = +v.Lsh, q = Math.max(1, Math.floor(+v.qty || 1));
    const errs: string[] = [];
    if (!(OD > 0 && t > 0 && Ls > 0 && te > 0 && D > 0 && Lsh > 0)) errs.push(L('همه ابعاد باید مثبت باشند', 'All dimensions must be > 0'));
    if (2 * t >= OD) errs.push(L('ضخامت لوله باید کمتر از نصف قطر باشد', 'Wall must be < OD/2'));
    const ID = OD - 2 * t, dOD = v.disc === 'in' ? ID : OD;
    if (bore >= dOD) errs.push(L('سوراخ دیسک باید کوچک‌تر از قطر دیسک باشد', 'Bore must be < disc Ø'));
    if (D > bore + 1e-9) errs.push(L('قطر شفت از سوراخ دیسک بزرگ‌تر است', 'Shaft Ø exceeds disc bore'));
    if (Lsh < Ls) errs.push(L('طول شفت کمتر از طول پوسته است', 'Shaft shorter than shell'));
    if (errs.length) return { errs };
    const rs = densityOf(mShell, 7850), rh = densityOf(mShaft, 7850);
    const shellLen = v.disc === 'in' ? Ls : Ls - 2 * te;
    const shell = Math.PI / 4 * (OD ** 2 - ID ** 2) * shellLen * rs * 1e-9;
    const disc = Math.PI / 4 * (dOD ** 2 - bore ** 2) * te * rs * 1e-9;
    const shaft = Math.PI / 4 * D ** 2 * Lsh * rh * 1e-9;
    const discBlank = dOD ** 2 * te * rs * 1e-9; // square blank before cutting
    const weld = 2 * Math.PI * dOD * 2 / 1000; // 2 discs × (outer + inner) approx
    const items = [
      { n: L('پوسته (لوله)', 'Shell tube'), spec: `Ø${OD}×${t} L=${f(shellLen, 1)}`, q: 1, m: shell, kg: +v.ppk || 0 },
      { n: L('دیسک انتهایی', 'End disc'), spec: `Ø${f(dOD, 1)}/Ø${bore} t=${te}`, q: 2, m: disc, kg: +v.ppk || 0 },
      { n: L('شفت', 'Shaft'), spec: `Ø${D} L=${Lsh}`, q: 1, m: shaft, kg: +v.ppkSh || 0 },
    ];
    const net = items.reduce((a, i) => a + i.q * i.m, 0);
    return { items, net, q, discBlank, weld, shellLen, dOD };
  }, [v, mShell, mShaft, L, f]);
  const parts = 'items' in r ? [{ loops: [circleLoop(0, 0, +v.OD / 2, 96), circleLoop(0, 0, (+v.OD - 2 * +v.t) / 2, 96).reverse()], length: +v.Ls, finish: 'carbon' }, { loops: [circleLoop(0, 0, +v.D / 2, 48)], length: +v.Lsh, finish: 'polished' }] : [];
  const rows = 'items' in r && r.items ? r.items.map(i => [i.n, i.spec, i.q * r.q!, f(i.m, 3), f(i.m * i.q * r.q!, 2), i.kg ? f(i.m * i.q * r.q! * i.kg, 0) : '']) : [];
  return <>
    <PageHead icon={<Factory size={20} />} title={L('مهندسی آسارول — BOM غلتک', 'ASAROLL engineering — roller BOM')} sub={L('برآورد وزن و مواد اولیه غلتک/درام. فقط برآورد؛ هیچ کنترل استحکام، خیز یا عمر یاتاقان انجام نمی‌شود.', 'Mass & material estimate only. No strength, deflection or bearing-life check.')}
      actions={rows.length ? <button className="btn-outline" onClick={() => downloadText('roller-bom.csv', toCSV([['item', 'spec', 'qty', 'kg/each', 'kg total', 'cost'], ...rows]), 'text/csv')}><Download size={15} />CSV</button> : undefined} />
    <div className="grid xl:grid-cols-[380px_1fr] gap-4 items-start">
      <div className="space-y-4">
        <Card title={L('پوسته و دیسک', 'Shell & discs')}>
          <div className="grid grid-cols-2 gap-2"><Field label="OD" unit="mm" value={v.OD} onChange={s('OD')} /><Field label={L('ضخامت', 'Wall')} unit="mm" value={v.t} onChange={s('t')} />
            <Field label={L('طول پوسته', 'Shell length')} unit="mm" value={v.Ls} onChange={s('Ls')} /><Field label={L('ضخامت دیسک', 'Disc t')} unit="mm" value={v.te} onChange={s('te')} />
            <Field label={L('سوراخ دیسک', 'Disc bore')} unit="mm" value={v.bore} onChange={s('bore')} />
            <label><span className="label">{L('نوع نصب دیسک', 'Disc fit')}</span><select className="input" value={v.disc} onChange={e => s('disc')(e.target.value)}><option value="in">{L('داخل لوله', 'Inside tube')}</option><option value="cap">{L('روی سر لوله', 'End cap')}</option></select></label></div>
          <MaterialPicker value={mShell} onChange={setMShell} />
        </Card>
        <Card title={L('شفت', 'Shaft')}><div className="grid grid-cols-2 gap-2"><Field label="Ø" unit="mm" value={v.D} onChange={s('D')} /><Field label={L('طول', 'Length')} unit="mm" value={v.Lsh} onChange={s('Lsh')} /></div><MaterialPicker value={mShaft} onChange={setMShaft} /></Card>
        <Card title={L('تعداد و قیمت', 'Qty & price')}><div className="grid grid-cols-2 gap-2"><Field label={L('تعداد غلتک', 'Rollers')} value={v.qty} onChange={s('qty')} /><Field label={L('قیمت/kg پوسته و دیسک', 'Price/kg shell')} value={v.ppk} onChange={s('ppk')} /><Field label={L('قیمت/kg شفت', 'Price/kg shaft')} value={v.ppkSh} onChange={s('ppkSh')} /></div>
          <p className="text-[10px] text-tx2 mt-2">{L('قیمتی از پیش وارد نشده است؛ قیمت روز را خودتان وارد کنید.', 'No prices are preloaded.')}</p></Card>
      </div>
      <div className="space-y-4">
        {'errs' in r && r.errs ? <Note tone="bad">{r.errs.join(' — ')}</Note> : <>
          <Card title={L('فهرست مواد (BOM)', 'Bill of materials')} pad={false}>
            <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>{L('قطعه', 'Item')}</th><th>{L('مشخصه', 'Spec')}</th><th>{L('تعداد', 'Qty')}</th><th>kg/{L('عدد', 'pc')}</th><th>kg {L('کل', 'total')}</th><th>{L('هزینه', 'Cost')}</th></tr></thead>
              <tbody>{rows.map((x, i) => <tr key={i}>{x.map((c, j) => <td key={j} className={j > 1 ? 'num' : j === 1 ? 'code text-xs' : ''}>{c}</td>)}</tr>)}</tbody></table></div>
          </Card>
          <div className="grid md:grid-cols-2 gap-4">
            <Card title={L('جمع', 'Totals')}>
              <KV k={L('وزن خالص هر غلتک', 'Net mass / roller')} v={f(r.net!, 2)} unit="kg" /><KV k={<b>{L('وزن خالص کل', 'Net mass total')}</b>} v={<b>{f(r.net! * r.q!, 2)}</b>} unit="kg" />
              <KV k={L('ورق خام هر دیسک (مربع)', 'Square blank / disc')} v={f(r.discBlank!, 2)} unit="kg" />
              <KV k={L('طول تقریبی جوش هر غلتک', 'Approx. weld length / roller')} v={f(r.weld!, 2)} unit="m" />
              {'items' in r && r.items!.some(i => i.kg) && <KV k={<b>{L('هزینه مواد', 'Material cost')}</b>} v={<b className="text-acc">{f(r.items!.reduce((a, i) => a + i.m * i.q * r.q! * i.kg, 0), 0)}</b>} />}
              <p className="text-[10px] text-tx2 mt-2">{L('یاتاقان، کاسه یاتاقان، لاستیک/پوشش، پیچ و مهره و رنگ در این برآورد نیستند. طول جوش = ۲ دیسک × (محیط بیرونی + محیط شفت) تقریب زده شده است.', 'Bearings, housings, lagging, fasteners and paint excluded.')}</p>
            </Card>
            <Card title={L('مدل سه‌بعدی ساده', 'Simple 3D')} pad={false}><Lazy3D parts={parts} height={260} /></Card>
          </div>
          <Note tone="warn">{L('این ماژول فقط برآورد وزن و مواد است. انتخاب قطر شفت، ضخامت پوسته و دیسک باید با محاسبه تنش، خیز، خستگی و عمر یاتاقان (مثلاً طبق CEMA یا DIN 22101/15207 برای نوار نقاله) توسط مهندس تأیید شود.', 'Estimate only; sizing must be verified by an engineer (stress, deflection, fatigue, bearing life).')}</Note>
        </>}
      </div>
    </div>
  </>;
}
