// Pure results logic: request validation and a strict check of the sheet the backend returns.
// No marks live in this file or anywhere in the frontend: everything shown comes from the backend's SBTET source.
import { SBTET_SCHEMES, EXAMS, PASS_TYPES, EXAM_MONTH_YEARS, schemeByKey, schemeKeyFor, semesterFor, examByKey, passTypeByKey, examMonthYearById } from './sbtetSchemes.js';
export { SBTET_SCHEMES, EXAMS, PASS_TYPES, EXAM_MONTH_YEARS, schemeByKey, schemeKeyFor, semesterFor, examByKey };

// { scheme:'c24'|'c26', semester:'1SEM'.., exam:'mid1'|'mid2'|'semester', passType?, examMonthYearId? }.
// passType and examMonthYearId are required for the Semester Examination and not allowed to leak into a Mid request.
export function validateResultRequest({ scheme, semester, exam, passType, examMonthYearId } = {}) {
  if (!schemeByKey(scheme)) return { ok: false, message: 'Choose a scheme.' };
  if (!semesterFor(scheme, semester)) return { ok: false, message: 'Choose a semester.' };
  const e = examByKey(exam);
  if (!e) return { ok: false, message: 'Choose an examination.' };
  if (e.needsSession) {
    if (!passTypeByKey(passType)) return { ok: false, message: 'Choose an exam pass type.' };
    if (!Number.isInteger(examMonthYearId) || !examMonthYearById(examMonthYearId)) return { ok: false, message: 'Choose the month / year of the exam.' };
  }
  return { ok: true };
}

const isCell = v => v === null || ['string', 'number', 'boolean'].includes(typeof v);
// null / empty is shown as a dash. It is NEVER turned into 0 (a missing mark is not a zero mark).
export const cellText = v => (v === null || v === undefined || v === '' ? '—' : String(v));
// Visual hint only; the text itself is never altered.
export const cellTone = v => { const t = String(v ?? '').trim().toUpperCase(); return ['P', 'PASS', 'PASSED', 'PROMOTED'].includes(t) ? 'good' : ['F', 'FAIL', 'FAILED', 'AB', 'ABSENT'].includes(t) ? 'bad' : null; };

const pairs = a => (Array.isArray(a) ? a : []).filter(s => s && typeof s.label === 'string' && isCell(s.value));
const str = v => (typeof v === 'string' && v.trim() ? v.trim() : null);

// Accepts the backend sheet { pin, scheme, semester, exam, studentName, columns, rows, summary, info, otherDetails, ... } or returns null if malformed.
const normColumns = cols => cols.map(c => (c && typeof c.key === 'string' && typeof c.label === 'string' ? { key: c.key, label: c.label, align: c.align === 'right' || c.align === 'center' ? c.align : 'left' } : null));
const validRows = rows => Array.isArray(rows) && rows.every(r => r && typeof r === 'object' && !Array.isArray(r) && Object.values(r).every(isCell));

export function normalizeResultSheet(d) {
  if (!d || !Array.isArray(d.columns) || !d.columns.length || !Array.isArray(d.rows)) return null;
  const columns = normColumns(d.columns);
  if (columns.includes(null)) return null;
  if (!validRows(d.rows)) return null;
  return {
    pin: str(d.pin), scheme: str(d.scheme), semester: str(d.semester), exam: str(d.exam), studentName: str(d.studentName),
    passType: str(d.passType), examMonthYear: str(d.examMonthYear),
    columns, rows: d.rows, summary: pairs(d.summary), info: pairs(d.info), otherDetails: pairs(d.otherDetails),
  };
}

// Accepts the backend consolidated sheet { pin, studentName, columns, summary, info, otherDetails, semesters:[{ semester, semId, summary, rows }] }
// (every semester of one student, from SBTET's GetConsolidatedResults) or returns null if malformed. Same rules as above: null stays null.
export function normalizeConsolidated(d) {
  if (!d || !Array.isArray(d.columns) || !d.columns.length || !Array.isArray(d.semesters) || !d.semesters.length) return null;
  const columns = normColumns(d.columns);
  if (columns.includes(null)) return null;
  const semesters = [];
  for (const s of d.semesters) {
    if (!s || typeof s.semester !== 'string' || !s.semester.trim() || !validRows(s.rows)) return null;
    semesters.push({ semester: s.semester.trim(), semId: Number.isInteger(s.semId) ? s.semId : null, summary: pairs(s.summary), rows: s.rows });
  }
  return { pin: str(d.pin), studentName: str(d.studentName), columns, semesters, summary: pairs(d.summary), info: pairs(d.info), otherDetails: pairs(d.otherDetails) };
}

// ---- Printable marks card ----------------------------------------------------------------------------------------------------------------
// Pure model for pages/student/MarksCard.jsx. It only rearranges what the Results API returned: a field SBTET did not send shows as a dash and nothing is
// calculated or invented. `d` is a sheet from normalizeResultSheet (one examination) or a record from normalizeConsolidated (every semester).
// [SBTET column key, marks card heading, alignment]. A Semester card prints exactly these 12 columns, as on the official card; a Mid card leaves out the two
// credit columns. Anything else SBTET
// sent (Result, Semester, ...) is left off, and a column SBTET did not send prints as dashes.
const CARD_COLUMNS = [
  ['Subject_Code', 'SUBJECT CODE', 'left'], ['SubjectName', 'SUBJECT NAME', 'left'], ['MaxCredits', 'COURSE CREDITS', 'center'],
  ['MID1_MARKS', 'MID SEM1 (20)', 'center'], ['MID2_MARKS', 'MID SEM2 (20)', 'center'], ['Internal_MARKS', 'INTERNAL (20)', 'center'], ['EndSemMarks', 'END SEM (40)', 'center'],
  ['SubjectTotal', 'SUBJECT TOTAL (100)', 'center'], ['HybridGrade', 'GRADE', 'center'], ['GradePoint', 'GRADE POINTS EQUIV', 'center'],
  ['CreditsGained', 'CREDITS EARNED', 'center'], ['TotalGradePoints', 'TOTAL GRADE POINTS', 'center'],
];
// The official card shows the branch as its code: "COMPUTER SCIENCE AND ENGINEERING (CS)" -> "CS".
const branchCode = v => /\(([^()]+)\)\s*$/.exec(String(v ?? ''))?.[1] ?? v;
const hasValue = v => v !== null && v !== undefined && String(v).trim() !== '';
// First non-empty value among the header details / other details whose label matches (case-insensitive, whole label).
const lookup = (d, ...labels) => { const want = labels.map(l => l.toLowerCase()); const hit = [...(d.info || []), ...(d.otherDetails || [])].find(s => want.includes(s.label.toLowerCase()) && hasValue(s.value)); return hit ? hit.value : null; };
const summaryValue = (d, label) => (d.summary || []).find(s => s.label === label)?.value ?? null;

export const isMidExam = exam => exam === 'Mid-1' || exam === 'Mid-2';
const CREDIT_COLUMNS = ['MaxCredits', 'CreditsGained'];

export function buildMarksCard(d) {
  if (!d || !Array.isArray(d.columns) || !d.columns.length) return null;
  const consolidated = Array.isArray(d.semesters);
  const name = d.studentName ?? lookup(d, 'Student Name');
  const fields = consolidated
    ? [['PIN', d.pin], ['NAME', name], ['BRANCH', lookup(d, 'Branch')], ['SCHEME', lookup(d, 'Scheme')], ['COLLEGE CODE', lookup(d, 'College Code')], ['COLLEGE NAME', lookup(d, 'College Name')]]
    : [['PIN', d.pin], ['NAME', name], ['BRANCH', branchCode(lookup(d, 'Branch Name', 'Branch'))], ['SEM', d.semester ?? lookup(d, 'Semester')], ['EXAM MONTH YEAR', lookup(d, 'Examination Month & Year')],
      ['EXAM', lookup(d, 'Examination') ?? d.exam], ['COLLEGE CODE', lookup(d, 'College Code')], ['COLLEGE NAME', lookup(d, 'College Name')]];

  // One examination: the official columns (no credit columns for Mid exams). Consolidated: SBTET's own columns.
  const own = d.columns.map(c => ({ key: c.key, label: String(c.label).toUpperCase(), align: c.align ?? 'left' }));
  const columns = consolidated ? own : CARD_COLUMNS.filter(([key]) => !(isMidExam(d.exam) && CREDIT_COLUMNS.includes(key))).map(([key, label, align]) => ({ key, label, align }));
  // Activity rows (e.g. Rubrics) have no subject code and are not listed on the official card.
  const coded = own.some(c => c.key === 'Subject_Code');
  const rows = consolidated ? null : d.rows.filter(r => !coded || hasValue(r.Subject_Code));

  // Totals rows of one examination, from the totals SBTET returned; left out entirely when SBTET returned none of them (Mid exams).
  let footer = null, totals = null;
  if (consolidated) footer = d.summary.length ? d.summary.map(s => [String(s.label).toUpperCase(), cellText(s.value)]) : null;
  else {
    const sgpaCredits = lookup(d, 'SGPA Total Credits'), points = lookup(d, 'SGPA Total Points'), credits = lookup(d, 'Total Credits'), earned = lookup(d, 'Total Credits Earned');
    const sgpa = summaryValue(d, 'SGPA'), result = summaryValue(d, 'Result') ?? summaryValue(d, 'Supply Result');
    if ([sgpaCredits, points, credits, earned, sgpa, result].some(hasValue)) totals = {
      semester: [sgpaCredits, earned, points].map(cellText), // credits, credits earned, grade points
      course: [credits, earned, points].map(cellText),
      fraction: hasValue(points) && hasValue(sgpaCredits) ? `(${points}/${sgpaCredits})` : '',
      sgpa: cellText(sgpa), result: cellText(result),
    };
  }

  return {
    title: 'STATE BOARD OF TECHNICAL EDUCATION AND TRAINING TELANGANA',
    subtitle: consolidated ? 'CONSOLIDATED MARKS CARD' : `MARKS CARD${hasValue(d.examMonthYear) ? ` ${String(d.examMonthYear).toUpperCase()}` : ''}`,
    // The official card leaves the Exam Month Year cell empty when SBTET sends no value (the month is in the subtitle).
    fields: fields.map(([l, v]) => [l, l === 'EXAM MONTH YEAR' ? String(v ?? '') : cellText(v)]), columns, footer, totals,
    rows,
    semesters: consolidated ? d.semesters.map(s => ({ title: s.semester, note: s.summary.map(x => `${x.label}: ${cellText(x.value)}`).join(' · '), rows: s.rows })) : null,
  };
}
