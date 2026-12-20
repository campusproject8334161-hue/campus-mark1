// Verified SBTET result mapping, shared by the frontend and the backend so they cannot drift apart.
// Nothing here is fetched from SBTET: scheme ids, SemYearIds, exam type ids and ExamMonthYearIds are the confirmed values.
// The backend may override a scheme id with SBTET_SCHEME_C24 / SBTET_SCHEME_C26 (see backend/config.js); the frontend only ever sends keys.

// Semester labels and the SemYearId SBTET expects for each. C-26 is a single "1YR" (SemYearId 11).
export const SBTET_SCHEMES = [
  { key: 'c24', label: 'C-24', regulation: 'C-24', schemeId: 11, env: 'SBTET_SCHEME_C24',
    semesters: [1, 2, 3, 4, 5, 6].map(i => ({ label: `${i}SEM`, semYearId: i })) },
  { key: 'c26', label: 'C-26', regulation: 'C-26', schemeId: 12, env: 'SBTET_SCHEME_C26',
    semesters: [{ label: '1YR', semYearId: 11 }] },
];
export const schemeByKey = key => SBTET_SCHEMES.find(s => s.key === String(key ?? '').toLowerCase()) ?? null;
export const schemeKeyFor = regulation => SBTET_SCHEMES.find(s => s.regulation === regulation)?.key ?? null; // 'C-24' -> 'c24'
export const semesterFor = (schemeKey, label) => schemeByKey(schemeKey)?.semesters.find(s => s.label === String(label ?? '').toUpperCase()) ?? null;

// Examination. `semester` is the only one that needs Exam Pass Type and Month / Year.
export const EXAMS = [
  { key: 'mid1', label: 'Mid-1', examTypeId: 1, needsSession: false },
  { key: 'mid2', label: 'Mid-2', examTypeId: 2, needsSession: false },
  { key: 'semester', label: 'Semester Examination', examTypeId: 5, needsSession: true },
];
export const examByKey = key => EXAMS.find(e => e.key === String(key ?? '').toLowerCase()) ?? null;

// Exam Pass Type -> SBTET StudentTypeId.
export const PASS_TYPES = [
  { key: 'regular', label: 'Regular', studentTypeId: 1 },
  { key: 'backlog', label: 'Backlog', studentTypeId: 2 },
];
export const passTypeByKey = key => PASS_TYPES.find(p => p.key === String(key ?? '').toLowerCase()) ?? null;

// Month / Year of Exam -> ExamMonthYearId (confirmed list, most recent first).
export const EXAM_MONTH_YEARS = [
  [105, 'JAN-2027'], [104, 'DEC-2026'], [103, 'NOV-2026'], [102, 'SEP-2026'], [101, 'JUL-2026'], [100, 'JUN-2026'], [99, 'APR-2026'],
  [98, 'MAR-2026'], [97, 'JAN-2026'], [96, 'DEC-2025-SUPPLY'], [95, 'DEC-2025'], [94, 'OCT-2025'], [93, 'SEP-2025'], [92, 'JUN-2025'],
  [91, 'APR-2025'], [90, 'MAR-2025'], [89, 'JAN-2025'], [88, 'DEC-2024'], [87, 'C24-DEC-2024'], [86, 'C24-NOV-2024'], [84, 'SEP-2024-C24'],
].map(([id, label]) => ({ id, label }));
export const examMonthYearById = id => EXAM_MONTH_YEARS.find(m => m.id === Number(id)) ?? null;
