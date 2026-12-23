// Admin API. Every route except login and the public notice list requires a valid session.
import { createHash, randomBytes } from 'node:crypto';
import { db, audit, hashPassword, checkPassword } from './admin-db.js';
import { handleContent, saveAttachment, removeAttachment } from './admin-content.js';

const IDLE_MS = 30 * 60_000, LOCK_MS = 15 * 60_000;
const sha = t => createHash('sha256').update(t).digest('hex');
const tokenOf = req => /(?:^|;\s*)admin=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
const cookie = (value, age) => `admin=${value}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${age}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

function reply(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
}
const ok = (res, data, headers) => reply(res, 200, { ok: true, data }, headers);
const fail = (res, status, message) => reply(res, status, { ok: false, error: { message } });

async function readJson(req, max) {
  let text = '';
  for await (const chunk of req) { text += chunk; if (text.length > max) throw new Error('too large'); }
  return JSON.parse(text || '{}');
}

function session(req) {
  const token = tokenOf(req); if (!token) return null;
  const row = db.prepare('SELECT s.token, s.seen, a.* FROM sessions s JOIN admins a ON a.id=s.admin_id WHERE s.token=?').get(sha(token));
  if (!row || Date.now() - row.seen > IDLE_MS) return null;
  db.prepare('UPDATE sessions SET seen=? WHERE token=?').run(Date.now(), row.token);
  return row;
}

export async function handleAdmin(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  if (route === 'GET /api/college-notices') return ok(res, db.prepare('SELECT id,title,body,created,file FROM notices WHERE archived=0 ORDER BY id DESC').all());

  if (url.pathname === '/api/site' || url.pathname.startsWith('/api/uploads/') || url.pathname.startsWith('/api/admin/content/')) return handleContent(req, res, url, session(req));

  let body = {};
  if (req.method === 'POST') {
    // JSON only: blocks cross-site HTML form posts.
    if (!String(req.headers['content-type']).startsWith('application/json')) return fail(res, 415, 'JSON required.');
    // Only a signed-in notice save may carry an attachment.
    const max = url.pathname === '/api/admin/notices' && session(req) ? 4_500_000 : 10_000;
    try { body = await readJson(req, max); } catch { return fail(res, 400, 'Invalid request, or the file is over 3 MB.'); }
  }

  if (route === 'POST /api/admin/login') {
    const user = String(body.username || '').trim(), pass = String(body.password || '');
    const a = db.prepare('SELECT * FROM admins WHERE username=?').get(user);
    if (a && a.locked_until > Date.now()) return fail(res, 429, 'Too many attempts. Try again in 15 minutes.');
    if (!a || !checkPassword(pass, a)) {
      if (a) {
        const n = a.failures + 1;
        db.prepare('UPDATE admins SET failures=?, locked_until=? WHERE id=?').run(n >= 5 ? 0 : n, n >= 5 ? Date.now() + LOCK_MS : 0, a.id);
        audit(a.username, 'sign-in failed');
      }
      return fail(res, 401, 'Wrong username or password.');
    }
    const token = randomBytes(32).toString('hex');
    db.prepare('UPDATE admins SET failures=0, locked_until=0 WHERE id=?').run(a.id);
    db.prepare('INSERT INTO sessions(token,admin_id,seen) VALUES(?,?,?)').run(sha(token), a.id, Date.now());
    audit(a.username, 'signed in');
    return ok(res, { username: a.username }, { 'Set-Cookie': cookie(token, 8 * 3600) });
  }

  const me = session(req);
  if (!me) return fail(res, 401, 'Please sign in.');

  if (route === 'GET /api/admin/data') return ok(res, {
    username: me.username,
    notices: db.prepare('SELECT * FROM notices ORDER BY id DESC').all(),
    audit: db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 100').all(),
  });
  if (route === 'POST /api/admin/logout') {
    db.prepare('DELETE FROM sessions WHERE token=?').run(me.token);
    audit(me.username, 'signed out');
    return ok(res, {}, { 'Set-Cookie': cookie('', 0) });
  }
  if (route === 'POST /api/admin/password') {
    if (!checkPassword(String(body.current || ''), me)) return fail(res, 400, 'Current password is wrong.');
    if (String(body.next || '').length < 10) return fail(res, 400, 'Use at least 10 characters.');
    const { salt, hash } = hashPassword(String(body.next));
    db.prepare('UPDATE admins SET salt=?, hash=? WHERE id=?').run(salt, hash, me.id);
    db.prepare('DELETE FROM sessions WHERE admin_id=? AND token<>?').run(me.id, me.token);
    audit(me.username, 'changed password');
    return ok(res, {});
  }
  if (route === 'POST /api/admin/notices') {
    const title = String(body.title || '').trim().slice(0, 150), text = String(body.body || '').trim().slice(0, 2000);
    if (!title) return fail(res, 400, 'A title is required.');
    const old = body.id ? db.prepare('SELECT title,body,file FROM notices WHERE id=?').get(Number(body.id)) : null;
    if (body.id && !old) return fail(res, 404, 'Notice not found.');
    let file = body.removeFile ? '' : old?.file || '';
    if (body.fileData) {
      file = saveAttachment(body.fileData);
      if (!file) return fail(res, 400, 'Attach a PDF, JPG, PNG or WebP up to 3 MB.');
    }
    if (old && old.file !== file) removeAttachment(old.file);
    if (body.id) {
      db.prepare('UPDATE notices SET title=?, body=?, file=? WHERE id=?').run(title, text, file, Number(body.id));
      audit(me.username, 'edited notice', JSON.stringify({ old, new: { title, body: text, file } }));
    } else {
      db.prepare('INSERT INTO notices(title,body,created,file) VALUES(?,?,?,?)').run(title, text, new Date().toISOString(), file);
      audit(me.username, 'added notice', title);
    }
    return ok(res, {});
  }
  if (route === 'POST /api/admin/notices/archive') {
    const n = db.prepare('SELECT title FROM notices WHERE id=?').get(Number(body.id));
    if (!n) return fail(res, 404, 'Notice not found.');
    db.prepare('UPDATE notices SET archived=? WHERE id=?').run(body.archived ? 1 : 0, Number(body.id));
    audit(me.username, body.archived ? 'archived notice' : 'restored notice', n.title);
    return ok(res, {});
  }
  return fail(res, 404, 'Not found.');
}
