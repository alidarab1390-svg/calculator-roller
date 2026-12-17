export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="ASAROLL METAL KEY">
      <defs><linearGradient id="mkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C77DB0" /><stop offset=".55" stopColor="rgb(var(--acc))" /><stop offset="1" stopColor="#4A203B" /></linearGradient></defs>
      <path d="M32 4 56.25 18v28L32 60 7.75 46V18Z" stroke="url(#mkg)" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M20.5 45 32 16l11.5 29" stroke="rgb(var(--tx))" strokeWidth="4.2" strokeLinecap="square" />
      <path d="M23.2 36.5h17.6" stroke="rgb(var(--acc))" strokeWidth="2.2" /><path d="M23.2 33.2v6.6M40.8 33.2v6.6" stroke="rgb(var(--acc))" strokeWidth="1.8" />
      <path d="M35.5 45h6v4h-2.2v2.4h-1.6V49h-2.2Z" fill="url(#mkg)" />
    </svg>
  );
}

import wordmark from '../assets/asaroll-wordmark.png';
import { ASAROLL_URL } from '../store/settings';
/** Company wordmark (from the owner-supplied logo). Rendered as a CSS mask so it takes the brand colour
 *  in light theme and a light lavender in dark theme; aspect ratio 800×190. */
export function AsarollWordmark({ height = 20, className = '', link = false }: { height?: number; className?: string; link?: boolean }) {
  if (link) return <a href={ASAROLL_URL} target="_blank" rel="noopener noreferrer" title="www.asaroll.com" className="inline-flex shrink-0 hover:opacity-80 transition-opacity"><AsarollWordmark height={height} className={className} /></a>;
  return <span role="img" aria-label="ASAROLL" className={`inline-block shrink-0 brand-mark ${className}`}
    style={{ height, width: Math.round(height * 800 / 190), WebkitMaskImage: `url(${wordmark})`, maskImage: `url(${wordmark})` }} />;
}
