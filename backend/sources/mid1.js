// VERIFIED source: SBTET  GET Results/GetC18MidStudentWiseReport?ExamTypeId=1&Pin=<PIN>&SchemeId=<11|12>&SemYearId=<semid>
// Captured and confirmed for Mid1 on C24 (SchemeId 11) and C26 (SchemeId 12). Mid2 reuses this module with ExamTypeId=2 (see mid2.js); Semester is a different endpoint (semester.js).
// An unpublished Mid exam comes back with studentWiseReport: [] while studentInfo is still present: parse() returns null for that, which the resolver answers as 404.
//
// Real response shape: a ONE-ELEMENT ARRAY  [ { studentWiseReport:[ one object per subject ], studentInfo:[ { ... } ] } ]
// studentWiseReport keys: Subject_Code, SubjectName, MID1_MARKS (a string, e.g. "16.5"), MID2_MARKS, Internal_MARKS, EndSemMarks,
//   HybridGrade, SubjectTotal, GradePoint, Semester, Result, MaxCredits, CreditsGained, SemId, TotalGradePoints (null when not applicable).
// studentInfo[0] keys: Pin, StudentName, BranchName, BranchCode, Sem, CollegeCode, CollegeName, ExamType, ExamMonthYear.
import { resultsBase } from '../util.js';

const ci = (o, name) => { for (const k of Object.keys(o || {})) if (k.toLowerCase() === name.toLowerCase()) return o[k]; };
const isScalar = v => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const clean = v => (typeof v === 'string' ? v.trim() : v);
const present = v => v !== null && v !== undefined && String(v).trim() !== '';

export const humanize = key => String(key).replace(/_+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
// Friendly labels for the captured keys; any other key falls back to a humanised version of SBTET's own name.
const LABELS = { Subject_Code: 'Subject Code', SubjectName: 'Subject Name', MID1_MARKS: 'Mid-1 Marks', MID2_MARKS: 'Mid-2 Marks', Internal_MARKS: 'Internal Marks', EndSemMarks: 'End Sem Marks', HybridGrade: 'Hybrid Grade', SubjectTotal: 'Subject Total', GradePoint: 'Grade Point', MaxCredits: 'Max Credits', CreditsGained: 'Credits Gained', SemId: 'Sem Id', TotalGradePoints: 'Total Grade Points' };
const labelFor = k => LABELS[k] ?? humanize(k);

// First non-empty value among candidate key names (case-insensitive).
const first = (info, keys) => { for (const k of keys) { const v = ci(info, k); if (present(v)) return String(clean(v)); } return null; };

// studentInfo may be one object or a one-element array.
const infoObject = v => { const o = Array.isArray(v) ? v[0] : v; return o && typeof o === 'object' ? o : null; };

// Subject rows: scalar values only, null stays null (never turned into 0 or ''). Columns = union of keys in SBTET's order.
// A column that is null for EVERY subject (e.g. Mid-2 marks in a Mid-1 report) is left out: it has nothing to show.
export function buildTable(report) {
  const rows = [], keys = [];
  for (const r of report) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
    const row = {};
    for (const [k, v] of Object.entries(r)) {
      if (!isScalar(v)) continue;
      if (!keys.includes(k)) keys.push(k);
      row[k] = v === undefined ? null : clean(v);
    }
    rows.push(row);
  }
  const used = keys.filter(k => rows.some(r => present(r[k])));
  return { columns: used.map(k => ({ key: k, label: labelFor(k) })), rows: rows.map(r => Object.fromEntries(used.map(k => [k, r[k] ?? null]))) };
}

// Mid exams carry no meaningful credits, so SBTET's credit fields (MaxCredits, CreditsGained) are dropped from Mid-1 / Mid-2 rows.
// Semester results use buildTable directly and keep them.
const withoutCredits = r => (r && typeof r === 'object' && !Array.isArray(r) ? Object.fromEntries(Object.entries(r).filter(([k]) => !/credit/i.test(k))) : r);

// Header details shown above the table. A value is shown only if SBTET returned it. All keys below are confirmed from captures.
const USED = new Set(['pin', 'studentname', 'branchname', 'branchcode', 'collegename', 'sem', 'examtype', 'exammonthyear']);
export function buildInfo(info, requestedPin) {
  const pin = first(info, ['Pin', 'PIN']);
  const branchName = first(info, ['BranchName']), branchCode = first(info, ['BranchCode']);
  const monthYear = first(info, ['ExamMonthYear']);
  const details = [
    { label: 'PIN', value: pin ?? requestedPin },
    { label: 'Student Name', value: first(info, ['StudentName']) },
    { label: 'Branch Name', value: branchName ? (branchCode ? `${branchName} (${branchCode})` : branchName) : branchCode },
    { label: 'College Name', value: first(info, ['CollegeName']) },
    { label: 'Semester', value: first(info, ['Sem']) },
    { label: 'Examination', value: first(info, ['ExamType']) },
    { label: 'Examination Month & Year', value: monthYear },
  ];
  const otherDetails = Object.entries(info).filter(([k, v]) => !USED.has(k.toLowerCase()) && isScalar(v) && present(v)).map(([k, v]) => ({ label: humanize(k), value: clean(v) }));
  return { pin, details, otherDetails, studentName: details[1].value };
}

export default {
  examTypeId: 1,
  request(pin, { schemeId, semYearId, examTypeId }) {
    // Parameter names and order exactly as captured from the official site. SBTET expects the PIN in lowercase.
    const q = new URLSearchParams({ ExamTypeId: String(examTypeId), Pin: pin.toLowerCase(), SchemeId: String(schemeId), SemYearId: String(semYearId) });
    return { url: `${resultsBase()}/GetC18MidStudentWiseReport?${q}`, init: { method: 'GET', headers: { Accept: 'application/json' } } };
  },
  // null => SBTET has no record (unknown PIN, or nothing published for that selection). Throws => unexpected shape (502).
  parse(raw, { pin }) {
    // Real shape: [ { studentWiseReport, studentInfo } ]. A bare object is accepted too.
    const body = Array.isArray(raw) ? raw[0] : raw;
    if (Array.isArray(raw) && raw.length === 0) return null; // empty array: no record
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('unexpected top-level shape');
    const report = ci(body, 'studentWiseReport'), infoRaw = ci(body, 'studentInfo');
    if (report === undefined && infoRaw === undefined) throw new Error(`no studentWiseReport/studentInfo (keys: ${Object.keys(body).join(',')})`);
    if (report !== undefined && report !== null && !Array.isArray(report)) throw new Error('studentWiseReport is not a list');
    const { columns, rows } = buildTable((report || []).map(withoutCredits));
    if (!rows.length) return null;
    const info = infoObject(infoRaw) || {};
    const b = buildInfo(info, pin);
    if (b.pin && b.pin.toUpperCase() !== pin) throw new Error('record belongs to a different PIN');
    return { studentName: b.studentName, info: b.details, otherDetails: b.otherDetails, columns, rows, summary: [] };
  },
};
