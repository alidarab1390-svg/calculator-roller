import { Link } from 'react-router-dom';
import { FileText, Download } from 'lucide-react';
import { MATERIALS, PROFILES, DB_VERSION } from '../data';
import { useL } from '../store/settings';
import { Card, Chip, Note, PageHead } from '../ui/kit';
import { downloadText, toCSV } from '../ui/format';
import { sortEls, limitText } from '../ui/materialBits';
import { STATUS_META } from '../data/types';

export default function Reports() {
  const L = useL();
  const matCSV = () => { const els = sortEls([...new Set(MATERIALS.flatMap(m => Object.keys(m.chem?.limits ?? {})))]);
    downloadText(`materials-${DB_VERSION}.csv`, toCSV([['id', 'name', 'family', 'designations', 'density kg/m3', 'chem basis', 'chem status', 'source', ...els], ...MATERIALS.map(m => [m.id, m.name, m.family, m.designations.map(d => `${d.sys}:${d.value}`).join('; '), m.density?.value, m.chem?.basis, m.chem ? STATUS_META[m.chem.status].en : 'missing', m.chem?.source, ...els.map(e => m.chem?.limits[e] ? limitText(m.chem.limits[e]) : '')])]), 'text/csv'); };
  const profCSV = () => downloadText(`profiles-${DB_VERSION}.csv`, toCSV([['series', 'name', 'family', 'params', 'catalogue kg/m'], ...PROFILES.map(p => [p.series, p.name, p.family, Object.entries(p.params).map(([k, v]) => `${k}=${v}`).join(' '), p.catMass])]), 'text/csv');
  const rows: [string, string, string, string][] = [
    [L('برگه داده متریال', 'Material datasheet'), 'PDF (چاپ) · CSV', '/materials', L('در صفحه هر گرید: دکمه PDF و CSV', 'On each grade page')],
    [L('جدول ابعاد و خواص مقطع', 'Section table'), 'CSV · SVG · PDF', '/sections', L('در صفحه هر مقطع', 'On each section page')],
    [L('مقطع سفارشی', 'Custom section'), 'CSV', '/custom', ''],
    [L('محاسبه قیمت', 'Price calculation'), 'PDF (چاپ)', '/price', ''],
    [L('نقشه برش', 'Cutting plan'), 'CSV · PDF', '/cutting', ''],
    [L('BOM غلتک', 'Roller BOM'), 'CSV', '/asaroll', ''],
    [L('پروژه / پیشنهاد قیمت', 'Project / quotation'), 'CSV · PDF', '/projects', ''],
    [L('قیمت‌ها و تأمین‌کنندگان', 'Prices & suppliers'), 'CSV', '/prices', ''],
    [L('پشتیبان کامل داده‌های شخصی', 'Full personal backup'), 'JSON', '/settings', ''],
  ];
  return <>
    <PageHead icon={<FileText size={20} />} title={L('گزارش‌ها و خروجی‌ها', 'Reports & exports')} />
    <div className="grid lg:grid-cols-2 gap-4">
      <Card title={L('خروجی ماژول‌ها', 'Module exports')} pad={false}><table className="tbl"><thead><tr><th>{L('گزارش', 'Report')}</th><th>{L('قالب', 'Format')}</th><th /></tr></thead>
        <tbody>{rows.map(r => <tr key={r[0]}><td>{r[0]}{r[3] && <div className="text-[11px] text-tx2">{r[3]}</div>}</td><td><Chip tone="steel">{r[1]}</Chip></td><td><Link className="text-acc text-sm" to={r[2]}>{L('باز کردن', 'Open')}</Link></td></tr>)}</tbody></table></Card>
      <div className="space-y-4">
        <Card title={L('خروجی بانک اطلاعات برنامه', 'Built-in database export')}>
          <div className="flex flex-wrap gap-2"><button className="btn-outline" onClick={matCSV}><Download size={15} />{L('متریال‌ها', 'Materials')} CSV</button><button className="btn-outline" onClick={profCSV}><Download size={15} />{L('پروفیل‌ها', 'Profiles')} CSV</button></div>
          <p className="text-[11px] text-tx2 mt-2">{L(`نسخه بانک: ${DB_VERSION}. ستون وضعیت داده در خروجی حفظ شده است.`, `DB version ${DB_VERSION}. Data status is included.`)}</p>
        </Card>
        <Note tone="warn">{L('خروجی PDF از طریق «چاپ ← ذخیره به PDF» مرورگر ساخته می‌شود تا فونت فارسی درست نمایش داده شود. خروجی Excel به‌صورت CSV با کدگذاری UTF-8 است که در Excel باز می‌شود؛ فایل XLSX بومی در این نسخه ساخته نمی‌شود. برای جلوگیری از تزریق فرمول، خانه‌هایی که با = + - @ شروع می‌شوند با پیشوند امن ذخیره می‌شوند.', 'PDF via browser print; Excel via UTF-8 CSV (no native XLSX). Formula injection is neutralised.')}</Note>
      </div>
    </div>
  </>;
}
