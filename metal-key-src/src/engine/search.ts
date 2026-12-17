// Material / section search: normalisation + controlled fuzzy matching with an explanation for every hit.
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹', AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function normalize(s: string): string {
  let r = s.normalize('NFKC').toLowerCase();
  r = r.replace(/[۰-۹]/g, d => String(FA_DIGITS.indexOf(d))).replace(/[٠-٩]/g, d => String(AR_DIGITS.indexOf(d)));
  r = r.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/[ً-ٟ]/g, '');
  r = r.replace(/[‌‍\s\-_./,×x*()'"]+/g, (m) => (/[×x*]/.test(m) && m.trim().length === 1 ? 'x' : ''));
  return r;
}
/** Damerau–Levenshtein (optimal string alignment) with early exit. */
export function editDistance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

export type MatchKind = 'exact' | 'alias' | 'prefix' | 'contains' | 'fuzzy' | 'family';
export interface Hit<T> { item: T; score: number; kind: MatchKind; matched: string }
export interface Indexed<T> { item: T; keys: { text: string; alias: boolean; kw?: boolean }[] }

/** kw = generic family keyword (e.g. 'استیل', 'لوله'): matches only whole word or a prefix of ≥ 3 chars, ranked below names. */
export function buildIndex<T>(items: T[], keysOf: (t: T) => { text: string; alias?: boolean; kw?: boolean }[]): Indexed<T>[] {
  return items.map(item => ({ item, keys: keysOf(item).map(k => ({ text: normalize(k.text), alias: !!k.alias, kw: !!k.kw })).filter(k => k.text) }));
}
export function search<T>(index: Indexed<T>[], query: string, limit = 30): Hit<T>[] {
  const q = normalize(query); if (!q) return [];
  const hits: Hit<T>[] = [];
  for (const e of index) {
    let best: Hit<T> | null = null;
    const consider = (h: Hit<T>) => { if (!best || h.score > best.score) best = h; };
    for (const k of e.keys) {
      if (k.kw) { if (k.text === q || (q.length >= 3 && k.text.startsWith(q))) consider({ item: e.item, score: k.text === q ? 70 : 62, kind: 'family', matched: k.text }); continue; }
      if (k.text === q) consider({ item: e.item, score: k.alias ? 95 : 100, kind: k.alias ? 'alias' : 'exact', matched: k.text });
      else if (k.text.startsWith(q)) consider({ item: e.item, score: 80 - Math.min(20, k.text.length - q.length), kind: 'prefix', matched: k.text });
      else if (q.length >= 3 && k.text.includes(q)) consider({ item: e.item, score: 60 - Math.min(20, k.text.length - q.length), kind: 'contains', matched: k.text });
      else if (q.length >= 4) {
        const max = q.length >= 8 ? 2 : 1;
        const dist = editDistance(q, k.text, max);
        if (dist <= max) consider({ item: e.item, score: 50 - dist * 10, kind: 'fuzzy', matched: k.text });
      }
    }
    if (best) hits.push(best);
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
