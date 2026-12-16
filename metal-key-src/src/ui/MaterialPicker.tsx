import { MATERIALS } from '../data';
import { useL } from '../store/settings';
export const GENERIC = [
  { id: 'g-steel', fa: 'فولاد عمومی (۷۸۵۰)', en: 'Generic steel (7850)', rho: 7850, finish: 'carbon' },
  { id: 'g-ss', fa: 'استیل آستنیتی عمومی (۸۰۰۰)', en: 'Generic austenitic SS (8000)', rho: 8000, finish: 'brushed' },
  { id: 'g-al', fa: 'آلومینیوم عمومی (۲۷۰۰)', en: 'Generic aluminium (2700)', rho: 2700, finish: 'aluminium' },
  { id: 'g-ci', fa: 'چدن عمومی (۷۲۰۰)', en: 'Generic cast iron (7200)', rho: 7200, finish: 'castiron' },
  { id: 'g-cu', fa: 'مس (۸۹۶۰)', en: 'Copper (8960)', rho: 8960, finish: 'copper' },
  { id: 'g-br', fa: 'برنج (۸۵۰۰)', en: 'Brass (8500)', rho: 8500, finish: 'brass' },
  { id: 'custom', fa: 'چگالی دستی', en: 'Custom density', rho: 7850, finish: 'carbon' },
];
export function MaterialPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const L = useL();
  return <select className="input" value={value} onChange={e => onChange(e.target.value)}>
    <optgroup label={L('عمومی', 'Generic')}>{GENERIC.map(g => <option key={g.id} value={g.id}>{L(g.fa, g.en)}</option>)}</optgroup>
    <optgroup label={L('گریدهای بانک', 'Database grades')}>{MATERIALS.filter(m => m.density).map(m => <option key={m.id} value={m.id}>{m.name} ({m.density!.value})</option>)}</optgroup>
  </select>;
}
export function densityOf(id: string, custom: number) { if (id === 'custom') return custom; const g = GENERIC.find(x => x.id === id); if (g) return g.rho; return MATERIALS.find(m => m.id === id)?.density?.value ?? 7850; }
export function familyOf(id: string) { return MATERIALS.find(m => m.id === id)?.family; }
