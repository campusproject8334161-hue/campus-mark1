// Website content: photos, events and editable text. Public reads; writes need a signed-in Super Admin.
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db, audit } from './admin-db.js';

const DIR = fileURLToPath(new URL('./uploads/', import.meta.url));
mkdirSync(DIR, { recursive: true });
db.exec('CREATE TABLE IF NOT EXISTS timetables(key TEXT PRIMARY KEY, data TEXT NOT NULL)');
db.exec(`
CREATE TABLE IF NOT EXISTS photos(id INTEGER PRIMARY KEY, file TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, title TEXT NOT NULL, date TEXT NOT NULL, details TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS faculty(id TEXT PRIMARY KEY, name TEXT NOT NULL, designation TEXT NOT NULL, grp TEXT NOT NULL, qualification TEXT NOT NULL DEFAULT '', since INTEGER, hidden INTEGER NOT NULL DEFAULT 0);
`);
if (!db.prepare('PRAGMA table_info(photos)').all().some(c => c.name === 'section')) db.exec("ALTER TABLE photos ADD COLUMN section TEXT NOT NULL DEFAULT 'gallery'");
// Optional PDF / image attachment on notices and events.
for (const t of ['notices', 'events']) if (!db.prepare(`PRAGMA table_info(${t})`).all().some(c => c.name === 'file')) db.exec(`ALTER TABLE ${t} ADD COLUMN file TEXT NOT NULL DEFAULT ''`);
// Returns the public URL, or null if the data is not a PDF / JPG / PNG / WebP up to 3 MB.
export function saveAttachment(data) {
  const bytes = Buffer.from(String(data).split(',').pop(), 'base64');
  const ext = bytes.length <= 3 * 1024 * 1024 && (bytes.toString('latin1', 0, 5) === '%PDF-' ? 'pdf' : kind(bytes));
  if (!ext) return null;
  const file = `${randomBytes(16).toString('hex')}.${ext}`;
  writeFileSync(DIR + file, bytes);
  return `/api/uploads/${file}`;
}
export const removeAttachment = url => { if (url) rmSync(DIR + url.split('/').pop(), { force: true }); };
// One photo each; everything else belongs to the gallery.
const SLOTS = ['heroImage', 'aboutImage', 'principalPhoto', 'eventsImage', ...Array.from({ length: 7 }, (_, i) => `dept${i}`)];
const KEYS = ['phone', 'tagline', 'aboutIntro', 'principalName', 'principalMessage', ...SLOTS];
const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };

const reply = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const ok = res => data => reply(res, 200, { ok: true, data });
const fail = (res, status, message) => reply(res, status, { ok: false, error: { message } });
const site = () => ({
  photos: db.prepare('SELECT * FROM photos ORDER BY id DESC').all().map(p => ({ ...p, src: `/api/uploads/${p.file}` })),
  faculty: db.prepare('SELECT * FROM faculty').all(),
  events: db.prepare('SELECT * FROM events ORDER BY date DESC').all(),
  timetables: Object.fromEntries(db.prepare('SELECT * FROM timetables').all().map(r => [r.key, JSON.parse(r.data)])),
  settings: Object.fromEntries(db.prepare('SELECT key,value FROM settings').all().map(r => [r.key, r.value])),
});
// The file type is decided by the file's first bytes, never by its name.
const kind = b => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'png' : b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;

export async function handleContent(req, res, url, me) {
  const path = url.pathname;
  if (req.method === 'GET' && path === '/api/site') return ok(res)(site());
  const up = /^\/api\/uploads\/([a-f0-9]{32}\.(jpg|png|webp|pdf))$/.exec(path);
  if (req.method === 'GET' && up) {
    try {
      const file = readFileSync(DIR + up[1]);
      res.writeHead(200, { 'Content-Type': TYPES[up[2]], 'X-Content-Type-Options': 'nosniff' });
      return res.end(file);
    } catch { return fail(res, 404, 'Not found.'); }
  }
  if (!me) return fail(res, 401, 'Please sign in.');
  if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json')) return fail(res, 415, 'JSON required.');

  let body, text = '';
  for await (const chunk of req) { text += chunk; if (text.length > 4_500_000) return fail(res, 413, 'Photo is too large (3 MB maximum).'); }
  try { body = JSON.parse(text); } catch { return fail(res, 400, 'Invalid request.'); }
  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  const action = path.replace('/api/admin/content/', '');

  if (action === 'photo') {
    const bytes = Buffer.from(String(body.data || '').split(',').pop(), 'base64');
    const ext = bytes.length <= 3 * 1024 * 1024 && kind(bytes);
    if (!ext) return fail(res, 400, 'Choose a JPG, PNG or WebP image up to 3 MB.');
    const file = `${randomBytes(16).toString('hex')}.${ext}`;
    const section = SLOTS.includes(body.section) ? body.section : 'gallery';
    writeFileSync(DIR + file, bytes);
    if (section !== 'gallery') {
      // Replacing a section photo removes the one it had before.
      for (const old of db.prepare('SELECT file FROM photos WHERE section=?').all(section)) rmSync(DIR + old.file, { force: true });
      db.prepare('DELETE FROM photos WHERE section=?').run(section);
      db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(section, `/api/uploads/${file}`);
    }
    db.prepare('INSERT INTO photos(file,caption,section) VALUES(?,?,?)').run(file, str(body.caption, 120), section);
    audit(me.username, 'uploaded photo', `${section} ${str(body.caption, 120)}`.trim());
  } else if (action === 'photo-delete') {
    const p = db.prepare('SELECT * FROM photos WHERE id=?').get(Number(body.id));
    if (!p) return fail(res, 404, 'Photo not found.');
    db.prepare('DELETE FROM photos WHERE id=?').run(p.id);
    db.prepare('DELETE FROM settings WHERE value=?').run(`/api/uploads/${p.file}`);
    rmSync(DIR + p.file, { force: true });
    audit(me.username, 'deleted photo', p.caption);
  } else if (action === 'event') {
    const title = str(body.title, 150), date = str(body.date, 10);
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(res, 400, 'Title and date are required.');
    const old = body.id ? db.prepare('SELECT file FROM events WHERE id=?').get(Number(body.id)) : null;
    if (body.id && !old) return fail(res, 404, 'Event not found.');
    let file = body.removeFile ? '' : old?.file || '';
    if (body.fileData) {
      file = saveAttachment(body.fileData);
      if (!file) return fail(res, 400, 'Attach a PDF, JPG, PNG or WebP up to 3 MB.');
    }
    if (old && old.file !== file) removeAttachment(old.file);
    if (body.id) db.prepare('UPDATE events SET title=?, date=?, details=?, file=? WHERE id=?').run(title, date, str(body.details, 500), file, Number(body.id));
    else db.prepare('INSERT INTO events(title,date,details,file) VALUES(?,?,?,?)').run(title, date, str(body.details, 500), file);
    audit(me.username, body.id ? 'edited event' : 'added event', title);
  } else if (action === 'faculty') {
    const name = str(body.name, 100), designation = str(body.designation, 100), grp = str(body.grp, 60);
    if (!name || !designation || !/^[a-z-]+$/.test(grp)) return fail(res, 400, 'Name, designation and department are required.');
    const id = str(body.id, 100) || `added-${randomBytes(6).toString('hex')}`;
    db.prepare('INSERT OR REPLACE INTO faculty VALUES(?,?,?,?,?,?,?)').run(id, name, designation, grp, str(body.qualification, 100), Number(body.since) || null, body.hidden ? 1 : 0);
    audit(me.username, body.hidden ? 'removed faculty' : 'saved faculty', name);
  } else if (action === 'faculty-restore') {
    db.prepare('DELETE FROM faculty WHERE id=?').run(str(body.id, 100));
    audit(me.username, 'restored faculty', str(body.id, 100));
  } else if (action === 'event-delete') {
    const e = db.prepare('SELECT title,file FROM events WHERE id=?').get(Number(body.id));
    if (!e) return fail(res, 404, 'Event not found.');
    db.prepare('DELETE FROM events WHERE id=?').run(Number(body.id));
    removeAttachment(e.file);
    audit(me.username, 'deleted event', e.title);
  } else if (action === 'timetable') {
    const key = str(body.key, 120), grid = body.grid;
    if (!/^C-\d{2}\|[^|]+\|[1-6]$/.test(key)) return fail(res, 400, 'Choose regulation, branch and semester.');
    if (!Array.isArray(grid) || grid.length !== 6 || !grid.every(r => Array.isArray(r) && r.length === 6)) return fail(res, 400, 'Invalid timetable.');
    const clean = grid.map(r => r.map(c => str(c, 40)));
    if (clean.flat().some(Boolean)) db.prepare('INSERT INTO timetables VALUES(?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data').run(key, JSON.stringify(clean));
    else db.prepare('DELETE FROM timetables WHERE key=?').run(key);
    audit(me.username, 'saved timetable', key);
  } else if (action === 'settings') {
    for (const key of KEYS) {
      if (!(key in body)) continue;
      const value = str(body[key], 3000);
      if (value) db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, value);
      else db.prepare('DELETE FROM settings WHERE key=?').run(key);
    }
    audit(me.username, 'updated website settings', Object.keys(body).filter(k => KEYS.includes(k)).join(', '));
  } else return fail(res, 404, 'Not found.');
  return ok(res)(site());
}
