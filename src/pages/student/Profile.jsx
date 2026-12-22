import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, Building2, GraduationCap, RefreshCw, User } from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import { useStudentName } from '../../hooks/useAttendance';
import { parseStudentPIN } from '../../data/academic/studentClassification';
import { sbtetMismatches } from '../../data/academic/attendance';

function Section({ icon: Icon, title, to, link, className = '', children }) {
  return <section className={`card ${className}`}>
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
      <h2 className="flex items-center gap-2 font-semibold text-navy"><Icon size={18} aria-hidden="true" />{title}</h2>
      {to && <Link to={to} className="text-sm font-medium text-brand hover:underline">{link}</Link>}
    </div>
    {children}
  </section>;
}

const Fields = ({ rows }) => <dl className="grid gap-4 text-sm sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-mute">{k}</dt><dd className="mt-0.5 font-semibold text-navy">{v}</dd></div>)}</dl>;

export default function Profile() {
  const { info } = useStudent(), p = info.profile, s = useStudentName(p.pin), q = parseStudentPIN(p.pin);
  const diffs = s.student && q.ok ? sbtetMismatches({ branchCode: q.branchCode, collegeCode: p.collegeCode, regulation: p.regulation, semester: p.semester }, s.student) : [];
  const subjects = info.subjects.filter(x => x.type !== 'Training');
  const name = s.name
    || (s.status === 'loading' ? 'Loading…'
      : s.status === 'error' ? <button type="button" onClick={s.reload} className="inline-flex items-center gap-1 text-brand hover:underline"><RefreshCw size={14} aria-hidden="true" />Couldn’t load. Retry</button>
        : 'Not available');

  return <div className="space-y-5">
    <h1 className="text-2xl font-bold text-navy">My Profile</h1>
    {p.notice && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">{p.notice}</div>}
    {diffs.length > 0 && <div role="status" className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm"><AlertTriangle size={18} className="shrink-0 text-amber-600" /><div><p className="font-medium">Your official record differs. Please contact the college office.</p><ul className="list-disc pl-5 text-mute">{diffs.map(d => <li key={d}>{d.replace('SBTET lists', 'the official record shows')}</li>)}</ul></div></div>}

    <Section icon={User} title="Student information">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-navy text-white"><User size={36} aria-hidden="true" /></span>
        <div className="flex-1"><Fields rows={[['Name', name], ['Enrollment number (PIN)', p.pin]]} /></div>
      </div>
    </Section>

    <div className="grid gap-5 lg:grid-cols-2">
      <Section icon={GraduationCap} title="Academic information">
        <Fields rows={[['Year', p.yearLabel], ['Semester', p.semester ?? 'Pending'], ['Batch', p.batch], ['Regulation', p.regulation]]} />
      </Section>
      <Section icon={Building2} title="Department and course">
        <Fields rows={[['Branch', p.branchName], ...(info.curriculum?.title ? [['Course', info.curriculum.title]] : [])]} />
      </Section>
    </div>

    <Section icon={BookOpen} title="Current subjects" to="/student/syllabus" link="Open syllabus">
      {subjects.length ? <ul className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">{subjects.map(x => <li key={x.code} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><span className="block text-xs text-mute">{x.code}</span><span className="font-medium">{x.name}</span></li>)}</ul>
        : <p className="text-sm text-mute">Subjects for this semester haven’t been added yet.</p>}
    </Section>
  </div>;
}
