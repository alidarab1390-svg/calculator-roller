// Parametric section geometry. One source of truth for: properties, 2D drawing and 3D extrusion.
import { arc, circleLoop, Loop, orient, Pt, sectionProps, SectionProps } from './geometry';
import { CalcError } from './validate';

export type DimSpec =
  | { kind: 'lin'; key: string; a: Pt; b: Pt; side: 'top' | 'bottom' | 'left' | 'right'; off: number; label?: string }
  | { kind: 'rad'; key: string; c: Pt; r: number; ang: number; label?: string }
  | { kind: 'dia'; key: string; c: Pt; r: number; ang: number; label?: string };

export interface ParamDef { key: string; fa: string; en: string; min?: number; def: number }
export interface Built { loops: Loop[]; dims: DimSpec[]; notes: string[]; exact?: Partial<SectionProps>; It?: { value: number; method: string } }
export interface Family { id: string; fa: string; en: string; group: string; params: ParamDef[]; build: (p: Record<string, number>) => Built; checks?: (p: Record<string, number>) => void }

const need = (cond: boolean, fa: string, en: string) => { if (!cond) throw new CalcError('geom', fa, en); };
const P = (key: string, fa: string, en: string, def: number, min = 0): ParamDef => ({ key, fa, en, def, min });

function iShape(p: Record<string, number>): Built {
  const { h, b, tw, tf } = p; const r = p.r ?? 0;
  need(h > 2 * tf + 2 * r, 'ارتفاع جان آزاد منفی است (h ≤ 2tf + 2r)', 'Clear web height ≤ 0');
  need(b >= tw + 2 * r, 'عرض بال برای جان و شعاع کافی نیست', 'Flange too narrow for web + radii');
  const H = h / 2, B = b / 2, w = tw / 2;
  const pts: Pt[] = [[-B, -H], [B, -H], [B, -H + tf]];
  if (r > 0) pts.push(...arc(w + r, -H + tf + r, r, -Math.PI / 2, -Math.PI)); else pts.push([w, -H + tf]);
  if (r > 0) pts.push(...arc(w + r, H - tf - r, r, Math.PI, Math.PI / 2)); else pts.push([w, H - tf]);
  pts.push([B, H - tf], [B, H], [-B, H], [-B, H - tf]);
  if (r > 0) pts.push(...arc(-w - r, H - tf - r, r, Math.PI / 2, 0)); else pts.push([-w, H - tf]);
  if (r > 0) pts.push(...arc(-w - r, -H + tf + r, r, 0, -Math.PI / 2)); else pts.push([-w, -H + tf]);
  pts.push([-B, -H + tf]);
  const It = (2 * b * tf ** 3 + (h - 2 * tf) * tw ** 3) / 3;
  return {
    loops: [orient(pts, true)],
    dims: [
      { kind: 'lin', key: 'b', a: [-B, H], b: [B, H], side: 'top', off: 1 },
      { kind: 'lin', key: 'h', a: [B, -H], b: [B, H], side: 'right', off: 1 },
      { kind: 'lin', key: 'tw', a: [-w, 0], b: [w, 0], side: 'bottom', off: 0, label: 'tw' },
      { kind: 'lin', key: 'tf', a: [-B, H - tf], b: [-B, H], side: 'left', off: 1 },
      ...(r > 0 ? [{ kind: 'rad', key: 'r', c: [w + r, -H + tf + r] as Pt, r, ang: -3 * Math.PI / 4 } as DimSpec] : []),
    ],
    notes: [], It: { value: It, method: 'thin-wall approx. Σ b·t³/3 (fillets ignored)' },
  };
}

function rrect(cx: number, cy: number, B: number, H: number, R: number, n = 16): Loop {
  if (R <= 0) return [[cx - B / 2, cy - H / 2], [cx + B / 2, cy - H / 2], [cx + B / 2, cy + H / 2], [cx - B / 2, cy + H / 2]];
  const x = B / 2 - R, y = H / 2 - R;
  return [
    ...arc(cx + x, cy - y, R, -Math.PI / 2, 0, n), ...arc(cx + x, cy + y, R, 0, Math.PI / 2, n),
    ...arc(cx - x, cy + y, R, Math.PI / 2, Math.PI, n), ...arc(cx - x, cy - y, R, Math.PI, 1.5 * Math.PI, n),
  ];
}

/** EN 10219-2 corner radii (nominal values used for calculation). */
export const en10219Radii = (t: number) => { const ro = t <= 6 ? 2 * t : t <= 10 ? 2.5 * t : 3 * t; return { ro, ri: t <= 6 ? t : t <= 10 ? 1.5 * t : 2 * t }; };

export const FAMILIES: Record<string, Family> = {
  I: { id: 'I', fa: 'تیرآهن I / H (نورد گرم)', en: 'Rolled I / H beam', group: 'beam',
    params: [P('h', 'ارتفاع', 'Height', 200), P('b', 'عرض بال', 'Flange width', 100), P('tw', 'ضخامت جان', 'Web thk.', 5.6), P('tf', 'ضخامت بال', 'Flange thk.', 8.5), P('r', 'شعاع ریشه', 'Root radius', 12)],
    build: iShape },
  WI: { id: 'WI', fa: 'تیر ورق جوشی (I)', en: 'Welded I section', group: 'beam',
    params: [P('h', 'ارتفاع', 'Height', 400), P('b', 'عرض بال', 'Flange width', 200), P('tw', 'ضخامت جان', 'Web thk.', 8), P('tf', 'ضخامت بال', 'Flange thk.', 12)],
    build: p => { const r = iShape({ ...p, r: 0 }); r.notes.push('fillet welds ignored'); return r; } },
  UPN: { id: 'UPN', fa: 'ناودانی UPN (بال شیب‌دار)', en: 'UPN channel (tapered flange)', group: 'channel',
    params: [P('h', 'ارتفاع', 'Height', 160), P('b', 'عرض بال', 'Flange width', 65), P('tw', 'ضخامت جان', 'Web thk.', 7.5), P('tf', 'ضخامت بال (وسط)', 'Flange thk. (mid)', 10.5)],
    build: ({ h, b, tw, tf }) => {
      const s = 0.08, H = h / 2; const tAt = (x: number) => tf + s * (b / 2 - x);
      need(tAt(b) > 0 && H - tAt(tw) > 0 && b > tw, 'ابعاد ناودانی نامعتبر است', 'Invalid channel dimensions');
      const pts: Pt[] = [[0, -H], [b, -H], [b, -H + tAt(b)], [tw, -H + tAt(tw)], [tw, H - tAt(tw)], [b, H - tAt(b)], [b, H], [0, H]];
      return { loops: [orient(pts, true)],
        dims: [{ kind: 'lin', key: 'h', a: [0, -H], b: [0, H], side: 'left', off: 1 }, { kind: 'lin', key: 'b', a: [0, H], b: [b, H], side: 'top', off: 1 },
          { kind: 'lin', key: 'tw', a: [0, 0], b: [tw, 0], side: 'bottom', off: 0 }],
        notes: ['approx: 8% flange slope, root/toe radii omitted — use catalogue mass'],
        It: { value: (2 * b * tf ** 3 + (h - 2 * tf) * tw ** 3) / 3, method: 'thin-wall approx.' } };
    } },
  C: { id: 'C', fa: 'ناودانی بال موازی (UPE/PFC)', en: 'Parallel flange channel', group: 'channel',
    params: [P('h', 'ارتفاع', 'Height', 200), P('b', 'عرض بال', 'Flange width', 80), P('tw', 'ضخامت جان', 'Web thk.', 6), P('tf', 'ضخامت بال', 'Flange thk.', 11), P('r', 'شعاع ریشه', 'Root radius', 13)],
    build: ({ h, b, tw, tf, r }) => {
      need(h > 2 * tf + 2 * r && b > tw + r, 'ابعاد ناودانی نامعتبر است', 'Invalid channel dimensions');
      const H = h / 2;
      const pts: Pt[] = [[0, -H], [b, -H], [b, -H + tf], ...(r > 0 ? arc(tw + r, -H + tf + r, r, -Math.PI / 2, -Math.PI) : [[tw, -H + tf] as Pt]),
        ...(r > 0 ? arc(tw + r, H - tf - r, r, Math.PI, Math.PI / 2) : [[tw, H - tf] as Pt]), [b, H - tf], [b, H], [0, H]];
      return { loops: [orient(pts, true)], dims: [{ kind: 'lin', key: 'h', a: [0, -H], b: [0, H], side: 'left', off: 1 }, { kind: 'lin', key: 'b', a: [0, H], b: [b, H], side: 'top', off: 1 }, { kind: 'lin', key: 'tf', a: [b, H - tf], b: [b, H], side: 'right', off: 1 }],
        notes: [], It: { value: (2 * b * tf ** 3 + (h - 2 * tf) * tw ** 3) / 3, method: 'thin-wall approx.' } };
    } },
  L: { id: 'L', fa: 'نبشی', en: 'Angle (L)', group: 'angle',
    params: [P('a', 'بال قائم', 'Leg a (vertical)', 50), P('b', 'بال افقی', 'Leg b (horizontal)', 50), P('t', 'ضخامت', 'Thickness', 5), P('r1', 'شعاع ریشه', 'Root radius', 7), P('r2', 'شعاع نوک', 'Toe radius', 3.5)],
    build: ({ a, b, t, r1, r2 }) => {
      need(t < Math.min(a, b) - r2 && r2 <= t, 'ضخامت یا شعاع نبشی نامعتبر است', 'Invalid angle thickness/radius');
      const pts: Pt[] = [[0, 0], [b, 0], ...(r2 > 0 ? arc(b - r2, t - r2, r2, 0, Math.PI / 2) : [[b, t] as Pt]),
        ...(r1 > 0 ? arc(t + r1, t + r1, r1, -Math.PI / 2, -Math.PI) : [[t, t] as Pt]),
        ...(r2 > 0 ? arc(t - r2, a - r2, r2, 0, Math.PI / 2) : [[t, a] as Pt]), [0, a]];
      return { loops: [orient(pts, true)],
        dims: [{ kind: 'lin', key: 'a', a: [0, 0], b: [0, a], side: 'left', off: 1 }, { kind: 'lin', key: 'b', a: [0, 0], b: [b, 0], side: 'bottom', off: 1 },
          { kind: 'lin', key: 't', a: [0, a], b: [t, a], side: 'top', off: 1 }, ...(r1 > 0 ? [{ kind: 'rad', key: 'r1', c: [t + r1, t + r1] as Pt, r: r1, ang: -3 * Math.PI / 4 } as DimSpec] : [])],
        notes: ['principal axes differ from centroidal x/y axes (see I1, I2, α)'], It: { value: (a + b - t) * t ** 3 / 3, method: 'thin-wall approx.' } };
    } },
  RHS: { id: 'RHS', fa: 'قوطی (SHS / RHS)', en: 'Hollow section SHS/RHS', group: 'hollow',
    params: [P('B', 'عرض', 'Width B', 100), P('H', 'ارتفاع', 'Height H', 100), P('t', 'ضخامت', 'Thickness', 5), { key: 'ro', fa: 'شعاع خارجی (۰ = طبق EN 10219)', en: 'Outer radius (0 = EN 10219)', def: 0, min: 0 }],
    build: ({ B, H, t, ro }) => {
      need(2 * t < Math.min(B, H), 'ضخامت قوطی بیش از حد است', 'Wall too thick');
      const std = en10219Radii(t); const Ro = ro > 0 ? ro : std.ro; const Ri = ro > 0 ? Math.max(ro - t, 0) : std.ri;
      need(Ro <= Math.min(B, H) / 2, 'شعاع گوشه بزرگ‌تر از نصف عرض است', 'Corner radius too large');
      const Rc = (Ro + Ri) / 2, hh = 2 * ((B - t) + (H - t)) - 2 * Rc * (4 - Math.PI), Ah = (B - t) * (H - t) - Rc * Rc * (4 - Math.PI), K = 2 * Ah * t / hh;
      return { loops: [orient(rrect(0, 0, B, H, Ro), true), orient(rrect(0, 0, B - 2 * t, H - 2 * t, Ri), false)],
        dims: [{ kind: 'lin', key: 'B', a: [-B / 2, H / 2], b: [B / 2, H / 2], side: 'top', off: 1 }, { kind: 'lin', key: 'H', a: [B / 2, -H / 2], b: [B / 2, H / 2], side: 'right', off: 1 },
          { kind: 'lin', key: 't', a: [-B / 2, 0], b: [-B / 2 + t, 0], side: 'left', off: 0 }, { kind: 'rad', key: 'ro', c: [B / 2 - Ro, H / 2 - Ro], r: Ro, ang: Math.PI / 4 }],
        notes: ro > 0 ? [] : [`corner radii assumed per EN 10219-2: ro=${std.ro}, ri=${std.ri} mm (editable)`],
        It: { value: t ** 3 * hh / 3 + 2 * K * Ah, method: 'EN 10219-2 formula (closed thin-wall)' } };
    } },
  CHS: { id: 'CHS', fa: 'لوله / مقطع دایره‌ای توخالی', en: 'Pipe / CHS', group: 'hollow',
    params: [P('D', 'قطر خارجی', 'Outside dia.', 168.3), P('t', 'ضخامت', 'Wall', 6.3)],
    checks: ({ D, t }) => need(t < D / 2, 'ضخامت باید کمتر از نصف قطر خارجی باشد', 'Wall must be < D/2'),
    build: ({ D, t }) => {
      need(t > 0 && t < D / 2, 'ضخامت باید بین صفر و نصف قطر باشد', 'Wall must be 0 < t < D/2');
      const d = D - 2 * t, A = Math.PI * (D * D - d * d) / 4, I = Math.PI * (D ** 4 - d ** 4) / 64;
      return { loops: [circleLoop(0, 0, D / 2), orient(circleLoop(0, 0, d / 2), false)],
        dims: [{ kind: 'dia', key: 'D', c: [0, 0], r: D / 2, ang: Math.PI / 4 }, { kind: 'lin', key: 't', a: [D / 2 - t, 0], b: [D / 2, 0], side: 'right', off: 0 }],
        notes: [], exact: { A, Ix: I, Iy: I, ix: Math.sqrt(I / A), iy: Math.sqrt(I / A), Wx: 2 * I / D, Wy: 2 * I / D, Wplx: (D ** 3 - d ** 3) / 6, Wply: (D ** 3 - d ** 3) / 6, perimeterOuter: Math.PI * D, perimeterTotal: Math.PI * (D + d) },
        It: { value: 2 * I, method: 'exact (circular tube: It = Jp)' } };
    } },
  ROUND: { id: 'ROUND', fa: 'میلگرد / شفت توپر', en: 'Round bar / shaft', group: 'bar',
    params: [P('D', 'قطر', 'Diameter', 50)],
    build: ({ D }) => { const A = Math.PI * D * D / 4, I = Math.PI * D ** 4 / 64;
      return { loops: [circleLoop(0, 0, D / 2)], dims: [{ kind: 'dia', key: 'D', c: [0, 0], r: D / 2, ang: Math.PI / 4 }], notes: [],
        exact: { A, Ix: I, Iy: I, ix: D / 4, iy: D / 4, Wx: 2 * I / D, Wy: 2 * I / D, Wplx: D ** 3 / 6, Wply: D ** 3 / 6, perimeterOuter: Math.PI * D, perimeterTotal: Math.PI * D },
        It: { value: 2 * I, method: 'exact (circle: It = Jp)' } }; } },
  SQ: { id: 'SQ', fa: 'تسمه / ورق / چهارگوش توپر', en: 'Flat / square bar', group: 'bar',
    params: [P('b', 'عرض', 'Width b', 60), P('t', 'ضخامت', 'Thickness t', 10)],
    build: ({ b, t }) => ({ loops: [orient(rrect(0, 0, b, t, 0), true)], dims: [{ kind: 'lin', key: 'b', a: [-b / 2, t / 2], b: [b / 2, t / 2], side: 'top', off: 1 }, { kind: 'lin', key: 't', a: [b / 2, -t / 2], b: [b / 2, t / 2], side: 'right', off: 1 }], notes: [],
      It: { value: (() => { const a = Math.max(b, t), c = Math.min(b, t); return a * c ** 3 * (1 / 3 - 0.21 * (c / a) * (1 - c ** 4 / (12 * a ** 4))); })(), method: 'Roark rectangle approximation' } }) },
  HEX: { id: 'HEX', fa: 'میلگرد شش‌گوش', en: 'Hexagonal bar', group: 'bar',
    params: [P('S', 'آچارخور (دو سطح موازی)', 'Across flats S', 30)],
    build: ({ S }) => { const R = S / Math.sqrt(3); const pts: Pt[] = [...Array(6)].map((_, i) => [R * Math.cos(i * Math.PI / 3), R * Math.sin(i * Math.PI / 3)] as Pt);
      return { loops: [orient(pts, true)], dims: [{ kind: 'lin', key: 'S', a: [R / 2, -S / 2], b: [R / 2, S / 2], side: 'right', off: 1 }], notes: ['S = distance across flats'] }; } },
};

export interface SectionResult { built: Built; props: SectionProps }
export function buildSection(familyId: string, p: Record<string, number>): SectionResult {
  const f = FAMILIES[familyId]; if (!f) throw new CalcError('family', 'خانواده مقطع ناشناخته است', 'Unknown family');
  for (const d of f.params) {
    const v = p[d.key];
    if (v === undefined || Number.isNaN(v) || !Number.isFinite(v)) throw new CalcError('nan', `مقدار «${d.fa}» نامعتبر است`, `${d.en} invalid`);
    if (v < 0 || (v === 0 && (d.min ?? 0) >= 0 && d.def > 0 && !['r', 'r1', 'r2', 'ro'].includes(d.key))) throw new CalcError('range', `«${d.fa}» باید مثبت باشد`, `${d.en} must be positive`);
  }
  f.checks?.(p);
  const built = f.build(p);
  const props = { ...sectionProps(built.loops), ...(built.exact ?? {}) };
  return { built, props };
}
