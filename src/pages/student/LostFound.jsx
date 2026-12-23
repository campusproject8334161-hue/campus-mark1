import { useEffect, useState } from 'react';
import { Phone, Trash2 } from 'lucide-react';

const API = `${import.meta.env.VITE_API_BASE_URL || ''}/api/lost-found`;
const KEYS = 'lostFoundKeys';
const readKeys = () => { try { return JSON.parse(localStorage.getItem(KEYS)) || {}; } catch { return {}; } };
const input = 'w-full rounded-lg border border-slate-300 p-2 text-sm';

async function call(url, body) {
  const r = await fetch(url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!j?.ok) throw new Error(j?.error?.message || 'Lost & Found is unavailable right now.');
  return j;
}

export default function LostFound() {
  const [type, setType] = useState('lost'), [items, setItems] = useState([]), [keys, setKeys] = useState(readKeys);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { call(API).then(j => setItems(j.data)).catch(e => setMsg(e.message)); }, []);
  const saveKeys = k => { setKeys(k); try { localStorage.setItem(KEYS, JSON.stringify(k)); } catch { /* storage blocked */ } };

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget, data = Object.fromEntries(new FormData(form)), file = data.photo;
    if (file.size > 3 * 1024 * 1024) return setMsg('The photo must be 3 MB or smaller.');
    setBusy(true); setMsg('');
    try {
      data.photo = file.size ? await new Promise((ok, bad) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => bad(new Error('Could not read the photo.')); f.readAsDataURL(file); }) : '';
      const j = await call(API, { ...data, type });
      setItems(j.data); saveKeys({ ...keys, [j.id]: j.key }); form.reset(); setMsg('Posted.');
    } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  }

  async function remove(id) {
    if (!window.confirm('Remove this post?')) return;
    try { setItems((await call(`${API}/close`, { id, key: keys[id] })).data); } catch (err) { setMsg(err.message); }
  }

  const lost = type === 'lost', shown = items.filter(x => x.type === type);
  return <div className="space-y-4">
    <h1 className="text-2xl font-bold text-navy">Lost &amp; Found</h1>
    <div className="flex gap-2">{[['lost', 'Lost items'], ['found', 'Found items']].map(([v, l]) => <button key={v} type="button" aria-pressed={type === v} onClick={() => { setType(v); setMsg(''); }} className={type === v ? 'btn-primary' : 'btn-ghost'}>{l}</button>)}</div>

    <form key={type} onSubmit={submit} className="card grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold text-navy sm:col-span-2">{lost ? 'Report something you lost' : 'Report something you found'}</h2>
      <input name="item" required maxLength={80} placeholder="Item name" aria-label="Item name" className={input} />
      <input name="place" maxLength={100} placeholder={lost ? 'Where you lost it' : 'Where you found it'} aria-label="Place" className={input} />
      <input name="name" required maxLength={60} placeholder="Your name" aria-label="Your name" className={input} />
      <input name="phone" required type="tel" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" aria-label="Mobile number" className={input} />
      <textarea name="details" maxLength={500} rows={3} placeholder="Description (colour, brand, marks)" aria-label="Description" className={`${input} sm:col-span-2`} />
      <label className="text-sm sm:col-span-2">Photo {lost ? '(optional)' : '(required)'}<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required={!lost} className="mt-1 block w-full text-sm" /></label>
      <p className="text-xs text-mute sm:col-span-2">Your name and mobile number will be visible to others on this page.</p>
      <button disabled={busy} className="btn-primary sm:justify-self-start">{busy ? 'Posting…' : 'Post'}</button>
    </form>
    {msg && <p role="status" className="text-sm font-medium text-navy">{msg}</p>}

    {shown.length === 0 ? <p className="text-sm text-mute">No {type} items posted yet.</p> :
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{shown.map(x => <li key={x.id} className="card flex flex-col gap-2">
        {x.image && <img src={`${import.meta.env.VITE_API_BASE_URL || ''}${x.image}`} alt={x.item} className="h-44 w-full rounded-lg bg-slate-100 object-contain" />}
        <h3 className="font-semibold text-navy">{x.item}</h3>
        {x.details && <p className="break-words text-sm">{x.details}</p>}
        <p className="text-xs text-mute">{[x.place, new Date(x.created).toLocaleDateString('en-IN')].filter(Boolean).join(' · ')}</p>
        <p className="mt-auto text-sm">{lost ? 'Lost by' : 'Found by'} <b>{x.name}</b></p>
        <a href={`tel:${x.phone}`} className="btn-primary"><Phone size={14} aria-hidden="true" />{x.phone}</a>
        {keys[x.id] && <button type="button" onClick={() => remove(x.id)} className="btn-ghost"><Trash2 size={14} aria-hidden="true" />Remove my post</button>}
      </li>)}</ul>}
  </div>;
}
