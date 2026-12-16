// Weight / volume engine. Internal units: mm, mm², mm³, kg/m³ → kg.
import { CalcError, num, pos } from './validate';

export const massFromVolume = (V_mm3: number, rho: number) => V_mm3 * pos(rho, 'چگالی') * 1e-9;
export const kgPerMetre = (A_mm2: number, rho: number) => A_mm2 * pos(rho, 'چگالی') * 1e-6;

export const area = {
  round: (D: number) => Math.PI * pos(D, 'D') ** 2 / 4,
  tube: (D: number, t: number) => {
    pos(D, 'D'); pos(t, 't');
    if (t >= D / 2) throw new CalcError('geom', 'ضخامت باید کمتر از نصف قطر خارجی باشد', 'Wall thickness must be < D/2');
    const d = D - 2 * t; return Math.PI * (D * D - d * d) / 4;
  },
  tubeOdId: (D: number, d: number) => {
    pos(D, 'D'); num(d, 'd', { min: 0 });
    if (d >= D) throw new CalcError('geom', 'قطر داخلی باید کمتر از قطر خارجی باشد', 'Inside diameter must be < outside diameter');
    return Math.PI * (D * D - d * d) / 4;
  },
  rectSharp: (B: number, H: number) => pos(B, 'B') * pos(H, 'H'),
  rhsSharp: (B: number, H: number, t: number) => {
    pos(B, 'B'); pos(H, 'H'); pos(t, 't');
    if (2 * t >= Math.min(B, H)) throw new CalcError('geom', 'ضخامت بیش از حد بزرگ است', 'Wall too thick for B/H');
    return B * H - (B - 2 * t) * (H - 2 * t);
  },
  hex: (S: number) => Math.sqrt(3) * pos(S, 'S') ** 2 / 2, // S = across flats
  angleSharp: (a: number, b: number, t: number) => {
    pos(a, 'a'); pos(b, 'b'); pos(t, 't');
    if (t >= Math.min(a, b)) throw new CalcError('geom', 'ضخامت باید کمتر از طول بال باشد', 'Thickness must be < leg length');
    return t * (a + b - t);
  },
  weldedI: (h: number, b: number, tw: number, tf: number) => {
    pos(h, 'h'); pos(b, 'b'); pos(tw, 'tw'); pos(tf, 'tf');
    if (2 * tf >= h) throw new CalcError('geom', 'دو برابر ضخامت بال باید کمتر از ارتفاع باشد', '2·tf must be < h');
    if (tw > b) throw new CalcError('geom', 'ضخامت جان بیشتر از عرض بال است', 'tw > b');
    return 2 * b * tf + (h - 2 * tf) * tw;
  },
};

export const volume = {
  plate: (L: number, B: number, t: number) => pos(L, 'L') * pos(B, 'B') * pos(t, 't'),
  disc: (D: number, t: number) => Math.PI * pos(D, 'D') ** 2 * pos(t, 't') / 4,
  ring: (D: number, d: number, t: number) => area.tubeOdId(D, d) * pos(t, 't'),
  prism: (A: number, L: number) => pos(A, 'A') * pos(L, 'L'),
};

export interface ShaftStep { D: number; d?: number; L: number }
export function steppedShaft(steps: ShaftStep[]) {
  if (!steps.length) throw new CalcError('empty', 'هیچ پله‌ای تعریف نشده است', 'No steps defined');
  let V = 0, L = 0, Dmax = 0;
  for (const [i, s] of steps.entries()) {
    const D = pos(s.D, `D${i + 1}`), Li = pos(s.L, `L${i + 1}`), d = num(s.d ?? 0, `d${i + 1}`, { min: 0 });
    if (d >= D) throw new CalcError('geom', `قطر داخلی پله ${i + 1} باید کمتر از قطر خارجی باشد`, `Step ${i + 1}: d must be < D`);
    V += Math.PI * (D * D - d * d) * Li / 4; L += Li; Dmax = Math.max(Dmax, D);
  }
  return { V, L, Dmax };
}
