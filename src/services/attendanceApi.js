// The browser only ever talks to OUR backend proxy; SBTET is never called from here.
import { parseStudentPIN } from '../data/academic/studentClassification.js';
import { normalizeAttendance } from '../data/academic/attendance.js';

const ENV = (import.meta.env) || {};
// Empty by default: requests go to /api/... and the Vite dev/preview proxy forwards them to the backend (no CORS needed).
const BASE = String(ENV.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export class AttendanceError extends Error {
  constructor(code, message) { super(message); this.name = 'AttendanceError'; this.code = code; }
}

const bodyMessage = b => (typeof b?.error === 'string' ? b.error : b?.error?.message) || b?.message || null;

export async function fetchAttendance(rawPin, { signal, timeoutMs = 20000 } = {}) {
  const q = parseStudentPIN(rawPin);
  if (!q.ok) throw new AttendanceError('INVALID_PIN', q.error.message);

  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const relay = () => ctrl.abort();
  if (signal?.aborted) ctrl.abort();
  signal?.addEventListener('abort', relay);

  try {
    let res;
    try {
      res = await fetch(`${BASE}/api/attendance/${encodeURIComponent(q.pin)}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    } catch (e) {
      if (timedOut) throw new AttendanceError('TIMEOUT', 'The attendance service took too long to respond.');
      if (signal?.aborted) throw e; // caller cancelled: let the hook ignore it
      throw new AttendanceError('NETWORK', 'Could not reach the attendance service.');
    }
    let body = null;
    try { body = await res.json(); } catch { /* handled below */ }

    if (!res.ok || !body || body.ok !== true) {
      const msg = bodyMessage(body);
      if (res.status === 404) throw new AttendanceError('NOT_FOUND', msg || 'No attendance record was found for this PIN.');
      // Vite's proxy answers 500 with an empty (non-JSON) body when our backend is not running; our backend always replies with JSON.
      if (res.status >= 500 && body === null) throw new AttendanceError('NETWORK', 'Could not reach the attendance service.');
      if (res.status >= 500) throw new AttendanceError('UPSTREAM', msg || 'The SBTET attendance server is not responding right now.');
      throw new AttendanceError('BAD_RESPONSE', msg || 'The attendance service returned an unexpected response.');
    }
    const d = body.data;
    if (!d || typeof d.summary !== 'object' || d.summary === null || !Array.isArray(d.days) || !Object.keys(d.summary).length)
      throw new AttendanceError('NO_DATA', 'No attendance has been published for this PIN yet.');
    // Never show another student's record, whatever the server sent back.
    if (d.summary.Pin && String(d.summary.Pin).trim().toUpperCase() !== q.pin)
      throw new AttendanceError('BAD_RESPONSE', 'The attendance service returned a record for a different PIN.');
    return normalizeAttendance(d);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', relay);
  }
}
