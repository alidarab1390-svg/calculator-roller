import type { Loop } from '../engine/geometry';
import { bbox } from '../engine/geometry';
export function Thumb({ loops, size = 64 }: { loops: Loop[]; size?: number }) {
  const b = bbox(loops); const S = Math.max(b.w, b.h) * 1.18; const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const d = loops.map(l => 'M' + l.map(([x, y]) => `${(x - cx).toFixed(2)} ${(-(y - cy)).toFixed(2)}`).join('L') + 'Z').join('');
  return <svg width={size} height={size} viewBox={`${-S / 2} ${-S / 2} ${S} ${S}`}><path d={d} fillRule="evenodd" fill="rgb(var(--acc) / .18)" stroke="rgb(var(--acc))" strokeWidth={S / 60} strokeLinejoin="round" /></svg>;
}
