# Adding a verified SBTET result source

Sources are keyed by SBTET's **`examtypeid`** (from `GetExamTypeForResults`): 1 = Mid1, 2 = Mid2 (same endpoint as Mid1), 5 = Semester (own endpoint, `semester.js`) are all wired. Semester takes its ExamMonthYearId from the portal's Month / Year dropdown.
One file per source plus one line in `index.js`:

```js
import mid1 from './mid1.js';
export const sources = { [mid1.examTypeId]: mid1 };
```

## Contract

```js
export default {
  examTypeId: 2,
  // The HTTP request SBTET's own site makes for this exam type (do not guess parameter names).
  request(pin, { schemeId, semYearId, examTypeId }) { return { url: 'https://...', init: { method: 'GET' } }; },
  // SBTET's JSON (already un-double-encoded) -> sheet. Return null when SBTET has no record; throw when the shape is unexpected.
  parse(raw, { pin, schemeId, semYearId, examTypeId }) {
    return { studentName, info: [{ label, value }], otherDetails: [], columns: [{ key, label }], rows: [{ ... }], summary: [] };
  },
};
```

Rules: every value comes from SBTET's response; null stays null (never 0). Do not bypass a captcha, login or rate limit.
`request()` receives the resolved SBTET ids from `backend/results.js` (`schemeId`, `semYearId`, `examTypeId`, plus `studentTypeId` and `examMonthYearId` for Semester) and must send the PIN in lowercase. Mid1's helpers (`buildTable`, `buildInfo`, `humanize`) are shared by Mid2 and Semester, but a new
endpoint must still be captured and compared first, never assumed to match another.
