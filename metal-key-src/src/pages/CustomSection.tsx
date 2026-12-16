import { useMemo, useState } from 'react';
import { PenTool, Plus, Trash2, Copy, Download } from 'lucide-react';
import { compositeProps } from '../engine/composite';
import { circleLoop, type Loop } from '../engine/geometry';
import { CalcError } from '../engine/validate';
import { useL } from '../store/settings';
import { Card, Chip, Field, KV, Note, PageHead, Select } from '../ui/kit';
import { MaterialPicker, densityOf } from '../ui/MaterialPicker';
import { downloadText, toCSV, useFmt } from '../ui/format';

type Kind = 'rect' | 'circle' | 'tri' | 'poly';
interface Shape { id: number; kind: Kind; hole: boolean; x: string; y: string; w: string; h: string; d: string; rot: string; pts: string }
let nid = 1;
const mk = (p: Partial<Shape>): Shape => ({ id: nid++, kind: 'rect', hole: false, x: '0', y: '0', w: '100', h: '10', d: '20', rot: '0', pts: '0,0 40,0 20,30', ...p });

function toLoop(s: Shape): Loop {
  const x = +s.x, y = +s.y, w = +s.w, h = +s.h, d = +s.d, r = (+s.rot || 0) * Math.PI / 180;
  let l: Loop;
  if (s.kind === 'rect') { if (!(w > 0 && h > 0)) throw new CalcError('dim', 'عرض و ارتفاع باید مثبت باشند', 'w, h must be > 0'); l = [[0, 0], [w, 0], [w, h], [0, h]]; }
  else if (s.kind === 'circle') { if (!(d > 0)) throw new CalcError('dim', 'قطر باید مثبت باشد', 'Ø must be > 0'); return circleLoop(x, y, d / 2, 180); }
  else if (s.kind === 'tri') { if (!(w > 0 && h > 0)) throw new CalcError('dim', 'قاعده و ارتفاع باید مثبت باشند', 'b, h > 0'); l = [[0, 0], [w, 0], [0, h]]; }
  else {
    l = s.pts.trim().split(/\s+/).map(p => p.split(',').map(Number) as [number, number]);
    if (l.length < 3 || l.some(p => p.length !== 2 || p.some(v => !isFinite(v)))) throw new CalcError('pts', 'نقاط چندضلعی نامعتبر است (فرمت: x,y x,y …)', 'Invalid polygon points');
    // convexity check
    let sgn = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], c = l[(i + 2) % l.length]; const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(cr) < 1e-12) continue; if (sgn && Math.sign(cr) !== sgn) throw new CalcError('conv', 'چندضلعی باید محدب باشد؛ شکل مقعر را به چند شکل محدب تقسیم کنید', 'Polygon must be convex; split concave shapes'); sgn = Math.sign(cr); }
  }
  const c = Math.cos(r), sn = Math.sin(r);
  return l.map(([px, py]) => [x + px * c - py * sn, y + px * sn + py * c]);
}

const PRESETS: Record<string, () => Shape[]> = {
  builtI: () => [mk({ x: '-100', y: '190', w: '200', h: '10' }), mk({ x: '-100', y: '-200', w: '200', h: '10' }), mk({ x: '-4', y: '-190', w: '8', h: '380' })],
  box: () => [mk({ x: '0', y: '0', w: '200', h: '300' }), mk({ x: '10', y: '10', w: '180', h: '280', hole: true })],
  tee: () => [mk({ x: '-75', y: '0', w: '150', h: '12' }), mk({ x: '-5', y: '-150', w: '10', h: '160' })],
  plateHoles: () => [mk({ w: '300', h: '20' }), mk({ kind: 'circle', x: '60', y: '10', d: '18', hole: true }), mk({ kind: 'circle', x: '240', y: '10', d: '18', hole: true })],
};

export default function CustomSection() {
  const L = useL(); const f = useFmt();
  const [shapes, setShapes] = useState<Shape[]>(PRESETS.builtI);
  const [mat, setMat] = useState('g-steel'); const [len, setLen] = useState('1000');
  const [sel, setSel] = useState<number | null>(null);
  const upd = (id: number, k: keyof Shape, v: any) => setShapes(shapes.map(s => s.id === id ? { ...s, [k]: v } : s));
  const res = useMemo(() => { try {
    const loops = shapes.map(s => ({ s, l: toLoop(s) }));
    const p = compositeProps(loops.filter(x => !x.s.hole).map(x => x.l), loops.filter(x => x.s.hole).map(x => x.l));
    return { loops, p };
  } catch (e) { let loops: { s: Shape; l: Loop }[] = []; try { loops = shapes.map(s => ({ s, l: toLoop(s) })); } catch { /* */ } return { loops, e: e as Error }; } }, [shapes]);
  const rho = densityOf(mat, 7850);
  // drawing
  const all = res.loops.flatMap(x => x.l); const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs, 0), x1 = Math.max(...xs, 1), y0 = Math.min(...ys, 0), y1 = Math.max(...ys, 1); const S = Math.max(x1 - x0, y1 - y0) || 1, M = S * 0.12;
  const d = (l: Loop) => 'M' + l.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join('L') + 'Z';
  const rows: [string, string, number | undefined, string][] = 'p' in res && res.p ? [
    ['A', L('مساحت خالص', 'Net area'), res.p.A / 100, 'cm²'], ['A gross', L('مجموع مساحت اشکال ماده', 'Sum of material shapes'), res.p.grossA / 100, 'cm²'],
    ['Cx', L('مرکز سطح x', 'Centroid x'), res.p.Cx, 'mm'], ['Cy', L('مرکز سطح y', 'Centroid y'), res.p.Cy, 'mm'],
    ['Ix', L('ممان اینرسی حول x مرکزی', 'Ix (centroidal)'), res.p.Ix / 1e4, 'cm⁴'], ['Iy', L('ممان اینرسی حول y مرکزی', 'Iy (centroidal)'), res.p.Iy / 1e4, 'cm⁴'],
    ['Ixy', L('حاصل‌ضرب اینرسی', 'Product of inertia'), res.p.Ixy / 1e4, 'cm⁴'], ['I1', L('اینرسی اصلی بیشینه', 'Principal max'), res.p.I1 / 1e4, 'cm⁴'], ['I2', L('اینرسی اصلی کمینه', 'Principal min'), res.p.I2 / 1e4, 'cm⁴'],
    ['α', L('زاویه محور اصلی', 'Principal angle'), res.p.alpha * 180 / Math.PI, '°'], ['ix', L('شعاع ژیراسیون x', 'Radius of gyration x'), res.p.ix, 'mm'], ['iy', L('شعاع ژیراسیون y', 'Radius of gyration y'), res.p.iy, 'mm'],
    ['Wx', L('مدول مقطع الاستیک x', 'Elastic modulus x'), res.p.Wx / 1e3, 'cm³'], ['Wy', L('مدول مقطع الاستیک y', 'Elastic modulus y'), res.p.Wy / 1e3, 'cm³'],
    ['Wpl,x', L('مدول پلاستیک x', 'Plastic modulus x'), res.p.Wplx / 1e3, 'cm³'], ['Wpl,y', L('مدول پلاستیک y', 'Plastic modulus y'), res.p.Wply / 1e3, 'cm³'],
    ['m', L('وزن واحد طول', 'Mass per metre'), res.p.A * rho * 1e-6, 'kg/m'], ['M', L('وزن قطعه', 'Part mass'), res.p.A * rho * 1e-6 * (+len / 1000), 'kg'],
  ] : [];
  return <>
    <PageHead icon={<PenTool size={20} />} title={L('ترسیم مقطع سفارشی', 'Custom section')} sub={L('ترکیب اشکال محدب (ماده یا سوراخ). هم‌پوشانی‌ها یک بار شمرده می‌شوند.', 'Combine convex shapes (material or hole). Overlaps are counted once.')}
      actions={rows.length ? <button className="btn-outline" onClick={() => downloadText('custom-section.csv', toCSV([['symbol', 'name', 'value', 'unit'], ...rows.map(r => [r[0], r[1], r[2]?.toFixed(4), r[3]])]), 'text/csv')}><Download size={15} />CSV</button> : undefined} />
    <div className="grid xl:grid-cols-[1fr_380px] gap-4 items-start">
      <div className="space-y-4">
        <Card title={L('پیش‌نمایش', 'Preview')} actions={<div className="flex gap-1 flex-wrap">{Object.keys(PRESETS).map(k => <button key={k} className="btn-ghost !h-8 text-xs" onClick={() => setShapes(PRESETS[k]())}>{{ builtI: L('تیر ساخته‌شده', 'Built-up I'), box: L('باکس', 'Box'), tee: 'T', plateHoles: L('ورق سوراخ‌دار', 'Plate + holes') }[k]}</button>)}</div>}>
          <div className="rounded-lg border border-line overflow-hidden" style={{ background: 'var(--draw-bg)' }}>
            <svg viewBox={`${x0 - M} ${-y1 - M} ${x1 - x0 + 2 * M} ${y1 - y0 + 2 * M}`} width="100%" style={{ height: 340 }}>
              <path d={`M${x0 - M} 0H${x1 + M}M0 ${-y1 - M}V${-y0 + M}`} stroke="var(--draw-line)" strokeWidth={S / 600} strokeDasharray={`${S / 40} ${S / 120}`} opacity=".35" />
              {res.loops.filter(x => !x.s.hole).map(x => <path key={x.s.id} d={d(x.l)} fill="rgb(var(--acc) / .16)" stroke={sel === x.s.id ? 'var(--hl)' : 'var(--draw-line)'} strokeWidth={S / (sel === x.s.id ? 200 : 400)} onClick={() => setSel(x.s.id)} />)}
              {res.loops.filter(x => x.s.hole).map(x => <path key={x.s.id} d={d(x.l)} fill="var(--draw-bg)" stroke={sel === x.s.id ? 'var(--hl)' : 'var(--draw-dim)'} strokeDasharray={`${S / 80} ${S / 160}`} strokeWidth={S / 400} onClick={() => setSel(x.s.id)} />)}
              {'p' in res && res.p && <g><circle cx={res.p.Cx} cy={-res.p.Cy} r={S / 70} fill="none" stroke="var(--hl)" strokeWidth={S / 400} /><path d={`M${res.p.Cx - S / 40} ${-res.p.Cy}h${S / 20}M${res.p.Cx} ${-res.p.Cy - S / 40}v${S / 20}`} stroke="var(--hl)" strokeWidth={S / 500} />
                <text x={res.p.Cx + S / 50} y={-res.p.Cy - S / 50} fontSize={S / 28} fill="var(--hl)" className="code">C</text></g>}
            </svg></div>
          <p className="text-[11px] text-tx2 mt-2">{L('مختصات بر حسب mm؛ محور y به بالا. شکل‌های مقعر را به چند شکل محدب تقسیم کنید. خطوط چین = سوراخ.', 'Coordinates in mm, y up. Split concave shapes into convex parts. Dashed = hole.')}</p>
        </Card>
        <Card title={L('اشکال', 'Shapes')} actions={<span className="text-xs text-tx2">{shapes.length}/12</span>}>
          <div className="space-y-2">{shapes.map((s, i) => <div key={s.id} className={`rounded-lg border p-2.5 ${sel === s.id ? 'border-acc' : 'border-line'}`} onClick={() => setSel(s.id)}>
            <div className="flex flex-wrap items-end gap-2">
              <span className="num text-tx2 text-xs w-5">{i + 1}</span>
              <Select className="w-32" value={s.kind} onChange={v => upd(s.id, 'kind', v)} options={[{ v: 'rect', l: L('مستطیل', 'Rectangle') }, { v: 'circle', l: L('دایره', 'Circle') }, { v: 'tri', l: L('مثلث قائم', 'Right triangle') }, { v: 'poly', l: L('چندضلعی محدب', 'Convex polygon') }]} />
              <button className={`chip !py-1.5 ${s.hole ? 'border-bad/40 text-bad' : 'border-ok/40 text-ok'}`} onClick={() => upd(s.id, 'hole', !s.hole)}>{s.hole ? L('سوراخ', 'Hole') : L('ماده', 'Material')}</button>
              {s.kind !== 'poly' && <><Field className="w-24" label={s.kind === 'circle' ? 'xc' : 'x'} unit="mm" value={s.x} onChange={v => upd(s.id, 'x', v)} /><Field className="w-24" label={s.kind === 'circle' ? 'yc' : 'y'} unit="mm" value={s.y} onChange={v => upd(s.id, 'y', v)} /></>}
              {(s.kind === 'rect' || s.kind === 'tri') && <><Field className="w-24" label={s.kind === 'tri' ? 'b' : 'w'} unit="mm" value={s.w} onChange={v => upd(s.id, 'w', v)} /><Field className="w-24" label="h" unit="mm" value={s.h} onChange={v => upd(s.id, 'h', v)} /><Field className="w-20" label={L('چرخش', 'rot')} unit="°" value={s.rot} onChange={v => upd(s.id, 'rot', v)} /></>}
              {s.kind === 'circle' && <Field className="w-24" label="Ø" unit="mm" value={s.d} onChange={v => upd(s.id, 'd', v)} />}
              {s.kind === 'poly' && <label className="flex-1 min-w-[200px]"><span className="label">x,y x,y …</span><input className="input code" dir="ltr" value={s.pts} onChange={e => upd(s.id, 'pts', e.target.value)} /></label>}
              <div className="ms-auto flex"><button className="btn-ghost !px-2 !min-w-0" aria-label="duplicate" onClick={() => shapes.length < 12 && setShapes([...shapes, { ...s, id: nid++ }])}><Copy size={14} /></button><button className="btn-ghost !px-2 !min-w-0" aria-label="delete" onClick={() => setShapes(shapes.filter(x => x.id !== s.id))}><Trash2 size={14} /></button></div>
            </div></div>)}</div>
          <div className="flex gap-2 mt-3 flex-wrap">
            <button className="btn-outline" disabled={shapes.length >= 12} onClick={() => setShapes([...shapes, mk({})])}><Plus size={15} />{L('مستطیل', 'Rectangle')}</button>
            <button className="btn-outline" disabled={shapes.length >= 12} onClick={() => setShapes([...shapes, mk({ kind: 'circle', d: '20', hole: true })])}><Plus size={15} />{L('سوراخ دایره‌ای', 'Round hole')}</button>
            <button className="btn-outline" disabled={shapes.length >= 12} onClick={() => setShapes([...shapes, mk({ kind: 'poly' })])}><Plus size={15} />{L('چندضلعی', 'Polygon')}</button>
          </div>
        </Card>
      </div>
      <div className="space-y-4 xl:sticky xl:top-2">
        <Card title={L('متریال و طول', 'Material & length')}><MaterialPicker value={mat} onChange={setMat} /><Field className="mt-2" label={L('طول قطعه', 'Length')} unit="mm" value={len} onChange={setLen} /></Card>
        <Card title={L('خواص مقطع', 'Section properties')} actions={<Chip tone="acc">{L('محاسباتی', 'Calculated')}</Chip>}>
          {'e' in res && res.e ? <Note tone="bad">{res.e instanceof CalcError ? L(res.e.fa, res.e.en) : res.e.message}</Note> : rows.map(r => <KV key={r[0]} k={<span className="inline-flex gap-2"><span className="code text-acc">{r[0]}</span><span>{r[1]}</span></span>} v={f(r[2], Math.abs(r[2] ?? 0) >= 1000 ? 1 : 3)} unit={r[3]} />)}
          {'p' in res && res.p && res.p.grossA - res.p.A > 1e-6 && <p className="text-[11px] text-tx2 mt-2">{L(`هم‌پوشانی/سوراخ‌ها: ${f((res.p.grossA - res.p.A) / 100, 3)} cm² از مجموع کسر شد.`, `Overlaps/holes removed: ${f((res.p.grossA - res.p.A) / 100, 3)} cm².`)}</p>}
          <p className="text-[10px] text-tx2 mt-2">{L('ثابت پیچش (It) و مرکز برش برای مقطع دلخواه محاسبه نمی‌شود. دایره با ۱۸۰ ضلع تقریب زده شده است (خطای مساحت < ۰٫۰۳٪).', 'Torsion constant and shear centre are not computed. Circles use a 180-gon (area error < 0.03%).')}</p>
        </Card>
      </div>
    </div>
  </>;
}
