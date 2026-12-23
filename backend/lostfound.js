// Lost & Found board: GET/POST /api/lost-found, POST /api/lost-found/close
import { createHash, randomBytes } from 'node:crypto';
import { db } from './admin-db.js';
import { saveAttachment, removeAttachment } from './admin-content.js';

db.exec('CREATE TABLE IF NOT EXISTS lost_found(id INTEGER PRIMARY KEY, type TEXT NOT NULL, item TEXT NOT NULL, details TEXT NOT NULL, place TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, image TEXT NOT NULL, owner TEXT NOT NULL, created TEXT NOT NULL)');
const sha = t => createHash('sha256').update(String(t)).digest('hex');
const list = () => db.prepare('SELECT id,type,item,details,place,name,phone,image,created FROM lost_found ORDER BY id DESC LIMIT 200').all();

export async function handleLostFound(req, res, url, send, fail) {
  if (req.method === 'GET' && url.pathname === '/api/lost-found') return send(res, 200, { ok: true, data: list() });
  if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json')) return fail(res, 415, 'INVALID_REQUEST', 'JSON required.');
  let body, text = '';
  for await (const chunk of req) { text += chunk; if (text.length > 4_500_000) return fail(res, 413, 'TOO_LARGE', 'The photo must be 3 MB or smaller.'); }
  try { body = JSON.parse(text) || {}; } catch { return fail(res, 400, 'INVALID_REQUEST', 'Invalid request.'); }

  if (url.pathname === '/api/lost-found/close') {
    const row = db.prepare('SELECT image FROM lost_found WHERE id=? AND owner=?').get(Number(body.id), sha(body.key));
    if (!row) return fail(res, 403, 'FORBIDDEN', 'Only the person who posted this can remove it.');
    db.prepare('DELETE FROM lost_found WHERE id=?').run(Number(body.id));
    removeAttachment(row.image);
    return send(res, 200, { ok: true, data: list() });
  }

  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  const type = body.type === 'found' ? 'found' : 'lost';
  const item = str(body.item, 80), details = str(body.details, 500), place = str(body.place, 100), name = str(body.name, 60), phone = str(body.phone, 10);
  if (!item || !name || !/^[6-9]\d{9}$/.test(phone)) return fail(res, 400, 'INVALID_REQUEST', 'Enter the item, your name and a 10-digit mobile number.');
  if (type === 'found' && !body.photo) return fail(res, 400, 'INVALID_REQUEST', 'Add a photo of the item you found.');
  let image = '';
  if (body.photo) {
    image = saveAttachment(body.photo);
    if (!image || image.endsWith('.pdf')) { removeAttachment(image); return fail(res, 400, 'INVALID_REQUEST', 'Use a JPG, PNG or WebP photo up to 3 MB.'); }
  }
  const key = randomBytes(16).toString('hex');
  const { lastInsertRowid } = db.prepare('INSERT INTO lost_found(type,item,details,place,name,phone,image,owner,created) VALUES(?,?,?,?,?,?,?,?,?)').run(type, item, details, place, name, phone, image, sha(key), new Date().toISOString());
  return send(res, 200, { ok: true, data: list(), id: Number(lastInsertRowid), key });
}
