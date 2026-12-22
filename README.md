# Integrated Campus Management System

**Institution:** Government Polytechnic Nizamabad · **Type:** Full-stack web application with AI integration (planned) · **Current stage:** static frontend with demo data, no backend.

**Vision:** one platform for students, faculty, administrators and visitors. Students enter a PIN and see content for their own branch, regulation, year and semester.

> Everything here is the latest *confirmed* state. Illustrative or placeholder content is labelled as such in the code and UI.

## 1. Modules
| Module | Scope |
|---|---|
| Public website | Home, About, Departments, Academics, Faculty, Events, Infrastructure, Admissions, Achievements, Alumni, Research, Contact, Notifications |
| Student portal | PIN identification, Dashboard, Profile, Attendance, Syllabus, Timetable, Results, Hall Ticket, Student Services, Notifications |
| Faculty portal | Dashboard, assigned classes, study materials, announcements, attendance features, academic information |
| Admin dashboard | Students, faculty, departments, academic information, announcements, website content |
| AI Campus Assistant | College Q&A, academic and service guidance, verified-information retrieval |

## 2. Student PIN system
Format `YYCCC-BB-NNN`: `YY` admission year, `CCC` college code (`005`), `BB` branch code used in PINs, `NNN` roll number.
- Input is trimmed and upper-cased; anything structurally invalid is rejected, never guessed.
- PIN branch codes are mapped to curriculum branch keys in one place: `src/data/academic/branches.js` (e.g. PIN `CS` → `CSE`).
- Three layers are kept separate: **identification** (parse PIN), **classification** (derive batch, regulation, year, semester), **authentication** (not implemented; a PIN alone does not prove identity).
- Academic year is derived from admission batch and the configurable calendar (`academicCalendar.js`: academic year starts in June, odd semesters June–December). Students whose year cannot be determined get a "verification pending" notice instead of guessed data. Backlog/repeat status is supported through the `status` field of a student record.
- Regulation comes from `regulations.js` (C-24 from batch 2024, C-26 from batch 2026).

Demo PINs: `24005-CS-001` (2024 · CSE · C-24 · Third Year), `25005-CS-001` (2025 · CSE · C-24 · Second Year), `26005-CS-001` (2026 · CSE · C-26 · First Year). The login page no longer lists them; type one in or reuse a PIN from the **Recent PINs** chips.

**Recent PINs (login page):** after every successful login the normalised PIN is saved to `localStorage` under `recentStudentPins` (newest first, deduplicated, max 5). The chips appear under the PIN field only when at least one is saved; clicking a chip fills the field (it does not submit), `×` removes one and **Clear** removes all. The PIN input has `name="pin"` and `autoComplete="on"`. This is a convenience only: a PIN identifies a profile and is not authentication, and the list is stored in that browser.

## 3. Academic curriculum system
- Branches: CSE, ECE, EEE, ME, CE, SCT, ES. SCT exists only under C-26. Names confirmed 2026-12-19: Computer Science Engineering, Civil Engineering, Mechanical Engineering, Electrical and Electronics Engineering, Embedded Systems (Engineering), Electronics and Communication Engineering, Semiconductor Technology (SCT). Names stay configurable in `branches.js`.
- Regulations: C-24, C-26. Three years, six semesters each (semester 6 of C-24 is Industrial Training).
- Subject types follow the 6 theory + 4 practical template; electives are flagged.
- Syllabus data lives in `src/data/academic/<regulation>/<branch>.js`, registered in `curricula.js`. Faculty and notification targeting live in `src/data/students/`.

## 4. Technology (declared in package.json)
React 18, Vite 5, Tailwind CSS 3, React Router 6, Lucide React, Framer Motion. Plain Node script for logic tests. No backend, database, auth or API is implemented.

## 5. Development status
| Area | Status |
|---|---|
| Public website | Completed: college text, intake, fees, committees and notifications from the official home page (`src/data/officialData.js`); photos, events and research are still placeholders |
| Student portal pages | Completed with personalisation |
| PIN parsing and classification | Completed, tested |
| C-24 curriculum (CSE, ECE, EEE, ME, CE, ES) | Partially complete: subject lists loaded; units, exam schemes and most credits missing |
| C-26 curriculum (all branches incl. Semiconductor Technology) | Awaiting information (the C-24 PDF contains no C-26 or SCT pages) |
| Branch display names | Completed (confirmed) |
| PIN branch codes | Awaiting information (only `CS` confirmed; others provisional) |
| Faculty/staff records | Awaiting information (demo data only) |
| Attendance | Integrated: live TS SBTET data through the backend proxy (needs the proxy running) |
| Profile name | Live from TS SBTET (same proxy as attendance); no demo names, no phone/email |
| Results | Live: **Mid-1**, **Mid-2** and **Semester Examination** (Regular / Backlog, any verified Month / Year) for C-24 and C-26 (section 11) |
| Real timetable | Awaiting information; needs backend |
| Authentication, student sessions, SBTET integration, faculty/admin portals, AI assistant | Planned; needs backend |

## 6. Roadmap
1. Load C-26 syllabus and remaining C-24 detail (units, credits, exam schemes). 2. Real staff and timetable data. 3. Faculty portal. 4. Backend (Node, Express, MongoDB) with verified student sessions. 5. Admin dashboard. 6. AI assistant on verified data.

## 7. Structure
```
src/
  components/common/   Toast, Page helpers
  context/             StudentContext (PIN -> academic profile)
  data/
    officialData.js    content from the official college website
    collegeData.js     menus, departments, stats; placeholder events and photos
    studentData.js     legacy demo data (services list)
    academic/          branches, regulations, academicCalendar, studentClassification, curricula, c24/, c26/
    students/          demoStudents, staff (demo), targeted notifications
  layouts/  pages/public/  pages/student/  utils/
test-classification.mjs   PIN classification tests (npm test)
```

## 8. Setup
Install Node.js LTS, then `npm install`, `npm run dev`, and `npm test` for the classification tests.

## 9. Important decisions
Frontend first; no backend yet; no student password (PIN only); automatic classification from the PIN; curriculum-specific and year-specific content; no hardcoded year-per-batch rules; all academic data kept outside UI components; responsive design; no invented syllabus or staff.

**Student portal layout:** on desktop (`lg` and up) the sidebar is a fixed 64px icon rail that expands to 256px on mouse hover or keyboard focus and overlays the page. Clicking the "Student Portal" header pins it open, which also moves the page content (left padding 64px -> 256px); clicking again unpins it. Below `lg` the existing slide-in drawer is unchanged. The top bar has an Enter / Exit Fullscreen button (shown from `sm` up, only where the browser supports the Fullscreen API) that stays in sync through the `fullscreenchange` event. All of this lives in `src/layouts/StudentLayout.jsx`. On every `fullscreenchange` the layout briefly dips to 75% opacity and fades back in (`transition-opacity duration-300`) to soften the viewport resize; it uses opacity only, because a transform on the root would break the fixed sidebar. The Dashboard no longer has a "Your faculty" card; "This semester" and "Recent notifications" sit side by side.

**Public navbar:** the "More" dropdown is a vertical (`flex-col`) opaque white card (`absolute right-0 top-full z-50 mt-2 min-w-[200px]`, border and shadow) with its own dark-text item style (`dd` in `src/layouts/PublicLayout.jsx`); no ancestor of it clips overflow.

## 10. Attendance (TS SBTET proxy)
The browser never calls SBTET. It calls `GET /api/attendance/:pin` on our backend proxy (default `http://localhost:5000`), which fetches SBTET server-side and returns `{ok, data:{summary, days, months}}`.
- **Backend:** `backend/` is a dependency-free Node proxy (`cd backend && npm start`, port 5000; `npm test` runs it against a fake SBTET). `DEBUG=1 npm start` enables `/api/attendance/<pin>?raw=1` to see SBTET's untouched reply.
- **Dev setup:** copy `.env.example` to `.env`, start the proxy backend, then `npm run dev`. Vite forwards `/api/*` to `BACKEND_URL`, so no CORS setup is needed. For a separately hosted frontend set `VITE_API_BASE_URL` (backend must allow CORS).
- **Code map:** `src/data/academic/attendance.js` (pure normalisation, 75% rule, forecast) · `src/services/attendanceApi.js` (PIN validation, fetch, typed errors, timeout) · `src/hooks/useAttendance.js` (loading/error/ready, 5 min cache, cleared on logout) · `src/pages/student/Attendance.jsx` (UI).
- **Field meaning:** `Percentage` = present / working days so far (the headline figure). `TotalPercentage` = present / full-semester days, shown separately as "Of full semester".
- **Safety:** the PIN is validated with `parseStudentPIN` before any request, and a response whose `Pin` differs from the requested one is refused.
- **Known limit:** there is still no authentication, so anyone who knows a PIN can see that student's attendance (same as SBTET's own public endpoint). Fix with the planned login/JWT work.
- **Tests:** `npm test` runs the PIN tests and `test-attendance.mjs` (normalisation, forecast, service with mocked fetch).

## 11. Results (C-24 and C-26)
The page follows the official TS SBTET Diploma Results flow. Always shown: **Scheme** (`C-24` / `C-26`, defaulted from the student's regulation), **Semester** (`1SEM`-`6SEM` for C-24, `1YR` for C-26) and **Examination** (`Mid-1`, `Mid-2`, `Semester Examination`), plus an editable **PIN** (pre-filled with the signed-in student's PIN). **Only for `Semester Examination`** two more fields appear: **Exam Pass Type** (Regular / Backlog) and **Month / Year of Exam**. Nothing is fetched until the user clicks **Get Result**:
- Mid-1 / Mid-2: needs Scheme, Semester, Examination and a valid PIN.
- Semester Examination: also needs Exam Pass Type and Month / Year.
- The PIN is trimmed, upper-cased and checked with `parseStudentPIN` (same rules as the API); an empty or badly formatted PIN shows an inline error and no request is sent. Missing selections show an inline message next to the button.
- Editing the PIN or any selection after a result was loaded hides that result and cancels any request in flight, so a result is never shown under a different PIN or selection. The result header shows the PIN it belongs to.
- The button is disabled and shows a spinner while loading; clicking it again with nothing edited re-fetches.
- The PIN field only chooses which result to look up. It does not verify who the user is (see the known limit in section 10: there is still no authentication).
- Changing Scheme clears Semester and the two Semester-only fields; going back to Mid-1 / Mid-2 clears them too, so they never leak into a Mid request.

The browser only talks to our backend; the official SBTET requests are made server-side.

### Verified SBTET mapping (`src/data/academic/sbtetSchemes.js`, shared by frontend and backend)
| Item | Value |
|---|---|
| Schemes | `c24` -> `SchemeId=11` (`SemYearId` 1-6 for 1SEM-6SEM), `c26` -> `SchemeId=12` (`1YR` -> `SemYearId=11`). Backend env overrides: `SBTET_SCHEME_C24`, `SBTET_SCHEME_C26` |
| Mid-1 / Mid-2 | `GET Results/GetC18MidStudentWiseReport?ExamTypeId=1\|2&Pin=<lowercase>&SchemeId=&SemYearId=`. An unpublished Mid exam returns `studentWiseReport: []` with `studentInfo` present: answered as `404` |
| Semester Examination | `GET Results/GetStudentWiseReport?ExamMonthYearId=&ExamTypeId=5&Pin=<lowercase>&SchemeId=&SemYearId=&StudentTypeId=1\|2` (1 = Regular, 2 = Backlog) |
| `ExamMonthYearId` | 105 JAN-2027, 104 DEC-2026, 103 NOV-2026, 102 SEP-2026, 101 JUL-2026, 100 JUN-2026, 99 APR-2026, 98 MAR-2026, 97 JAN-2026, 96 DEC-2025-SUPPLY, 95 DEC-2025, 94 OCT-2025, 93 SEP-2025, 92 JUN-2025, 91 APR-2025, 90 MAR-2025, 89 JAN-2025, 88 DEC-2024, 87 C24-DEC-2024, 86 C24-NOV-2024, 84 SEP-2024-C24 |

### Our route
`GET /api/results/:pin?scheme=c24|c26&semester=1SEM..6SEM|1YR&exam=mid1|mid2|semester[&passType=regular|backlog&examMonthYearId=<id>]`
- `passType` and `examMonthYearId` are required for `exam=semester` and ignored for the Mid exams. Anything outside the lists above is `400 INVALID_REQUEST` and never reaches SBTET. `400 INVALID_PIN` for a bad PIN.
- Response `data`: `pin`, `scheme` ("C-24"), `semester` ("1SEM"), `exam` ("Mid-1" / "Mid-2" / "Semester Examination"), `studentName`, `columns`, `rows`, `summary` (array of `{label, value}`), plus `info`, `otherDetails`, `passType`, `examMonthYear` and the SBTET ids that were used. The frontend refuses a sheet whose PIN, scheme, semester or exam differs from what was requested.
- Summary strip (only what SBTET includes): `SGPA`, `CGPA` (from `studentSGPACGPAInfo`), `Result` (`studentSubjectTotal`), `Supply Result` (`C18suppleGradeInfo`, e.g. Promoted) and `Session` (`AcadamicYear`). Credits and cumulative totals sit under "Other details".
- Errors: `404 NOT_FOUND` (empty report, unpublished exam, or SBTET answered with an HTML page such as "Request Rejected" for a combination it does not offer, e.g. C-26 1YR Semester right now), `502 UPSTREAM` (timeout, HTTP error, unreadable JSON, a record for a different PIN). 15 s timeout, 1 minute cache per unique query.
- Sources live in `backend/sources/`, keyed by SBTET `examtypeid` (1 Mid-1, 2 Mid-2, 5 Semester). **Null marks stay null and are shown as a dash, never as 0.** `TotalSubjects` (the capture shows 726.0) and the grade cut-off bands are deliberately not shown.
- Fixtures `backend/fixtures/mid*.json` and `semester-*.json` use the real response shape and field names but a fake student and made-up marks.

## 12. PIN format
`YYCCC-BRANCH-NNN`. Two-letter branch codes, except SCT (three letters). The rules live in `src/data/academic/pin.js` and are shared by the frontend and the backend; three-letter codes are accepted only if configured in `branches.js`. Note: SCT exists only under C-26, so a 2024-batch PIN such as `24005-SCT-001` is valid in format but the portal reports "not offered under C-24".

## Project Changelog
### 2026-12-19 · Student PIN system and C-24 curriculum foundation
- **Provided:** requirements for README, PIN format, seven branches, two regulations, demo PINs, and the C-24 course-structure PDF (CSE, EEE, CE, ES, ECE, ME).
- **Implemented:** README, branch/regulation/calendar config, PIN parser and classifier, C-24 subject lists for six branches, demo students and staff, targeted notifications, personalised student portal, tests.
- **Modules affected:** student login, dashboard, profile, attendance, syllabus, timetable, results, notifications.
- **Pending:** C-26 syllabus; confirmation of branch names and PIN codes; ES branch name; credits for semesters 2–6; real staff data; mobile/desktop visual check.

### 2026-12-19 · Branch names confirmed
- **Provided:** official names for all seven branches (SCT = Semiconductor Technology, ES = Embedded Systems); asked for the PDF content to be added.
- **Implemented:** display names updated in `branches.js` and C-24 curriculum titles. The PDF's six C-24 course structures were already loaded; it holds subject lists only (no units, exam schemes or SCT/C-26 pages).
- **Modules affected:** branch config, syllabus headings, dashboard and profile labels.
- **Pending:** real PIN branch codes for all branches except CS; C-26 syllabus including SCT; units, exam schemes and credits for semesters 2-6.

### 2026-12-19 · Live attendance from the SBTET proxy
- **Provided:** proxy contract (`GET /api/attendance/:pin`) and sample payload.
- **Implemented:** attendance model, API service, data hook, real Attendance page (summary, 75% forecast, month calendar, error/loading states), Vite proxy, `.env.example`, tests. Removed the demo hash-based attendance.
- **Modules affected:** student Attendance page, StudentContext (cache cleared on logout), Vite config, `npm test`.
- **Pending:** meaning of status codes other than P/A; authentication; visual check in browser.

### 2026-12-20 · Profile name, SCT PIN, Results interface, header cleanup
- **Implemented:** real SBTET name in My Profile, Dashboard welcome and header (no demo names); Phone/Email removed; SCT three-letter PIN support via shared `pin.js` (frontend + backend); Results page (semester, then Mid-1 / Mid-2 / Semester Examination) with backend route and empty verified-source registry; duplicate top-bar Student Portal link removed; stale-PIN fix in the attendance hook; demo Results marks and demo Download button removed.
- **Pending:** SBTET result sources (need the real requests captured from the official site); browser check on phone and desktop.

### 2026-12-20 · Results options (Route A)
- **Implemented:** `GET /api/results/options` (backend/options.js), `fetchResultOptions` + `useResultOptions`, Results dropdowns driven by live SBTET options, tests (backend O1-O14, frontend O1-O11).
- **Pending:** Route B (results data) endpoint and response shape.

### 2026-12-20 · Results for C-24 and C-26 (Mid1 live)
- **Provided:** verified scheme ids (C24=11, C26=12), options tables, and the `GetC18MidStudentWiseReport` request for Mid1 on both schemes.
- **Implemented:** scheme-driven Results page (Scheme, Exam Pass Type, Sem & Year, Examination, PIN, Get Report), per-scheme options with exact SBTET labels and `semid` as SemYearId, Mid1 source with student/branch/college/semester header and null-safe marks table, validation of selections against the scheme's own options, shared scheme config, fixtures, backend and frontend tests.
- **Modules affected:** Results page, results hook/service/data, backend results + options + sources, tests.
- **Fixed (same day):** real Mid1 replies are array-wrapped; parser now unwraps them (earlier it reported "SBTET server not responding"), field names confirmed from the captures.
- **Pending:** Mid2 and Semester response structures; Backlog request; browser check on a phone.

### 2026-12-20 · Mid2, Semester and Backlog sources
- **Provided:** captured requests/responses for Mid2 (C-24, C-26), Semester (C-24 Regular, C-26 not published) and a C-24 Backlog.
- **Implemented:** `sources/mid2.js`, `sources/semester.js` (subject rows + Rubrics activity row, SGPA/CGPA/result/credits/academic year, other totals), per-source `supports()` gate (`SESSION_NOT_VERIFIED`, `PASS_TYPE_NOT_VERIFIED`), firewall-rejection error, synthetic fixtures, tests.
- **Left out on purpose:** `TotalSubjects` (capture shows 726.0, not a subject count), per-subject grade cut-off bands, `C18SemInfo`.
- **Pending:** the request that lists exam sessions (ExamMonthYearId) so that other semesters, C-26 and other Backlog sessions work.

### 2026-12-20 · Results page follows the official SBTET flow
- **Provided:** verified scheme / SemYearId mapping, Mid and Semester endpoints, the `ExamMonthYearId` list, the HTML "Request Rejected" behaviour.
- **Implemented:** static shared mapping (`sbtetSchemes.js`), Scheme / Semester / Examination always shown, Exam Pass Type + Month / Year only for Semester Examination, automatic fetch (no Get Report), clean field resets, lowercase PIN to SBTET, HTML responses => 404, scheme-id env overrides, summary strip (SGPA, CGPA, Result / Supply Result, Session), tests.
- **Removed:** `GET /api/results/options` and the live options lookup (the mapping is static now); the 501 `*_NOT_VERIFIED` gates.
- **Unchanged:** `/api/attendance/:pin`, PIN rules and their tests.

### 2026-12-21 · Results: Get Result button and editable PIN
- **Provided:** requirements to stop auto-fetching, add a Get Result button, make the PIN editable (pre-filled from the signed-in student), validate it, and hide stale results.
- **Implemented:** `src/pages/student/Results.jsx` only. Fetching starts on Get Result, the PIN is validated with `parseStudentPIN` with inline accessible errors, any edit clears the shown result, the button is disabled with a spinner while loading, and the result header shows the PIN. Dependent-field resets and Semester-only requirements are unchanged.
- **Unchanged:** `useResults.js`, `resultsApi.js`, `pin.js` and the backend. The API's PIN check and its scheme / semester / exam match check are intact.
- **Modules affected:** student Results page; README section 11.
- **Known limit:** because the PIN is editable, any signed-in student can request another PIN's result; the backend does not enforce who may view which PIN (no authentication yet).
- **Pending:** run `npm test` and `npm run build`; browser check; the `INVALID_PIN` error panel still says "Log out and log in again", which no longer fits an editable PIN.

### 2026-12-21 · Student portal: collapsible icon sidebar and fullscreen button
- **Provided:** requirements for an icon-only sidebar rail (hover to expand, click the header to pin) and a fullscreen toggle in the top bar.
- **Implemented:** `src/layouts/StudentLayout.jsx` only. Fixed 64px rail with centered icons and the active item as a navy pill; labels fade out and in with `transition-all duration-300 ease-in-out`; hover and keyboard focus expand it over the page; the "Student Portal" header toggles a pinned state (`aria-pressed`) that shifts the content padding; `title` tooltips when collapsed; Maximize2 / Minimize2 fullscreen button synced via `fullscreenchange`. The sidebar links are now built by a render function instead of an inner component, so they are not remounted on every render and the transitions can animate.
- **Unchanged:** routes, active link styling, logout logic, the mobile slide-in drawer (always shows full labels).
- **Modules affected:** student portal layout (all student pages); README section 9.
- **Pending:** run `npm run build`; browser check of hover, pin, keyboard focus, fullscreen and the phone drawer.

### 2026-12-21 · Dashboard, fullscreen fade, login and navbar updates
- **Provided:** five requests: remove the "Your faculty" card, smoother fullscreen transition, remove the demo PIN chips and the "Demo only" line from the login page, save recent PINs in `localStorage` for quick re-entry, and fix the broken "More" dropdown in the public navbar.
- **Implemented:** `Dashboard.jsx` (card, `staffFor` import and `fs` variable removed; notifications card now half width, so no empty grid cell); `StudentLayout.jsx` (opacity fade after each `fullscreenchange`); `Login.jsx` (demo chips and disclaimer removed; Recent PINs chips with remove / Clear, key `recentStudentPins`, saved only after a successful login; `name="pin"` and `autoComplete="on"`); `PublicLayout.jsx` (vertical solid-white dropdown with readable items).
- **Unchanged:** routing, `login()` and PIN validation, backend calls, `staffFor` itself (still exported from `studentClassification.js`; the Dashboard no longer calls it).
- **Modules affected:** student Dashboard, student layout, login, public layout; README sections 2 and 9.
- **Known limit:** recent PINs stay in the browser until removed, so on a shared computer use Clear.
- **Pending:** run `npm run build`; browser check of the fullscreen fade, the Recent PINs chips and the More dropdown.


## Faculty directory

- `/faculty` lists everyone with search by name and department filters. `/departments/<slug>` shows one department's faculty.
- Single source: `src/data/faculty/facultyData.js` (people) and `facultyDepartments.js` (categories). UI is in `src/components/faculty/`.
- Data check: `node test-faculty.mjs` (also part of `npm test`).

### Data source

"INSTITUTION STAFF SETAILS 2025-26.xlsx", gazetted teaching staff tab (49 people): https://docs.google.com/spreadsheets/d/1h1HT4X33l-gRdim0Q5GwPosyVJO8JPQt/edit

### Not collected or unverified

- The "KEY LIST NON GAZ" tab could not be read, so non-gazetted and general office staff are missing.
- The official website (https://gptnzbd.dte.telangana.gov.in/) could not be fetched, so nothing is cross-checked against it.
- No email, phone or photo was found.
- Principal: the sheet says P.BHARATHI. An older page (http://polytechnicts.cgg.gov.in/nizamabad.edu) names Ch.SriRam Kumar. The sheet is used.
- A Head of Section is listed only for Electrical and Electronics.
- No section for Semiconductor Technology or Embedded Systems.
- M.SAMATHA is "Lecturer in CSE" but listed under General Section, and is kept there.
- Check against the original sheet: the spelling "V.LAXMI NARSAIAHAI", and P. RAJANNA's joining date at the institution being earlier than the department joining date.
- The homepage statistics now show diploma programmes, intake, campus area and years.

## Official website content (2026-12-22)

- **Provided:** text of the official home page, pasted by the project owner.
- **Implemented:** new `src/data/officialData.js`; About, Academics, Infrastructure, Admissions, Achievements, Alumni and a new `/notifications` page; home About, Principal, statistics and notifications; department intake; grievance and channel links on Contact; placeholder office email removed.
- **Also in this round:** in-charge HoDs with mobiles on department pages, Contact page address and phone, `/gallery` page with full-screen viewer, now also used on the home page.
- **To confirm with the college:**
  - Hostel capacity: the page's introduction says 250 boys and 150 girls, its hostel list says 300 and 230 (the list is used).
  - The RTI section names Government Polytechnic Mahabubnagar, so it was left out.
  - No diploma intake is listed for Semiconductor Technology (the department page is kept).
  - CSE NBA accreditation is listed only until 2026.
- **Not available:** college photos, logo, event dates and notification dates.
- **Pending:** run `npm test` and `npm run build`; browser check. Student portal notifications are still demo data.

