import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { buildSection, FAMILIES } from '../engine/shapes';
import { CalcError } from '../engine/validate';
import { PIPE_TABLE } from '../data/profiles';
import { useL } from '../store/settings';
import { logHistory } from '../store/db';
import { Card, Field, Note, PageHead, Select } from '../ui/kit';
import { SectionDrawing } from '../ui/Drawing';
import { PropsTable, QuickCalc } from '../ui/SectionPanel';
import { Lazy3D } from '../three/Lazy3D';
import { Thumb } from '../ui/Thumb';

type Shape = keyof typeof FAMILIES | 'PLATE' | 'DISC' | 'RING' | 'SCHED';
const EXTRA: Record<string, { fa: string; en: string }> = { PLATE: { fa: 'ورق', en: 'Plate' }, DISC: { fa: 'دیسک', en: 'Disc' }, RING: { fa: 'رینگ', en: 'Ring' }, SCHED: { fa: 'لوله با NPS/Schedule', en: 'Pipe by NPS/Schedule' } };
const ORDER: Shape[] = ['ROUND', 'CHS', 'SCHED', 'RHS', 'SQ', 'PLATE', 'HEX', 'DISC', 'RING', 'L', 'I', 'WI', 'C', 'UPN'];

export default function Weight() {
  const L = useL(); const [sp] = useSearchParams();
  const [shape, setShape] = useState<Shape>((sp.get('f') as Shape) || 'ROUND');
  const init = (s: Shape): Record<string, string> => {
    if (s === 'PLATE') return { L: '1000', B: '1000', t: '10' }; if (s === 'DISC') return { D: '300', t: '20' }; if (s === 'RING') return { D: '300', d: '200', t: '20' };
    if (s === 'SCHED') return { nps: '4', sch: '40' };
    return Object.fromEntries(FAMILIES[s].params.map(p => [p.key, sp.get(p.key) ?? String(p.def)]));
  };
  const [v, setV] = useState<Record<string, string>>(() => init(shape));
  const [tubeMode, setTubeMode] = useState<'odt' | 'odid' | 'idt'>('odt'); const [idIn, setIdIn] = useState('');
  useEffect(() => { if (sp.get('f')) { setShape(sp.get('f') as Shape); setV(init(sp.get('f') as Shape)); } }, [sp]); // eslint-disable-line
  const choose = (s: Shape) => { setShape(s); setV(init(s)); };
  const n = (k: string) => Number(v[k]);
  const { fam, params, length, err } = useMemo(() => {
    try {
      if (shape === 'PLATE') return { fam: 'SQ', params: { b: n('B'), t: n('t') }, length: n('L') };
      if (shape === 'DISC') return { fam: 'ROUND', params: { D: n('D') }, length: n('t') };
      if (shape === 'RING') { if (n('d') >= n('D')) throw new CalcError('g', 'قطر داخلی باید کمتر از قطر خارجی باشد', 'd must be < D'); return { fam: 'CHS', params: { D: n('D'), t: (n('D') - n('d')) / 2 }, length: n('t') }; }
      if (shape === 'SCHED') { const row = PIPE_TABLE.find(r => r.nps === v.nps)!; const t = row.walls[v.sch]; return { fam: 'CHS', params: { D: row.od, t }, length: 6000 }; }
      if (shape === 'CHS' && tubeMode !== 'odt') {
        const D = tubeMode === 'odid' ? n('D') : Number(idIn) + 2 * n('t'); const t = tubeMode === 'odid' ? (n('D') - Number(idIn)) / 2 : n('t');
        if (!(t > 0)) throw new CalcError('g', 'قطر داخلی باید کمتر از قطر خارجی باشد', 'ID must be < OD'); return { fam: 'CHS', params: { D, t }, length: 6000 };
      }
      return { fam: shape as string, params: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x)])), length: 6000 };
    } catch (e) { return { fam: '', params: {}, length: 0, err: e as Error }; }
  }, [shape, v, tubeMode, idIn]); // eslint-disable-line
  const res = useMemo(() => { if (err) return { e: err }; try { return { r: buildSection(fam, params) }; } catch (e) { return { e: e as Error }; } }, [fam, params, err]);
  const [len3d, setLen3d] = useState(1500);
  useEffect(() => { const t = setTimeout(() => res.r && logHistory({ kind: 'calc', label: `${L((EXTRA[shape] ?? FAMILIES[shape as string]).fa, (EXTRA[shape] ?? FAMILIES[shape as string]).en)} ${Object.values(v).join('×')}`, route: `/weight?f=${shape}` }), 2500); return () => clearTimeout(t); }, [v, shape]); // eslint-disable-line
  const fields = shape === 'PLATE' ? [['L', 'طول', 'Length'], ['B', 'عرض', 'Width'], ['t', 'ضخامت', 'Thickness']] : shape === 'DISC' ? [['D', 'قطر', 'Diameter'], ['t', 'ضخامت', 'Thickness']]
    : shape === 'RING' ? [['D', 'قطر خارجی', 'OD'], ['d', 'قطر داخلی', 'ID'], ['t', 'ضخامت', 'Thickness']] : shape === 'SCHED' ? [] : FAMILIES[shape].params.map(p => [p.key, p.fa, p.en]);
  const sched = PIPE_TABLE.find(r => r.nps === v.nps);
  const errMsg = res.e ? (res.e instanceof CalcError ? L(res.e.fa, res.e.en) : res.e.message) : null;
  return <>
    <PageHead icon={<Scale size={20} />} title={L('محاسبه وزن و حجم', 'Weight & volume')} sub={L('M = A × L × ρ × 10⁻⁹ — همه محاسبات با واحد داخلی mm و kg/m³؛ گردکردن فقط در نمایش', 'M = A·L·ρ·10⁻⁹ (mm, kg/m³); rounding only on display')} />
    <div className="flex gap-2 overflow-x-auto scroll-thin pb-2 mb-4">{ORDER.map(s => { const meta = EXTRA[s] ?? FAMILIES[s];
      let loops; try { const f = s === 'PLATE' ? 'SQ' : s === 'DISC' ? 'ROUND' : s === 'RING' || s === 'SCHED' ? 'CHS' : s; loops = buildSection(f, Object.fromEntries(FAMILIES[f].params.map(p => [p.key, p.def]))).built.loops; } catch { loops = null; }
      return <button key={s} onClick={() => choose(s)} className={`shrink-0 card px-3 py-2 flex flex-col items-center gap-1 min-w-[92px] ${shape === s ? '!border-acc bg-acc/5' : ''}`}>{loops && <Thumb loops={loops} size={36} />}<span className="text-[11px] whitespace-nowrap">{L(meta.fa, meta.en)}</span></button>; })}</div>
    <div className="grid lg:grid-cols-[340px_1fr_360px] gap-4 items-start">
      <Card title={L('ابعاد', 'Dimensions')}>
        {shape === 'CHS' && <Select className="mb-3" label={L('روش ورود', 'Input method')} value={tubeMode} onChange={setTubeMode} options={[{ v: 'odt', l: L('قطر خارجی + ضخامت', 'OD + wall') }, { v: 'odid', l: L('قطر خارجی + قطر داخلی', 'OD + ID') }, { v: 'idt', l: L('قطر داخلی + ضخامت', 'ID + wall') }]} />}
        {shape === 'SCHED' && <div className="space-y-3">
          <Select label="NPS" value={v.nps} onChange={x => setV({ nps: x, sch: PIPE_TABLE.find(r => r.nps === x)!.walls[v.sch] ? v.sch : '40' })} options={PIPE_TABLE.map(r => ({ v: r.nps, l: `NPS ${r.nps}  (DN ${r.dn}, OD ${r.od} mm)` }))} />
          <Select label="Schedule" value={v.sch} onChange={x => setV({ ...v, sch: x })} options={Object.keys(sched!.walls).map(s => ({ v: s, l: `${/^\d/.test(s) ? 'SCH ' : ''}${s} — ${sched!.walls[s]} mm` }))} />
          <Note tone="acc">{L('DN و NPS اندازه اسمی‌اند و با قطر خارجی واقعی برابر نیستند. فقط ترکیب‌های معتبر ASME B36.10M قابل انتخاب‌اند (داده تأییدنشده).', 'DN/NPS are nominal sizes, not the OD. Only valid ASME B36.10M combinations are selectable (unverified data).')}</Note>
        </div>}
        <div className="grid grid-cols-2 gap-2">
          {fields.filter(([k]) => !(shape === 'CHS' && ((tubeMode === 'odid' && k === 't') || (tubeMode === 'idt' && k === 'D')))).map(([k, fa, en]) => <Field key={k} label={<>{L(fa, en)} <bdi className="code text-tx2">{k}</bdi></>} unit="mm" value={v[k]} onChange={x => setV({ ...v, [k]: x })} />)}
          {shape === 'CHS' && tubeMode !== 'odt' && <Field label={L('قطر داخلی', 'ID')} unit="mm" value={idIn} onChange={setIdIn} />}
        </div>
        {shape === 'CHS' && res.r && <p className="text-xs text-tx2 mt-2">OD = {fam && (params as any).D} · t = {(params as any).t} · ID = {((params as any).D - 2 * (params as any).t).toFixed(2)} mm</p>}
        {errMsg && <Note tone="bad">{errMsg}</Note>}
      </Card>
      <div className="space-y-3">{res.r ? <><SectionDrawing built={res.r.built} props={res.r.props} values={{ ...params, ...(shape === 'RING' ? { d: n('d') } : {}) }} showPrincipal={fam === 'L'} height={340} id="w-sec" />
        <Lazy3D parts={[{ loops: res.r.built.loops, length: shape === 'PLATE' || shape === 'DISC' || shape === 'RING' ? length : len3d }]} height={260} /></> : <div className="card p-10 text-center muted">{L('ابعاد معتبر وارد کنید', 'Enter valid dimensions')}</div>}</div>
      <div className="space-y-4">{res.r && <>
        <Card title={L('وزن و قیمت مواد', 'Mass & material cost')}><QuickCalc key={shape + length} r={res.r} defaultLength={length} onLength={x => x > 0 && setLen3d(Math.min(x, 12000))} /></Card>
        <Card title={L('مشخصات هندسی مقطع', 'Section properties')}><PropsTable r={res.r} family={fam} /></Card></>}</div>
    </div>
  </>;
}
