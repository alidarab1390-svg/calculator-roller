import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
export function useLive<T>(fn: () => Promise<T> | T, deps: unknown[] = [], init?: T): T | undefined {
  const [v, setV] = useState<T | undefined>(init);
  useEffect(() => { const sub = liveQuery(fn).subscribe({ next: setV, error: () => {} }); return () => sub.unsubscribe(); }, deps); // eslint-disable-line
  return v;
}
