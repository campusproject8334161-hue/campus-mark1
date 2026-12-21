// Pure attendance logic. No React, no network. Turns the backend proxy payload into a UI-ready model.
// SBTET field meaning (verified against the sample payload):
//   Percentage      = NumberOfDaysPresent / WorkingDays        -> attendance so far (the figure that matters)
//   TotalPercentage = NumberOfDaysPresent / TotalWorkingDays   -> against the whole semester calendar
export const MIN_ATTENDANCE = 75;

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const num = v => { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const round2 = n => Math.round(n * 100) / 100;
// Dates arrive without a timezone ("2026-11-23T00:00:00"); read the parts, never new Date(str), to avoid day shifts.
const dateParts = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? '')); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
const daysInMonth = (y, m) => new Date(y, m, 0).getDate();

export function statusKind(raw) {
  const c = String(raw ?? '').trim().toUpperCase();
  if (c === 'P') return 'present';
  if (c === 'A') return 'absent';
  return 'other'; // unknown codes are shown as-is, never guessed
}

// How many days can still be missed (if >= min), or must be attended in a row (if < min), to sit at `min`%.
export function attendanceForecast(present, working, min = MIN_ATTENDANCE) {
  if (present === null || working === null || working <= 0 || present < 0) return null;
  const pct = (present * 100) / working;
  if (pct >= min) return { state: 'ok', canMiss: Math.max(0, Math.floor((present * 100) / min - working + 1e-9)) };
  return { state: 'short', mustAttend: Math.ceil((min * working - 100 * present) / (100 - min) - 1e-9) };
}

export function formatPercent(n) {
  if (n === null || n === undefined) return '—';
  return Number.isInteger(n) ? `${n}%` : `${round2(n)}%`;
}

export function formatUpdated(iso) {
  const p = dateParts(iso); if (!p) return null;
  return `${p.d} ${MONTH_NAMES[p.m - 1].slice(0, 3)} ${p.y}`;
}

export function normalizeAttendance(data) {
  const s = data?.summary || {};
  const present = num(s.NumberOfDaysPresent), working = num(s.WorkingDays);
  const percentage = num(s.Percentage) ?? (present !== null && working ? round2((present * 100) / working) : null);
  const student = {
    name: s.Name || null, pin: s.Pin || null, attendeeId: s.AttendeeId || null, collegeCode: s.CollegeCode || null,
    branchCode: s.BranchCode || null, scheme: s.Scheme || null, semester: s.Semester || null,
    semesterNo: num(s.semid), transferred: s.IsTransfered === true,
  };
  const summary = {
    present, working, percentage, totalPercentage: num(s.TotalPercentage),
    totalWorkingDays: num(s.TotalWorkingDays), actualWorkingDays: num(s.ActualWorkingDays),
    updatedAt: s.UpdatedDate || null,
  };

  const nodByName = new Map((Array.isArray(data?.months) ? data.months : []).map(m => [m.AttendanceMonth, num(m.nod)]));
  const groups = new Map();
  for (const d of Array.isArray(data?.days) ? data.days : []) {
    const p = dateParts(d.Date);
    const y = num(d.yr) ?? p?.y, m = num(d.mnt) ?? p?.m, day = num(d.Day) ?? p?.d;
    if (!y || !m || !day) continue; // unusable row; skipped rather than guessed
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (!groups.has(key)) groups.set(key, { key, year: y, monthNo: m, name: d.AttendanceMonth || MONTH_NAMES[m - 1], days: new Map() });
    groups.get(key).days.set(day, { day, status: String(d.Status ?? '').trim().toUpperCase(), kind: statusKind(d.Status) });
  }
  const months = [...groups.values()].sort((a, b) => a.key.localeCompare(b.key)).map(g => {
    const days = [...g.days.values()].sort((a, b) => a.day - b.day);
    const present = days.filter(d => d.kind === 'present').length, absent = days.filter(d => d.kind === 'absent').length;
    const counted = present + absent;
    return {
      key: g.key, name: g.name, year: g.year, monthNo: g.monthNo,
      nod: nodByName.get(g.name) ?? daysInMonth(g.year, g.monthNo),
      firstWeekday: new Date(g.year, g.monthNo - 1, 1).getDay(),
      days, present, absent, other: days.length - counted,
      percentage: counted ? round2((present * 100) / counted) : null,
    };
  });
  return { student, summary, months };
}

// Month the calendar opens on: the current calendar month if SBTET has days for it, otherwise the closest month that has data (an exact tie goes to the
// earlier month), otherwise the first month. An empty / missing list gives null. Nothing is hardcoded: `now` is only a parameter so tests can fix the date.
export function pickDefaultMonth(months, now = new Date()) {
  if (!Array.isArray(months) || !months.length) return null;
  const here = now.getFullYear() * 12 + now.getMonth();
  let best = null, bestGap = Infinity;
  for (const m of months) {
    if (!Number.isFinite(m?.year) || !Number.isFinite(m?.monthNo)) continue; // unusable entry: cannot be compared
    const gap = Math.abs(m.year * 12 + (m.monthNo - 1) - here);
    if (gap < bestGap) { best = m; bestGap = gap; } // months are sorted oldest first, so `<` keeps the earlier month on a tie
  }
  return best ?? months[0];
}

// The student's real name exactly as SBTET returns it (never invented, never a placeholder).
export const getStudentName = model => { const n = String(model?.student?.name ?? '').trim(); return n || null; };

// Compare what the PIN says with what SBTET says; returns human-readable differences (empty = consistent).
const flat = v => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function sbtetMismatches({ branchCode, collegeCode, regulation, semester }, student) {
  const out = [];
  if (student.branchCode && branchCode && flat(student.branchCode) !== flat(branchCode)) out.push(`Branch: your PIN says ${branchCode}, SBTET lists ${student.branchCode}.`);
  if (student.collegeCode && collegeCode && flat(student.collegeCode) !== flat(collegeCode)) out.push(`College code: your PIN says ${collegeCode}, SBTET lists ${student.collegeCode}.`);
  if (student.scheme && regulation && flat(student.scheme) !== flat(regulation)) out.push(`Scheme: this portal shows ${regulation}, SBTET lists ${student.scheme}.`);
  if (student.semesterNo && semester && student.semesterNo !== semester) out.push(`Semester: this portal shows ${semester}, SBTET lists ${student.semesterNo}.`);
  return out;
}
