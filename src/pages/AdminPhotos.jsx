import { useState } from 'react';
import { departments, pic } from '../data/collegeData';

const GROUPS = [
  ['Homepage', [['heroImage', 'Homepage banner', 1], ['aboutImage', 'About the college', 2], ['principalPhoto', 'Principal', 3]]],
  ['Departments', departments.map((d, i) => [`dept${i}`, d.name, 10 + i])],
  ['Events', [['eventsImage', 'Event cards cover', 20]]],
];

export default function AdminPhotos({ site, send, busy }) {
  const [error, setError] = useState('');

  const upload = async (files, section, caption = '') => {
    setError('');
    for (const file of files) {
      if (file.size > 3 * 1024 * 1024) { setError(`${file.name} is larger than 3 MB and was skipped.`); continue; }
      const data = await new Promise((done, failed) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = failed; r.readAsDataURL(file); });
      if (!await send('photo', { data, section, caption })) break;
    }
  };
  const picker = (label, section, multiple = false) => <label className={`btn-primary cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}>{label}
    <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={busy}
      onChange={e => { const files = [...e.target.files]; e.target.value = ''; upload(files, section); }} /></label>;
  const reset = key => {
    if (!window.confirm('Go back to the default photo?')) return;
    const own = site.photos.find(p => p.section === key && p.src === site.settings[key]);
    if (own) send('photo-delete', { id: own.id }); else send('settings', { [key]: '' });
  };
  const gallery = site.photos.filter(p => p.section === 'gallery');

  return <div className="space-y-8">
    {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm">{error}</p>}
    <p className="text-sm text-mute">JPG, PNG or WebP, up to 3 MB. Wide photos work best, except for the principal (square).</p>

    {GROUPS.map(([title, slots]) => <section key={title}>
      <h2 className="mb-3 text-lg font-bold text-navy">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{slots.map(([key, label, seed]) => <div key={key} className="card space-y-3">
        <img src={site.settings[key] || pic(seed)} alt={label} className="aspect-video w-full rounded-xl bg-slate-100 object-cover" />
        <div className="flex items-center justify-between gap-2"><p className="font-semibold text-navy">{label}</p><span className="badge">{site.settings[key] ? 'Your photo' : 'Default'}</span></div>
        <div className="flex gap-2">{picker(site.settings[key] ? 'Replace' : 'Upload', key)}{site.settings[key] && <button type="button" className="btn-ghost" disabled={busy} onClick={() => reset(key)}>Reset</button>}</div>
      </div>)}</div>
    </section>)}

    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-navy">Gallery ({gallery.length})</h2>{picker('Add photos', 'gallery', true)}</div>
      {!gallery.length && <p className="card text-sm text-mute">No gallery photos yet. The website shows default pictures until you add some.</p>}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">{gallery.map(p => <div key={p.id} className="card space-y-2">
        <img src={p.src} alt={p.caption || 'Gallery photo'} className="aspect-video w-full rounded-xl object-cover" />
        <button type="button" className="btn-ghost !text-red-600" disabled={busy} onClick={() => window.confirm('Delete this photo? This cannot be undone.') && send('photo-delete', { id: p.id })}>Delete</button>
      </div>)}</div>
    </section>
  </div>;
}
