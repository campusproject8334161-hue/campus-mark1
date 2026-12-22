import { useRef, useState } from 'react';
import { AlertTriangle, Download, ExternalLink, RefreshCw, WifiOff } from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import { useResults } from '../../hooks/useResults';
import { parseStudentPIN } from '../../data/academic/studentClassification';
import { EXAMS, EXAM_MONTH_YEARS, PASS_TYPES, SBTET_SCHEMES, cellText, cellTone, examByKey, schemeByKey, schemeKeyFor, isMidExam } from '../../data/academic/results';
import { ContextBar } from './Dashboard';
import MarksCard, { printMarksCard } from './MarksCard';

const SBTET_SITE = 'https://www.sbtet.telangana.gov.in/';
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' }; // literal classes so Tailwind keeps them
const TONE = { good: 'font-semibold text-ok', bad: 'font-semibold text-red-600' };
const SELECT = 'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30';

const Head = ({ p }) => <div className="mb-5"><h1 className="mb-2 text-2xl font-bold text-navy">Results</h1><ContextBar p={p} /></div>;

function Skeleton() {
  return <div className="space-y-3" role="status" aria-label="Loading results"><div className="card h-12 animate-pulse bg-slate-100" /><div className="card h-48 animate-pulse bg-slate-100" /></div>;
}

function Problem({ error, label, semester, onRetry }) {
  const c = error?.code;
  const unavailable = ['SOURCE_NOT_CONFIGURED', 'NOT_FOUND'].includes(c);
  const [title, text] = {
    SOURCE_NOT_CONFIGURED: [`${label} results aren’t available in the portal yet`, 'This result type has not been connected to SBTET yet. You can view it on the official SBTET website.'],
    NOT_FOUND: [`No ${label} result found${semester ? ` for ${semester}` : ''}`, 'SBTET has no result for this PIN and selection: it may not be published yet, or SBTET does not offer this combination. Check the selection, or try the official SBTET website.'],
    INVALID_PIN: ['Invalid PIN', 'The PIN was rejected. Log out and log in again with a valid PIN.'],
    INVALID_REQUEST: ['Invalid selection', error?.message || 'Please choose the options again.'],
    NETWORK: ['Can’t reach the results service', 'The backend is not reachable. Make sure it is running, then tap Retry.'],
    TIMEOUT: ['SBTET is taking too long', 'The results server did not answer in time. Please try again.'],
    UPSTREAM: ['SBTET server not responding', 'The SBTET results server is unavailable right now. Please try again later.'],
  }[c] || ['Couldn’t load results', error?.message || 'Something went wrong. Please try again.'];
  const Icon = c === 'NETWORK' ? WifiOff : AlertTriangle;
  const noRetry = c === 'SOURCE_NOT_CONFIGURED';
  return <div role="alert" className="card flex flex-col items-start gap-3 border-amber-200 bg-amber-50 sm:flex-row sm:items-center">
    <Icon className="shrink-0 text-amber-600" />
    <div className="flex-1"><p className="font-semibold text-navy">{title}</p><p className="text-sm text-mute">{text}</p></div>
    <div className="flex flex-wrap gap-2">{!noRetry && <button onClick={onRetry} className="btn-ghost"><RefreshCw size={16} />Retry</button>}
      {unavailable && <a href={SBTET_SITE} target="_blank" rel="noopener noreferrer" className="btn-ghost"><ExternalLink size={16} />Open SBTET website</a>}</div>
  </div>;
}

function Sheet({ d, label }) {
  // A Mid sheet whose only extra detail is the college code has nothing worth a section (the marks card still prints the code).
  const showOther = d.otherDetails.length > 0 && !(isMidExam(d.exam) && d.otherDetails.every(s => s.label === 'College Code'));
  return <div className="space-y-4">
    <div><h2 className="font-semibold text-navy">{[d.scheme, d.semester, label, d.examMonthYear].filter(Boolean).join(' · ')}</h2><p className="text-xs text-mute">PIN {d.pin} · Source: TS SBTET</p></div>
    {d.info.length > 0 && <dl className="card grid gap-x-6 gap-y-3 sm:grid-cols-2">{d.info.map(s => <div key={s.label}><dt className="text-xs text-mute">{s.label}</dt><dd className="font-medium text-navy">{cellText(s.value)}</dd></div>)}</dl>}
    {d.summary.length > 0 && <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{d.summary.map(s => <div key={s.label} className="card"><dt className="text-sm text-mute">{s.label}</dt><dd className={`text-xl font-bold ${TONE[cellTone(s.value)] || 'text-navy'}`}>{cellText(s.value)}</dd></div>)}</dl>}
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-slate-50"><tr>{d.columns.map(c => <th key={c.key} scope="col" className={`whitespace-nowrap p-3 font-semibold ${ALIGN[c.align]}`}>{c.label}</th>)}</tr></thead>
        <tbody>{d.rows.map((r, i) => <tr key={i} className="border-t">{d.columns.map(c => <td key={c.key} className={`p-3 ${ALIGN[c.align]} ${TONE[cellTone(r[c.key])] || ''}`}>{cellText(r[c.key])}</td>)}</tr>)}</tbody>
      </table>
    </div>
    {showOther && <details className="card text-sm"><summary className="cursor-pointer font-medium text-navy">Other details from SBTET</summary>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{d.otherDetails.map(s => <div key={s.label}><dt className="text-xs text-mute">{s.label}</dt><dd>{cellText(s.value)}</dd></div>)}</dl></details>}
  </div>;
}

// Consolidated result: header, overall CGPA / credits, then one block per semester (subjects + that semester's totals). Same table look as Sheet.
function Consolidated({ d }) {
  return <div className="space-y-5">
    <div><h2 className="font-semibold text-navy">Consolidated Result</h2><p className="text-xs text-mute">PIN {d.pin} · Source: TS SBTET</p></div>
    {d.info.length > 0 && <dl className="card grid gap-x-6 gap-y-3 sm:grid-cols-2">{d.info.map(s => <div key={s.label}><dt className="text-xs text-mute">{s.label}</dt><dd className="font-medium text-navy">{cellText(s.value)}</dd></div>)}</dl>}
    {d.summary.length > 0 && <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{d.summary.map(s => <div key={s.label} className="card"><dt className="text-sm text-mute">{s.label}</dt><dd className="text-xl font-bold text-navy">{cellText(s.value)}</dd></div>)}</dl>}
    {d.semesters.map(s => <section key={s.semId ?? s.semester} aria-label={`${s.semester} results`} className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-semibold text-navy">{s.semester}</h3>
        {s.summary.length > 0 && <p className="text-sm text-mute">{s.summary.map(x => `${x.label}: ${cellText(x.value)}`).join(' · ')}</p>}
      </div>
      {s.rows.length === 0 ? <p className="card text-sm text-mute">SBTET returned no subjects for this semester.</p>
        : <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="bg-slate-50"><tr>{d.columns.map(c => <th key={c.key} scope="col" className={`whitespace-nowrap p-3 font-semibold ${ALIGN[c.align]}`}>{c.label}</th>)}</tr></thead>
            <tbody>{s.rows.map((r, i) => <tr key={i} className="border-t">{d.columns.map(c => <td key={c.key} className={`p-3 ${ALIGN[c.align]} ${TONE[cellTone(r[c.key])] || ''}`}>{cellText(r[c.key])}</td>)}</tr>)}</tbody>
          </table>
        </div>}
    </section>)}
    {d.otherDetails.length > 0 && <details className="card text-sm"><summary className="cursor-pointer font-medium text-navy">Other details from SBTET</summary>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{d.otherDetails.map(s => <div key={s.label}><dt className="text-xs text-mute">{s.label}</dt><dd>{cellText(s.value)}</dd></div>)}</dl></details>}
  </div>;
}

const VIEWS = [['exam', 'Exam results'], ['consolidated', 'Consolidated']];

const Select = ({ label, value, onChange, placeholder, options, disabled }) => <label className="block text-sm font-medium">{label}
  <select value={value} onChange={onChange} disabled={disabled} className={SELECT}><option value="">{placeholder}</option>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;

export default function Results() {
  const { info } = useStudent(), p = info.profile;
  // Scheme starts at the student's regulation (C-24 -> c24, C-26 -> c26) but can be switched, like on the official site.
  const [scheme, setScheme] = useState(schemeKeyFor(p.regulation) ?? SBTET_SCHEMES[0].key);
  const [semester, setSemester] = useState(''), [exam, setExam] = useState('');
  const [view, setView] = useState('exam'); // 'exam' = one examination (Mid-1 / Mid-2 / Semester); 'consolidated' = every semester, PIN only
  const [passType, setPassType] = useState(''), [monthYear, setMonthYear] = useState(''); // Semester Examination only
  const [pin, setPin] = useState(p.pin); // editable; starts as the signed-in student's PIN
  const [submitted, setSubmitted] = useState(null); // { pin, req } once Get Result is clicked; any edit clears it
  const [pinError, setPinError] = useState(''), [formError, setFormError] = useState('');
  const pinRef = useRef(null);
  const sch = schemeByKey(scheme), ex = examByKey(exam), isSem = !!ex?.needsSession, isCons = view === 'consolidated';

  // Any edit hides the shown result and cancels a request in flight, so a result can never sit under a different PIN or selection.
  const touch = () => { setSubmitted(null); setPinError(''); setFormError(''); };
  // Changing Scheme clears the semester (each scheme has its own list) and the Semester-only fields.
  const changeScheme = e => { setScheme(e.target.value); setSemester(''); setPassType(''); setMonthYear(''); touch(); };
  const changeSemester = e => { setSemester(e.target.value); touch(); };
  // Going back to Mid-1 / Mid-2 clears the Semester-only fields so they cannot leak into a Mid request.
  const changeExam = e => { setExam(e.target.value); setPassType(''); setMonthYear(''); touch(); };
  const changePin = e => { setPin(e.target.value); touch(); };
  // Switching view hides the shown result and cancels a request in flight; the exam selection is kept for when the person switches back.
  const changeView = v => { setView(v); touch(); };

  // Pass type and month / year are required for the Semester Examination only.
  const complete = isCons || (!!semester && !!ex && (!isSem || (!!passType && !!monthYear))); // consolidated needs only the PIN
  const need = isSem ? 'Choose the semester, pass type and month / year of the exam' : 'Choose a scheme, semester and examination';
  const hint = isCons ? 'Enter a PIN and click Get Result to load every semester in one place.' : complete ? 'Click Get Result to load the result for this selection.' : `${need}, then click Get Result.`;

  // Nothing is requested until Get Result is clicked: `submitted` is what useResults fetches, and null keeps it idle.
  const r = useResults(submitted?.pin, submitted?.req);
  const loading = !!submitted && r.status === 'loading';
  const label = isCons ? 'Consolidated' : (ex?.label ?? 'Selected');

  const submit = e => {
    e.preventDefault();
    if (loading) return;
    const q = parseStudentPIN(pin); // trims, upper-cases and checks the PIN format; the API re-checks it and the returned sheet
    setPinError(q.ok ? '' : q.error.message);
    setFormError(complete ? '' : `${need}.`);
    if (!q.ok) { pinRef.current?.focus(); return; }
    if (!complete) return;
    setPin(q.pin);
    if (submitted) { r.reload(); return; } // nothing was edited since the last request: fetch it again
    setSubmitted({ pin: q.pin, req: isCons ? { consolidated: true } : isSem ? { scheme, semester, exam, passType, examMonthYearId: Number(monthYear) } : { scheme, semester, exam } });
  };

  return <>
    <Head p={p} />
    <div role="group" aria-label="Result type" className="mb-3 inline-flex rounded-xl border border-slate-300 bg-white p-1 text-sm font-medium">
      {VIEWS.map(([k, l]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => changeView(k)}
        className={`rounded-lg px-4 py-1.5 ${view === k ? 'bg-brand text-white' : 'text-navy hover:bg-slate-100'}`}>{l}</button>)}
    </div>
    <form onSubmit={submit} noValidate className="card grid gap-3 sm:grid-cols-2">
      {!isCons && <><Select label="Scheme" value={scheme} onChange={changeScheme} placeholder="Select scheme" options={SBTET_SCHEMES.map(s => ({ value: s.key, label: s.label }))} />
      <Select label="Semester" value={semester} onChange={changeSemester} placeholder="Select semester" options={sch.semesters.map(s => ({ value: s.label, label: s.label }))} />
      <Select label="Examination" value={exam} onChange={changeExam} placeholder="Select examination" options={EXAMS.map(x => ({ value: x.key, label: x.label }))} /></>}
      <div>
        <label className="block text-sm font-medium">PIN
          <input ref={pinRef} value={pin} onChange={changePin} autoComplete="off" spellCheck={false} placeholder="e.g. 24005-CS-001" aria-invalid={!!pinError}
            aria-describedby={pinError ? 'results-pin-error results-pin-note' : 'results-pin-note'} className={SELECT} /></label>
        {pinError && <p id="results-pin-error" role="alert" className="mt-1 text-sm text-red-600">{pinError}</p>}
        <p id="results-pin-note" className="mt-1 text-xs text-mute">The PIN only chooses which result to look up. It does not verify who you are.</p>
      </div>
      {!isCons && isSem && <>
        <Select label="Exam Pass Type" value={passType} onChange={e => { setPassType(e.target.value); touch(); }} placeholder="Select pass type" options={PASS_TYPES.map(x => ({ value: x.key, label: x.label }))} />
        <Select label="Month / Year of Exam" value={monthYear} onChange={e => { setMonthYear(e.target.value); touch(); }} placeholder="Select month / year" options={EXAM_MONTH_YEARS.map(x => ({ value: String(x.id), label: x.label }))} />
      </>}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={loading} aria-busy={loading} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
          {loading && <RefreshCw size={16} className="animate-spin" aria-hidden="true" />}{loading ? 'Loading…' : 'Get Result'}</button>
        {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
      </div>
    </form>
    <div className="mt-4">
      {!submitted ? <p className="text-sm text-mute">{hint}</p>
        : r.status === 'loading' ? <Skeleton />
        : r.status === 'error' ? <Problem error={r.error} label={label} semester={isCons ? '' : semester} onRetry={r.reload} />
        : r.status === 'ready' ? <>
          <div className="mb-3 flex flex-wrap items-center justify-end gap-3">
            <p className="text-xs text-mute">Opens your browser’s print dialog: choose “Save as PDF”.</p>
            <button type="button" onClick={printMarksCard} className="btn-primary"><Download size={16} aria-hidden="true" />Download PDF</button>
          </div>
          {r.data.semesters ? <Consolidated d={r.data} /> : <Sheet d={r.data} label={r.data.exam ?? label} />}
          <MarksCard d={r.data} />
        </> : null}
    </div>
  </>;
}
