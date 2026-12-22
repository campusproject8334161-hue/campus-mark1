// Runs the proxy against a fake SBTET upstream. No internet needed.  node test.mjs
import http from 'node:http';
import { readFileSync } from 'node:fs';
const echo = (f, pin) => { f[0].studentInfo[0].Pin = pin.toUpperCase(); return f; }; // real SBTET echoes the requested PIN
const fx = n => JSON.parse(readFileSync(new URL(`./fixtures/${n}.json`, import.meta.url), 'utf8'));
let fail = 0; const t = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); if (!ok) fail++; };
const summary = { Pin: '24005-CS-033', Name: 'TEST', Percentage: 72.73, NumberOfDaysPresent: 16, WorkingDays: 22 };
const days = [{ Date: '2026-11-23T00:00:00', Status: 'P', AttendanceMonth: 'November', mnt: 11, Day: '23', nod: 30, yr: 2026 }];
const months = [{ AttendanceMonth: 'November', nod: 30 }];
let mode = 'plain', hits = 0;
let repMode = 'c24', repUrls = []; // fake GetC18MidStudentWiseReport
let semMode = 'ok', semUrls = []; // fake GetStudentWiseReport (Semester)
let consMode = 'ok', consUrls = []; // fake GetConsolidatedResults
const up = http.createServer((req, res) => {
  if (req.url.startsWith('/res/GetConsolidatedResults')) { consUrls.push(req.url); const pin = new URL(req.url, 'http://x').searchParams.get('Pin');
    if (consMode === 'html') return res.end('<!DOCTYPE html><html><body>nope</body></html>');
    if (consMode === 'reject') return res.end('<html><head><title>Request Rejected</title></head><body>Your support ID is: 5</body></html>');
    if (consMode === 'down') { res.writeHead(500); return res.end('x'); }
    if (consMode === 'slow') return;
    if (consMode === 'empty') return res.end(JSON.stringify({ Table: [], Table1: [], Table2: [], Table3: [] }));
    if (consMode === 'shape') return res.end(JSON.stringify({ Message: 'Invalid' }));
    const f = fx('consolidated-c24'), echoed = s => JSON.parse(JSON.stringify(s).replaceAll('24005-CS-033', pin.toUpperCase())); // real SBTET echoes the requested PIN
    if (consMode === 'otherpin') return res.end(JSON.stringify(JSON.parse(JSON.stringify(f).replaceAll('24005-CS-033', '24005-CS-099'))));
    if (consMode === 'rowpin') { const g = echoed(f); g.Table2[0].pin = '24005-CS-099'; return res.end(JSON.stringify(g)); }
    if (consMode === 'double') return res.end(JSON.stringify(JSON.stringify(echoed(f))));
    return res.end(JSON.stringify(echoed(f))); }
  if (req.url.startsWith('/res/GetStudentWiseReport')) { semUrls.push(req.url); const sp = new URL(req.url, 'http://x').searchParams, pin = sp.get('Pin');
    if (semMode === 'html500') { res.writeHead(500); return res.end('<html><body>Internal Server Error</body></html>'); }
    if (semMode === 'reject403') { res.writeHead(403); return res.end('<html><head><title>Request Rejected</title></head><body>Your support ID is: 77</body></html>'); }
    if (semMode === 'html') return res.end('<!DOCTYPE html><html><body>nope</body></html>');
    if (semMode === 'reject') return res.end("<html><head><title>Request Rejected</title></head><body>The requested URL was rejected. Please consult with your administrator.<br><br>Your support ID is: 2814299085165623232<br><br></body></html>");
    if (semMode === 'empty') return res.end(JSON.stringify([{ studentWiseReport: [], studentInfo: [{ Pin: pin.toUpperCase(), StudentName: 'X' }] }]));
    if (semMode === 'otherpin') { const f = fx('semester-c24'); f[0].studentInfo[0].Pin = '24005-CS-099'; return res.end(JSON.stringify(f)); }
    if (semMode === 'shape') return res.end(JSON.stringify([{ nothing: 1 }]));
    if (['nomark', 'badmark', 'ownmonth', 'blankmonth'].includes(semMode)) { const f = echo(fx('semester-c24'), pin);
      if (semMode === 'nomark') f[0].studentWiseReport[1].SubjectTotal = null;
      if (semMode === 'badmark') f[0].studentWiseReport[1].SubjectTotal = 'AB';
      if (semMode === 'ownmonth') f[0].studentInfo[0].ExamMonthYear = 'NOV-2024';
      if (semMode === 'blankmonth') f[0].studentInfo[0].ExamMonthYear = '  ';
      return res.end(JSON.stringify(f)); }
    return res.end(JSON.stringify(echo(fx(sp.get('StudentTypeId') === '2' ? 'semester-c24-backlog' : 'semester-c24'), pin))); }
  if (req.url.startsWith('/res/GetC18MidStudentWiseReport')) { repUrls.push(req.url); const pin = new URL(req.url, 'http://x').searchParams.get('Pin');
    if (repMode === 'c24' && new URL(req.url, 'http://x').searchParams.get('ExamTypeId') === '2') return res.end(JSON.stringify(echo(fx(pin.toUpperCase().includes('-SCT-') ? 'mid2-c26-empty' : 'mid2-c24'), pin)));
    if (repMode === 'slow') return; if (repMode === 'down') { res.writeHead(500); return res.end('x'); } if (repMode === 'html') return res.end('<html/>');
    if (repMode === 'double') return res.end(JSON.stringify(JSON.stringify(echo(fx('mid1-c24'), pin))));
    if (repMode === 'empty') return res.end(JSON.stringify([{ studentWiseReport: [], studentInfo: [] }]));
    if (repMode === 'nulls') return res.end(JSON.stringify([{ studentWiseReport: null, studentInfo: null }]));
    if (repMode === 'shape') return res.end(JSON.stringify({ Message: 'Invalid' }));
    if (repMode === 'otherpin') { const f = fx('mid1-c26-sct'); f[0].studentInfo[0].Pin = '26005-SCT-009'; return res.end(JSON.stringify(f)); }
    if (repMode === 'minimal') return res.end(JSON.stringify([{ studentWiseReport: [{ Subject_Code: 'X-1', MID1_MARKS: '5', MID2_MARKS: null }], studentInfo: [{ StudentName: 'ONLY NAME' }] }]));
    if (repMode === 'bare') return res.end(JSON.stringify(echo(fx('mid1-c24'), pin)[0]));
    if (repMode === 'emptyarr') return res.end('[]');
    if (repMode === 'string') return res.end(JSON.stringify('oops'));
    return res.end(JSON.stringify(echo(pin.toUpperCase().includes('-SCT-') ? fx('mid1-c26-sct') : fx('mid1-c24'), pin))); }
  if (req.url.startsWith('/result')) { const m = new URL(req.url, 'http://x').searchParams.get('mode'); if (m === 'slow') return; if (m === 'bad') return res.end('not json'); if (m === 'none') return res.end('{}'); if (m === 'shape') return res.end(JSON.stringify({ x: 1 })); return res.end(JSON.stringify({ rows: [{ c: 'X-1', m: 20 }, { c: 'X-2', m: null }] })); }
  hits++; const pin = new URL(req.url, 'http://x').searchParams.get('Pin');
  if (mode === 'slow') return;
  if (mode === 'down500') { res.writeHead(500); return res.end('boom'); }
  if (mode === 'html') return res.end('<html>maintenance</html>');
  const body = mode === 'double' ? JSON.stringify(JSON.stringify({ summary: [summary], days, months }))
    : mode === 'tables' ? JSON.stringify({ Table: [summary], Table1: days, Table2: months })
    : mode === 'empty' ? JSON.stringify({ Table: [], Table1: [], Table2: [] })
    : mode === 'otherpin' ? JSON.stringify({ summary: { ...summary, Pin: '24005-CS-034' }, days, months })
    : JSON.stringify({ summary, days, months });
  res.end(body);
});
await new Promise(r => up.listen(0, '127.0.0.1', r));
process.env.SBTET_ATTENDANCE_URL = `http://127.0.0.1:${up.address().port}/x`;
process.env.SBTET_RESULTS_BASE = `http://127.0.0.1:${up.address().port}/res`;
process.env.UPSTREAM_TIMEOUT_MS = '300'; process.env.DEBUG = '1';
const { server } = await import('./server.js');
const { clearResultsCache } = await import('./results.js');
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const get = async p => { const r = await fetch(base + p); return { s: r.status, b: await r.json() }; };
// each case uses a distinct PIN suffix-free trick: change mode, then use cache-busting by a fresh PIN
let n = 0; const pin = () => `24005-CS-${String(++n).padStart(3, '0')}`;
const withPin = (obj, p) => JSON.parse(JSON.stringify(obj).replaceAll('24005-CS-033', p));

for (const m of ['plain', 'double', 'tables']) {
  mode = m; const p = pin();
  // make upstream summary.Pin match the requested pin
  summary.Pin = p; const r = await get(`/api/attendance/${p}`);
  t(`${m}: 200 + contract shape`, r.s === 200 && r.b.ok && r.b.data.summary.Name === 'TEST' && r.b.data.days.length === 1 && r.b.data.months.length === 1, JSON.stringify(r.b).slice(0, 60));
}
mode = 'plain'; { const p = pin(); summary.Pin = p; await get(`/api/attendance/${p}`); const before = hits; await get(`/api/attendance/${p}`); t('cache: 2nd call not forwarded', hits === before); }
{ const r = await get('/api/attendance/bad-pin'); t('bad PIN => 400 INVALID_PIN', r.s === 400 && r.b.error.code === 'INVALID_PIN'); }
{ const p = pin().toLowerCase(); summary.Pin = p.toUpperCase(); const r = await get(`/api/attendance/${p}`); t('lowercase PIN normalised', r.s === 200); }
{ const p = '26005-SCT-001'; summary.Pin = p; const r = await get(`/api/attendance/${p}`); t('SCT attendance PIN accepted + forwarded', r.s === 200 && r.b.data.summary.Pin === p); }
{ const r = await get('/api/attendance/24005-CSE-001'); t('3-letter code for a 2-letter branch => 400', r.s === 400 && r.b.error.code === 'INVALID_PIN'); }
mode = 'empty'; { const r = await get(`/api/attendance/${pin()}`); t('empty upstream => 404 NOT_FOUND', r.s === 404 && r.b.error.code === 'NOT_FOUND'); }
mode = 'otherpin'; { const r = await get(`/api/attendance/${pin()}`); t('mismatched PIN refused => 502', r.s === 502); }
mode = 'down500'; { const r = await get(`/api/attendance/${pin()}`); t('upstream 500 => 502 UPSTREAM', r.s === 502 && r.b.error.code === 'UPSTREAM'); }
mode = 'html'; { const r = await get(`/api/attendance/${pin()}`); t('non-JSON upstream => 502', r.s === 502); }
mode = 'slow'; { const r = await get(`/api/attendance/${pin()}`); t('timeout => 502 with message', r.s === 502 && /in time/.test(r.b.error.message)); }
mode = 'plain'; { const p = pin(); summary.Pin = p; const r = await get(`/api/attendance/${p}?raw=1`); t('?raw=1 works only with DEBUG', r.s === 200 && 'raw' in r.b); }
{ const r = await get('/health'); t('health', r.b.ok === true); }

// --- Results (fake upstream serves fixtures; every request SBTET receives is recorded)
const { sources } = await import('./sources/index.js');
const R = (pin, q) => `/api/results/${pin}?${q}`;
const C24 = 'scheme=c24&semester=1SEM&exam=mid1', C26 = 'scheme=c26&semester=1YR&exam=mid1';
const sp = u => new URL(u, 'http://x');
repMode = 'c24'; semMode = 'ok';
t('B0 shipped registry: Mid1 (1), Mid2 (2) and Semester (5)', JSON.stringify(Object.keys(sources)) === '["1","2","5"]');
{ const r = await get('/api/results/options?schemeId=11'); t('B0b the old options route is gone ("options" is just an invalid PIN)', r.s === 400 && r.b.error.code === 'INVALID_PIN'); }

// Mid-1
{ const r = await get(R('24005-CS-033', C24)); const d = r.b.data, g = l => d.info.find(x => x.label === l).value, u = sp(repUrls.at(-1));
  t('B1 C24 Mid-1 (array-wrapped reply) => 200 + contract (pin, scheme, semester, exam, studentName, columns, rows, summary[])', r.s === 200 && r.b.ok && d.pin === '24005-CS-033' && d.scheme === 'C-24' && d.semester === '1SEM' && d.exam === 'Mid-1' && d.studentName === 'TEST STUDENT ONE' && d.rows.length === 4 && Array.isArray(d.columns) && Array.isArray(d.summary) && d.summary.every(x => 'label' in x && 'value' in x), JSON.stringify(r.b).slice(0, 90));
  t('B2 SBTET request: verified path, exact params, PIN in LOWERCASE', u.pathname === '/res/GetC18MidStudentWiseReport' && u.search === '?ExamTypeId=1&Pin=24005-cs-033&SchemeId=11&SemYearId=1', u.search);
  t('B3 Mid-1 does not send Semester-only params', !/ExamMonthYearId|StudentTypeId/.test(u.search));
  t('B4 PIN, branch (with code), college, semester, examination, month/year shown', g('PIN') === '24005-CS-033' && g('Branch Name') === 'COMPUTER SCIENCE AND ENGINEERING (CS)' && g('College Name') === 'GOVT POLYTECHNIC,NIZAMABAD' && g('Semester') === '1SEM' && g('Examination') === 'Mid-1' && g('Examination Month & Year') === 'SEP-2024-C24');
  t('B5 NULL mark stays null (never 0); a real "0" stays "0"; marks exact', d.rows[2].MID1_MARKS === null && d.rows[3].MID1_MARKS === '0' && d.rows[1].MID1_MARKS === '16.5' && d.rows[0].MID1_MARKS === '16');
  t('B6 columns: all-null ones left out; friendly labels', JSON.stringify(d.columns.map(c => c.label)) === '["Subject Code","Subject Name","Mid-1 Marks"]');
  t('B6b no credit data in Mid-1 rows', d.rows.every(x => !Object.keys(x).some(k => /credit/i.test(k))));
  t('B7 CollegeCode kept under otherDetails', JSON.stringify(d.otherDetails) === '[{"label":"College Code","value":"005"}]');
  t('B8 lower-case PIN in our request works', (await get(R('24005-cs-033', C24))).s === 200); }
{ repMode = 'minimal'; const r = await get(R('24005-CS-080', C24)); const g = l => r.b.data.info.find(x => x.label === l).value;
  t('B9 fields SBTET does not return are not invented', r.s === 200 && g('Student Name') === 'ONLY NAME' && g('College Name') === null && g('Examination') === null && g('PIN') === '24005-CS-080');
  t('B9b a column that is null in every row is dropped', r.b.data.columns.map(c => c.key).join() === 'Subject_Code,MID1_MARKS'); repMode = 'c24'; }
{ repMode = 'bare'; const r = await get(R('24005-CS-081', C24)); t('B9c a bare (non-array) object is accepted too', r.s === 200 && r.b.data.rows.length === 4); repMode = 'c24'; }
{ const r = await get(R('26005-sct-001', C26)); const u = sp(repUrls.at(-1)), d = r.b.data, g = l => d.info.find(x => x.label === l).value;
  t('B10 C26 1YR Mid-1 => 200; SchemeId 12, SemYearId 11, 3-letter PIN forwarded (lowercase)', r.s === 200 && u.search === '?ExamTypeId=1&Pin=26005-sct-001&SchemeId=12&SemYearId=11', u.search);
  t('B11 C26 SCT details and contract labels (C-26, 1YR, Mid-1)', g('PIN') === '26005-SCT-001' && g('Branch Name') === 'Semiconductor Technology (SCT)' && g('Semester') === '1YR' && d.scheme === 'C-26' && d.semester === '1YR' && d.exam === 'Mid-1' && d.pin === '26005-SCT-001');
  t('B13b C26 null mark kept', d.rows[2].MID1_MARKS === null && d.rows[0].MID1_MARKS === '17'); }
for (const pin of ['24005-EC-001', '25005-EE-002', '24005-ME-003', '24005-CE-004', '24005-ES-005']) { const r = await get(R(pin, C24)); t(`B14 two-letter PIN ${pin} accepted`, r.s === 200 && r.b.data.pin === pin); }
{ const r = await get(R('24005-CSE-033', C24)); t('B15 3-letter code for a 2-letter branch => 400 INVALID_PIN', r.s === 400 && r.b.error.code === 'INVALID_PIN'); }
{ const r = await get(R('bad', C24)); t('B16 bad PIN => 400 INVALID_PIN', r.s === 400 && r.b.error.code === 'INVALID_PIN'); }

// Validation: nothing invalid reaches SBTET
const n0 = repUrls.length + semUrls.length;
for (const [name, q] of [['no params', ''], ['unknown scheme', 'scheme=c30&semester=1SEM&exam=mid1'], ['old numeric schemeId only', 'schemeId=11&semYearId=1&examTypeId=1'], ['missing semester', 'scheme=c24&exam=mid1'], ['junk semester', 'scheme=c24&semester=7SEM&exam=mid1'], ['missing exam', 'scheme=c24&semester=1SEM'], ['unknown exam', 'scheme=c24&semester=1SEM&exam=mid3'],
  ['C24 semester on C26 (1SEM)', 'scheme=c26&semester=1SEM&exam=mid1'], ['C26 1YR on C24', 'scheme=c24&semester=1YR&exam=mid1'],
  ['Semester without passType', 'scheme=c24&semester=1SEM&exam=semester&examMonthYearId=87'], ['Semester without examMonthYearId', 'scheme=c24&semester=1SEM&exam=semester&passType=regular'],
  ['Semester bad passType', 'scheme=c24&semester=1SEM&exam=semester&passType=supply&examMonthYearId=87'], ['Semester unlisted examMonthYearId', 'scheme=c24&semester=1SEM&exam=semester&passType=regular&examMonthYearId=999'], ['Semester junk examMonthYearId', 'scheme=c24&semester=1SEM&exam=semester&passType=regular&examMonthYearId=87;1']]) {
  const r = await get(R('24005-CS-033', q)); t(`B17 ${name} => 400 INVALID_REQUEST`, r.s === 400 && r.b.error.code === 'INVALID_REQUEST', `${r.s}`); }
t('B18 invalid requests never reach SBTET', repUrls.length + semUrls.length === n0);
{ const r = await get(R('24005-CS-033', 'scheme=C-24&semester=1sem&exam=MID1')); t('B18b scheme / semester / exam are case-insensitive ("C-24", "1sem", "MID1")', r.s === 200 && r.b.data.scheme === 'C-24'); }

// switching semester / caching / pass type + month-year on Mid is ignored
{ const a = await get(R('24005-CS-050', 'scheme=c24&semester=2SEM&exam=mid1')), b = await get(R('24005-CS-050', 'scheme=c24&semester=3SEM&exam=mid1'));
  const ids = repUrls.slice(-2).map(u => sp(u).searchParams.get('SemYearId'));
  t('B23 each semester sends its own SemYearId (2SEM=2, 3SEM=3)', a.s === 200 && b.s === 200 && ids.join() === '2,3' && a.b.data.semester === '2SEM' && b.b.data.semester === '3SEM', ids.join()); }
{ const k = repUrls.length; await get(R('24005-CS-051', C24)); await get(R('24005-CS-051', C24)); t('B24 identical query served from the 1-minute cache', repUrls.length === k + 1);
  await get(R('24005-CS-051', `${C24}&passType=backlog&examMonthYearId=104`)); t('B24b stray Semester-only params on a Mid request neither change the SBTET call nor bust the cache', repUrls.length === k + 1);
  await get(R('24005-CS-051', 'scheme=c24&semester=1SEM&exam=mid2')); t('B24c a different exam is a different cache key', repUrls.length === k + 2); }

// Mid-2
const M2 = 'scheme=c24&semester=1SEM&exam=mid2';
{ const k = repUrls.length; const r = await get(R('24005-CS-033', M2)); const d = r.b.data, u = sp(repUrls.at(-1));
  t('M1 C24 Mid-2 => 200 + sheet', r.s === 200 && d.exam === 'Mid-2' && d.rows.length === 4 && repUrls.length === k + 1);
  t('M2 SBTET request: Mid endpoint with ExamTypeId=2', u.pathname === '/res/GetC18MidStudentWiseReport' && u.search === '?ExamTypeId=2&Pin=24005-cs-033&SchemeId=11&SemYearId=1', u.search);
  t('M3 Mid-2 columns', JSON.stringify(d.columns.map(c => c.label)) === '["Subject Code","Subject Name","Mid-2 Marks"]' && d.rows.every(x => !Object.keys(x).some(k => /credit/i.test(k))));
  t('M4 Mid-2 marks exact', d.rows[0].MID2_MARKS === '13' && d.rows[1].MID2_MARKS === '7.5' && d.rows[2].MID2_MARKS === null && d.rows[3].MID2_MARKS === '0'); }
{ const r = await get(R('26005-SCT-001', 'scheme=c26&semester=1YR&exam=mid2'));
  t('M6 unpublished Mid-2 (studentWiseReport: [] with studentInfo present) => 404 NOT_FOUND, no blank sheet', r.s === 404 && r.b.error.code === 'NOT_FOUND' && /Mid-2/.test(r.b.error.message) && /1YR/.test(r.b.error.message) && !r.b.data);
  repMode = 'empty'; const r2 = await get(R('24005-CS-090', C24)); t('M6b the same for Mid-1', r2.s === 404 && r2.b.error.code === 'NOT_FOUND'); repMode = 'c24'; }

// Semester Examination (Regular + Backlog, ExamMonthYearId from the dropdown)
const SM = (my, pt = 'regular', sem = '1SEM', sch = 'c24') => `scheme=${sch}&semester=${sem}&exam=semester&passType=${pt}&examMonthYearId=${my}`;
semMode = 'ok';
{ const k = semUrls.length; const r = await get(R('24005-cs-033', SM(87))); const d = r.b.data, u = sp(semUrls.at(-1));
  t('S1 C24 1SEM Semester Regular => 200 + contract labels', r.s === 200 && r.b.ok && d.exam === 'Semester Examination' && d.scheme === 'C-24' && d.semester === '1SEM' && d.passType === 'regular' && d.examMonthYear === 'C24-DEC-2024' && d.examMonthYearId === 87 && semUrls.length === k + 1, JSON.stringify(r.b).slice(0, 80));
  t('S2 SBTET request: GetStudentWiseReport, params as captured, ExamMonthYearId=87, StudentTypeId=1, PIN lowercase', u.pathname === '/res/GetStudentWiseReport' && u.search === '?ExamMonthYearId=87&ExamTypeId=5&Pin=24005-cs-033&SchemeId=11&SemYearId=1&StudentTypeId=1', u.search);
  t('S3 every non-empty subject column shown', JSON.stringify(d.columns.map(c => c.label)) === '["Subject Code","Subject Name","Mid-1 Marks","Mid-2 Marks","Internal Marks","End Sem Marks","Hybrid Grade","Subject Total","Grade Point","Semester","Result","Max Credits","Credits Gained","Total Grade Points"]');
  t('S4 marks/grades/result exactly as SBTET gives them', d.rows[0].EndSemMarks === '24' && d.rows[0].HybridGrade === 'B+' && d.rows[0].SubjectTotal === '73' && d.rows[0].Result === 'P' && d.rows[1].MID1_MARKS === '16.5' && d.rows[0].CreditsGained === '2.50');
  t('S5 a null mark stays null (never 0)', d.rows[2].MID1_MARKS === null);
  t('S6 activity row (Rubrics) appended after the subjects', d.rows.length === 4 && d.rows[3].SubjectName === 'Rubrics' && d.rows[3].HybridGrade === 'P' && d.rows[3].MID1_MARKS === null);
  t('S7 summary strip: SGPA, CGPA, Total Marks (73+68+43), Result; no Session card', JSON.stringify(d.summary) === '[{"label":"SGPA","value":8.13},{"label":"CGPA","value":8.13},{"label":"Total Marks","value":184},{"label":"Result","value":"Pass"}]', JSON.stringify(d.summary));
  t('S7b null ExamMonthYear filled from the requested session (87)', d.info.find(x => x.label === 'Examination Month & Year').value === 'C24-DEC-2024');
  const od = Object.fromEntries(d.otherDetails.map(x => [x.label, x.value]));
  t('S8 credits and totals moved to other details', od['SGPA Total Points'] === 162.5 && od['CGPA Total Credits'] === 20 && od['Total Credits'] === 20 && od['Total Credits Earned'] === 20 && od['Cumulative Max Credits'] === 20 && od['Cumulative Grade Points Gained'] === 162.5, JSON.stringify(od));
  t('S9 the implausible TotalSubjects (726.0) is NOT shown anywhere', ![...d.summary, ...d.otherDetails, ...d.info].some(x => /total subjects/i.test(x.label)) && !JSON.stringify(d.rows).includes('726'));
  t('S10 PIN normalised; student name from studentInfo', d.pin === '24005-CS-033' && d.studentName === 'TEST STUDENT'); }
{ const r = await get(R('24005-CS-002', SM(96, 'backlog'))); const d = r.b.data, u = sp(semUrls.at(-1));
  t('S11 C24 1SEM Backlog, DEC-2025-SUPPLY => 200', r.s === 200 && r.b.ok && d.passType === 'backlog' && d.examMonthYear === 'DEC-2025-SUPPLY' && d.rows.length === 2);
  t('S12 Backlog request: ExamMonthYearId=96 and StudentTypeId=2', u.search === '?ExamMonthYearId=96&ExamTypeId=5&Pin=24005-cs-002&SchemeId=11&SemYearId=1&StudentTypeId=2', u.search);
  t('S13 Backlog sheet: F stays F; SemId column present', d.rows[1].Result === 'F' && d.rows[1].HybridGrade === 'F' && d.rows[1].EndSemMarks === '2.5' && d.columns.some(c => c.key === 'SemId'));
  t('S14 Backlog summary: Total Marks of the returned subjects (50+28) + Supply Result, no invented SGPA/CGPA, no Session', JSON.stringify(d.summary) === '[{"label":"Total Marks","value":78},{"label":"Supply Result","value":"Promoted"}]', JSON.stringify(d.summary));
  t('S14b null ExamMonthYear filled from the requested session (96)', d.info.find(x => x.label === 'Examination Month & Year').value === 'DEC-2025-SUPPLY');
  t('S15 Backlog: null Semester/Examination in studentInfo stay empty', d.info.find(x => x.label === 'Semester').value === null && d.info.find(x => x.label === 'Examination').value === null);
  const od = Object.fromEntries(d.otherDetails.map(x => [x.label, x.value]));
  t('S16 Backlog credits and cumulative credits kept under other details', od['Total Credits'] === '5.00' && od['Credits Gained'] === '6.00' && od['Cumulative Credits Gained'] === 86, JSON.stringify(od)); }
{ const k = semUrls.length;
  const a = await get(R('24005-CS-033', SM(104, 'regular', '2SEM'))), u = sp(semUrls.at(-1));
  t('S17 any semester / month-year goes straight to SBTET (C24 2SEM, DEC-2026 = 104)', a.s === 200 && semUrls.length === k + 1 && u.search === '?ExamMonthYearId=104&ExamTypeId=5&Pin=24005-cs-033&SchemeId=11&SemYearId=2&StudentTypeId=1', u.search);
  const b = await get(R('24005-CS-033', SM(105, 'backlog', '6SEM'))), u2 = sp(semUrls.at(-1)); t('S18 C24 6SEM Backlog JAN-2027 (105)', b.s === 200 && u2.searchParams.get('SemYearId') === '6' && u2.searchParams.get('ExamMonthYearId') === '105' && u2.searchParams.get('StudentTypeId') === '2');
  const c = await get(R('26005-SCT-001', SM(104, 'regular', '1YR', 'c26'))); t('S19 C26 1YR Semester is forwarded (SchemeId 12, SemYearId 11) and the fixture answer is PIN-checked', semUrls.length === k + 3 && sp(semUrls.at(-1)).searchParams.get('SchemeId') === '12' && sp(semUrls.at(-1)).searchParams.get('SemYearId') === '11' && c.s === 200, String(c.s)); }
{ const k = semUrls.length; await get(R('24005-CS-120', SM(87))); await get(R('24005-CS-120', SM(87))); await get(R('24005-CS-120', SM(88))); await get(R('24005-CS-120', SM(87, 'backlog')));
  t('S20 cache key includes pass type and month/year (4 calls, 3 unique queries)', semUrls.length === k + 3, String(semUrls.length - k)); }

// Total Marks and month/year edge cases
for (const [mode_, p, name, total, month] of [['nomark', '24005-CS-170', 'a missing subject total => Total Marks null', null, 'C24-DEC-2024'], ['badmark', '24005-CS-171', 'a non-numeric subject total => Total Marks null', null, 'C24-DEC-2024'],
  ['ownmonth', '24005-CS-172', "SBTET's own month/year is kept", 184, 'NOV-2024'], ['blankmonth', '24005-CS-173', 'a blank month/year uses the session label', 184, 'C24-DEC-2024']]) {
  semMode = mode_; const r = await get(R(p, SM(87))); const d = r.b.data;
  t(`S21 ${name}`, r.s === 200 && d.summary.find(x => x.label === 'Total Marks').value === total && d.info.find(x => x.label === 'Examination Month & Year').value === month, JSON.stringify(d?.summary)); }
semMode = 'ok';

// SBTET HTML pages => clean 404 (never a JSON-parse crash, never a 502 "unreadable")
{ semMode = 'reject'; const r = await get(R('24005-CS-060', SM(87))); t('H1 firewall "Request Rejected" page (HTTP 200) => 404 NOT_FOUND', r.s === 404 && r.b.error.code === 'NOT_FOUND' && /Semester Examination/.test(r.b.error.message) && /C-24/.test(r.b.error.message));
  semMode = 'html'; const r2 = await get(R('24005-CS-061', SM(87))); t('H2 any other HTML page (HTTP 200) => 404', r2.s === 404 && r2.b.error.code === 'NOT_FOUND');
  semMode = 'reject403'; const r3 = await get(R('24005-CS-062', SM(87))); t('H3 "Request Rejected" even with HTTP 403 => 404', r3.s === 404);
  semMode = 'html500'; const r4 = await get(R('24005-CS-063', SM(87))); t('H4 a plain HTML server-error page (HTTP 500) is still an upstream fault => 502 UPSTREAM', r4.s === 502 && r4.b.error.code === 'UPSTREAM');
  repMode = 'html'; const r5 = await get(R('24005-CS-064', C24)); t('H5 HTML from the Mid endpoint => 404', r5.s === 404 && r5.b.error.code === 'NOT_FOUND'); repMode = 'c24';
  semMode = 'empty'; const r6 = await get(R('24005-CS-065', SM(87))); t('H6 empty studentWiseReport => 404 NOT_FOUND', r6.s === 404 && r6.b.error.code === 'NOT_FOUND');
  semMode = 'otherpin'; const r7 = await get(R('24005-CS-066', SM(87))); t('H7 sheet for a different PIN refused => 502', r7.s === 502);
  semMode = 'shape'; const r8 = await get(R('24005-CS-067', SM(87))); t('H8 unexpected JSON shape => 502, nothing shown', r8.s === 502 && !r8.b.data);
  semMode = 'ok'; }
t('S27 Mid-1 regression: unchanged request and sheet', await (async () => { const r = await get(R('24005-CS-077', C24)); const u = sp(repUrls.at(-1)); return r.s === 200 && u.searchParams.get('ExamTypeId') === '1' && r.b.data.rows.length === 4; })());

// Other upstream failures
repMode = 'nulls'; { const r = await get(R('24005-CS-061', C24)); t('B32 null tables => 404 NOT_FOUND', r.s === 404); }
repMode = 'shape'; { const r = await get(R('24005-CS-062', C24)); t('B33 unexpected shape => 502 (never a blank table)', r.s === 502 && r.b.error.code === 'UPSTREAM'); }
repMode = 'string'; { const r = await get(R('24005-CS-082', C24)); t('B33b a bare string reply => 502', r.s === 502); }
repMode = 'emptyarr'; { const r = await get(R('24005-CS-083', C24)); t('B33c empty array [] => 404 NOT_FOUND', r.s === 404 && r.b.error.code === 'NOT_FOUND'); }
repMode = 'down'; { const r = await get(R('24005-CS-064', C24)); t('B35 upstream 500 => 502 UPSTREAM', r.s === 502 && r.b.error.code === 'UPSTREAM'); }
repMode = 'slow'; { const r = await get(R('24005-CS-065', C24)); t('B36 15 s timeout (300 ms in tests) => 502 with message', r.s === 502 && /in time/.test(r.b.error.message)); }
repMode = 'double'; { const r = await get(R('24005-CS-066', C24)); t('B37 double-encoded JSON unwrapped', r.s === 200 && r.b.data.rows.length === 4); }
repMode = 'otherpin'; { const r = await get(R('26005-SCT-002', C26)); t('B38 record for a different PIN refused => 502', r.s === 502); }
repMode = 'c24';

// Scheme id overrides
{ process.env.SBTET_SCHEME_C24 = '21'; process.env.SBTET_SCHEME_C26 = 'abc'; clearResultsCache();
  await get(R('24005-CS-130', C24)); const a = sp(repUrls.at(-1)).searchParams.get('SchemeId');
  await get(R('26005-SCT-130', C26)); const b = sp(repUrls.at(-1)).searchParams.get('SchemeId');
  t('B40 SBTET_SCHEME_C24 overrides the SchemeId; an invalid SBTET_SCHEME_C26 falls back to 12', a === '21' && b === '12', `${a},${b}`);
  delete process.env.SBTET_SCHEME_C24; delete process.env.SBTET_SCHEME_C26; clearResultsCache();
  await get(R('24005-CS-131', C24)); t('B41 override removed => back to 11', sp(repUrls.at(-1)).searchParams.get('SchemeId') === '11'); }
{ const r = await get('/api/attendance/24005-CS-033'); t('B42 attendance route untouched', r.s === 200 || r.s === 404 || r.s === 502); }

// Consolidated results: one SBTET call per PIN (GetConsolidatedResults); no scheme / semester / exam / session
const CONS = (p, q = '') => `/api/results/${p}/consolidated${q}`;
consMode = 'ok';
{ const k = consUrls.length; const r = await get(CONS('24005-cs-033')); const d = r.b.data, u = sp(consUrls.at(-1)), g = l => d.info.find(x => x.label === l).value;
  t('K1 consolidated => 200 + contract (pin, studentName, columns, summary, info, semesters[])', r.s === 200 && r.b.ok && d.pin === '24005-CS-033' && d.studentName === 'TEST STUDENT' && d.semesters.length === 2 && Array.isArray(d.columns) && Array.isArray(d.summary) && d.source === 'SBTET' && consUrls.length === k + 1, JSON.stringify(r.b).slice(0, 90));
  t('K2 SBTET request: GetConsolidatedResults with the PIN only, in LOWERCASE', u.pathname === '/res/GetConsolidatedResults' && u.search === '?Pin=24005-cs-033', u.search);
  t('K3 semesters in SemId order (1SEM, 2SEM) although SBTET sent 2SEM first', d.semesters.map(s => s.semester).join() === '1SEM,2SEM' && d.semesters.map(s => s.semId).join() === '1,2');
  t('K4 subjects in SubjectOrder within each semester (SBTET sent them shuffled)', d.semesters[0].rows.map(x => x.Subject_Code).join() === 'HU-101,SC-102,CS-108' && d.semesters[1].rows.map(x => x.Subject_Code).join() === 'HU-201,SC-202');
  t('K5 marks exactly as SBTET gives them; a null mark stays null (never 0)', d.semesters[0].rows[0].Mid1Marks === '16' && d.semesters[0].rows[1].Mid1Marks === '16.5' && d.semesters[0].rows[2].Mid2Marks === null && d.semesters[0].rows[0].SubjectTotal === 73 && d.semesters[1].rows[1].EndExamMarks === '26.5');
  t('K6 columns: SBTET keys, friendly labels, the repeated header fields (pin, SchemeID, SemId ...) left out', JSON.stringify(d.columns.map(c => c.label)) === '["Subject Code","Subject Name","Exam Month & Year","Whole / Supply","Mid-1 Marks","Mid-2 Marks","Internal Marks","End Exam Marks","Subject Total","Grade","Grade Point","Max Credits","Credits Gained","Total Grade Points","Status"]' && !d.columns.some(c => /pin|SchemeID|SemId|Sequence/i.test(c.key)));
  t('K7 per-semester totals from SBTET; a null SGPA stays null (not calculated)', JSON.stringify(d.semesters[0].summary) === '[{"label":"SGPA","value":null},{"label":"Credits","value":6.25},{"label":"Total Grade Points","value":55}]' && JSON.stringify(d.semesters[1].summary) === '[{"label":"SGPA","value":8},{"label":"Credits","value":5},{"label":"Total Grade Points","value":40}]', JSON.stringify(d.semesters.map(s => s.summary)));
  t('K8 overall summary: CGPA, credits gained, total max credits', JSON.stringify(d.summary) === '[{"label":"CGPA","value":8.44},{"label":"Credits Gained","value":11.25},{"label":"Total Max Credits","value":11.25}]', JSON.stringify(d.summary));
  t('K9 header: PIN, name, branch, scheme, college name and code from SBTET; CGPA totals under other details', g('PIN') === '24005-CS-033' && g('Student Name') === 'TEST STUDENT' && g('Branch') === 'CS' && g('Scheme') === 'C24' && g('College Name') === 'GOVT POLYTECHNIC,NIZAMABAD' && g('College Code') === '005' && JSON.stringify(d.otherDetails) === '[{"label":"CGPA Total Points","value":95},{"label":"CGPA Total Credits","value":11.25}]', JSON.stringify(d.otherDetails)); }
{ consMode = 'double'; const r = await get(CONS('24005-CS-140')); t('K10 double-encoded JSON (a JSON string holding JSON, as SBTET really sends it) unwrapped', r.s === 200 && r.b.data.semesters.length === 2); consMode = 'ok'; }
{ const k = consUrls.length; await get(CONS('24005-CS-141')); await get(CONS('24005-CS-141')); t('K11 identical PIN served from the 1-minute cache', consUrls.length === k + 1); }
{ const k = consUrls.length; const r = await get(CONS('24005-CS-142', '?scheme=c99&semester=9SEM&exam=zzz')); t('K12 scheme / semester / exam are not needed and cannot change the SBTET call', r.s === 200 && consUrls.length === k + 1 && sp(consUrls.at(-1)).search === '?Pin=24005-cs-142'); }
{ const k = consUrls.length; const r1 = await get(CONS('bad')), r2 = await get(CONS('24005-CSE-033')), r3 = await get('/api/results/options/consolidated');
  t('K13 bad PIN => 400 INVALID_PIN and nothing reaches SBTET', r1.s === 400 && r1.b.error.code === 'INVALID_PIN' && r2.s === 400 && r2.b.error.code === 'INVALID_PIN' && r3.s === 400 && consUrls.length === k); }
{ const r = await get(CONS('26005-sct-001')); t('K14 three-letter (SCT) PIN accepted and forwarded in lowercase', r.s === 200 && sp(consUrls.at(-1)).searchParams.get('Pin') === '26005-sct-001'); }
for (const [m, status, code, why] of [['reject', 404, 'NOT_FOUND', 'firewall "Request Rejected" page'], ['html', 404, 'NOT_FOUND', 'any other HTML page'], ['empty', 404, 'NOT_FOUND', 'empty tables'], ['down', 502, 'UPSTREAM', 'upstream HTTP 500'], ['shape', 502, 'UPSTREAM', 'unexpected JSON shape'], ['otherpin', 502, 'UPSTREAM', 'header for a different PIN'], ['rowpin', 502, 'UPSTREAM', 'one subject row for a different PIN']]) {
  consMode = m; const r = await get(CONS(`24005-CS-${150 + ['reject', 'html', 'empty', 'down', 'shape', 'otherpin', 'rowpin'].indexOf(m)}`)); t(`K15 ${why} => ${status} ${code}, nothing shown`, r.s === status && r.b.error?.code === code && !r.b.data, `${r.s}`); }
consMode = 'slow'; { const r = await get(CONS('24005-CS-160')); t('K16 timeout (300 ms in tests) => 502 with message', r.s === 502 && /in time/.test(r.b.error.message)); }
consMode = 'ok';

up.close(); server.close(); console.log(fail ? `\n${fail} FAILED` : '\nAll backend tests passed'); process.exit(fail ? 1 : 0);
