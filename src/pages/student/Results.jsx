import { useState } from 'react';
import { AlertTriangle, ExternalLink, RefreshCw, WifiOff } from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import { useResults } from '../../hooks/useResults';
import { EXAMS, EXAM_MONTH_YEARS, PASS_TYPES, SBTET_SCHEMES, cellText, cellTone, examByKey, schemeByKey, schemeKeyFor } from '../../data/academic/results';
import { ContextBar } from './Dashboard';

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
    NOT_FOUND: [`No ${label} result found for ${semester}`, 'SBTET has no result for this PIN and selection: it may not be published yet, or SBTET does not offer this combination. Check the selection, or try the official SBTET website.'],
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
  return <div className="space-y-4">
    <div><h2 className="font-semibold text-navy">{[d.scheme, d.semester, label, d.examMonthYear].filter(Boolean).join(' · ')}</h2><p className="text-xs text-mute">Source: TS SBTET</p></div>
    {d.info.length > 0 && <dl className="card grid gap-x-6 gap-y-3 sm:grid-cols-2">{d.info.map(s => <div key={s.label}><dt className="text-xs text-mute">{s.label}</dt><dd className="font-medium text-navy">{cellText(s.value)}</dd></div>)}</dl>}
    {d.summary.length > 0 && <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{d.summary.map(s => <div key={s.label} className="card"><dt className="text-sm text-mute">{s.label}</dt><dd className={`text-xl font-bold ${TONE[cellTone(s.value)] || 'text-navy'}`}>{cellText(s.value)}</dd></div>)}</dl>}
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-slate-50"><tr>{d.columns.map(c => <th key={c.key} scope="col" className={`whitespace-nowrap p-3 font-semibold ${ALIGN[c.align]}`}>{c.label}</th>)}</tr></thead>
        <tbody>{d.rows.map((r, i) => <tr key={i} className="border-t">{d.columns.map(c => <td key={c.key} className={`p-3 ${ALIGN[c.align]} ${TONE[cellTone(r[c.key])] || ''}`}>{cellText(r[c.key])}</td>)}</tr>)}</tbody>
      </table>
    </div>
    {d.otherDetails.length > 0 && <details className="card text-sm"><summary className="cursor-pointer font-medium text-navy">Other details from SBTET</summary>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{d.otherDetails.map(s => <div key={s.label}><dt className="text-xs text-mute">{s.label}</dt><dd>{cellText(s.value)}</dd></div>)}</dl></details>}
  </div>;
}

const Select = ({ label, value, onChange, placeholder, options, disabled }) => <label className="block text-sm font-medium">{label}
  <select value={value} onChange={onChange} disabled={disabled} className={SELECT}><option value="">{placeholder}</option>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;

export default function Results() {
  const { info } = useStudent(), p = info.profile;
  // Scheme starts at the student's regulation (C-24 -> c24, C-26 -> c26) but can be switched, like on the official site.
  const [scheme, setScheme] = useState(schemeKeyFor(p.regulation) ?? SBTET_SCHEMES[0].key);
  const [semester, setSemester] = useState(''), [exam, setExam] = useState('');
  const [passType, setPassType] = useState(''), [monthYear, setMonthYear] = useState(''); // Semester Examination only
  const sch = schemeByKey(scheme), ex = examByKey(exam), isSem = !!ex?.needsSession;

  // Changing Scheme clears the semester (each scheme has its own list) and the Semester-only fields.
  const changeScheme = e => { setScheme(e.target.value); setSemester(''); setPassType(''); setMonthYear(''); };
  // Going back to Mid-1 / Mid-2 clears the Semester-only fields so they cannot leak into a Mid request.
  const changeExam = e => { setExam(e.target.value); setPassType(''); setMonthYear(''); };

  // Fetch as soon as everything the chosen examination needs is selected; no button.
  const req = !semester || !ex ? null : !isSem ? { scheme, semester, exam }
    : passType && monthYear ? { scheme, semester, exam, passType, examMonthYearId: Number(monthYear) } : null;
  const r = useResults(p.pin, req);
  const label = ex?.label ?? 'Selected';

  return <>
    <Head p={p} />
    <form onSubmit={e => e.preventDefault()} className="card grid gap-3 sm:grid-cols-2">
      <Select label="Scheme" value={scheme} onChange={changeScheme} placeholder="Select scheme" options={SBTET_SCHEMES.map(s => ({ value: s.key, label: s.label }))} />
      <Select label="Semester" value={semester} onChange={e => setSemester(e.target.value)} placeholder="Select semester" options={sch.semesters.map(s => ({ value: s.label, label: s.label }))} />
      <Select label="Examination" value={exam} onChange={changeExam} placeholder="Select examination" options={EXAMS.map(x => ({ value: x.key, label: x.label }))} />
      <label className="block text-sm font-medium">PIN
        <input value={p.pin} readOnly aria-readonly="true" className={`${SELECT} bg-slate-50 text-mute`} /></label>
      {isSem && <>
        <Select label="Exam Pass Type" value={passType} onChange={e => setPassType(e.target.value)} placeholder="Select pass type" options={PASS_TYPES.map(x => ({ value: x.key, label: x.label }))} />
        <Select label="Month / Year of Exam" value={monthYear} onChange={e => setMonthYear(e.target.value)} placeholder="Select month / year" options={EXAM_MONTH_YEARS.map(x => ({ value: String(x.id), label: x.label }))} />
      </>}
    </form>
    <div className="mt-4">
      {!req ? <p className="text-sm text-mute">{isSem ? 'Choose the semester, pass type and month / year of the exam to see the result.' : 'Choose a scheme, semester and examination to see the result.'}</p>
        : r.status === 'loading' ? <Skeleton />
        : r.status === 'error' ? <Problem error={r.error} label={label} semester={semester} onRetry={r.reload} />
        : r.status === 'ready' ? <Sheet d={r.data} label={r.data.exam ?? label} /> : null}
    </div>
  </>;
}
