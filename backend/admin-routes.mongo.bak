// Admin API. Every route except login and the public notice list requires a valid session.
import { createHash, randomBytes } from 'node:crypto';
import { col, all, add, audit, hashPassword, checkPassword } from './admin-db.js';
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

async function session(req) {
  const token = tokenOf(req); if (!token) return null;
  const s = await col('sessions').findOne({ _id: sha(token) });
  if (!s || Date.now() - s.seen > IDLE_MS) return null;
  const a = await col('admins').findOne({ _id: s.admin_id });
  if (!a) return null;
  await col('sessions').updateOne({ _id: s._id }, { $set: { seen: Date.now() } });
  return { ...a, token: s._id };
}

export async function handleAdmin(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  if (route === 'GET /api/college-notices') return ok(res, await all('notices', { archived: 0 }, { id: -1 }));

  if (url.pathname === '/api/site' || url.pathname.startsWith('/api/uploads/') || url.pathname.startsWith('/api/admin/content/')) return handleContent(req, res, url, await session(req));

  let body = {};
  if (req.method === 'POST') {
    // JSON only: blocks cross-site HTML form posts.
    if (!String(req.headers['content-type']).startsWith('application/json')) return fail(res, 415, 'JSON required.');
    // Only a signed-in notice save may carry an attachment.
    const max = url.pathname === '/api/admin/notices' && await session(req) ? 4_500_000 : 10_000;
    try { body = await readJson(req, max); } catch { return fail(res, 400, 'Invalid request, or the file is over 3 MB.'); }
  }

  if (route === 'POST /api/admin/login') {
    const user = String(body.username || '').trim(), pass = String(body.password || '');
    const a = await col('admins').findOne({ username: user });
    if (a && a.locked_until > Date.now()) return fail(res, 429, 'Too many attempts. Try again in 15 minutes.');
    if (!a || !checkPassword(pass, a)) {
      if (a) {
        const n = a.failures + 1;
        await col('admins').updateOne({ _id: a._id }, { $set: { failures: n >= 5 ? 0 : n, locked_until: n >= 5 ? Date.now() + LOCK_MS : 0 } });
        await audit(a.username, 'sign-in failed');
      }
      return fail(res, 401, 'Wrong username or password.');
    }
    const token = randomBytes(32).toString('hex');
    await col('admins').updateOne({ _id: a._id }, { $set: { failures: 0, locked_until: 0 } });
    await col('sessions').insertOne({ _id: sha(token), admin_id: a._id, seen: Date.now() });
    await audit(a.username, 'signed in');
    return ok(res, { username: a.username }, { 'Set-Cookie': cookie(token, 8 * 3600) });
  }

  const me = await session(req);
  if (!me) return fail(res, 401, 'Please sign in.');

  if (route === 'GET /api/admin/data') return ok(res, {
    username: me.username,
    notices: await all('notices', {}, { id: -1 }),
    audit: await all('audit', {}, { id: -1 }, 100),
  });
  if (route === 'POST /api/admin/logout') {
    await col('sessions').deleteOne({ _id: me.token });
    await audit(me.username, 'signed out');
    return ok(res, {}, { 'Set-Cookie': cookie('', 0) });
  }
  if (route === 'POST /api/admin/password') {
    if (!checkPassword(String(body.current || ''), me)) return fail(res, 400, 'Current password is wrong.');
    if (String(body.next || '').length < 10) return fail(res, 400, 'Use at least 10 characters.');
    const { salt, hash } = hashPassword(String(body.next));
    await col('admins').updateOne({ _id: me._id }, { $set: { salt, hash } });
    await col('sessions').deleteMany({ admin_id: me._id, _id: { $ne: me.token } });
    await audit(me.username, 'changed password');
    return ok(res, {});
  }
  if (route === 'POST /api/admin/notices') {
    const title = String(body.title || '').trim().slice(0, 150), text = String(body.body || '').trim().slice(0, 2000);
    if (!title) return fail(res, 400, 'A title is required.');
    const old = body.id ? await col('notices').findOne({ _id: Number(body.id) }, { projection: { _id: 0, title: 1, body: 1, file: 1 } }) : null;
    if (body.id && !old) return fail(res, 404, 'Notice not found.');
    let file = body.removeFile ? '' : old?.file || '';
    if (body.fileData) {
      file = await saveAttachment(body.fileData);
      if (!file) return fail(res, 400, 'Attach a PDF, JPG, PNG or WebP up to 3 MB.');
    }
    if (old && old.file !== file) await removeAttachment(old.file);
    if (body.id) {
      await col('notices').updateOne({ _id: Number(body.id) }, { $set: { title, body: text, file } });
      await audit(me.username, 'edited notice', JSON.stringify({ old, new: { title, body: text, file } }));
    } else {
      await add('notices', { title, body: text, archived: 0, created: new Date().toISOString(), file });
      await audit(me.username, 'added notice', title);
    }
    return ok(res, {});
  }
  if (route === 'POST /api/admin/notices/archive') {
    const n = await col('notices').findOne({ _id: Number(body.id) });
    if (!n) return fail(res, 404, 'Notice not found.');
    await col('notices').updateOne({ _id: n._id }, { $set: { archived: body.archived ? 1 : 0 } });
    await audit(me.username, body.archived ? 'archived notice' : 'restored notice', n.title);
    return ok(res, {});
  }
  return fail(res, 404, 'Not found.');
}
