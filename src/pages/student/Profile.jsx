import { AlertTriangle, RefreshCw, User } from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import { useStudentName } from '../../hooks/useAttendance';
import { parseStudentPIN } from '../../data/academic/studentClassification';
import { sbtetMismatches } from '../../data/academic/attendance';
import { ContextBar } from './Dashboard';

function NameValue({ s }) {
  if (s.status === 'loading') return <span className="inline-block h-4 w-40 animate-pulse rounded bg-slate-200" role="status" aria-label="Loading name from SBTET" />;
  if (s.status === 'error') return <span className="text-amber-700">Couldn’t load from SBTET <button type="button" onClick={s.reload} className="ml-1 inline-flex items-center gap-1 font-medium text-brand hover:underline"><RefreshCw size={12} />Retry</button></span>;
  return s.name ? <span>{s.name}</span> : <span className="text-mute">Name not provided by SBTET</span>;
}

export default function Profile() {
  const { info } = useStudent(), p = info.profile, s = useStudentName(p.pin), q = parseStudentPIN(p.pin);
  const diffs = s.student && q.ok ? sbtetMismatches({ branchCode: q.branchCode, collegeCode: p.collegeCode, regulation: p.regulation, semester: p.semester }, s.student) : [];
  const rows = [['Name', <NameValue s={s} />], ['PIN', p.pin], ['Branch', p.branchName], ['Batch', p.batch], ['Regulation', p.regulation], ['Year', p.yearLabel], ['Semester', p.semester ?? 'Pending']];
  return <>
    <div className="mb-5"><h1 className="mb-2 text-2xl font-bold text-navy">My profile</h1><ContextBar p={p} /></div>
    <div className="card grid gap-4 sm:grid-cols-[120px_1fr]">
      <div className="grid h-28 w-28 place-items-center rounded-full bg-slate-100 text-mute"><User size={40} /></div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-mute">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
    </div>
    <p className="mt-2 text-xs text-mute">Name is fetched from TS SBTET using your PIN.</p>
    {diffs.length > 0 && <div role="status" className="mt-3 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" /><div><p className="font-medium">SBTET’s record differs from this portal</p><ul className="list-disc pl-5 text-mute">{diffs.map(d => <li key={d}>{d}</li>)}</ul></div></div>}
  </>;
}
