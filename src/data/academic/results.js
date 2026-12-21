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
