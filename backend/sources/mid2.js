// VERIFIED source: Mid2 uses the SAME SBTET endpoint as Mid1, with ExamTypeId=2:
//   GET Results/GetC18MidStudentWiseReport?ExamTypeId=2&Pin=<PIN>&SchemeId=<11|12>&SemYearId=<semid>
// Captured for C24 (SchemeId 11, SemYearId 1): a one-element array [ { studentWiseReport:[...], studentInfo:[...] } ] where MID2_MARKS is
// filled and MID1_MARKS is null. Captured for C26 (SchemeId 12, SemYearId 11 = 1YR): Mid2 NOT PUBLISHED yet, which SBTET answers with an
// EMPTY studentWiseReport and a valid studentInfo, and the shared parser maps that to "no record" (404 NOT_FOUND), never to a blank result.
import mid1 from './mid1.js';
export default { ...mid1, examTypeId: 2 };
