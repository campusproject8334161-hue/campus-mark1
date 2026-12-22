// Results resolver. Maps the portal's selection (scheme, semester, examination, pass type, month/year) onto the VERIFIED SBTET ids,
// calls the source for that examination type, and returns a validated sheet. It never invents marks, parameters or endpoints.
import { sources } from './sources/index.js';
import { parseUpstream } from './util.js';
import { schemeIdFor } from './config.js';
import { SBTET_SCHEMES, EXAMS, PASS_TYPES, EXAM_MONTH_YEARS, schemeByKey, semesterFor, examByKey, passTypeByKey, examMonthYearById } from '../src/data/academic/sbtetSchemes.js';

const TIMEOUT = () => Number(process.env.UPSTREAM_TIMEOUT_MS) || 15000;
const CACHE_MS = 60_000;
const cache = new Map();

const out = (status, code, message) => ({ status, body: { ok: false, error: { code, message } } });
const isCell = v => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const isPairs = a => Array.isArray(a) && a.every(x => x && typeof x.label === 'string' && isCell(x.value));
const list = a => a.join(', ');

// Query string -> { scheme, semester, exam, passType, examMonthYearId } or { error }.
//   scheme=c24|c26   semester=1SEM..6SEM (C-24) | 1YR (C-26)   exam=mid1|mid2|semester
//   passType=regular|backlog and examMonthYearId=<id> are required for exam=semester and ignored for the Mid exams.
export function parseResultQuery(params) {
  const scheme = schemeByKey(String(params.get('scheme') ?? '').toLowerCase().replace('-', ''));
  if (!scheme) return { error: `scheme must be one of: ${list(SBTET_SCHEMES.map(s => s.key))}.` };
  const sem = semesterFor(scheme.key, params.get('semester'));
  if (!sem) return { error: `semester must be one of: ${list(scheme.semesters.map(s => s.label))} for ${scheme.label}.` };
  const exam = examByKey(params.get('exam'));
  if (!exam) return { error: `exam must be one of: ${list(EXAMS.map(e => e.key))}.` };
  const q = { scheme: scheme.key, semester: sem.label, exam: exam.key, passType: null, examMonthYearId: null };
  if (exam.needsSession) {
    const pt = passTypeByKey(params.get('passType'));
    if (!pt) return { error: `passType must be one of: ${list(PASS_TYPES.map(p => p.key))} for the Semester Examination.` };
    const raw = params.get('examMonthYearId');
    const my = /^\d{1,4}$/.test(String(raw ?? '')) ? examMonthYearById(raw) : null;
    if (!my) return { error: `examMonthYearId must be one of: ${list(EXAM_MONTH_YEARS.map(m => m.id))} for the Semester Examination.` };
    q.passType = pt.key; q.examMonthYearId = my.id;
  }
  return q;
}

export function validateSheet(s) {
  if (!s || typeof s !== 'object') return false;
  if (!Array.isArray(s.columns) || !s.columns.length || !s.columns.every(c => c && typeof c.key === 'string' && typeof c.label === 'string')) return false;
  if (!Array.isArray(s.rows) || !s.rows.every(r => r && typeof r === 'object' && !Array.isArray(r) && Object.values(r).every(isCell))) return false;
  for (const k of ['summary', 'info', 'otherDetails']) if (s[k] !== undefined && !isPairs(s[k])) return false;
  return true;
}

// SBTET answers invalid / unavailable combinations with an HTML page (its firewall's "Request Rejected" page, often with HTTP 200).
const looksHtml = text => /^\s*(<!doctype\s+html|<html|<head|<body|<\?xml|<)/i.test(text);

export async function resolveResults(pin, q) {
  const scheme = schemeByKey(q.scheme), sem = semesterFor(q.scheme, q.semester), exam = examByKey(q.exam);
  const schemeId = schemeIdFor(q.scheme), semYearId = sem.semYearId, examTypeId = exam.examTypeId;
  const studentTypeId = q.passType ? passTypeByKey(q.passType).studentTypeId : null;
  const my = q.examMonthYearId ? examMonthYearById(q.examMonthYearId) : null;

  const src = sources[examTypeId];
  if (!src) return out(501, 'EXAM_NOT_VERIFIED', `${exam.label} results are not available in the portal yet.`);

  const key = [pin, schemeId, semYearId, examTypeId, studentTypeId ?? '', my?.id ?? ''].join('|'), hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return { status: 200, body: { ok: true, data: hit.data } };

  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), TIMEOUT());
  let status, text;
  try {
    const { url, init } = src.request(pin, { schemeId, semYearId, examTypeId, studentTypeId, examMonthYearId: my?.id ?? null });
    const r = await fetch(url, { ...(init || {}), signal: ctrl.signal });
    status = r.status; text = await r.text();
  } catch (e) {
    console.error(`[${pin}] exam ${examTypeId} upstream request failed:`, e.cause?.code || e.name, e.message);
    return out(502, 'UPSTREAM', ctrl.signal.aborted ? 'SBTET did not respond in time.' : 'Could not reach the SBTET server.');
  } finally { clearTimeout(timer); }

  const notAvailable = `No ${exam.label} result is available for ${pin} under ${scheme.label}, ${sem.label}${my ? ` (${my.label})` : ''}: SBTET does not offer this combination right now.`;
  if (looksHtml(text)) {
    const rejected = /Request Rejected/i.test(text);
    if (rejected || status < 400) { // HTML on a 4xx/5xx that is not the firewall page is a server fault, handled below
      console.error(`[${pin}] exam ${examTypeId} SBTET returned an HTML page${rejected ? ` (Request Rejected, support ID ${/support ID is:\s*(\d+)/i.exec(text)?.[1] ?? 'unknown'})` : ''}`);
      return out(404, 'NOT_FOUND', notAvailable);
    }
  }
  if (status >= 400) { console.error(`[${pin}] exam ${examTypeId} upstream HTTP ${status}`); return out(502, 'UPSTREAM', `SBTET returned HTTP ${status}.`); }
  let sheet;
  try { sheet = src.parse(parseUpstream(text), { pin, schemeId, semYearId, examTypeId, examMonthYearId: my?.id ?? null }); }
  catch (e) { console.error(`[${pin}] exam ${examTypeId} unreadable upstream reply:`, e.message); return out(502, 'UPSTREAM', 'SBTET returned an unreadable response.'); }
  if (sheet === null || sheet === undefined || (Array.isArray(sheet?.rows) && sheet.rows.length === 0)) return out(404, 'NOT_FOUND', `No ${exam.label} record was found for this PIN under ${scheme.label}, ${sem.label}${my ? ` (${my.label})` : ''}.`);
  if (!validateSheet(sheet)) { console.error(`[${pin}] exam ${examTypeId} source produced an invalid sheet`); return out(502, 'UPSTREAM', 'The result data could not be read.'); }

  const data = {
    pin, scheme: scheme.label, semester: sem.label, exam: exam.label,
    passType: q.passType, examMonthYear: my?.label ?? null,
    schemeId, semYearId, examTypeId, examMonthYearId: my?.id ?? null, source: 'SBTET',
    studentName: sheet.studentName ?? null, info: sheet.info ?? [], otherDetails: sheet.otherDetails ?? [],
    columns: sheet.columns, rows: sheet.rows, summary: sheet.summary ?? [],
  };
  cache.set(key, { at: Date.now(), data });
  return { status: 200, body: { ok: true, data } };
}
export const clearResultsCache = () => cache.clear(); // tests only
