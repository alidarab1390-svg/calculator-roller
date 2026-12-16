// Single-file (file://) build: service workers are unavailable, so registration is a no-op.
import { useState } from 'react';
export function useRegisterSW(_?: unknown) {
  const a = useState(false), b = useState(false);
  return { needRefresh: a, offlineReady: b, updateServiceWorker: async () => {} };
}
