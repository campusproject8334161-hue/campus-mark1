// Attendance integration tests: pure logic + API service with a mocked fetch. Run: node test-attendance.mjs
import { normalizeAttendance, attendanceForecast, statusKind, formatPercent, pickDefaultMonth } from './src/data/academic/attendance.js';
import { fetchAttendance, AttendanceError } from './src/services/attendanceApi.js';

let fail = 0;
const t = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) fail++; };

const sample = { ok: true, data: {
  summary: { semid: 5, Pin: '24005-CS-033', TotalPercentage: 17.78, TotalWorkingDays: 90.0, ActualWorkingDays: 90.0, Name: 'SYED OWESUDDIN', AttendeeId: '1018-24238', CollegeCode: '005', Scheme: 'C24', Semester: '5SEM', BranchCode: 'CS', IsTransfered: false, NumberOfDaysPresent: 16.0, WorkingDays: 22.0, Percentage: 72.73, UpdatedDate: '2026-12-14T05:00:10.96', ExamsNDP: 11.0, ExamsPer: 17.78, ExamsWorkingDays: 90 },
  days: [
    { Date: '2026-11-23T00:00:00', Status: 'P', AttendanceMonth: 'November', mnt: 11, Day: '23', nod: 30, yr: 2026 },
    { Date: '2026-11-24T00:00:00', Status: 'A', AttendanceMonth: 'November', mnt: 11, Day: '24', nod: 30, yr: 2026 },
    { Date: '2026-12-01T00:00:00', Status: 'H', AttendanceMonth: 'December', mnt: 12, Day: '1', nod: 31, yr: 2026 },
  ],
  months: [{ AttendanceMonth: 'November', nod: 30 }, { AttendanceMonth: 'December', nod: 31 }] } };

// --- normalisation
const n = normalizeAttendance(sample.data);
t('N1 student fields', n.student.name === 'SYED OWESUDDIN' && n.student.semesterNo === 5 && n.student.branchCode === 'CS' && n.student.transferred === false);
t('N2 summary numbers', n.summary.percentage === 72.73 && n.summary.present === 16 && n.summary.working === 22 && n.summary.totalPercentage === 17.78 && n.summary.totalWorkingDays === 90);
t('N3 months grouped + sorted', n.months.length === 2 && n.months[0].key === '2026-11' && n.months[1].key === '2026-12');
const nov = n.months[0];
t('N4 November counts', nov.present === 1 && nov.absent === 1 && nov.percentage === 50 && nov.nod === 30);
t('N5 Nov 1 2026 is Sunday', nov.firstWeekday === 0);
t('N6 unknown status kept, not guessed', n.months[1].days[0].kind === 'other' && n.months[1].days[0].status === 'H' && n.months[1].other === 1);
t('N7 percentage fallback computed', normalizeAttendance({ summary: { NumberOfDaysPresent: 18, WorkingDays: 24 }, days: [] }).summary.percentage === 75);
t('N8 bad day rows skipped', normalizeAttendance({ summary: {}, days: [{ Status: 'P' }] }).months.length === 0);
t('N9 statusKind', statusKind(' p ') === 'present' && statusKind('a') === 'absent' && statusKind(null) === 'other');
t('N10 formatPercent', formatPercent(75) === '75%' && formatPercent(72.7333) === '72.73%' && formatPercent(null) === '—');

// --- default month (current month, else closest, else first); `now` is fixed so the tests never depend on today's date
const mk = (y, mo) => ({ key: `${y}-${String(mo).padStart(2, '0')}`, year: y, monthNo: mo });
t('M1 current month is chosen when it exists (not simply the last one)', pickDefaultMonth([mk(2026, 10), mk(2026, 11), mk(2026, 12), mk(2027, 4)], new Date(2026, 10, 15)).key === '2026-11');
t('M2 same month number in another year is not confused with the current one', pickDefaultMonth([mk(2025, 12), mk(2026, 12), mk(2027, 12)], new Date(2026, 11, 21)).key === '2026-12');
t('M3 current month missing => closest month', pickDefaultMonth([mk(2026, 8), mk(2026, 9), mk(2027, 4)], new Date(2026, 11, 21)).key === '2026-09');
t('M4 equally close months => the earlier one', pickDefaultMonth([mk(2026, 11), mk(2027, 1)], new Date(2026, 11, 21)).key === '2026-11');
t('M5 empty / missing list => null, no error', pickDefaultMonth([]) === null && pickDefaultMonth(undefined) === null && pickDefaultMonth(null) === null);
t('M6 entries without year / month => falls back to the first month', pickDefaultMonth([{ key: 'a' }, { key: 'b' }], new Date(2026, 11, 21)).key === 'a');
t('M7 a single month is always chosen', pickDefaultMonth([mk(2030, 1)], new Date(2026, 11, 21)).key === '2030-01');
t('M8 works on real normalised months', pickDefaultMonth(n.months, new Date(2026, 11, 3)).key === '2026-12' && pickDefaultMonth(n.months, new Date(2026, 10, 30)).key === '2026-11');
t('M9 new data => default recalculated (old month gone, new months present)', pickDefaultMonth([mk(2027, 1), mk(2027, 2)], new Date(2026, 11, 21)).key === '2027-01');

// --- forecast (75% rule)
t('F1 short: 16/22 needs 2 more', JSON.stringify(attendanceForecast(16, 22)) === '{"state":"short","mustAttend":2}', JSON.stringify(attendanceForecast(16, 22)));
t('F2 ok: 20/24 can miss 2', JSON.stringify(attendanceForecast(20, 24)) === '{"state":"ok","canMiss":2}', JSON.stringify(attendanceForecast(20, 24)));
t('F3 exactly 75% can miss 0', attendanceForecast(18, 24).canMiss === 0);
t('F4 zero working days => null', attendanceForecast(0, 0) === null);

// --- service with mocked fetch
const mock = (impl) => { globalThis.fetch = impl; };
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const code = async (p, args) => { try { await p(...args); return 'NO_ERROR'; } catch (e) { return e instanceof AttendanceError ? e.code : `OTHER:${e.name}`; } };

let calls = [];
mock(async url => { calls.push(url); return res(200, sample); });
t('S1 invalid PIN rejected before any request', (await code(fetchAttendance, ['bad-pin'])) === 'INVALID_PIN' && calls.length === 0);
const r = await fetchAttendance('  24005-cs-033 ');
t('S2 PIN trimmed/upper-cased, correct URL', calls[0] === '/api/attendance/24005-CS-033', calls[0]);
t('S3 returns normalised model', r.summary.percentage === 72.73 && r.months.length === 2);

mock(async () => res(404, { ok: false, error: 'not found' }));
t('S4 404 => NOT_FOUND', (await code(fetchAttendance, ['24005-CS-033'])) === 'NOT_FOUND');
mock(async () => res(502, { ok: false, error: { message: 'SBTET down' } }));
t('S5 502 => UPSTREAM', (await code(fetchAttendance, ['24005-CS-033'])) === 'UPSTREAM');
mock(async () => ({ ok: false, status: 500, json: async () => { throw new Error('empty body'); } }));
t('S5b Vite proxy 500 with empty body => NETWORK (backend not running)', (await code(fetchAttendance, ['24005-CS-033'])) === 'NETWORK');
mock(async () => { throw new TypeError('fetch failed'); });
t('S6 network failure => NETWORK', (await code(fetchAttendance, ['24005-CS-033'])) === 'NETWORK');
mock(async () => res(200, { ok: true, data: { summary: {}, days: [] } }));
t('S7 empty summary => NO_DATA', (await code(fetchAttendance, ['24005-CS-033'])) === 'NO_DATA');
mock(async () => res(200, { ok: true, data: { ...sample.data, summary: { ...sample.data.summary, Pin: '24005-CS-034' } } }));
t('S8 record for a different PIN refused', (await code(fetchAttendance, ['24005-CS-033'])) === 'BAD_RESPONSE');
mock(async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad json'); } }));
t('S9 non-JSON body => BAD_RESPONSE', (await code(fetchAttendance, ['24005-CS-033'])) === 'BAD_RESPONSE');
mock((url, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' })))));
t('S10 slow server => TIMEOUT', (await code(fetchAttendance, ['24005-CS-033', { timeoutMs: 20 }])) === 'TIMEOUT');
const ac = new AbortController(); const pending = code(fetchAttendance, ['24005-CS-033', { signal: ac.signal }]); ac.abort();
t('S11 caller abort is passed through (not a user-facing error)', (await pending) === 'OTHER:AbortError');

console.log(fail ? `\n${fail} FAILED` : '\nAll attendance tests passed');
process.exit(fail ? 1 : 0);
