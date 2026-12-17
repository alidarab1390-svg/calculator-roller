// Parametric technical drawing (SVG). Geometry comes from the shared section engine — never a static picture.
import { useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import type { Built, DimSpec } from '../engine/shapes';
import type { SectionProps } from '../engine/geometry';
import type { Pt } from '../engine/geometry';
import { useSettings } from '../store/settings';
import { fmt } from './format';

interface Props { built: Built; props: SectionProps; values: Record<string, number>; highlight?: string | null; onHover?: (k: string | null) => void; onPick?: (k: string) => void; showPrincipal?: boolean; height?: number; id?: string }

export function SectionDrawing({ built, props, values, highlight, onHover, onPick, showPrincipal, height = 360, id = 'sec' }: Props) {
  const blueprint = useSettings(s => s.blueprint);
  const bb = props.bbox; const S = Math.max(bb.w, bb.h);
  const gap = S * 0.16, fs = S * 0.052, sw = 1.4;
  const [zoom, setZoom] = useState(1); const [pan, setPan] = useState<[number, number]>([0, 0]); const drag = useRef<[number, number] | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const M = S * 0.42;
  const base = { x: bb.x0 - M, y: -(bb.y1 + M), w: bb.w + 2 * M, h: bb.h + 2 * M };
  const vb = { w: base.w / zoom, h: base.h / zoom, x: base.x + (base.w - base.w / zoom) / 2 + pan[0], y: base.y + (base.h - base.h / zoom) / 2 + pan[1] };
  const P = ([x, y]: Pt): [number, number] => [x, -y];
  const pathD = useMemo(() => built.loops.map(l => 'M' + l.map(p => P(p).map(v => v.toFixed(3)).join(' ')).join('L') + 'Z').join(''), [built]);
  // thin walls exaggeration check: smallest dimension under 1.2% of the drawing
  const thin = Object.entries(values).some(([k, v]) => ['t', 'tw', 'tf'].includes(k) && v / S < 0.012);
  const cls = (k: string) => (highlight === k ? 'var(--hl)' : 'var(--draw-dim)');
  const label = (d: DimSpec) => `${d.label ?? d.key} = ${fmt(values[d.key] ?? (d.kind !== 'lin' ? (d.kind === 'dia' ? d.r * 2 : d.r) : NaN), 2)}`;
  const dimEls = built.dims.map((d, i) => {
    const col = cls(d.key); const common = { stroke: col, strokeWidth: highlight === d.key ? sw * 1.8 : sw * 0.8, vectorEffect: 'non-scaling-stroke' as const, fill: 'none' };
    const ev = { onMouseEnter: () => onHover?.(d.key), onMouseLeave: () => onHover?.(null), onClick: () => onPick?.(d.key), style: { cursor: 'pointer' } };
    const txt = (x: number, y: number, rot = 0, anchor: 'middle' | 'start' | 'end' = 'middle') => <text x={x} y={y} fontSize={fs} fill={col} textAnchor={anchor} dominantBaseline="middle" transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} className="code" style={{ paintOrder: 'stroke', stroke: 'var(--draw-bg)', strokeWidth: fs * 0.35 }}>{label(d)}</text>;
    if (d.kind === 'lin') {
      const [ax, ay] = P(d.a), [bx, by] = P(d.b);
      if (d.side === 'top' || d.side === 'bottom') {
        const y = d.off === 0 ? ay : d.side === 'top' ? -(bb.y1) - gap * d.off : -(bb.y0) + gap * d.off;
        const inline = d.off === 0; const ext = inline ? S * 0.08 : 0;
        return <g key={i} {...ev}>
          {!inline && <path d={`M${ax} ${ay}V${y + (d.side === 'top' ? -gap * .15 : gap * .15)}M${bx} ${by}V${y + (d.side === 'top' ? -gap * .15 : gap * .15)}`} {...common} strokeWidth={sw * 0.5} />}
          {inline ? <><path d={`M${ax - ext} ${y}H${ax}`} {...common} markerEnd={`url(#${id}-ar)`} /><path d={`M${bx + ext} ${y}H${bx}`} {...common} markerEnd={`url(#${id}-ar)`} />{txt(bx + ext + fs * 0.4, y, 0, 'start')}</>
            : <><path d={`M${ax} ${y}H${bx}`} {...common} markerStart={`url(#${id}-ar)`} markerEnd={`url(#${id}-ar)`} />{txt((ax + bx) / 2, y + (d.side === 'top' ? -fs * 0.8 : fs * 0.8))}</>}
          <rect x={Math.min(ax, bx) - fs} y={y - fs} width={Math.abs(bx - ax) + 2 * fs} height={2 * fs} fill="transparent" />
        </g>;
      }
      const x = d.off === 0 ? ax : d.side === 'right' ? bb.x1 + gap * d.off : bb.x0 - gap * d.off;
      const inline = d.off === 0 && d.side !== 'left' && d.side !== 'right';
      return <g key={i} {...ev}>
        {!inline && d.off !== 0 && <path d={`M${ax} ${ay}H${x + (d.side === 'right' ? gap * .15 : -gap * .15)}M${bx} ${by}H${x + (d.side === 'right' ? gap * .15 : -gap * .15)}`} {...common} strokeWidth={sw * 0.5} />}
        {d.off === 0 ? <><path d={`M${ax - S * 0.08} ${ay}H${ax}`} {...common} markerEnd={`url(#${id}-ar)`} /><path d={`M${bx + S * 0.08} ${by}H${bx}`} {...common} markerEnd={`url(#${id}-ar)`} />{txt(bx + S * 0.08 + fs * 0.4, by - fs * 0.9, 0, 'start')}</>
          : <><path d={`M${x} ${ay}V${by}`} {...common} markerStart={`url(#${id}-ar)`} markerEnd={`url(#${id}-ar)`} />{txt(x + (d.side === 'right' ? fs * 0.9 : -fs * 0.9), (ay + by) / 2, -90)}</>}
        <rect x={x - fs} y={Math.min(ay, by)} width={2 * fs} height={Math.abs(by - ay) + 1} fill="transparent" />
      </g>;
    }
    const [cx, cy] = P(d.c); const ang = -d.ang;
    if (d.kind === 'rad') {
      const px = cx + d.r * Math.cos(ang), py = cy + d.r * Math.sin(ang), lx = cx + (d.r + S * 0.14) * Math.cos(ang), ly = cy + (d.r + S * 0.14) * Math.sin(ang);
      return <g key={i} {...ev}><path d={`M${lx} ${ly}L${px} ${py}`} {...common} markerEnd={`url(#${id}-ar)`} /><circle cx={cx} cy={cy} r={S * 0.006} fill={col} />{txt(lx + (Math.cos(ang) >= 0 ? fs * 0.3 : -fs * 0.3), ly, 0, Math.cos(ang) >= 0 ? 'start' : 'end')}</g>;
    }
    const x1 = cx - d.r * Math.cos(ang), y1 = cy - d.r * Math.sin(ang), x2 = cx + d.r * Math.cos(ang), y2 = cy + d.r * Math.sin(ang);
    const ex = cx + (d.r + S * 0.12) * Math.cos(ang), ey = cy + (d.r + S * 0.12) * Math.sin(ang);
    return <g key={i} {...ev}><path d={`M${x1} ${y1}L${x2} ${y2}L${ex} ${ey}`} {...common} markerStart={`url(#${id}-ar)`} />
      <path d={`M${x1} ${y1}L${x2} ${y2}`} {...common} markerEnd={`url(#${id}-ar)`} />
      <text x={ex + fs * 0.3} y={ey} fontSize={fs} fill={col} dominantBaseline="middle" className="code" style={{ paintOrder: 'stroke', stroke: 'var(--draw-bg)', strokeWidth: fs * 0.35 }}>⌀{d.key === 'D' ? '' : d.key + ' '}{fmt(values[d.key] ?? d.r * 2, 2)}</text></g>;
  });
  const [Cx, Cy] = P([props.Cx, props.Cy]); const ext = S * 0.62;
  const onWheel = (e: React.WheelEvent) => { setZoom(z => Math.min(12, Math.max(0.5, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))); };
  const onDown = (e: React.PointerEvent) => { drag.current = [e.clientX, e.clientY]; (e.target as Element).setPointerCapture?.(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !svgRef.current) return; const r = svgRef.current.getBoundingClientRect(); const k = vb.w / r.width;
    setPan(([x, y]) => [x - (e.clientX - drag.current![0]) * k, y - (e.clientY - drag.current![1]) * k]); drag.current = [e.clientX, e.clientY];
  };
  return (
    <div className="relative rounded-lg overflow-hidden border border-line" style={{ background: 'var(--draw-bg)', ['--hl' as any]: '#C0398F' }}>
      <svg ref={svgRef} id={id} xmlns="http://www.w3.org/2000/svg" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} width="100%" height={height} onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} style={{ touchAction: 'none', display: 'block' }}>
        <defs>
          <marker id={`${id}-ar`} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M0 1.5L10 5L0 8.5z" fill="context-stroke" /></marker>
          <pattern id={`${id}-hatch`} patternUnits="userSpaceOnUse" width={S / 28} height={S / 28} patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2={S / 28} stroke="var(--draw-hatch)" strokeWidth={S / 260} opacity=".55" /></pattern>
          <pattern id={`${id}-grid`} patternUnits="userSpaceOnUse" width={S / 10} height={S / 10}><path d={`M${S / 10} 0H0V${S / 10}`} fill="none" stroke="var(--draw-grid)" strokeWidth={S / 900} /></pattern>
        </defs>
        {blueprint && <rect x={base.x - base.w * 5} y={base.y - base.h * 5} width={base.w * 11} height={base.h * 11} fill={`url(#${id}-grid)`} />}
        <path d={`M${Cx - ext} ${Cy}H${Cx + ext}M${Cx} ${Cy - ext}V${Cy + ext}`} stroke="var(--draw-line)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" strokeDasharray="14 4 2 4" opacity=".55" />
        <text x={Cx + ext} y={Cy - fs * 0.5} fontSize={fs * 0.85} fill="var(--draw-line)" opacity=".7" className="code">x</text>
        <text x={Cx + fs * 0.4} y={Cy - ext} fontSize={fs * 0.85} fill="var(--draw-line)" opacity=".7" className="code">y</text>
        {showPrincipal && Math.abs(props.alpha) > 1e-6 && (() => { const a = -props.alpha; const dx = Math.cos(a) * ext, dy = Math.sin(a) * ext; return <g stroke="#3694FF" strokeWidth={0.8} vectorEffect="non-scaling-stroke" strokeDasharray="6 4">
          <path d={`M${Cx - dx} ${Cy - dy}L${Cx + dx} ${Cy + dy}M${Cx + dy} ${Cy - dx}L${Cx - dy} ${Cy + dx}`} /><text x={Cx + dx} y={Cy + dy} fontSize={fs * 0.85} fill="#3694FF" stroke="none" className="code">u</text><text x={Cx + dy} y={Cy - dx} fontSize={fs * 0.85} fill="#3694FF" stroke="none" className="code">v</text></g>; })()}
        <path d={pathD} fill={`url(#${id}-hatch)`} fillRule="evenodd" />
        <path d={pathD} fill="none" stroke="var(--draw-line)" strokeWidth={sw * 1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <g><circle cx={Cx} cy={Cy} r={S * 0.018} fill="var(--draw-bg)" stroke="var(--draw-line)" strokeWidth={0.8} vectorEffect="non-scaling-stroke" /><path d={`M${Cx - S * 0.018} ${Cy}h${S * 0.036}M${Cx} ${Cy - S * 0.018}v${S * 0.036}`} stroke="var(--draw-line)" strokeWidth={0.8} vectorEffect="non-scaling-stroke" /></g>
        {dimEls}
      </svg>
      <div className="absolute top-2 end-2 flex gap-1 no-print">
        {[{ i: <Plus size={14} />, f: () => setZoom(z => Math.min(12, z * 1.25)) }, { i: <Minus size={14} />, f: () => setZoom(z => Math.max(0.5, z / 1.25)) }, { i: <RotateCcw size={14} />, f: () => { setZoom(1); setPan([0, 0]); } }].map((b, i) =>
          <button key={i} className="w-8 h-8 grid place-items-center rounded-md bg-card/80 border border-line text-tx2 hover:text-tx" onClick={b.f}>{b.i}</button>)}
      </div>
      <div className="absolute bottom-2 start-2 text-[10px] text-tx2 code opacity-80 pointer-events-none">mm · {thin ? 'thin walls drawn to true scale' : 'true scale'} · ⊕ centroid</div>
    </div>
  );
}
export function svgToString(id: string) { const el = document.getElementById(id); if (!el) return ''; const s = new XMLSerializer().serializeToString(el); const css = getComputedStyle(document.documentElement);
  return s.replace(/var\(--([a-z-]+)\)/g, (_, v) => css.getPropertyValue('--' + v).trim() || '#000').replace(/context-stroke/g, '#B95012'); }
