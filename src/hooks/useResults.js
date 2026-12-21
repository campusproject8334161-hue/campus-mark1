import { useCallback, useEffect, useState } from 'react';
import { fetchResults, fetchConsolidated } from '../services/resultsApi';

// One request per (PIN, scheme, semester, exam[, pass type, month/year]). State is tagged with its key so a sheet can never appear under another selection.
const TTL = 5 * 60 * 1000;
const cache = new Map();
export const clearResultsCache = () => cache.clear();

// `req` = { scheme, semester, exam, passType?, examMonthYearId? } or { consolidated: true } (PIN only), or null. The page passes a request only once every field that the
// chosen examination needs is selected, so nothing is requested earlier; changing any field starts a new request and cancels the old one.
export function useResults(pin, req) {
  const key = pin && req ? (req.consolidated ? [pin, 'consolidated'] : [pin, req.scheme, req.semester, req.exam, req.passType ?? '', req.examMonthYearId ?? '']).join('|') : null;
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState({ key: null, status: 'idle', data: null, error: null });

  useEffect(() => {
    if (!key) return undefined;
    const hit = tick === 0 ? cache.get(key) : null;
    if (hit && Date.now() - hit.at < TTL) { setSt({ key, status: 'ready', data: hit.data, error: null }); return undefined; }
    const ctrl = new AbortController();
    setSt({ key, status: 'loading', data: null, error: null });
    (req.consolidated ? fetchConsolidated(pin, { signal: ctrl.signal }) : fetchResults(pin, { ...req, signal: ctrl.signal }))
      .then(data => { cache.set(key, { data, at: Date.now() }); setSt({ key, status: 'ready', data, error: null }); })
      .catch(error => { if (error?.name === 'AbortError') return; setSt({ key, status: 'error', data: null, error }); });
    return () => ctrl.abort();
  }, [key, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const reload = useCallback(() => { cache.delete(key); setTick(t => t + 1); }, [key]);
  if (!key) return { status: 'idle', data: null, error: null, reload };
  const cur = st.key === key ? st : { status: 'loading', data: null, error: null };
  return { status: cur.status, data: cur.data, error: cur.error, reload };
}
