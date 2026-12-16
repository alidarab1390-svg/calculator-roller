import { useMemo, useState } from 'react';
import { Coins, Save, Trash2 } from 'lucide-react';
import { priceBuild } from '../engine/pricing';
import { CalcError } from '../engine/validate';
import { useL } from '../store/settings';
import { logHistory } from '../store/db';
import { Card, Field, KV, Note, PageHead, Select } from '../ui/kit';
import { MaterialPicker, densityOf } from '../ui/MaterialPicker';
import { useFmt } from '../ui/format';

const PROC = [['cut', 'برش', 'Cutting'], ['turn', 'تراشکاری', 'Turning'], ['mill', 'فرزکاری', 'Milling'], ['drill', 'سوراخ‌کاری', 'Drilling'], ['grind', 'سنگ‌زنی', 'Grinding'], ['weld', 'جوشکاری', 'Welding'],
  ['heat', 'عملیات حرارتی', 'Heat treatment'], ['coat', 'پوشش سطحی', 'Coating'], ['paint', 'رنگ', 'Painting'], ['pack', 'بسته‌بندی', 'Packing'], ['qc', 'کنترل کیفیت', 'QC']];
const CUR = [['IRT', 'تومان', 'Toman'], ['IRR', 'ریال', 'Rial'], ['USD', 'دلار', 'USD'], ['EUR', 'یورو', 'EUR'], ['AED', 'درهم', 'AED']];
type S = Record<string, string>;
const DEF: S = { mode: 'bar', Df: '60', Lf: '400', dAllow: '5', lAllow: '5', kerf: '3', Dr: '', netKg: '', buyKg: '', qty: '10', unit: 'kg', ppu: '', branchLen: '6000', scrap: '0',
  overhead: '10', eng: '0', freight: '0', pmode: 'markup', profit: '20', disc: '0', tax: '10', cur: 'IRT', fx: '', fxDate: '' };

export default function Price() {
  const L = useL(); const f = useFmt();
  const [s, setS] = useState<S>(() => ({ ...DEF, ...JSON.parse(localStorage.getItem('mk-price-last') ?? '{}') }));
  const [proc, setProc] = useState<S>(() => JSON.parse(localStorage.getItem('mk-price-proc') ?? '{}'));
  const [mat, setMat] = useState('g-steel'); const [scen, setScen] = useState<{ name: string; s: S; proc: S; mat: string }[]>(() => JSON.parse(localStorage.getItem('mk-price-scen') ?? '[]'));
  const set = (k: string) => (v: string) => setS(p => ({ ...p, [k]: v }));
  const rho = densityOf(mat, 7850);
  const calc = useMemo(() => {
    try {
      let net: number, buy: number, buyLen = 0, Draw = 0;
      if (s.mode === 'bar') {
        const Df = +s.Df, Lf = +s.Lf; Draw = +s.Dr > 0 ? +s.Dr : Df + 2 * +s.dAllow; buyLen = Lf + 2 * +s.lAllow + +s.kerf;
        if (!(Df > 0 && Lf > 0) || Draw < Df) throw new CalcError('g', 'ابعاد خام باید از ابعاد نهایی بزرگ‌تر باشد', 'Raw size must exceed finished size');
        net = Math.PI * Df * Df / 4 * Lf * rho * 1e-9; buy = Math.PI * Draw * Draw / 4 * buyLen * rho * 1e-9;
      } else { net = +s.netKg; buy = +s.buyKg; }
      let ppk = +s.ppu;
      if (s.unit === 'ton') ppk = ppk / 1000;
      if (s.unit === 'm') { if (s.mode !== 'bar') throw new CalcError('u', 'قیمت متری فقط در حالت میلگرد/شفت', 'Per-metre price only in bar mode'); const kgm = Math.PI * Draw * Draw / 4 * rho * 1e-6; ppk = ppk / kgm; }
      if (s.unit === 'branch') { if (s.mode !== 'bar') throw new CalcError('u', 'قیمت شاخه‌ای فقط در حالت میلگرد/شفت', 'Per-branch price only in bar mode'); const kgB = Math.PI * Draw * Draw / 4 * +s.branchLen * rho * 1e-9; ppk = ppk / kgB; }
      const r = priceBuild({ netMassKg: net, buyMassKg: buy, qty: +s.qty, pricePerKg: ppk || 0, scrapPricePerKg: +s.scrap, processCosts: Object.fromEntries(Object.entries(proc).map(([k, v]) => [k, +v || 0])),
        overheadPct: +s.overhead, engineering: +s.eng, freight: +s.freight, mode: s.pmode as any, profitPct: +s.profit, discountPct: +s.disc, taxPct: +s.tax });
      return { r, net, buy, Draw, buyLen, ppk };
    } catch (e) { return { e: e as Error }; }
  }, [s, proc, rho]);
  const save = () => { const name = prompt(L('نام سناریو', 'Scenario name')); if (!name) return; const n = [...scen, { name, s, proc, mat }]; setScen(n); localStorage.setItem('mk-price-scen', JSON.stringify(n)); logHistory({ kind: 'calc', label: L('قیمت‌گذاری: ', 'Pricing: ') + name, route: '/price' }); };
  localStorage.setItem('mk-price-last', JSON.stringify(s)); localStorage.setItem('mk-price-proc', JSON.stringify(proc));
  const cur = CUR.find(c => c[0] === s.cur)!; const cu = L(cur[1], cur[2]);
  const r = 'r' in calc ? calc.r : undefined;
  return <>
    <PageHead icon={<Coins size={20} />} title={L('ماشین‌حساب صنعتی قیمت‌گذاری', 'Industrial pricing calculator')} sub={L('هیچ قیمت روزی در برنامه وجود ندارد — همه قیمت‌ها ورودی شما هستند', 'No market prices are built in — all prices are your input')}
      actions={<button className="btn-primary" onClick={save}><Save size={15} />{L('ذخیره سناریو', 'Save scenario')}</button>} />
    <div className="grid xl:grid-cols-[1fr_1fr_380px] gap-4 items-start">
      <div className="space-y-4">
        <Card title={L('۱. متریال و ابعاد', '1. Material & size')}>
          <label className="block mb-3"><span className="label">{L('جنس (چگالی)', 'Material (density)')}</span><MaterialPicker value={mat} onChange={setMat} /></label>
          <Select label={L('روش محاسبه وزن', 'Mass input')} value={s.mode} onChange={set('mode')} options={[{ v: 'bar', l: L('شفت/میلگرد: ابعاد نهایی + اضافه ماشین‌کاری', 'Shaft/bar: finished size + allowances') }, { v: 'mass', l: L('ورود مستقیم وزن خالص و خرید', 'Enter net & purchased mass') }]} />
          {s.mode === 'bar' ? <div className="grid grid-cols-2 gap-2 mt-3">
            <Field label={L('قطر نهایی', 'Finished Ø')} unit="mm" value={s.Df} onChange={set('Df')} /><Field label={L('طول نهایی', 'Finished L')} unit="mm" value={s.Lf} onChange={set('Lf')} />
            <Field label={L('اضافه شعاعی', 'Radial allowance')} unit="mm" value={s.dAllow} onChange={set('dAllow')} /><Field label={L('اضافه طول هر طرف', 'Length allowance/side')} unit="mm" value={s.lAllow} onChange={set('lAllow')} />
            <Field label={L('عرض تیغه برش', 'Saw kerf')} unit="mm" value={s.kerf} onChange={set('kerf')} /><Field label={L('قطر خام (اختیاری)', 'Raw Ø (optional)')} unit="mm" value={s.Dr} onChange={set('Dr')} hint={L('در صورت خالی بودن: قطر نهایی + ۲× اضافه شعاعی؛ سایز استاندارد بازار را دستی وارد کنید', 'Default Df + 2·allowance; enter the stock size available')} />
          </div> : <div className="grid grid-cols-2 gap-2 mt-3"><Field label={L('وزن خالص هر قطعه', 'Net mass/pc')} unit="kg" value={s.netKg} onChange={set('netKg')} /><Field label={L('وزن خرید هر قطعه', 'Purchased mass/pc')} unit="kg" value={s.buyKg} onChange={set('buyKg')} /></div>}
          <Field className="mt-2" label={L('تعداد', 'Quantity')} value={s.qty} onChange={set('qty')} step="1" />
        </Card>
        <Card title={L('۲. قیمت مواد اولیه', '2. Raw material price')}>
          <div className="grid grid-cols-2 gap-2">
            <Select label={L('ارز', 'Currency')} value={s.cur} onChange={set('cur')} options={CUR.map(c => ({ v: c[0], l: L(c[1], c[2]) }))} />
            <Select label={L('واحد فروش', 'Unit')} value={s.unit} onChange={set('unit')} options={[{ v: 'kg', l: L('هر کیلوگرم', 'per kg') }, { v: 'ton', l: L('هر تن', 'per ton') }, { v: 'm', l: L('هر متر', 'per metre') }, { v: 'branch', l: L('هر شاخه', 'per bar') }]} />
            <Field label={L('قیمت واحد', 'Unit price')} unit={cu} value={s.ppu} onChange={set('ppu')} />
            {s.unit === 'branch' && <Field label={L('طول شاخه', 'Bar length')} unit="mm" value={s.branchLen} onChange={set('branchLen')} />}
            <Field label={L('ارزش براده/ضایعات هر kg', 'Scrap value/kg')} unit={cu} value={s.scrap} onChange={set('scrap')} />
          </div>
          {!['IRT', 'IRR'].includes(s.cur) && <div className="grid grid-cols-2 gap-2 mt-2"><Field label={L('نرخ تبدیل به تومان', 'FX rate → Toman')} value={s.fx} onChange={set('fx')} /><Field type="date" label={L('تاریخ نرخ ارز', 'FX date')} value={s.fxDate} onChange={set('fxDate')} /></div>}
          {s.cur === 'IRR' && <p className="text-[11px] text-tx2 mt-2">{L('۱ تومان = ۱۰ ریال. همه مبالغ در همین ارز انتخابی محاسبه می‌شوند.', '1 Toman = 10 Rial.')}</p>}
        </Card>
      </div>
      <div className="space-y-4">
        <Card title={L('۳. هزینه‌های ساخت (هر قطعه)', '3. Process costs (per piece)')}>
          <div className="grid grid-cols-2 gap-2">{PROC.map(([k, fa, en]) => <Field key={k} label={L(fa, en)} unit={cu} value={proc[k] ?? ''} onChange={v => setProc({ ...proc, [k]: v })} />)}</div>
        </Card>
        <Card title={L('۴. سربار، سود و مالیات', '4. Overhead, profit, tax')}>
          <div className="grid grid-cols-2 gap-2">
            <Field label={L('سربار', 'Overhead')} unit="%" value={s.overhead} onChange={set('overhead')} /><Field label={L('هزینه مهندسی (کل)', 'Engineering (lot)')} unit={cu} value={s.eng} onChange={set('eng')} />
            <Field label={L('حمل (کل)', 'Freight (lot)')} unit={cu} value={s.freight} onChange={set('freight')} />
            <Select label={L('روش سود', 'Profit method')} value={s.pmode} onChange={set('pmode')} options={[{ v: 'markup', l: 'Markup' }, { v: 'margin', l: 'Margin' }]} />
            <Field label={s.pmode === 'markup' ? 'Markup' : 'Margin'} unit="%" value={s.profit} onChange={set('profit')} error={s.pmode === 'margin' && +s.profit >= 100 ? L('باید کمتر از ۱۰۰٪ باشد', '< 100%') : undefined} />
            <Field label={L('تخفیف', 'Discount')} unit="%" value={s.disc} onChange={set('disc')} /><Field label={L('مالیات و عوارض', 'Tax/VAT')} unit="%" value={s.tax} onChange={set('tax')} />
          </div>
          <p className="text-[11px] text-tx2 mt-2 code">Markup: P = C·(1+m) · Margin: P = C/(1−m)</p>
        </Card>
      </div>
      <div className="space-y-4 xl:sticky xl:top-2">
        <Card title={L('نتیجه (هر قطعه)', 'Result (per piece)')}>
          {'e' in calc ? <Note tone="bad">{calc.e instanceof CalcError ? L(calc.e.fa, calc.e.en) : calc.e!.message}</Note> : r && <>
            {s.mode === 'bar' && <KV k={L('ابعاد خام', 'Raw size')} v={`Ø${f(calc.Draw, 1)} × ${f(calc.buyLen, 0)}`} unit="mm" />}
            <KV k={L('وزن خالص', 'Net mass')} v={f(calc.net, 3)} unit="kg" /><KV k={L('وزن خرید', 'Purchased mass')} v={f(calc.buy, 3)} unit="kg" />
            <KV k={L('پرت (براده)', 'Scrap')} v={`${f(r.scrapKg, 3)} kg · ${f(r.scrapPct, 1)}%`} />
            <KV k={L('هزینه مواد', 'Material')} v={f(r.material, 0)} unit={cu} /><KV k={L('ارزش براده', 'Scrap credit')} v={'−' + f(r.scrapCredit, 0)} unit={cu} />
            <KV k={L('هزینه ساخت', 'Processing')} v={f(r.process, 0)} unit={cu} /><KV k={L('سربار', 'Overhead')} v={f(r.overhead, 0)} unit={cu} />
            <KV k={<b>{L('بهای تمام‌شده', 'Unit cost')}</b>} v={<b>{f(r.unitCost, 0)}</b>} unit={cu} />
            <KV k={L('مبلغ سود', 'Profit')} v={f(r.profit, 0)} unit={cu} /><KV k={L('قیمت فروش واحد', 'Unit price')} v={f(r.unitPrice, 0)} unit={cu} />
            {r.discount > 0 && <KV k={L('تخفیف', 'Discount')} v={'−' + f(r.discount, 0)} unit={cu} />}
            <KV k={L('مالیات', 'Tax')} v={f(r.tax, 0)} unit={cu} />
            <div className="mt-3 rounded-lg bg-acc/10 border border-acc/30 p-3"><KV k={<b>{L('قیمت کل (بدون مالیات)', 'Total (excl. tax)')}</b>} v={<b>{f(r.total, 0)}</b>} unit={cu} />
              <KV k={<b className="text-acc">{L('قیمت نهایی با مالیات', 'Total incl. tax')}</b>} v={<b className="text-acc text-lg">{f(r.totalWithTax, 0)}</b>} unit={cu} />
              {+s.fx > 0 && <KV k={L('معادل تومانی', 'In Toman')} v={f(r.totalWithTax * +s.fx, 0)} unit={L('تومان', 'IRT')} />}</div>
            {!(+s.ppu > 0) && <p className="text-[11px] text-warn mt-2">{L('قیمت مواد اولیه وارد نشده است.', 'Raw material price not entered.')}</p>}
          </>}
        </Card>
        {scen.length > 0 && <Card title={L('سناریوهای ذخیره‌شده', 'Saved scenarios')}>{scen.map((x, i) => <div key={i} className="flex items-center justify-between py-1"><button className="text-sm hover:text-acc" onClick={() => { setS(x.s); setProc(x.proc); setMat(x.mat); }}>{x.name}</button>
          <button className="btn-ghost !h-7 !px-1.5" onClick={() => { const n = scen.filter((_, j) => j !== i); setScen(n); localStorage.setItem('mk-price-scen', JSON.stringify(n)); }}><Trash2 size={14} /></button></div>)}</Card>}
      </div>
    </div>
  </>;
}
