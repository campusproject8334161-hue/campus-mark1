// TS SBTET circulars for the public portal: GET /api/notifications
//   -> { ok:true, data:{ items:[{ id, title, url, date, category }], fetchedAt, stale } }
import { parseUpstream } from './util.js';

const DEFAULT_URL = 'https://www.sbtet.telangana.gov.in/api/api/AdminService/getCircularsActive';
const CACHE_MS = 5 * 60_000;
const MAX_ITEMS = 50;
let cache = null;
export const clearNotificationsCache = () => { cache = null; };

// Only links to SBTET itself are passed on. new URL() encodes the spaces in SBTET's file names.
const safeUrl = value => {
  try {
    const u = new URL(String(value ?? '').trim());
    return /^https?:$/.test(u.protocol) && /(^|\.)sbtet\.telangana\.gov\.in$/i.test(u.hostname) ? u.href : null;
  } catch { return null; }
};

const isoDay = value => /^\d{4}-\d{2}-\d{2}/.exec(String(value ?? ''))?.[0] ?? null;

// SBTET sometimes saves NotificationDate with day and month swapped. Correct it only when
// swapping them gives exactly the upload date (timeStamp).
const circularDate = c => {
  const date = isoDay(c.NotificationDate);
  const uploaded = isoDay(c.timeStamp);
  if (!date || !uploaded) return date;
  const [y, m, d] = date.split('-');
  return `${y}-${d}-${m}` === uploaded ? uploaded : date;
};

export function normalizeCirculars(raw) {
  if (!Array.isArray(raw?.Table)) return null;
  return raw.Table
    .filter(c => c && Number(c.IsActive) === 1 && String(c.Title ?? '').trim())
    .map(c => ({
      id: c.ID, title: String(c.Title).trim(), url: safeUrl(c.Url) ?? safeUrl(c.ExamsSiteUrl),
      date: circularDate(c),
      category: String(c.CircularType ?? '').trim() || null,
    }))
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || Number(b.id) - Number(a.id))
    .slice(0, MAX_ITEMS);
}

const reply = stale => ({ status: 200, body: { ok: true, data: { items: cache.items, fetchedAt: new Date(cache.at).toISOString(), stale } } });

export async function resolveNotifications() {
  if (cache && Date.now() - cache.at < CACHE_MS) return reply(false);
  try {
    const r = await fetch(process.env.SBTET_NOTIFICATIONS_URL || DEFAULT_URL, {
      signal: AbortSignal.timeout(Number(process.env.UPSTREAM_TIMEOUT_MS) || 15000),
      headers: { Accept: 'application/json, text/plain, */*', Referer: 'https://www.sbtet.telangana.gov.in/' },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const items = normalizeCirculars(parseUpstream(await r.text()));
    if (!items) throw new Error('unexpected response shape');
    cache = { at: Date.now(), items };
    return reply(false);
  } catch (e) {
    console.error('[notifications] upstream failed:', e.cause?.code || e.name, e.message);
    // An older copy, marked as such, is better than nothing.
    if (cache) return reply(true);
    return { status: 502, body: { ok: false, error: { code: 'UPSTREAM', message: 'SBTET circulars are unavailable right now.' } } };
  }
}
