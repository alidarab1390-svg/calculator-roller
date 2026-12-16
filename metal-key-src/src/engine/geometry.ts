// Polygon-based section property engine (Green's theorem). Units: mm.
// A section is a list of closed loops; material loops are CCW (+), holes CW (−).
export type Pt = [number, number];
export type Loop = Pt[];

export function signedArea(l: Loop) {
  let s = 0;
  for (let i = 0; i < l.length; i++) { const [x0, y0] = l[i], [x1, y1] = l[(i + 1) % l.length]; s += x0 * y1 - x1 * y0; }
  return s / 2;
}
export const orient = (l: Loop, ccw: boolean) => ((signedArea(l) > 0) === ccw ? l : [...l].reverse());

/** Arc points from angle a0 to a1 (radians), inclusive, n segments. */
export function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 24): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
}
export const circleLoop = (cx: number, cy: number, r: number, n = 180): Loop => arc(cx, cy, r, 0, 2 * Math.PI, n).slice(0, -1);

export interface Moments { A: number; Sx: number; Sy: number; Ixx: number; Iyy: number; Ixy: number }
export function loopMoments(l: Loop): Moments {
  let A = 0, Sx = 0, Sy = 0, Ixx = 0, Iyy = 0, Ixy = 0;
  for (let i = 0; i < l.length; i++) {
    const [x0, y0] = l[i], [x1, y1] = l[(i + 1) % l.length];
    const c = x0 * y1 - x1 * y0;
    A += c; Sy += (x0 + x1) * c; Sx += (y0 + y1) * c;
    Ixx += (y0 * y0 + y0 * y1 + y1 * y1) * c; Iyy += (x0 * x0 + x0 * x1 + x1 * x1) * c;
    Ixy += (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0) * c;
  }
  return { A: A / 2, Sx: Sx / 6, Sy: Sy / 6, Ixx: Ixx / 12, Iyy: Iyy / 12, Ixy: Ixy / 24 };
}
export const addM = (a: Moments, b: Moments, k = 1): Moments => ({
  A: a.A + k * b.A, Sx: a.Sx + k * b.Sx, Sy: a.Sy + k * b.Sy, Ixx: a.Ixx + k * b.Ixx, Iyy: a.Iyy + k * b.Iyy, Ixy: a.Ixy + k * b.Ixy,
});
export const ZERO: Moments = { A: 0, Sx: 0, Sy: 0, Ixx: 0, Iyy: 0, Ixy: 0 };
export const sumMoments = (loops: Loop[]) => loops.reduce((m, l) => addM(m, loopMoments(l)), ZERO);

/** Sutherland–Hodgman clip of a loop against half-plane a·x + b·y >= c. Area integrals stay exact for concave loops. */
export function clipHalf(l: Loop, a: number, b: number, c: number): Loop {
  const out: Loop = []; const f = (p: Pt) => a * p[0] + b * p[1] - c;
  for (let i = 0; i < l.length; i++) {
    const P = l[i], Q = l[(i + 1) % l.length], fp = f(P), fq = f(Q);
    if (fp >= 0) out.push(P);
    if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
  }
  return out;
}
/** Intersection of loop with a CONVEX clip loop (CCW). */
export function clipConvex(l: Loop, clip: Loop): Loop {
  let out = l; const c = orient(clip, true);
  for (let i = 0; i < c.length && out.length; i++) {
    const [x0, y0] = c[i], [x1, y1] = c[(i + 1) % c.length];
    const a = -(y1 - y0), b = x1 - x0; out = clipHalf(out, a, b, a * x0 + b * y0);
  }
  return out;
}

export function bbox(loops: Loop[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of loops) for (const [x, y] of l) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
const perim = (l: Loop) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);

export interface SectionProps {
  A: number; Cx: number; Cy: number; Ix: number; Iy: number; Ixy: number;
  I1: number; I2: number; alpha: number; ix: number; iy: number;
  Wx: number; Wy: number; Wplx: number; Wply: number; perimeterOuter: number; perimeterTotal: number;
  bbox: ReturnType<typeof bbox>;
}

function plasticModulus(loops: Loop[], axis: 'x' | 'y', A: number) {
  // find the equal-area axis by bisection, then Wpl = |S_above| + |S_below| about that axis
  const bb = bbox(loops); let lo = axis === 'x' ? bb.y0 : bb.x0, hi = axis === 'x' ? bb.y1 : bb.x1;
  const part = (c: number) => sumMoments(loops.map(l => axis === 'x' ? clipHalf(l, 0, 1, c) : clipHalf(l, 1, 0, c)).filter(l => l.length > 2));
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (part(m).A > A / 2) lo = m; else hi = m; }
  const c = (lo + hi) / 2, up = part(c), dn = addM(sumMoments(loops), up, -1);
  const fm = (m: Moments) => (axis === 'x' ? m.Sx - m.A * c : m.Sy - m.A * c);
  return Math.abs(fm(up)) + Math.abs(fm(dn));
}

export function sectionProps(loops: Loop[]): SectionProps {
  const m = sumMoments(loops);
  if (!(m.A > 0)) throw new Error('Section area must be positive');
  const Cx = m.Sy / m.A, Cy = m.Sx / m.A;
  const Ix = m.Ixx - m.A * Cy * Cy, Iy = m.Iyy - m.A * Cx * Cx, Ixy = m.Ixy - m.A * Cx * Cy;
  const avg = (Ix + Iy) / 2, R = Math.sqrt(((Ix - Iy) / 2) ** 2 + Ixy ** 2);
  const bb = bbox(loops);
  const cy = Math.max(bb.y1 - Cy, Cy - bb.y0), cx = Math.max(bb.x1 - Cx, Cx - bb.x0);
  const outer = loops.filter(l => signedArea(l) > 0);
  return {
    A: m.A, Cx, Cy, Ix, Iy, Ixy, I1: avg + R, I2: avg - R,
    alpha: Math.abs(Ixy) < 1e-9 * (Ix + Iy) ? 0 : 0.5 * Math.atan2(-2 * Ixy, Ix - Iy),
    ix: Math.sqrt(Ix / m.A), iy: Math.sqrt(Iy / m.A), Wx: Ix / cy, Wy: Iy / cx,
    Wplx: plasticModulus(loops, 'x', m.A), Wply: plasticModulus(loops, 'y', m.A),
    perimeterOuter: outer.reduce((s, l) => s + perim(l), 0), perimeterTotal: loops.reduce((s, l) => s + perim(l), 0), bbox: bb,
  };
}
