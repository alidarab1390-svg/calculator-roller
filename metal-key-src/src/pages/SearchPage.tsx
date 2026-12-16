import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useL } from '../store/settings';
import { Card, PageHead } from '../ui/kit';
import { SearchResults } from '../ui/SearchResults';

export default function SearchPage() {
  const L = useL(); const [sp, setSp] = useSearchParams(); const q = sp.get('q') ?? '';
  return <>
    <PageHead icon={<Search size={20} />} title={L('جستجو', 'Search')} />
    <input autoFocus className="input !h-12 text-base mb-4" placeholder={L('گرید، شماره متریال، نام بازار یا مقطع: 42CrMo4، MO40، 1.7225، IPE 200، SHS 100x100x5', 'Grade, number, market name or section')} value={q} onChange={e => setSp(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
    {q ? <Card pad={false}><SearchResults q={q} limit={40} /></Card> : <p className="muted">{L('نمونه: CK45، مو۴۰، VCN، ST37، 304L، HEB 200، Ø50، PIPE 4 SCH40', 'Try: CK45, VCN, ST37, 304L, HEB 200, Ø50, PIPE 4 SCH40')}</p>}
  </>;
}
