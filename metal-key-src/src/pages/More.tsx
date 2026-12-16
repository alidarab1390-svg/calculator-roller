import { Link } from 'react-router-dom';
import { NAV } from '../nav';
import { useL } from '../store/settings';
import { PageHead } from '../ui/kit';

export default function More() {
  const L = useL();
  const groups: [string, string, string][] = [['material', 'متریال', 'Materials'], ['section', 'مقاطع', 'Sections'], ['calc', 'محاسبات', 'Calculations'], ['doc', 'اسناد و تصویر', 'Documents'], ['data', 'داده‌های من', 'My data']];
  return <>
    <PageHead title={L('همه بخش‌ها', 'All modules')} />
    {groups.map(([g, fa, en]) => <section key={g} className="mb-5"><h2 className="text-xs text-tx2 mb-2">{L(fa, en)}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{NAV.filter(n => n.group === g).map(n => <Link key={n.to} to={n.to} className="card p-3 flex items-center gap-2.5 hover:border-acc min-h-[56px]"><n.icon size={18} className="text-acc shrink-0" /><span className="text-sm leading-5">{L(n.fa, n.en)}</span></Link>)}</div></section>)}
    <Link to="/widget" className="btn-outline">{L('حالت ابزارک (مینی)', 'Mini widget mode')}</Link>
  </>;
}
