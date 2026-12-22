// VERIFIED source: Semester Examination (SBTET examtypeid 5). A DIFFERENT endpoint and a richer response than the Mid reports:
//   GET Results/GetStudentWiseReport?ExamMonthYearId=<session>&ExamTypeId=5&Pin=<PIN>&SchemeId=<11|12>&SemYearId=<semid>&StudentTypeId=<1|2>
// Captured for C24 1SEM Regular (ExamMonthYearId 87, StudentTypeId 1) and C24 1SEM Backlog (ExamMonthYearId 96, StudentTypeId 2).
// StudentTypeId: 1 = Regular, 2 = Backlog (from the two captures). Parameter names and order exactly as captured.
//
// Reply: a ONE-ELEMENT ARRAY [ { studentWiseReport, studentInfo, branchSubjectGradeInfo, studentSGPACGPAInfo, studentActvities,
//   studentSubjectTotal, CumulativeGradeInfo, C18suppleGradeInfo, C18SemInfo } ]. SBTET's own spelling "studentActvities" is kept.
//
// WHAT IS SHOWN: every subject row (all non-empty columns) + activity rows (e.g. Rubrics), the header details, SGPA / CGPA / Total Marks / Result / Supply Result
// as summary cards, and the remaining totals (credits, cumulative info) under "Other details". WHAT IS DELIBERATELY LEFT OUT: studentSubjectTotal.TotalSubjects
// (the capture shows 726.0, which is not a subject count and would mislead), branchSubjectGradeInfo (per-subject grade cut-off bands)
// and C18SemInfo (a list of semesters). Say so if you want any of them added.
//
// EXAM SESSION: ExamMonthYearId comes from the portal's "Month / Year of Exam" dropdown (verified list in src/data/academic/sbtetSchemes.js).
// SBTET answers combinations it does not offer (e.g. C-26 1YR Semester right now) with an HTML page; the resolver turns that into a 404.
import { resultsBase } from '../util.js';
import { examMonthYearById } from '../../src/data/academic/sbtetSchemes.js';
import { buildTable, buildInfo, humanize } from './mid1.js';

const ci = (o, name) => { for (const k of Object.keys(o || {})) if (k.toLowerCase() === name.toLowerCase()) return o[k]; };
const isScalar = v => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const present = v => v !== null && v !== undefined && String(v).trim() !== '';
const clean = v => (typeof v === 'string' ? v.trim() : v);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const asList = v => (Array.isArray(v) ? v.filter(isObj) : []);
const one = (body, key) => { const v = ci(body, key); const o = Array.isArray(v) ? v[0] : v; return isObj(o) ? o : null; };

const LABELS = { SgpaTotalPoints: 'SGPA Total Points', SgpaTotalCredits: 'SGPA Total Credits', CgpaTotalPoints: 'CGPA Total Points', CgpaTotalCredits: 'CGPA Total Credits', CumulativeMaxCredits: 'Cumulative Max Credits', CumulativeCreditsGained: 'Cumulative Credits Gained', CumulativeGradePointsGained: 'Cumulative Grade Points Gained', AcadamicYear: 'Academic Year' };
const label = k => LABELS[k] ?? humanize(k);
const pair = (lbl, v) => (isScalar(v) && present(v) ? [{ label: lbl, value: clean(v) }] : []);
const rest = (obj, skip) => Object.entries(obj || {}).filter(([k]) => !skip.includes(k) && isScalar(obj[k]) && present(obj[k])).map(([k, v]) => ({ label: label(k), value: clean(v) }));

// A mark is a non-negative number, or a string holding one. Anything else (null, '', 'AB') is not a number and is never counted as 0.
const toMark = v => (typeof v === 'number' ? (Number.isFinite(v) && v >= 0 ? v : null) : typeof v === 'string' && /^\s*\d+(\.\d+)?\s*$/.test(v) ? Number(v) : null);
// Sum of SubjectTotal over the returned subjects (activity rows carry no marks). One missing or non-numeric total makes the whole figure null.
const totalMarks = subjects => {
  const marks = subjects.map(s => toMark(ci(s, 'SubjectTotal')));
  return marks.includes(null) ? null : Math.round(marks.reduce((a, b) => a + b, 0) * 100) / 100;
};

export default {
  examTypeId: 5,
  request(pin, q) {
    // Parameter names and order exactly as captured. SBTET expects the PIN in lowercase.
    const p = new URLSearchParams({ ExamMonthYearId: String(q.examMonthYearId), ExamTypeId: String(q.examTypeId), Pin: pin.toLowerCase(), SchemeId: String(q.schemeId), SemYearId: String(q.semYearId), StudentTypeId: String(q.studentTypeId) });
    return { url: `${resultsBase()}/GetStudentWiseReport?${p}`, init: { method: 'GET', headers: { Accept: 'application/json' } } };
  },
  // null => no record (unknown PIN / nothing published). Throws => unexpected shape (502).
  parse(raw, { pin, examMonthYearId }) {
    if (Array.isArray(raw) && raw.length === 0) return null;
    const body = Array.isArray(raw) ? raw[0] : raw;
    if (!isObj(body)) throw new Error('unexpected top-level shape');
    const report = ci(body, 'studentWiseReport'), infoRaw = ci(body, 'studentInfo');
    if (report === undefined && infoRaw === undefined) throw new Error(`no studentWiseReport/studentInfo (keys: ${Object.keys(body).join(',')})`);
    if (report !== undefined && report !== null && !Array.isArray(report)) throw new Error('studentWiseReport is not a list');
    const subjects = asList(report);
    if (!subjects.length) return null; // activities alone are not a result
    const { columns, rows } = buildTable([...subjects, ...asList(ci(body, 'studentActvities'))]); // activities share SubjectName/HybridGrade/MaxCredits/CreditsGained
    const b = buildInfo(isObj(Array.isArray(infoRaw) ? infoRaw[0] : infoRaw) ? (Array.isArray(infoRaw) ? infoRaw[0] : infoRaw) : {}, pin);
    if (b.pin && b.pin.toUpperCase() !== pin) throw new Error('record belongs to a different PIN');

    const sg = one(body, 'studentSGPACGPAInfo'), tot = one(body, 'studentSubjectTotal'), cum = one(body, 'CumulativeGradeInfo'), sup = one(body, 'C18suppleGradeInfo');
    // SBTET often sends ExamMonthYear as null here: fall back to the label of the session that was requested. No other field is filled in.
    const sessionLabel = examMonthYearById(examMonthYearId)?.label ?? null;
    const info = b.details.map(d => (d.label === 'Examination Month & Year' && !present(d.value) ? { ...d, value: sessionLabel } : d));
    // Summary strip: SGPA / CGPA, Total Marks (always listed, null when it cannot be computed), Result (regular) and Supply Result (C18suppleGradeInfo).
    const summary = [
      ...pair('SGPA', sg && ci(sg, 'SGPA')), ...pair('CGPA', sg && ci(sg, 'CGPA')),
      { label: 'Total Marks', value: totalMarks(subjects) },
      ...pair('Result', tot && ci(tot, 'Result')), ...pair('Supply Result', sup && ci(sup, 'Result')),
    ];
    const otherDetails = [...b.otherDetails, ...rest(sg, ['SGPA', 'CGPA', 'AcadamicYear']), ...rest(tot, ['Result', 'AcadamicYear', 'TotalSubjects']), ...rest(cum, []), ...rest(sup, ['Result', 'AcadamicYear'])];
    return { studentName: b.studentName, info, otherDetails, columns, rows, summary };
  },
};
