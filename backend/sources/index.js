// Verified SBTET result sources, keyed by SBTET examtypeid (the id returned by GetExamTypeForResults).
//   1 Mid1      -> GetC18MidStudentWiseReport (ExamTypeId=1)   verified C24 + C26
//   2 Mid2      -> GetC18MidStudentWiseReport (ExamTypeId=2)   verified C24 (filled) + C26 (reported empty = not published)
//   5 Semester  -> GetStudentWiseReport                         Regular + Backlog, ExamMonthYearId from the portal dropdown (see semester.js)
// Each source receives resolved SBTET ids from backend/results.js (schemeId, semYearId, examTypeId, studentTypeId, examMonthYearId).
// See backend/sources/README.md for how to add or extend one.
import mid1 from './mid1.js';
import mid2 from './mid2.js';
import semester from './semester.js';
export const sources = { [mid1.examTypeId]: mid1, [mid2.examTypeId]: mid2, [semester.examTypeId]: semester };
