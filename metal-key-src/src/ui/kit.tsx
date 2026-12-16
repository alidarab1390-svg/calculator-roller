import { ReactNode, useState } from 'react';
import { Check, Copy, Info } from 'lucide-react';
import { STATUS_META, type Status } from '../data/types';
import { useL } from '../store/settings';
import { copy } from './format';

export const Card = ({ children, className = '', title, actions, pad = true }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode; pad?: boolean }) => (
  <section className={`card ${className}`}>
    {(title || actions) && <header className="flex items-center justify-between gap-2 px-4 pt-3 pb-2"><h3 className="h2">{title}</h3><div className="flex gap-1">{actions}</div></header>}
    <div className={pad ? 'px-4 pb-4 pt-1' : ''}>{children}</div>
  </section>
);
const TONES = { ok: 'text-ok border-ok/30 bg-ok/10', acc: 'text-acc border-acc/30 bg-acc/10', warn: 'text-warn border-warn/30 bg-warn/10', bad: 'text-bad border-bad/30 bg-bad/10', steel: 'text-steel border-steel/30 bg-steel/10' };
export const Chip = ({ tone = 'steel', children, title }: { tone?: keyof typeof TONES; children: ReactNode; title?: string }) => <span title={title} className={`chip ${TONES[tone]}`}>{children}</span>;
export function StatusChip({ s, short }: { s: Status; short?: boolean }) {
  const L = useL(); const m = STATUS_META[s];
  const label = L(m.fa, m.en);
  return <Chip tone={m.tone} title={label}>{short ? label.split(' — ')[0] : label}</Chip>;
}
export const Code = ({ children, className = '' }: { children: ReactNode; className?: string }) => <bdi className={`code ${className}`}>{children}</bdi>;
export function CopyBtn({ text, small }: { text: string; small?: boolean }) {
  const [ok, setOk] = useState(false);
  return <button aria-label="copy" className={`btn-ghost ${small ? '!h-7 !px-1.5 !min-w-0' : ''}`} onClick={() => { copy(text); setOk(true); setTimeout(() => setOk(false), 1200); }}>{ok ? <Check size={14} className="text-ok" /> : <Copy size={14} />}</button>;
}
export function Field({ label, unit, value, onChange, step = 'any', min, hint, error, type = 'number', className = '' }: {
  label: ReactNode; unit?: string; value: string | number; onChange: (v: string) => void; step?: string; min?: number; hint?: string; error?: string; type?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label flex items-center gap-1">{label}{hint && <span title={hint}><Info size={12} /></span>}</span>
      <div className="relative">
        <input className={`input num ${unit ? 'pe-14' : ''} ${error ? '!border-bad' : ''}`} dir="ltr" inputMode={type === 'number' ? 'decimal' : undefined} type={type} step={step} min={min} value={value} onChange={e => onChange(e.target.value)} />
        {unit && <span className="absolute inset-y-0 end-3 flex items-center text-xs text-tx2 pointer-events-none code">{unit}</span>}
      </div>
      {error && <span className="text-[11px] text-bad mt-1 block">{error}</span>}
    </label>
  );
}
export function Select<T extends string>({ label, value, onChange, options, className = '' }: { label?: ReactNode; value: T; onChange: (v: T) => void; options: { v: T; l: ReactNode }[]; className?: string }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <select className="input" value={value} onChange={e => onChange(e.target.value as T)}>{options.map(o => <option key={o.v} value={o.v}>{typeof o.l === 'string' ? o.l : o.v}</option>)}</select>
    </label>
  );
}
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { v: T; l: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto scroll-thin border-b border-line no-print" role="tablist">
      {tabs.map(t => <button key={t.v} role="tab" aria-selected={value === t.v} onClick={() => onChange(t.v)}
        className={`px-3 h-10 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${value === t.v ? 'border-acc text-tx font-medium' : 'border-transparent text-tx2 hover:text-tx'}`}>{t.l}</button>)}
    </div>
  );
}
export const Empty = ({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4 gap-2">
    <div className="text-tx2 opacity-70">{icon}</div><div className="font-medium">{title}</div>{text && <p className="muted max-w-md">{text}</p>}{action}
  </div>
);
export const Note = ({ tone = 'warn', children }: { tone?: 'warn' | 'acc' | 'bad'; children: ReactNode }) => (
  <div className={`rounded-lg border px-3 py-2 text-xs leading-6 ${tone === 'warn' ? 'border-warn/30 bg-warn/5 text-tx' : tone === 'bad' ? 'border-bad/30 bg-bad/5' : 'border-acc/30 bg-acc/5'}`}>{children}</div>
);
export const KV = ({ k, v, unit, mono = true }: { k: ReactNode; v: ReactNode; unit?: string; mono?: boolean }) => (
  <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-line/50 last:border-0 text-sm">
    <span className="text-tx2">{k}</span><span className={mono ? 'num ltr' : ''}>{v}{unit && <span className="text-tx2 text-xs ms-1 code">{unit}</span>}</span>
  </div>
);
export const PageHead = ({ title, sub, actions, icon }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; icon?: ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
    <div className="flex items-center gap-3">{icon && <div className="w-10 h-10 rounded-lg bg-acc/10 text-acc grid place-items-center">{icon}</div>}<div><h1 className="h1">{title}</h1>{sub && <p className="muted mt-0.5">{sub}</p>}</div></div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);
