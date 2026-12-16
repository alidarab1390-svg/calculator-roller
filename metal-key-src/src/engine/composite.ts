// Composite sections from convex primitives (material or hole) — overlaps are never double counted.
// Region = (∪ adds) \ (∪ holes). Moments by inclusion–exclusion over intersections of convex sets (each intersection is convex).
import { addM, bbox, clipConvex, clipHalf, loopMoments, orient, ZERO, type Loop, type Moments } from './geometry';
import { CalcError } from './validate';

export interface Term { loop: Loop; sign: number }
const MAX = 12;

function ie(sets: Loop[], base: Loop | null, sign: number, out: Term[]) {
  const n = sets.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    let cur: Loop | null = base; let k = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) { k++; cur = cur ? clipConvex(cur, sets[i]) : orient(sets[i], true); if (!cur || cur.length < 3) break; }
    if (cur && cur.length >= 3) out.push({ loop: cur, sign: sign * (k % 2 ? 1 : -1) });
  }
}

/** Signed convex terms whose summed moments equal the region's moments exactly. */
export function compositeTerms(adds: Loop[], holes: Loop[]): Term[] {
  if (!adds.length) throw new CalcError('noadd', 'حداقل یک ناحیه ماده لازم است', 'At least one material region is required');
  if (adds.length + holes.length > MAX) throw new CalcError('many', `حداکثر ${MAX} شکل پشتیبانی می‌شود`, `At most ${MAX} shapes supported`);
  const A = adds.map(l => orient(l, true)), H = holes.map(l => orient(l, true));
  const terms: Term[] = [];
  ie(A, null, 1, terms);
  // subtract M(U_A ∩ U_H) = Σ_{S⊆H} (-1)^{|S|+1} M(∩H_S ∩ U_A), and M(K ∩ U_A) = Σ_{T⊆A} (-1)^{|T|+1} M(K ∩ ∩A_T)
  for (let mask = 1; mask < 1 << H.length; mask++) {
    let K: Loop | null = null; let k = 0;
    for (let j = 0; j < H.length; j++) if (mask & (1 << j)) { k++; K = K ? clipConvex(K, H[j]) : H[j]; if (K.length < 3) break; }
    if (!K || K.length < 3) continue;
    ie(A, K, -(k % 2 ? 1 : -1), terms);
  }
  return terms.filter(t => Math.abs(loopMoments(t.loop).A) > 1e-12);
}

const sumT = (terms: Term[], f: (l: Loop) => Loop = l => l) => terms.reduce((m, t) => { const l = f(t.loop); return l.length > 2 ? addM(m, loopMoments(l), t.sign) : m; }, ZERO as Moments);

export function compositeProps(adds: Loop[], holes: Loop[]) {
  const terms = compositeTerms(adds, holes); const m = sumT(terms);
  if (!(m.A > 1e-9)) throw new CalcError('area', 'مساحت خالص صفر یا منفی است (سوراخ‌ها کل ماده را حذف کرده‌اند)', 'Net area is not positive');
  const Cx = m.Sy / m.A, Cy = m.Sx / m.A;
  const Ix = m.Ixx - m.A * Cy * Cy, Iy = m.Iyy - m.A * Cx * Cx, Ixy = m.Ixy - m.A * Cx * Cy;
  const avg = (Ix + Iy) / 2, R = Math.sqrt(((Ix - Iy) / 2) ** 2 + Ixy ** 2);
  const bb = bbox(adds); const cy = Math.max(bb.y1 - Cy, Cy - bb.y0), cx = Math.max(bb.x1 - Cx, Cx - bb.x0);
  const plastic = (axis: 'x' | 'y') => {
    const cut = (c: number) => (l: Loop) => (axis === 'x' ? clipHalf(l, 0, 1, c) : clipHalf(l, 1, 0, c));
    let lo = axis === 'x' ? bb.y0 : bb.x0, hi = axis === 'x' ? bb.y1 : bb.x1;
    for (let i = 0; i < 60; i++) { const c = (lo + hi) / 2; if (sumT(terms, cut(c)).A > m.A / 2) lo = c; else hi = c; }
    const c = (lo + hi) / 2, up = sumT(terms, cut(c)), dn = addM(m, up, -1);
    const fm = (q: Moments) => (axis === 'x' ? q.Sx - q.A * c : q.Sy - q.A * c);
    return Math.abs(fm(up)) + Math.abs(fm(dn));
  };
  const grossA = adds.reduce((s, l) => s + Math.abs(loopMoments(l).A), 0);
  return { A: m.A, grossA, overlapOrHoles: grossA - m.A, Cx, Cy, Ix, Iy, Ixy, I1: avg + R, I2: avg - R, alpha: Math.abs(Ixy) < 1e-9 * (Ix + Iy) ? 0 : 0.5 * Math.atan2(-2 * Ixy, Ix - Iy),
    ix: Math.sqrt(Ix / m.A), iy: Math.sqrt(Iy / m.A), Wx: Ix / cy, Wy: Iy / cx, Wplx: plastic('x'), Wply: plastic('y'), bbox: bb, terms: terms.length };
}
