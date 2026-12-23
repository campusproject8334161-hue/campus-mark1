import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminContent, { FilePicker } from './AdminContent';

async function api(path, body) {
  const r = await fetch(`/api/admin/${path}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => null);
  if (!j?.ok) throw Object.assign(new Error(j?.error?.message || 'Could not reach the server.'), { status: r.status });
  return j.data;
}

const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm';
const TABS = ['Overview', 'Notices', 'Photos', 'Events', 'Timetable', 'Faculty', 'Website', 'Audit log', 'Password'];

export default function Admin() {
  const [data, setData] = useState(null), [ready, setReady] = useState(false), [tab, setTab] = useState('Overview');
  const [msg, setMsg] = useState(''), [form, setForm] = useState({});

  const load = useCallback(() => api('data').then(setData).catch(e => { setData(null); if (e.status !== 401) setMsg(e.message); }).finally(() => setReady(true)), []);
  useEffect(() => { load(); }, [load]);

  const run = async (path, body, done = '') => {
    try { setMsg(''); await api(path, body); setForm({}); setMsg(done); await load(); return true; }
    catch (e) { setMsg(e.message); if (e.status === 401) setData(null); }
  };
  const submit = (path, done) => e => { e.preventDefault(); run(path, form, done); };
  const field = (name, label, type = 'text') => <label className="block text-sm">{label}<input className={input} type={type} required value={form[name] || ''} onChange={e => setForm({ ...form, [name]: e.target.value })} /></label>;
  const note = msg && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">{msg}</p>;

  if (!ready) return <p className="p-8">Loading…</p>;
  if (!data) return <div className="login-bg grid min-h-screen place-items-center p-4">
    <form onSubmit={submit('login')} className="card w-full max-w-sm space-y-3">
      <h1 className="text-xl font-bold text-navy">Super Admin sign in</h1>
      {note}{field('username', 'Username')}{field('password', 'Password', 'password')}
      <button className="btn-primary w-full">Sign in</button>
      <Link to="/" className="block text-center text-sm text-brand">Back to website</Link>
    </form>
  </div>;

  const active = data.notices.filter(n => !n.archived).length;
  return <div className="wrap space-y-5 py-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold text-navy">Super Admin dashboard</h1>
      <button className="btn-ghost" onClick={() => run('logout', {})}>Sign out ({data.username})</button>
    </header>
    <nav className="flex flex-wrap gap-2">{TABS.map(t => <button key={t} onClick={() => { setTab(t); setForm({}); setMsg(''); }} className={t === tab ? 'btn-primary' : 'btn-ghost'}>{t}</button>)}</nav>
    {note}

    {tab === 'Overview' && <div className="grid gap-3 sm:grid-cols-3">{[['Active notices', active], ['Archived notices', data.notices.length - active], ['Recent log entries', data.audit.length]].map(([k, v]) => <div key={k} className="card"><p className="text-sm text-mute">{k}</p><p className="text-2xl font-bold text-navy">{v}</p></div>)}</div>}

    {tab === 'Notices' && <>
      <form onSubmit={async e => { e.preventDefault(); const el = e.currentTarget; if (await run('notices', form, 'Notice saved.')) el.reset(); }} className="card space-y-3">
        <h2 className="font-semibold text-navy">{form.id ? 'Edit notice' : 'New notice'}</h2>
        {field('title', 'Title')}
        <label className="block text-sm">Details<textarea className={input} rows={3} value={form.body || ''} onChange={e => setForm({ ...form, body: e.target.value })} /></label>
        <FilePicker form={form} setForm={setForm} />
        <button className="btn-primary">{form.id ? 'Save changes' : 'Publish'}</button>
        {form.id && <button type="button" className="btn-ghost ml-2" onClick={() => setForm({})}>Cancel</button>}
      </form>
      {data.notices.map(n => <div key={n.id} className="card flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-medium">{n.title} {!!n.archived && <span className="badge">Archived</span>}</p><p className="whitespace-pre-line text-sm text-mute">{n.body}</p></div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => setForm({ id: n.id, title: n.title, body: n.body, file: n.file })}>Edit</button>
          <button className="btn-ghost" onClick={() => run('notices/archive', { id: n.id, archived: !n.archived })}>{n.archived ? 'Restore' : 'Archive'}</button>
        </div>
      </div>)}
    </>}

    {['Photos', 'Events', 'Timetable', 'Faculty', 'Website'].includes(tab) && <AdminContent tab={tab} />}

    {tab === 'Audit log' && <div className="overflow-x-auto rounded-2xl bg-white p-4"><table className="w-full text-left text-sm">
      <thead><tr>{['When', 'Who', 'Action', 'Detail'].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
      <tbody>{data.audit.map(a => <tr key={a.id} className="border-t border-slate-100"><td className="p-2">{new Date(a.at).toLocaleString()}</td><td className="p-2">{a.who}</td><td className="p-2">{a.action}</td><td className="break-all p-2 text-mute">{a.detail}</td></tr>)}</tbody>
    </table></div>}

    {tab === 'Password' && <form onSubmit={submit('password', 'Password changed.')} className="card max-w-sm space-y-3">
      {field('current', 'Current password', 'password')}{field('next', 'New password (10+ characters)', 'password')}
      <button className="btn-primary">Change password</button>
    </form>}
  </div>;
}
