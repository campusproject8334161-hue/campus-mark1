import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileText, RefreshCw } from 'lucide-react';

const BASE = String(import.meta.env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const SHOWN = 6;
const formatDate = d => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// Public home page only: live TS SBTET circulars through our backend.
export default function Circulars() {
  const [state, setState] = useState({ status: 'loading', items: [], stale: false });
  const [all, setAll] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(n => n + 1), []);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    let live = true;
    setState(s => ({ ...s, status: 'loading' }));
    fetch(`${BASE}/api/notifications`, { signal: ctrl.signal })
      .then(r => r.json())
      .then(b => { if (!b?.ok || !Array.isArray(b.data?.items)) throw new Error('bad reply'); if (live) setState({ status: 'ready', items: b.data.items, stale: b.data.stale }); })
      .catch(() => { if (live) setState({ status: 'error', items: [], stale: false }); })
      .finally(() => clearTimeout(timer));
    return () => { live = false; clearTimeout(timer); ctrl.abort(); };
  }, [attempt]);

  const { status, items, stale } = state;
  if (status === 'loading') return <div role="status" className="grid gap-4 md:grid-cols-2"><span className="sr-only">Loading circulars</span>{[0, 1, 2, 3].map(i => <div key={i} className="glass h-28 animate-pulse rounded-2xl" />)}</div>;
  if (status === 'error') return <div role="alert" className="glass rounded-2xl p-6">
    <p className="text-sm text-navy">SBTET circulars could not be loaded right now.</p>
    <button type="button" onClick={retry} className="btn-primary mt-3 gap-2"><RefreshCw size={16} aria-hidden="true" />Try again</button>
  </div>;
  if (!items.length) return <p className="glass rounded-2xl p-6 text-sm text-navy">SBTET has no active circulars at the moment.</p>;

  return <>
    {stale && <p className="mb-4 text-sm text-blue-100">SBTET is not responding, so this is an earlier copy of the list.</p>}
    <div className="grid gap-4 md:grid-cols-2">{(all ? items : items.slice(0, SHOWN)).map(n => <article key={n.id} className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2">{n.category && <span className="badge">{n.category}</span>}<span className="text-xs text-mute">{formatDate(n.date)}</span></div>
      <h3 className="mt-2 break-words font-semibold text-navy">{n.title}</h3>
      {n.url && <a href={n.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-brand hover:underline"><FileText size={15} aria-hidden="true" />Open circular<ExternalLink size={13} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>}
    </article>)}</div>
    {items.length > SHOWN && <button type="button" aria-expanded={all} onClick={() => setAll(v => !v)} className="btn mt-6 bg-white text-navy">{all ? 'Show fewer' : `Show all ${items.length} circulars`}</button>}
  </>;
}
