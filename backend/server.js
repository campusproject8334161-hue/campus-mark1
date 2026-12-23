// TS SBTET attendance proxy. Zero dependencies (needs Node 18+ for built-in fetch).
//   GET /api/attendance/:pin  ->  { ok:true, data:{ summary, days, months } }  |  { ok:false, error:{ code, message } }
//   GET /api/results/:pin?scheme=c24|c26&semester=1SEM..6SEM|1YR&exam=mid1|mid2|semester[&passType=regular|backlog&examMonthYearId=<id>]
//        ->  { ok:true, data:{ pin, scheme, semester, exam, studentName, columns, rows, summary:[{label,value}], info, otherDetails, ... } }
//        passType + examMonthYearId are required for exam=semester only. 404 when SBTET has no record or answers with an HTML page.
//   GET /api/results/:pin/consolidated
//        ->  { ok:true, data:{ pin, studentName, columns, summary, info, otherDetails, semesters:[{ semester, semId, summary, rows }] } }
//        All semesters of one student from SBTET's GetConsolidatedResults. Takes only the PIN. 404 when SBTET has no record or answers with an HTML page.
//   GET /api/notifications  ->  { ok:true, data:{ items, fetchedAt, stale } }  (SBTET circulars; SBTET_NOTIFICATIONS_URL overrides upstream)
//   GET /health
// Env: PORT (5000) HOST (127.0.0.1) CORS_ORIGIN (unset = no CORS headers) UPSTREAM_TIMEOUT_MS (15000)
//      SBTET_SCHEME_C24 / SBTET_SCHEME_C26 (override the SchemeId, defaults 11 / 12)
//      SBTET_ATTENDANCE_URL (override upstream) DEBUG=1 (enables ?raw=1 to see the untouched SBTET reply)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseUpstream } from './util.js';
import { resolveResults, parseResultQuery } from './results.js';
import { resolveConsolidated } from './consolidated.js';
import { resolveNotifications } from './notifications.js';
import { parsePinStructure } from '../src/data/academic/pin.js'; // same PIN rules as the frontend

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '127.0.0.1';
const UPSTREAM = process.env.SBTET_ATTENDANCE_URL || 'https://www.sbtet.telangana.gov.in/api/api/PreExamination/getAttendanceReport';
const TIMEOUT = Number(process.env.UPSTREAM_TIMEOUT_MS) || 15000;
const CACHE_MS = 60_000;
const cache = new Map();

// The built website (npm run build). Unknown paths get index.html so React Router links work on refresh.
const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
async function serveSite(pathname, res) {
  let file = join(DIST, decodeURIComponent(pathname));
  if (!file.startsWith(DIST + sep) || !extname(file)) file = join(DIST, 'index.html');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found. Run npm run build first.'); }
}

const send = (res, status, body) => {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (process.env.CORS_ORIGIN) headers['Access-Control-Allow-Origin'] = process.env.CORS_ORIGIN;
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
};
const fail = (res, status, code, message) => send(res, status, { ok: false, error: { code, message } });

// Accepts { summary, days, months } or ADO-style { Table, Table1, Table2 } or [[summary],[days],[months]].
export function extract(raw) {
  const pick = (o, ...names) => { for (const k of Object.keys(o || {})) if (names.includes(k.toLowerCase())) return o[k]; };
  let summary, days, months;
  if (Array.isArray(raw)) [summary, days, months] = raw;
  else if (raw && typeof raw === 'object') {
    summary = pick(raw, 'summary'); days = pick(raw, 'days'); months = pick(raw, 'months');
    if (summary === undefined && days === undefined) { summary = pick(raw, 'table'); days = pick(raw, 'table1'); months = pick(raw, 'table2'); }
  }
  if (Array.isArray(summary)) summary = summary[0];
  return { summary: summary && typeof summary === 'object' ? summary : null, days: Array.isArray(days) ? days : [], months: Array.isArray(months) ? months : [] };
}

async function handleAttendance(pin, wantRaw, res) {
  const hit = cache.get(pin);
  if (!wantRaw && hit && Date.now() - hit.at < CACHE_MS) return send(res, 200, { ok: true, data: hit.data });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  let text, status;
  try {
    const r = await fetch(`${UPSTREAM}?Pin=${encodeURIComponent(pin)}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    status = r.status; text = await r.text();
  } catch (e) {
    console.error(`[${pin}] upstream request failed:`, e.cause?.code || e.name, e.message);
    return fail(res, 502, 'UPSTREAM', ctrl.signal.aborted ? 'SBTET did not respond in time.' : 'Could not reach the SBTET server.');
  } finally { clearTimeout(timer); }

  if (status >= 400) { console.error(`[${pin}] upstream HTTP ${status}`); return fail(res, 502, 'UPSTREAM', `SBTET returned HTTP ${status}.`); }
  let raw;
  try { raw = parseUpstream(text); } catch { console.error(`[${pin}] upstream was not JSON:`, text.slice(0, 200)); return fail(res, 502, 'UPSTREAM', 'SBTET returned an unreadable response.'); }
  if (wantRaw && process.env.DEBUG) return send(res, 200, { ok: true, raw });

  const data = extract(raw);
  if (!data.summary || !Object.keys(data.summary).length) {
    const shape = raw && typeof raw === 'object' ? Object.keys(raw).join(',') : typeof raw;
    console.error(`[${pin}] no summary in upstream reply (shape: ${shape})`);
    return fail(res, 404, 'NOT_FOUND', 'No attendance record was found for this PIN.');
  }
  if (data.summary.Pin && String(data.summary.Pin).trim().toUpperCase() !== pin) return fail(res, 502, 'UPSTREAM', 'SBTET returned a record for a different PIN.');
  cache.set(pin, { at: Date.now(), data });
  return send(res, 200, { ok: true, data });
}

export const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'OPTIONS') { send(res, 204, {}); return; }
    // Admin routes load on demand, so the SBTET proxy still runs where node:sqlite is unavailable.
    if (url.pathname.startsWith('/api/admin/') || url.pathname.startsWith('/api/uploads/') || url.pathname === '/api/site' || url.pathname === '/api/college-notices') {
      const { handleAdmin } = await import('./admin-routes.js');
      return await handleAdmin(req, res, url);
    }
    if (url.pathname === '/api/lost-found' || url.pathname === '/api/lost-found/close') {
      const { handleLostFound } = await import('./lostfound.js');
      return await handleLostFound(req, res, url, send, fail);
    }
    if (req.method !== 'GET') return fail(res, 405, 'METHOD', 'Only GET is supported.');
    if (url.pathname === '/health') return send(res, 200, { ok: true });
    if (url.pathname !== '/api' && !url.pathname.startsWith('/api/')) return await serveSite(url.pathname, res);
    if (url.pathname === '/api/notifications') {
      const r = await resolveNotifications();
      return send(res, r.status, r.body);
    }
    const cm = /^\/api\/results\/([^/]+)\/consolidated$/.exec(url.pathname);
    if (cm) {
      const cq = parsePinStructure(decodeURIComponent(cm[1]));
      if (!cq.ok) return fail(res, 400, 'INVALID_PIN', cq.error.message);
      const r = await resolveConsolidated(cq.pin);
      return send(res, r.status, r.body);
    }
    const rm = /^\/api\/results\/([^/]+)$/.exec(url.pathname);
    if (rm) {
      const rq = parsePinStructure(decodeURIComponent(rm[1]));
      if (!rq.ok) return fail(res, 400, 'INVALID_PIN', rq.error.message);
      const q = parseResultQuery(url.searchParams);
      if (q.error) return fail(res, 400, 'INVALID_REQUEST', q.error);
      const r = await resolveResults(rq.pin, q);
      return send(res, r.status, r.body);
    }
    const m = /^\/api\/attendance\/([^/]+)$/.exec(url.pathname);
    if (!m) return fail(res, 404, 'ROUTE', 'Not found.');
    const q = parsePinStructure(decodeURIComponent(m[1]));
    if (!q.ok) return fail(res, 400, 'INVALID_PIN', q.error.message);
    const pin = q.pin;
    await handleAttendance(pin, url.searchParams.get('raw') === '1', res);
  } catch (e) {
    console.error('unexpected error:', e);
    if (!res.headersSent) fail(res, 500, 'INTERNAL', 'Unexpected server error.');
  }
});

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('server.js')) {
  server.listen(PORT, HOST, () => console.log(`Attendance proxy listening on http://${HOST}:${PORT}`));
}
