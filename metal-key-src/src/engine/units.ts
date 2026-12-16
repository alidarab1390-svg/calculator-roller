// Exact unit conversion factors to a base unit per quantity.
export type Qty = 'length' | 'area' | 'volume' | 'mass' | 'density' | 'stress' | 'force' | 'torque' | 'power' | 'temperature' | 'speed';
const g0 = 9.80665, lb = 0.45359237, inch = 0.0254;
export const UNITS: Record<Exclude<Qty, 'temperature'>, Record<string, number>> = {
  length: { mm: 1e-3, cm: 1e-2, m: 1, inch: inch, ft: 0.3048 },
  area: { 'mm²': 1e-6, 'cm²': 1e-4, 'm²': 1, 'in²': inch ** 2 },
  volume: { 'mm³': 1e-9, 'cm³': 1e-6, 'm³': 1, litre: 1e-3 },
  mass: { g: 1e-3, kg: 1, ton: 1000, lb },
  density: { 'kg/m³': 1, 'g/cm³': 1000, 'kg/dm³': 1000, 'lb/in³': lb / inch ** 3 },
  stress: { Pa: 1, kPa: 1e3, MPa: 1e6, GPa: 1e9, bar: 1e5, psi: lb * g0 / inch ** 2, ksi: 1000 * lb * g0 / inch ** 2, 'kgf/mm²': g0 * 1e6 },
  force: { N: 1, kN: 1e3, kgf: g0, tonf: 1000 * g0, lbf: lb * g0 },
  torque: { 'N·mm': 1e-3, 'N·m': 1, 'kN·m': 1e3, 'kgf·m': g0 },
  power: { W: 1, kW: 1e3, 'HP (mech.)': 745.69987158227022, 'hp (metric)': 735.49875 },
  speed: { 'm/s': 1, 'm/min': 1 / 60, 'km/h': 1 / 3.6 },
};
export function convert(q: Qty, v: number, from: string, to: string): number {
  if (q === 'temperature') {
    const k = from === '°C' ? v + 273.15 : from === '°F' ? (v - 32) * 5 / 9 + 273.15 : v;
    if (k < 0) throw new Error('Below absolute zero');
    return to === '°C' ? k - 273.15 : to === '°F' ? (k - 273.15) * 9 / 5 + 32 : k;
  }
  const t = UNITS[q]; return v * t[from] / t[to];
}
/** rpm ↔ surface speed for a diameter in mm. */
export const rpmToSurface = (rpm: number, Dmm: number) => Math.PI * Dmm * rpm / 1000; // m/min
export const surfaceToRpm = (vc: number, Dmm: number) => vc * 1000 / (Math.PI * Dmm);
