import { useLocation } from 'react-router-dom';
import { useSettings, useL } from '../store/settings';
import { NAV } from '../nav';
import { DB_VERSION } from '../data';
import { AsarollWordmark } from './Logo';

/** Letterhead and footer that appear only on printed / PDF output, laid out like the ASAROLL roller-standards
 *  printouts: logo + company block on a RAL 4007 rule, report title and date, and a footer credit line.
 *  Contact fields come from Settings; empty fields are simply left out (nothing is invented). */
export function PrintHeader() {
  const s = useSettings(); const L = useL(); const loc = useLocation();
  const n = NAV.find(x => x.to !== '/' && (loc.pathname === x.to || loc.pathname.startsWith(x.to + '/')));
  const title = loc.pathname.startsWith('/m/') ? L('برگه داده متریال', 'Material data sheet') : loc.pathname.startsWith('/section/') ? L('برگه مشخصات مقطع', 'Section data sheet') : n ? L(n.fa, n.en) : 'ASAROLL METAL KEY';
  const date = new Date().toLocaleDateString(s.lang === 'fa' ? 'fa-IR' : 'en-GB');
  const contact = [s.website && ['🌐', s.website], s.phone && [L('تلفن', 'Tel'), s.phone], s.email && ['✉', s.email]].filter(Boolean) as string[][];
  return (
    <div className="print-only print-head">
      <div className="ph-row">
        <div className="ph-brand">{s.showLogo && <AsarollWordmark height={30} />}
          <div className="ph-co"><b>{s.company || 'آسارول'}</b>{s.companyEn && <span className="ltr">{s.companyEn}</span>}{s.address && <span>{s.address}</span>}</div></div>
        <div className="ph-contact">{contact.map(([k, v]) => <div key={k}><span>{k}</span> <bdi className="ltr">{v}</bdi></div>)}</div>
      </div>
      {s.products && <div className="ph-prod">{s.products}</div>}
      <div className="ph-title"><h2>{title}</h2><span>{date} · ASAROLL METAL KEY · {L('بانک', 'DB')} {DB_VERSION}</span></div>
    </div>
  );
}
/** Chromium (Chrome / Edge on Windows, Android, Linux, macOS) supports @page margin boxes, so the footer is repeated
 *  in the bottom page margin with page numbers and never overlaps content. Other engines print it once after the content. */
const MARGIN_BOXES = typeof navigator !== 'undefined' && /Chrome\/|Chromium\/|Edg\//.test(navigator.userAgent) && !/CriOS|FxiOS/.test(navigator.userAgent);
const cssStr = (t: string) => '"' + t.replace(/[\\"]/g, ' ').replace(/[\r\n]+/g, ' ') + '"';
export function PrintFooter() {
  const s = useSettings(); const L = useL();
  const line1 = [s.company || 'ASAROLL', s.website, s.phone, s.email].filter(Boolean).join(' · ');
  const note = L('مقادیر «تأییدنشده» پیش از استفاده باید با متن رسمی استاندارد و گواهی کارخانه تطبیق داده شوند.', 'Values marked unverified must be checked against the official standard and mill certificate.');
  return <>
    {MARGIN_BOXES && <style>{`@media print { @page { @bottom-right { content: ${cssStr(line1 + (s.reportFooter ? '  —  ' + s.reportFooter : ''))}; font: 600 8.5px Vazirmatn, Tahoma, sans-serif; color: #4A203B; border-top: 1px solid #ddd0e2; vertical-align: top; padding-top: 3mm; direction: rtl; }
      @bottom-left { content: counter(page) " / " counter(pages); font: 8.5px Tahoma, sans-serif; color: #6b5a70; border-top: 1px solid #ddd0e2; vertical-align: top; padding-top: 3mm; } }
      .print-foot { display: none !important; } }`}</style>}
    <div className="print-only print-foot">
      <span>{line1}{s.reportFooter ? ' — ' + s.reportFooter : ''}</span>
      <span>{note}</span>
    </div>
  </>;
}
