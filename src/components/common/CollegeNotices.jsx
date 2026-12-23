import { useEffect, useState } from 'react';

// Notices published from the admin dashboard. Renders nothing when there are none.
export default function CollegeNotices() {
  const [items, setItems] = useState([]);
  useEffect(() => { fetch('/api/college-notices').then(r => r.json()).then(j => { if (j.ok) setItems(j.data); }).catch(() => {}); }, []);
  if (!items.length) return null;
  return <section className="wrap mt-10">
    <h2 className="mb-4 text-2xl font-bold text-navy">College notices</h2>
    <div className="space-y-3">{items.map(n => <article key={n.id} className="card">
      <p className="text-xs text-mute">{new Date(n.created).toLocaleDateString()}</p>
      <h3 className="font-semibold text-navy">{n.title}</h3>
      <p className="whitespace-pre-line text-sm">{n.body}</p>
      {n.file && <a className="text-sm text-brand underline" href={n.file} target="_blank" rel="noreferrer">View attachment</a>}
    </article>)}</div>
  </section>;
}
