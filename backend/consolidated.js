// VERIFIED source: Consolidated Results (every semester of one student in a single reply).
//   GET Results/GetConsolidatedResults?Pin=<PIN, lowercase>      (captured from the official site for a C24 student with 4 semesters)
// Unlike the exam sources in ./sources, this endpoint takes ONLY the PIN: no scheme, semester, exam type or session. It is therefore NOT
// registered in sources/index.js (that registry is keyed by SBTET examtypeid); server.js serves it on GET /api/results/:pin/consolidated.
//
// Reply: a JSON string that itself holds JSON (util.parseUpstream unwraps it):  { Table, Table1, Table2, Table3 }
//   Table  [ { CenterCode, CenterName, Pin, StudentName, BranchCode, Scheme } ]            student header
//   Table1 [ { TotalMaxCredits, CreditsGained, CgpaTotalGained, CgpaTotalCredits, CGPA } ] overall totals
//   Table2 [ one object per subject, ALL semesters, in no useful order: Subject_Code, SubjectName, ExamMonthYear, WholeOrSupply, Mid1Marks,
//            Mid2Marks, InternalMarks, EndExamMarks, SubjectTotal, HybridGrade, GradePoint, MaxCredits, CreditsGained, TotalGradePoints,
//            ExamStatus, Semester ('4SEM'), SemId, SubjectOrder, plus Branch_Code, pin, SchemeID, SequenceId ]
//   Table3 [ { SemId, Semester, TotalGradePoints, Credits, SGPA } ]                          per-semester totals (SGPA was null in the capture)
//
// WHAT IS SHOWN: the header, CGPA / credits as summary cards, then one block per semester (SemId order) with its subjects (SubjectOrder) and its
// Table3 totals. Nothing is calculated or filled in: SGPA is shown exactly as SBTET gives it (null shows as a dash), null marks stay null.
// NOT SHOWN: Branch_Code / pin / SchemeID / SequenceId / SemId / Semester columns (repeats of the header or of the semester block title).
import { resultsBase, parseUpstream } from './util.js';
import { humanize } from './sources/mid1.js';

const TIMEOUT = () => Number(process.env.UPSTREAM_TIMEOUT_MS) || 15000;
const CACHE_MS = 60_000;
const cache = new Map();

const out = (status, code, message) => ({ status, body: { ok: false, error: { code, message } } });
const ci = (o, name) => { for (const k of Object.keys(o || {})) if (k.toLowerCase() === name.toLowerCase()) return o[k]; };
const isScalar = v => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const present = v => v !== null && v !== undefined && String(v).trim() !== '';
const clean = v => (typeof v === 'string' ? v.trim() : v);
const cell = v => (isScalar(v) ? clean(v) : null);
const pair = (label, v) => (isScalar(v) && present(v) ? [{ label, value: clean(v) }] : []);
const table = (body, name) => { const v = ci(body, name); return Array.isArray(v) ? v.filter(isObj) : []; };
const text1 = (o, k) => { const v = ci(o, k); return isScalar(v) && present(v) ? String(clean(v)) : null; };
// SBTET answers invalid / unavailable requests with an HTML page (its firewall's "Request Rejected" page, often with HTTP 200).
const looksHtml = t => /^\s*(<!doctype\s+html|<html|<head|<body|<\?xml|<)/i.test(t);

// [SBTET key, label, align]. Column = SBTET's own key. A column that is empty for EVERY subject is left out.
const COLUMNS = [
  ['Subject_Code', 'Subject Code'], ['SubjectName', 'Subject Name'], ['ExamMonthYear', 'Exam Month & Year'], ['WholeOrSupply', 'Whole / Supply', 'center'],
  ['Mid1Marks', 'Mid-1 Marks', 'right'], ['Mid2Marks', 'Mid-2 Marks', 'right'], ['InternalMarks', 'Internal Marks', 'right'], ['EndExamMarks', 'End Exam Marks', 'right'],
  ['SubjectTotal', 'Subject Total', 'right'], ['HybridGrade', 'Grade', 'center'], ['GradePoint', 'Grade Point', 'right'],
  ['MaxCredits', 'Max Credits', 'right'], ['CreditsGained', 'Credits Gained', 'right'], ['TotalGradePoints', 'Total Grade Points', 'right'], ['ExamStatus', 'Status', 'center'],
];
const LABELS = { CgpaTotalGained: 'CGPA Total Points', CgpaTotalCredits: 'CGPA Total Credits' };
const rest = (o, skip) => Object.entries(o || {}).filter(([k, v]) => !skip.includes(k.toLowerCase()) && isScalar(v) && present(v)).map(([k, v]) => ({ label: LABELS[k] ?? humanize(k), value: clean(v) }));

// SemId when SBTET gives one, else the number at the start of the "4SEM" label.
const semIdOf = o => {
  const v = ci(o, 'SemId');
  if (present(v) && Number.isFinite(Number(v))) return Number(v);
  const m = /^\s*(\d+)/.exec(String(ci(o, 'Semester') ?? ''));
  return m ? Number(m[1]) : null;
};

// null => SBTET has no record (nothing in Table2). Throws => unexpected shape or a record for another PIN (502).
export function parseConsolidated(raw, { pin }) {
  if (Array.isArray(raw) && raw.length === 0) return null;
  const body = Array.isArray(raw) ? raw[0] : raw;
  if (!isObj(body)) throw new Error('unexpected top-level shape');
  if (ci(body, 'Table') === undefined && ci(body, 'Table2') === undefined) throw new Error(`no Table/Table2 (keys: ${Object.keys(body).join(',')})`);
  const head = table(body, 'Table')[0] ?? null, overall = table(body, 'Table1')[0] ?? null, subjects = table(body, 'Table2'), totals = table(body, 'Table3');
  if (!subjects.length) return null;

  const headPin = text1(head, 'Pin');
  if (headPin && headPin.toUpperCase() !== pin) throw new Error('record belongs to a different PIN');
  if (subjects.some(r => { const p = text1(r, 'pin'); return p && p.toUpperCase() !== pin; })) throw new Error('a subject row belongs to a different PIN');

  const all = subjects.map(r => ({ semId: semIdOf(r), semester: text1(r, 'Semester'), order: Number(ci(r, 'SubjectOrder')) || 0, row: Object.fromEntries(COLUMNS.map(([k]) => [k, cell(ci(r, k))])) }));
  const used = COLUMNS.filter(([k]) => all.some(x => present(x.row[k])));

  const ids = [...new Set([...all.map(x => x.semId), ...totals.map(semIdOf)])].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
  const semesters = ids.map(id => {
    const t = totals.find(s => semIdOf(s) === id) ?? null;
    const mine = all.filter(x => x.semId === id).sort((a, b) => a.order - b.order); // Array.sort is stable: SBTET's order is kept on ties
    const semester = text1(t, 'Semester') ?? mine.find(x => x.semester)?.semester ?? (id !== null ? `Semester ${id}` : 'Other');
    return {
      semester, semId: id,
      // SGPA is always listed when SBTET sends a totals row, even when it is null (shown as a dash): SBTET did not give a value, so none is made up.
      summary: t ? [{ label: 'SGPA', value: cell(ci(t, 'SGPA')) }, ...pair('Credits', ci(t, 'Credits')), ...pair('Total Grade Points', ci(t, 'TotalGradePoints'))] : [],
      rows: mine.map(x => Object.fromEntries(used.map(([k]) => [k, x.row[k]]))),
    };
  });

  const info = [
    { label: 'PIN', value: headPin ?? pin }, { label: 'Student Name', value: text1(head, 'StudentName') }, { label: 'Branch', value: text1(head, 'BranchCode') },
    { label: 'Scheme', value: text1(head, 'Scheme') }, { label: 'College Name', value: text1(head, 'CenterName') }, { label: 'College Code', value: text1(head, 'CenterCode') },
  ];
  const summary = [...pair('CGPA', ci(overall, 'CGPA')), ...pair('Credits Gained', ci(overall, 'CreditsGained')), ...pair('Total Max Credits', ci(overall, 'TotalMaxCredits'))];
  const otherDetails = [...rest(head, ['pin', 'studentname', 'branchcode', 'scheme', 'centername', 'centercode']), ...rest(overall, ['cgpa', 'creditsgained', 'totalmaxcredits'])];
  return { studentName: info[1].value, info, summary, otherDetails, columns: used.map(([key, label, align]) => ({ key, label, ...(align ? { align } : {}) })), semesters };
}

const isCell = v => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const isPairs = a => Array.isArray(a) && a.every(x => x && typeof x.label === 'string' && isCell(x.value));
export function validateConsolidated(s) {
  if (!s || typeof s !== 'object') return false;
  if (!Array.isArray(s.columns) || !s.columns.length || !s.columns.every(c => c && typeof c.key === 'string' && typeof c.label === 'string')) return false;
  if (!Array.isArray(s.semesters) || !s.semesters.length) return false;
  if (!s.semesters.every(x => x && typeof x.semester === 'string' && isPairs(x.summary) && Array.isArray(x.rows) && x.rows.every(r => r && typeof r === 'object' && !Array.isArray(r) && Object.values(r).every(isCell)))) return false;
  for (const k of ['summary', 'info', 'otherDetails']) if (s[k] !== undefined && !isPairs(s[k])) return false;
  return true;
}

export async function resolveConsolidated(pin) {
  const hit = cache.get(pin);
  if (hit && Date.now() - hit.at < CACHE_MS) return { status: 200, body: { ok: true, data: hit.data } };

  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), TIMEOUT());
  let status, body;
  try {
    // Same request the official site makes: PIN in lowercase, JSON accepted, site as referer.
    const r = await fetch(`${resultsBase()}/GetConsolidatedResults?${new URLSearchParams({ Pin: pin.toLowerCase() })}`, { method: 'GET', headers: { Accept: 'application/json', Referer: 'https://www.sbtet.telangana.gov.in/' }, signal: ctrl.signal });
    status = r.status; body = await r.text();
  } catch (e) {
    console.error(`[${pin}] consolidated upstream request failed:`, e.cause?.code || e.name, e.message);
    return out(502, 'UPSTREAM', ctrl.signal.aborted ? 'SBTET did not respond in time.' : 'Could not reach the SBTET server.');
  } finally { clearTimeout(timer); }

  const notAvailable = `No consolidated result is available for ${pin}: SBTET does not offer it right now.`;
  if (looksHtml(body)) {
    const rejected = /Request Rejected/i.test(body);
    if (rejected || status < 400) { // HTML on a 4xx/5xx that is not the firewall page is a server fault, handled below
      console.error(`[${pin}] consolidated: SBTET returned an HTML page${rejected ? ` (Request Rejected, support ID ${/support ID is:\s*(\d+)/i.exec(body)?.[1] ?? 'unknown'})` : ''}`);
      return out(404, 'NOT_FOUND', notAvailable);
    }
  }
  if (status >= 400) { console.error(`[${pin}] consolidated upstream HTTP ${status}`); return out(502, 'UPSTREAM', `SBTET returned HTTP ${status}.`); }
  let sheet;
  try { sheet = parseConsolidated(parseUpstream(body), { pin }); }
  catch (e) { console.error(`[${pin}] consolidated: unreadable upstream reply:`, e.message); return out(502, 'UPSTREAM', 'SBTET returned an unreadable response.'); }
  if (sheet === null) return out(404, 'NOT_FOUND', `No consolidated result was found for ${pin}.`);
  if (!validateConsolidated(sheet)) { console.error(`[${pin}] consolidated: invalid sheet`); return out(502, 'UPSTREAM', 'The result data could not be read.'); }

  const data = { pin, source: 'SBTET', studentName: sheet.studentName, info: sheet.info, summary: sheet.summary, otherDetails: sheet.otherDetails, columns: sheet.columns, semesters: sheet.semesters };
  cache.set(pin, { at: Date.now(), data });
  return { status: 200, body: { ok: true, data } };
}
