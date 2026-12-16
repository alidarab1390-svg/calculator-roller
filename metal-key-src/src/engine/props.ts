// Closed-form section properties (mm units).
import { CalcError, pos } from './validate';
export const rectI = (B: number, H: number) => ({ A: pos(B, 'B') * pos(H, 'H'), Ix: B * H ** 3 / 12, Iy: H * B ** 3 / 12 });
export const circleI = (D: number) => ({ A: Math.PI * pos(D, 'D') ** 2 / 4, I: Math.PI * D ** 4 / 64, Jp: Math.PI * D ** 4 / 32 });
export const tubeI = (D: number, d: number) => {
  pos(D, 'D'); if (d < 0 || d >= D) throw new CalcError('geom', 'قطر داخلی نامعتبر است', 'Invalid inside diameter');
  return { A: Math.PI * (D * D - d * d) / 4, I: Math.PI * (D ** 4 - d ** 4) / 64, Jp: Math.PI * (D ** 4 - d ** 4) / 32 };
};
export const sectionModulus = (I: number, c: number) => pos(I, 'I') / pos(c, 'c');
export const gyration = (I: number, A: number) => Math.sqrt(pos(I, 'I') / pos(A, 'A'));
export const parallelAxis = (Ic: number, A: number, d: number) => Ic + A * d * d;
