// Results + profile-name logic. All data below is TEST-ONLY fixture data; none of it ships in the app. Run: node test-results.mjs
import { PASS_TYPES, EXAMS, EXAM_MONTH_YEARS, SBTET_SCHEMES, validateResultRequest, normalizeResultSheet, cellText, cellTone, schemeKeyFor, semesterFor } from './src/data/academic/results.js';
import { fetchResults, ResultsError } from './src/services/resultsApi.js';
import { getStudentName, sbtetMismatches, normalizeAttendance } from './src/data/academic/attendance.js';
let fail = 0; const t = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); if (!ok) fail++; };

// --- verified mapping (static, shared with the backend)
t('R1 schemes: profile C-24 => c24, C-26 => c26, unknown => null (no guessing)', schemeKeyFor('C-24') === 'c24' && schemeKeyFor('C-26') === 'c26' && schemeKeyFor('C-30') === null && schemeKeyFor(undefined) === null && SBTET_SCHEMES.length === 2);
t('R2 scheme ids: c24 = 11, c26 = 12', SBTET_SCHEMES.find(s => s.key === 'c24').schemeId === 11 && SBTET_SCHEMES.find(s => s.key === 'c26').schemeId === 12);
t('R3 pass types Regular=1, Backlog=2', JSON.stringify(PASS_TYPES.map(p => [p.label, p.studentTypeId])) === '[["Regular",1],["Backlog",2]]');
t('R4 C-24 semesters 1SEM..6SEM => SemYearId 1..6; C-26 only 1YR => 11', JSON.stringify(SBTET_SCHEMES[0].semesters.map(s => [s.label, s.semYearId])) === JSON.stringify([1, 2, 3, 4, 5, 6].map(i => [`${i}SEM`, i])) && JSON.stringify(SBTET_SCHEMES[1].semesters) === '[{"label":"1YR","semYearId":11}]' && semesterFor('c26', '1SEM') === null && semesterFor('c24', '1YR') === null);
t('R5 examinations: Mid-1 (1), Mid-2 (2), Semester Examination (5); only Semester needs pass type + month/year', JSON.stringify(EXAMS.map(e => [e.key, e.label, e.examTypeId, e.needsSession])) === '[["mid1","Mid-1",1,false],["mid2","Mid-2",2,false],["semester","Semester Examination",5,true]]');
t('R6 ExamMonthYearId list: 21 confirmed sessions, most recent first, exact labels', EXAM_MONTH_YEARS.length === 21 && EXAM_MONTH_YEARS[0].label === 'JAN-2027' && EXAM_MONTH_YEARS[1].id === 104 && EXAM_MONTH_YEARS[1].label === 'DEC-2026' && EXAM_MONTH_YEARS.at(-1).id === 84 && EXAM_MONTH_YEARS.at(-1).label === 'SEP-2024-C24' && EXAM_MONTH_YEARS.find(m => m.id === 96).label === 'DEC-2025-SUPPLY' && EXAM_MONTH_YEARS.find(m => m.id === 87).label === 'C24-DEC-2024' && new Set(EXAM_MONTH_YEARS.map(m => m.id)).size === 21 && EXAM_MONTH_YEARS.every((m, i, a) => !i || a[i - 1].id > m.id));
const MID = { scheme: 'c24', semester: '1SEM', exam: 'mid1' }, SEM = { scheme: 'c24', semester: '1SEM', exam: 'semester', passType: 'regular', examMonthYearId: 87 };
t('R7 Mid request needs only scheme + semester + exam', validateResultRequest(MID).ok && validateResultRequest({ scheme: 'c26', semester: '1YR', exam: 'mid2' }).ok);
t('R8 Semester request needs pass type AND month/year', validateResultRequest(SEM).ok && !validateResultRequest({ ...SEM, passType: undefined }).ok && !validateResultRequest({ ...SEM, examMonthYearId: undefined }).ok && !validateResultRequest({ ...SEM, examMonthYearId: 999 }).ok && !validateResultRequest({ ...SEM, passType: 'supply' }).ok);
t('R9 selection must belong to the scheme', !validateResultRequest({ ...MID, scheme: 'c26' }).ok && !validateResultRequest({ ...MID, semester: '' }).ok && !validateResultRequest({ ...MID, scheme: 'c30' }).ok && !validateResultRequest({ ...MID, exam: 'mid3' }).ok && !validateResultRequest({}).ok);

// --- sheet checks
const sheet = { pin: 'X', scheme: 'C-24', semester: '1SEM', exam: 'Mid-1', studentName: ' TEST STUDENT ', info: [{ label: 'PIN', value: 'X' }, { bad: 1 }], otherDetails: [{ label: 'Extra', value: 'y' }], columns: [{ key: 'code', label: 'Code' }, { key: 'marks', label: 'Marks', align: 'center' }], rows: [{ code: 'X-101', marks: 18 }, { code: 'X-102', marks: null }], summary: [{ label: 'Result', value: 'P' }, { bad: 1 }] };
const n = normalizeResultSheet(sheet);
t('S1 valid sheet normalised (info, otherDetails, summary filtered; pin/scheme/semester/exam kept)', n && n.columns[0].align === 'left' && n.columns[1].align === 'center' && n.rows.length === 2 && n.summary.length === 1 && n.info.length === 1 && n.otherDetails.length === 1 && n.studentName === 'TEST STUDENT' && n.pin === 'X' && n.scheme === 'C-24' && n.semester === '1SEM' && n.exam === 'Mid-1');
t('S2 malformed sheets rejected', normalizeResultSheet(null) === null && normalizeResultSheet({ columns: [], rows: [] }) === null && normalizeResultSheet({ columns: [{ key: 'a' }], rows: [] }) === null && normalizeResultSheet({ columns: [{ key: 'a', label: 'A' }], rows: [{ a: { nested: 1 } }] }) === null && normalizeResultSheet({ columns: [{ key: 'a', label: 'A' }], rows: 'x' }) === null);
t('S3 NULL mark shown as dash, never as 0; a real 0 stays 0', cellText(null) === '—' && cellText('') === '—' && cellText(undefined) === '—' && cellText(0) === '0' && n.rows[1].marks === null && cellText(n.rows[1].marks) === '—');
t('S4 tone hints', cellTone('P') === 'good' && cellTone('Promoted') === 'good' && cellTone('Fail') === 'bad' && cellTone('72') === null);

// --- results service (mocked fetch)
const PIN = '24005-CS-033', SCT = '26005-SCT-001';
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => { if (body === undefined) throw new Error('no body'); return body; } });
const good = { ok: true, data: { ...sheet, pin: PIN } };
const code = async (args) => { try { await fetchResults(...args); return 'NO_ERROR'; } catch (e) { return e instanceof ResultsError ? e.code : `OTHER:${e.name}`; } };
let calls = [];
globalThis.fetch = async u => { calls.push(u); return res(200, good); };
t('V1 bad PIN rejected before any request', (await code(['nope', MID])) === 'INVALID_PIN' && calls.length === 0);
t('V2 bad / incomplete selection rejected before any request', (await code([PIN, { ...MID, semester: '' }])) === 'INVALID_REQUEST' && (await code([PIN, { ...MID, scheme: 'c99' }])) === 'INVALID_REQUEST' && (await code([PIN, { ...SEM, passType: undefined }])) === 'INVALID_REQUEST' && (await code([PIN, { ...SEM, examMonthYearId: undefined }])) === 'INVALID_REQUEST' && calls.length === 0);
const r = await fetchResults(' 24005-cs-033 ', MID);
t('V3 Mid-1 request: normalised PIN + scheme/semester/exam only (no pass type, no month/year)', calls[0] === `/api/results/${PIN}?scheme=c24&semester=1SEM&exam=mid1`, calls[0]);
t('V4 sheet returned with student name and the request echoed back', r.rows.length === 2 && r.studentName === 'TEST STUDENT' && r.exam === 'Mid-1' && r.scheme === 'C-24' && r.semester === '1SEM' && r.pin === PIN);
t('V5 Mid request ignores stray Semester-only fields', await (async () => { calls = []; await fetchResults(PIN, { ...MID, passType: 'backlog', examMonthYearId: 104 }); return calls[0] === `/api/results/${PIN}?scheme=c24&semester=1SEM&exam=mid1`; })(), calls[0]);
t('V6 C26 SCT: three-letter PIN intact, 1YR', await (async () => { calls = []; globalThis.fetch = async u => { calls.push(u); return res(404, { ok: false, error: { code: 'NOT_FOUND' } }); }; await code(['26005-sct-001', { scheme: 'c26', semester: '1YR', exam: 'mid2' }]); return calls[0] === `/api/results/${SCT}?scheme=c26&semester=1YR&exam=mid2`; })(), calls[0]);
{ calls = []; globalThis.fetch = async u => { calls.push(u); return res(200, { ok: true, data: { ...good.data, exam: 'Semester Examination', passType: 'backlog', examMonthYear: 'DEC-2025-SUPPLY' } }); };
  const s = await fetchResults(PIN, { ...SEM, passType: 'backlog', examMonthYearId: 96 });
  t('V7 Semester request carries passType + examMonthYearId; result keeps both labels', calls[0] === `/api/results/${PIN}?scheme=c24&semester=1SEM&exam=semester&passType=backlog&examMonthYearId=96` && s.passType === 'backlog' && s.examMonthYear === 'DEC-2025-SUPPLY' && s.exam === 'Semester Examination', calls[0]); }

const mock = (status, body) => { globalThis.fetch = async () => res(status, body); };
mock(501, { ok: false, error: { code: 'EXAM_NOT_VERIFIED', message: 'x' } }); t('E1 501 => SOURCE_NOT_CONFIGURED', (await code([PIN, MID])) === 'SOURCE_NOT_CONFIGURED');
mock(404, { ok: false, error: { code: 'NOT_FOUND' } }); t('E2 404 => NOT_FOUND', (await code([PIN, MID])) === 'NOT_FOUND');
mock(502, { ok: false, error: { code: 'UPSTREAM' } }); t('E3 502 => UPSTREAM', (await code([PIN, MID])) === 'UPSTREAM');
mock(500, undefined); t('E4 Vite proxy 500 empty => NETWORK', (await code([PIN, MID])) === 'NETWORK');
globalThis.fetch = async () => { throw new TypeError('fetch failed'); }; t('E5 network failure => NETWORK', (await code([PIN, MID])) === 'NETWORK');
mock(400, { ok: false, error: { code: 'INVALID_PIN', message: 'bad' } }); t('E6 400 INVALID_PIN passed through', (await code([PIN, MID])) === 'INVALID_PIN');
mock(400, { ok: false, error: { code: 'INVALID_REQUEST', message: 'bad' } }); t('E6b 400 INVALID_REQUEST passed through', (await code([PIN, MID])) === 'INVALID_REQUEST');
mock(200, { ok: true, data: { ...good.data, pin: '24005-CS-034' } }); t('E7 other student\'s sheet refused', (await code([PIN, MID])) === 'BAD_RESPONSE');
mock(200, { ok: true, data: { ...good.data, exam: 'Mid-2' } }); t('E8 different exam than requested refused', (await code([PIN, MID])) === 'BAD_RESPONSE');
mock(200, { ok: true, data: { ...good.data, semester: '2SEM' } }); t('E9 different semester than requested refused', (await code([PIN, MID])) === 'BAD_RESPONSE');
mock(200, { ok: true, data: { ...good.data, scheme: 'C-26' } }); t('E9b different scheme than requested refused', (await code([PIN, MID])) === 'BAD_RESPONSE');
mock(200, { ok: true, data: { ...good.data, columns: 'x' } }); t('E10 malformed sheet => BAD_RESPONSE', (await code([PIN, MID])) === 'BAD_RESPONSE');
mock(200, { ok: true, data: { ...good.data, rows: [] } }); t('E11 zero rows => NOT_FOUND (no empty table shown as a result)', (await code([PIN, MID])) === 'NOT_FOUND');
{ let aborted = false; globalThis.fetch = (u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => { aborted = true; rej(Object.assign(new Error('a'), { name: 'AbortError' })); })); t('E12 timeout => TIMEOUT', (await code([PIN, { ...MID, timeoutMs: 20 }])) === 'TIMEOUT' && aborted); }

// --- profile name / consistency (uses the attendance payload shape from the proxy contract)
const att = normalizeAttendance({ summary: { Pin: PIN, Name: '  SYED OWESUDDIN ', BranchCode: 'CS', CollegeCode: '005', Scheme: 'C24', semid: 5 }, days: [], months: [] });
t('P1 name exactly as SBTET gives it (trimmed)', getStudentName(att) === 'SYED OWESUDDIN');
t('P2 missing name => null (UI shows "Name not provided by SBTET", never a demo name)', getStudentName(normalizeAttendance({ summary: { Pin: PIN }, days: [] })) === null && getStudentName(normalizeAttendance({ summary: { Pin: PIN, Name: '   ' }, days: [] })) === null && getStudentName(null) === null);
t('P3 consistent record => no mismatch', sbtetMismatches({ branchCode: 'CS', collegeCode: '005', regulation: 'C-24', semester: 5 }, att.student).length === 0);
const m = sbtetMismatches({ branchCode: 'EC', collegeCode: '006', regulation: 'C-26', semester: 3 }, att.student);
t('P4 mismatches reported (branch, college, scheme, semester)', m.length === 4, String(m.length));
const sct = normalizeAttendance({ summary: { Pin: '26005-SCT-001', BranchCode: 'SCT', Scheme: 'C26', semid: 1 }, days: [] });
t('P5 SCT: three-letter branch from SBTET matches the PIN', sbtetMismatches({ branchCode: 'SCT', collegeCode: '005', regulation: 'C-26', semester: 1 }, sct.student).length === 0);


console.log(fail ? `\n${fail} FAILED` : '\nAll results/profile tests passed'); process.exit(fail ? 1 : 0);
