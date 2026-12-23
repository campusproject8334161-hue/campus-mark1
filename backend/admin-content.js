// Website content: photos, events, timetables and editable text, stored in MongoDB. Public reads; writes need a signed-in Super Admin.
import { randomBytes } from 'node:crypto';
import { col, bucket, all, add, audit } from './admin-db.js';

// Files live in GridFS. The type is decided by the first bytes, never by the name.
const kind = b => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'png' : b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : b.toString('latin1', 0, 5) === '%PDF-' ? 'pdf' : null;
const decode = data => { const bytes = Buffer.from(String(data || '').split(',').pop(), 'base64'); return { bytes, ext: bytes.length <= 3 * 1024 * 1024 && kind(bytes) }; };
const store = async (bytes, ext) => {
  const file = `${randomBytes(16).toString('hex')}.${ext}`;
  await new Promise((done, bad) => bucket.openUploadStream(file).on('finish', done).on('error', bad).end(bytes));
  return file;
};
const drop = async file => { for (const f of await bucket.find({ filename: file }).toArray()) await bucket.delete(f._id); };
export async function saveAttachment(data) {
  const { bytes, ext } = decode(data);
  return ext ? `/api/uploads/${await store(bytes, ext)}` : null;
}
export const removeAttachment = async url => { if (url) await drop(url.split('/').pop()); };

// One photo each; everything else belongs to the gallery.
const SLOTS = ['heroImage', 'aboutImage', 'principalPhoto', 'eventsImage', ...Array.from({ length: 7 }, (_, i) => `dept${i}`)];
const KEYS = ['phone', 'tagline', 'aboutIntro', 'principalName', 'principalMessage', ...SLOTS];
const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };

const reply = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const ok = res => data => reply(res, 200, { ok: true, data });
const fail = (res, status, message) => reply(res, status, { ok: false, error: { message } });
const setting = (key, value) => col('settings').updateOne({ _id: key }, { $set: { key, value } }, { upsert: true });
const site = async () => ({
  photos: (await all('photos', {}, { id: -1 })).map(p => ({ ...p, src: `/api/uploads/${p.file}` })),
  faculty: await all('faculty'),
  events: await all('events', {}, { date: -1 }),
  timetables: Object.fromEntries((await all('timetables')).map(r => [r.key, JSON.parse(r.data)])),
  settings: Object.fromEntries((await all('settings')).map(r => [r.key, r.value])),
});

export async function handleContent(req, res, url, me) {
  const path = url.pathname;
  if (req.method === 'GET' && path === '/api/site') return ok(res)(await site());
  const up = /^\/api\/uploads\/([a-f0-9]{32}\.(jpg|png|webp|pdf))$/.exec(path);
  if (req.method === 'GET' && up) {
    if (!await bucket.find({ filename: up[1] }).hasNext()) return fail(res, 404, 'Not found.');
    res.writeHead(200, { 'Content-Type': TYPES[up[2]], 'X-Content-Type-Options': 'nosniff' });
    return bucket.openDownloadStreamByName(up[1]).on('error', () => res.destroy()).pipe(res);
  }
  if (!me) return fail(res, 401, 'Please sign in.');
  if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json')) return fail(res, 415, 'JSON required.');

  let body, text = '';
  for await (const chunk of req) { text += chunk; if (text.length > 4_500_000) return fail(res, 413, 'File is too large (3 MB maximum).'); }
  try { body = JSON.parse(text); } catch { return fail(res, 400, 'Invalid request.'); }
  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  const action = path.replace('/api/admin/content/', '');

  if (action === 'photo') {
    const { bytes, ext } = decode(body.data);
    if (!ext || ext === 'pdf') return fail(res, 400, 'Choose a JPG, PNG or WebP image up to 3 MB.');
    const file = await store(bytes, ext);
    const section = SLOTS.includes(body.section) ? body.section : 'gallery';
    if (section !== 'gallery') {
      // Replacing a section photo removes the one it had before.
      for (const old of await all('photos', { section })) await drop(old.file);
      await col('photos').deleteMany({ section });
      await setting(section, `/api/uploads/${file}`);
    }
    await add('photos', { file, caption: str(body.caption, 120), section });
    await audit(me.username, 'uploaded photo', `${section} ${str(body.caption, 120)}`.trim());
  } else if (action === 'photo-delete') {
    const p = await col('photos').findOne({ _id: Number(body.id) });
    if (!p) return fail(res, 404, 'Photo not found.');
    await col('photos').deleteOne({ _id: p._id });
    await col('settings').deleteMany({ value: `/api/uploads/${p.file}` });
    await drop(p.file);
    await audit(me.username, 'deleted photo', p.caption);
  } else if (action === 'event') {
    const title = str(body.title, 150), date = str(body.date, 10);
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(res, 400, 'Title and date are required.');
    const old = body.id ? await col('events').findOne({ _id: Number(body.id) }) : null;
    if (body.id && !old) return fail(res, 404, 'Event not found.');
    let file = body.removeFile ? '' : old?.file || '';
    if (body.fileData) {
      file = await saveAttachment(body.fileData);
      if (!file) return fail(res, 400, 'Attach a PDF, JPG, PNG or WebP up to 3 MB.');
    }
    const doc = { title, date, details: str(body.details, 500), file };
    if (old) await col('events').updateOne({ _id: old._id }, { $set: doc });
    else await add('events', doc);
    if (old && old.file !== file) await removeAttachment(old.file);
    await audit(me.username, old ? 'edited event' : 'added event', title);
  } else if (action === 'event-delete') {
    const e = await col('events').findOne({ _id: Number(body.id) });
    if (!e) return fail(res, 404, 'Event not found.');
    await col('events').deleteOne({ _id: e._id });
    await removeAttachment(e.file);
    await audit(me.username, 'deleted event', e.title);
  } else if (action === 'faculty') {
    const name = str(body.name, 100), designation = str(body.designation, 100), grp = str(body.grp, 60);
    if (!name || !designation || !/^[a-z-]+$/.test(grp)) return fail(res, 400, 'Name, designation and department are required.');
    const id = str(body.id, 100) || `added-${randomBytes(6).toString('hex')}`;
    await col('faculty').replaceOne({ _id: id }, { _id: id, id, name, designation, grp, qualification: str(body.qualification, 100), since: Number(body.since) || null, hidden: body.hidden ? 1 : 0 }, { upsert: true });
    await audit(me.username, body.hidden ? 'removed faculty' : 'saved faculty', name);
  } else if (action === 'faculty-restore') {
    await col('faculty').deleteOne({ _id: str(body.id, 100) });
    await audit(me.username, 'restored faculty', str(body.id, 100));
  } else if (action === 'timetable') {
    const key = str(body.key, 120), grid = body.grid;
    if (!/^C-\d{2}\|[^|]+\|[1-6]$/.test(key)) return fail(res, 400, 'Choose regulation, branch and semester.');
    if (!Array.isArray(grid) || grid.length !== 6 || !grid.every(r => Array.isArray(r) && r.length === 6)) return fail(res, 400, 'Invalid timetable.');
    const clean = grid.map(r => r.map(c => str(c, 40)));
    if (clean.flat().some(Boolean)) await col('timetables').updateOne({ _id: key }, { $set: { key, data: JSON.stringify(clean) } }, { upsert: true });
    else await col('timetables').deleteOne({ _id: key });
    await audit(me.username, 'saved timetable', key);
  } else if (action === 'settings') {
    for (const key of KEYS) {
      if (!(key in body)) continue;
      const value = str(body[key], 3000);
      if (value) await setting(key, value);
      else await col('settings').deleteOne({ _id: key });
    }
    await audit(me.username, 'updated website settings', Object.keys(body).filter(k => KEYS.includes(k)).join(', '));
  } else return fail(res, 404, 'Not found.');
  return ok(res)(await site());
}
