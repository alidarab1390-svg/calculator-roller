// Small schematic icons for quick-access cards (pure SVG line art).
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' as const };
export const MINI: Record<string, JSX.Element> = {
  key: <svg viewBox="0 0 48 32" width="48" height="32"><path {...s} d="M24 3 37 10.5v15L24 33 11 25.5v-15Z" transform="translate(0 -2)" /><path {...s} d="M18 22 24 8l6 14M20.5 17h7" /></svg>,
  eq: <svg viewBox="0 0 48 32" width="48" height="32"><rect {...s} x="3" y="8" width="16" height="16" rx="2" /><rect {...s} x="29" y="8" width="16" height="16" rx="2" /><path {...s} d="M21 13h6M21 19h6" /></svg>,
  weight: <svg viewBox="0 0 48 32" width="48" height="32"><path {...s} d="M14 28h20l-4-16H18Z" /><circle {...s} cx="24" cy="8" r="3" /></svg>,
  chem: <svg viewBox="0 0 48 32" width="48" height="32">{[6, 12, 18, 24].map((y, i) => <rect key={i} x="6" y={y} width={[30, 18, 34, 10][i]} height="3.5" rx="1" fill="currentColor" opacity={0.35 + i * 0.15} />)}</svg>,
  sections: <svg viewBox="0 0 48 32" width="48" height="32"><path {...s} d="M4 6h14M4 26h14M11 6v20M26 6h8v20h-8M38 6v20h7" /></svg>,
  price: <svg viewBox="0 0 48 32" width="48" height="32"><path {...s} d="M6 26 16 16l7 6 13-14" /><path {...s} d="M30 8h6v6" /></svg>,
  compare: <svg viewBox="0 0 48 32" width="48" height="32"><path {...s} d="M6 26V12M14 26V6M22 26v-9M30 26V9M38 26V15" /></svg>,
  scan: <svg viewBox="0 0 48 32" width="48" height="32"><path {...s} d="M6 10V5h6M36 5h6v5M42 22v5h-6M12 27H6v-5M12 16h24" /></svg>,
};
