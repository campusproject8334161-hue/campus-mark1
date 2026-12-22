// Circulars proxy checks against a fake upstream. Run: node backend/test-notifications.mjs
import http from 'node:http';
import { resolveNotifications, clearNotificationsCache, normalizeCirculars } from './notifications.js';

let fail = 0; const t = (n, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n}`); if (!ok) fail++; };
const row = (ID, NotificationDate, IsActive = 1, Url = 'https://sbtet.telangana.gov.in/downloads/Circular/Mid Exam January - 2027.pdf') => ({ ID, Title: `Circular ${ID}`, Url, NotificationDate, CircularType: 'Pre-Examination', IsActive });
let mode = 'ok';
const fake = http.createServer((req, res) => {
  if (mode === 'down') { res.writeHead(500); return res.end('<html></html>'); }
  const table = [row(1, '2026-12-01T00:00:00'), row(2, '2026-12-14T00:00:00'), row(3, '2026-12-20T00:00:00', 0), row(4, '2026-11-01T00:00:00', 1, 'https://evil.example/x.pdf')];
  res.end(JSON.stringify(JSON.stringify({ Table: table }))); // double-encoded, like SBTET
});
await new Promise(r => fake.listen(0, '127.0.0.1', r));
process.env.SBTET_NOTIFICATIONS_URL = `http://127.0.0.1:${fake.address().port}`;

let r = await resolveNotifications();
const items = r.body.data?.items ?? [];
t('N1 unwraps, drops inactive, newest first', r.status === 200 && items.map(i => i.id).join() === '2,1,4');
t('N2 spaces in file names are encoded', items[0]?.url?.endsWith('/Mid%20Exam%20January%20-%202027.pdf'));
t('N3 non-SBTET links are dropped', items[2]?.url === null);
const dated = (NotificationDate, timeStamp) => normalizeCirculars({ Table: [{ ...row(9, NotificationDate), timeStamp }] })[0].date;
t('N5 swapped day and month are corrected', dated('2026-10-07T00:00:00', '2026-07-10T18:11:49.56') === '2026-07-10');
t('N6 other official dates are kept', dated('2026-12-11T00:00:00', '2026-11-12T16:17:54.313') === '2026-12-11');
mode = 'down'; clearNotificationsCache(); r = await resolveNotifications();
t('N4 upstream failure => 502 with a safe message', r.status === 502 && r.body.ok === false);
fake.close();
console.log(fail ? `\n${fail} FAILED` : '\nAll notification tests passed'); process.exit(fail ? 1 : 0);
