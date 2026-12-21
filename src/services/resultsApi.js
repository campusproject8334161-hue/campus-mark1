// Browser -> OUR backend only. The backend decides which verified SBTET source answers each exam type.
import { parseStudentPIN } from '../data/academic/studentClassification.js';
import { validateResultRequest, normalizeResultSheet, normalizeConsolidated, schemeByKey, examByKey } from '../data/academic/results.js';

const ENV = (import.meta.env) || {};
const BASE = String(ENV.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export class ResultsError extends Error {
  constructor(code, message) { super(message); this.name = 'ResultsError'; this.code = code; }
}
const bodyMessage = b => (typeof b?.error === 'string' ? b.error : b?.error?.message) || b?.message || null;

// One GET with timeout + caller-abort support. Returns { res, body } (body is null when the reply is not JSON).
async function call(url, { signal, timeoutMs }) {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const relay = () => ctrl.abort();
  if (signal?.aborted) ctrl.abort();
  signal?.addEventListener('abort', relay);
  try {
    let res;
    try { res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } }); }
    catch (e) {
      if (timedOut) throw new ResultsError('TIMEOUT', 'The results service took too long to respond.');
      if (signal?.aborted) throw e; // caller cancelled: let the hook ignore it
      throw new ResultsError('NETWORK', 'Could not reach the results service.');
    }
    let body = null;
    try { body = await res.json(); } catch { /* not JSON */ }
    return { res, body };
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', relay); }
}

// Shared mapping of a failed reply to a typed error. Vite's proxy answers 500 with an empty body when our backend is down.
function failure(res, body) {
  const msg = bodyMessage(body), code = body?.error?.code;
  if (res.status >= 500 && body === null) return new ResultsError('NETWORK', 'Could not reach the results service.');
  if (res.status === 501) return new ResultsError('SOURCE_NOT_CONFIGURED', msg || 'This result type is not connected to SBTET yet.');
  if (res.status === 404) return new ResultsError('NOT_FOUND', msg || 'No result was found for this selection.');
  if (res.status === 400) return new ResultsError(code === 'INVALID_PIN' ? 'INVALID_PIN' : 'INVALID_REQUEST', msg || 'The request was not valid.');
  if (res.status >= 500) return new ResultsError('UPSTREAM', msg || 'The SBTET results server is not responding right now.');
  return new ResultsError('BAD_RESPONSE', msg || 'The results service returned an unexpected response.');
}

// req = { scheme:'c24'|'c26', semester:'1SEM'.., exam:'mid1'|'mid2'|'semester', passType?, examMonthYearId? } (last two: Semester Examination only).
export async function fetchResults(rawPin, { scheme, semester, exam, passType, examMonthYearId, signal, timeoutMs = 20000 } = {}) {
  const q = parseStudentPIN(rawPin);
  if (!q.ok) throw new ResultsError('INVALID_PIN', q.error.message);
  const v = validateResultRequest({ scheme, semester, exam, passType, examMonthYearId });
  if (!v.ok) throw new ResultsError('INVALID_REQUEST', v.message);

  const params = new URLSearchParams({ scheme, semester, exam });
  if (examByKey(exam).needsSession) { params.set('passType', passType); params.set('examMonthYearId', String(examMonthYearId)); }
  const { res, body } = await call(`${BASE}/api/results/${encodeURIComponent(q.pin)}?${params}`, { signal, timeoutMs });
  if (!res.ok || !body || body.ok !== true) throw failure(res, body);
  const d = body.data;
  // Never show a sheet for a different student, scheme, semester or exam than the one requested.
  if (!d || String(d.pin ?? '').trim().toUpperCase() !== q.pin) throw new ResultsError('BAD_RESPONSE', 'The results service returned a record for a different PIN.');
  const sheet = normalizeResultSheet(d);
  if (!sheet) throw new ResultsError('BAD_RESPONSE', 'The results service returned data in an unreadable format.');
  if (sheet.scheme !== schemeByKey(scheme).label || sheet.semester !== semester || sheet.exam !== examByKey(exam).label) throw new ResultsError('BAD_RESPONSE', 'The results service returned a different scheme, semester or exam than requested.');
  if (!sheet.rows.length) throw new ResultsError('NOT_FOUND', 'No result records were returned for this selection.');
  return { ...sheet, pin: q.pin };
}

// Consolidated result: every semester of one student. Needs only the PIN (no scheme / semester / exam / session).
export async function fetchConsolidated(rawPin, { signal, timeoutMs = 20000 } = {}) {
  const q = parseStudentPIN(rawPin);
  if (!q.ok) throw new ResultsError('INVALID_PIN', q.error.message);
  const { res, body } = await call(`${BASE}/api/results/${encodeURIComponent(q.pin)}/consolidated`, { signal, timeoutMs });
  if (!res.ok || !body || body.ok !== true) throw failure(res, body);
  const d = body.data;
  // Never show a record for a different student.
  if (!d || String(d.pin ?? '').trim().toUpperCase() !== q.pin) throw new ResultsError('BAD_RESPONSE', 'The results service returned a record for a different PIN.');
  const sheet = normalizeConsolidated(d);
  if (!sheet) throw new ResultsError('BAD_RESPONSE', 'The results service returned data in an unreadable format.');
  if (!sheet.semesters.some(s => s.rows.length)) throw new ResultsError('NOT_FOUND', 'No result records were returned for this PIN.');
  return { ...sheet, pin: q.pin };
}
