import { useEffect, useState } from 'react';
import { builtInFaculty } from '../data/siteContent';
import AdminPhotos from './AdminPhotos';
import { BRANCHES } from '../data/academic/branches';

// Reads the chosen PDF / image into form.fileData; shows the current attachment with a remove option.
export function FilePicker({ form, setForm }) {
  const pick = e => {
    const f = e.target.files[0];
    if (!f) return setForm(v => ({ ...v, fileData: undefined }));
    if (f.size > 3 * 1024 * 1024) { e.target.value = ''; return window.alert('The file must be 3 MB or smaller.'); }
    const r = new FileReader();
    r.onload = () => setForm(v => ({ ...v, fileData: r.result, removeFile: false }));
    r.readAsDataURL(f);
  };
  return <div className="text-sm"><label className="block">Attachment (PDF or image, up to 3 MB)<input className="mt-1 block" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={pick} /></label>
    {form.file && !form.removeFile && <p className="mt-1"><a className="text-brand underline" href={form.file} target="_blank" rel="noreferrer">Current attachment</a> <button type="button" className="ml-3 text-red-600 underline" onClick={() => setForm(v => ({ ...v, removeFile: true }))}>Remove</button></p>}</div>;
}

const GROUPS = ['computer-engineering', 'civil-engineering', 'electronics-communication-engineering', 'electrical-electronics-engineering', 'mechanical-engineering', 'embedded-systems', 'general-section', 'administration'];
const sure = what => window.confirm(`${what}? This cannot be undone.`);

const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm';
const FIELDS = [['phone', 'Phone number'], ['tagline', 'Homepage tagline'], ['aboutIntro', 'About the college', true], ['principalName', 'Principal’s name'], ['principalMessage', 'About the Principal', true]];

async function request(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => null);
  if (!j?.ok) throw new Error(r.status === 404 ? 'The backend is out of date. Stop it and run npm start again.' : j?.error?.message || 'Could not reach the server.');
  return j.data;
}

export default function AdminContent({ tab }) {
  const [site, setSite] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [form, setForm] = useState({});
  useEffect(() => { request('/api/site').then(d => { setSite(d); }).catch(e => setMsg(e.message)); }, []);
  useEffect(() => { setForm({}); setMsg(''); }, [tab]);

  const send = async (action, body) => {
    setBusy(true); setMsg('');
    try { setSite(await request(`/api/admin/content/${action}`, body)); setForm({}); setMsg('Saved. Reload the website to see it.'); return true; }
    catch (e) { setMsg(e.message); return false; }
    finally { setBusy(false); }
  };
  const set = k => e => setForm({ ...form, [k]: e.target.value });
  if (!site) return <p className="text-sm text-mute">{msg || 'Loading…'}</p>;

  return <div className="space-y-4">
    {msg && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">{msg}</p>}

    {tab === 'Photos' && <AdminPhotos site={site} send={send} busy={busy} />}

    {tab === 'Events' && <>
      <form onSubmit={async e => { e.preventDefault(); const el = e.currentTarget; if (await send('event', form)) el.reset(); }} className="card space-y-3">
        <input className={input} required placeholder="Event title" value={form.title || ''} onChange={set('title')} />
        <input className={input} required type="date" aria-label="Event date" value={form.date || ''} onChange={set('date')} />
        <textarea className={input} placeholder="Details" value={form.details || ''} onChange={set('details')} />
        <FilePicker form={form} setForm={setForm} />
        <button className="btn-primary" disabled={busy}>{form.id ? 'Save event' : 'Add event'}</button>
        {form.id && <button type="button" className="btn-ghost ml-2" onClick={() => setForm({})}>Cancel</button>}
      </form>
      {site.events.map(v => <div key={v.id} className="card flex items-center justify-between gap-3"><p><b>{v.title}</b> <span className="text-sm text-mute">{v.date}</span></p><div className="flex gap-2"><button className="btn-ghost" onClick={() => setForm({ ...v })}>Edit</button><button className="btn-ghost !text-red-600" onClick={() => sure('Delete this event') && send('event-delete', { id: v.id })}>Delete</button></div></div>)}
    </>}

    {tab === 'Timetable' && <TimetableEditor saved={site.timetables || {}} send={send} busy={busy} />}

    {tab === 'Faculty' && <Faculty rows={site.faculty} form={form} setForm={setForm} set={set} send={send} busy={busy} />}

    {tab === 'Website' && <form onSubmit={e => { e.preventDefault(); send('settings', form); }} className="card space-y-3">
      <p className="text-sm text-mute">Save a field empty to restore the built-in text.</p>
      {FIELDS.map(([k, label, long]) => { const Tag = long ? 'textarea' : 'input'; return <label key={k} className="block text-sm">{label}<Tag className={input} rows={long ? 4 : undefined} value={form[k] ?? site.settings[k] ?? ''} onChange={set(k)} /></label>; })}
      <button className="btn-primary" disabled={busy}>Save changes</button>
    </form>}
  </div>;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], SLOTS = ['9:30', '10:30', '11:30', '1:30', '2:30', '3:30'];
const blank = () => DAYS.map(() => SLOTS.map(() => ''));

function TimetableEditor({ saved, send, busy }) {
  const [reg, setReg] = useState('C-24'), [branch, setBranch] = useState('CSE'), [sem, setSem] = useState(1), [draft, setDraft] = useState(null);
  const branches = Object.entries(BRANCHES).filter(([, b]) => b.regulations.includes(reg));
  const code = branches.some(([k]) => k === branch) ? branch : branches[0][0];
  const key = `${reg}|${BRANCHES[code].name}|${sem}`;
  const grid = draft?.key === key ? draft.grid : saved[key] || blank();
  const edit = (r, c, v) => setDraft({ key, grid: grid.map((row, i) => i === r ? row.map((x, j) => j === c ? v : x) : row) });
  return <form className="card space-y-3" onSubmit={async e => { e.preventDefault(); if (await send('timetable', { key, grid })) setDraft(null); }}>
    <div className="grid gap-3 sm:grid-cols-3">
      <select className={input} aria-label="Regulation" value={reg} onChange={e => setReg(e.target.value)}><option>C-24</option><option>C-26</option></select>
      <select className={input} aria-label="Branch" value={code} onChange={e => setBranch(e.target.value)}>{branches.map(([k, b]) => <option key={k} value={k}>{b.name}</option>)}</select>
      <select className={input} aria-label="Semester" value={sem} onChange={e => setSem(+e.target.value)}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>Semester {n}</option>)}</select>
    </div>
    <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead><tr><th>Day</th>{SLOTS.map(s => <th key={s}>{s}</th>)}</tr></thead>
      <tbody>{DAYS.map((d, r) => <tr key={d}><th>{d}</th>{SLOTS.map((s, c) => <td key={s} className="p-1"><input className={input} maxLength={40} aria-label={`${d} ${s}`} value={grid[r][c]} onChange={e => edit(r, c, e.target.value)} /></td>)}</tr>)}</tbody></table></div>
    <p className="text-sm text-mute">Saving an empty grid unpublishes this timetable.</p>
    <button className="btn-primary" disabled={busy}>Save timetable</button>
  </form>;
}

function Faculty({ rows, form, setForm, set, send, busy }) {
  const [query, setQuery] = useState('');
  // Built-in staff with the dashboard's changes applied, plus anyone added here.
  const list = new Map(builtInFaculty.map(f => { const grp = Object.keys(f.roles)[0]; return [f.id, { id: f.id, name: f.name, grp, designation: f.roles[grp], qualification: f.qualification, since: f.since }]; }));
  rows.forEach(r => list.set(r.id, { ...r, changed: true }));
  const shown = [...list.values()].filter(f => f.name.toLowerCase().includes(query.toLowerCase()));

  return <>
    <form onSubmit={e => { e.preventDefault(); send('faculty', { ...form, grp: form.grp || GROUPS[0], hidden: false }); }} className="card grid gap-3 sm:grid-cols-2">
      <input className={input} required placeholder="Name" value={form.name || ''} onChange={set('name')} />
      <input className={input} required placeholder="Designation" value={form.designation || ''} onChange={set('designation')} />
      <select className={input} aria-label="Department" value={form.grp || GROUPS[0]} onChange={set('grp')}>{GROUPS.map(g => <option key={g} value={g}>{g.replace(/-/g, ' ')}</option>)}</select>
      <input className={input} placeholder="Qualification" value={form.qualification || ''} onChange={set('qualification')} />
      <input className={input} type="number" min="1950" max="2100" placeholder="Year of joining" value={form.since || ''} onChange={set('since')} />
      <div className="flex gap-2"><button className="btn-primary" disabled={busy}>{form.id ? 'Save faculty' : 'Add faculty'}</button>{form.id && <button type="button" className="btn-ghost" onClick={() => setForm({})}>Cancel</button>}</div>
    </form>
    <input className={input} placeholder="Search faculty" value={query} onChange={e => setQuery(e.target.value)} />
    {shown.map(f => <div key={f.id} className="card flex flex-wrap items-center justify-between gap-3">
      <p><b>{f.name}</b> <span className="text-sm text-mute">{f.designation} · {f.grp.replace(/-/g, ' ')}</span> {!!f.hidden && <span className="badge">Removed</span>}</p>
      <div className="flex gap-2">
        <button className="btn-ghost" onClick={() => { setForm({ ...f }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
        {!f.hidden && <button className="btn-ghost !text-red-600" onClick={() => window.confirm(`Remove ${f.name} from the website?`) && send('faculty', { ...f, hidden: true })}>Remove</button>}
        {f.changed && <button className="btn-ghost" onClick={() => window.confirm(f.id.startsWith('added-') ? `Permanently delete ${f.name}?` : `Undo all changes to ${f.name}?`) && send('faculty-restore', { id: f.id })}>{f.id.startsWith('added-') ? 'Delete' : 'Reset'}</button>}
      </div>
    </div>)}
  </>;
}
