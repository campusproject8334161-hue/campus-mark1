import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import { useAttendance } from '../../hooks/useAttendance';
import { MIN_ATTENDANCE, attendanceForecast, formatPercent, pickDefaultMonth } from '../../data/academic/attendance';
import ContextBar from '../../components/common/ContextBar';

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const CELL = {
  present: 'border-green-200 bg-green-50 text-ok',
  absent: 'border-red-200 bg-red-50 text-red-600',
  other: 'border-slate-200 bg-slate-100 text-ink',
  none: 'border-slate-100 bg-white text-slate-300',
};
const LABEL = { present: 'Present', absent: 'Absent' };
// Other SBTET codes, matched on the raw status. They do not change the present / absent counts.
const CODES = {
  W: ['Weekend', 'border-slate-300 bg-slate-200 text-slate-600', 'text-slate-500'],
  HP: ['Half day', 'border-amber-200 bg-amber-50 text-amber-700', 'text-amber-700'],
  H: ['Holiday', 'border-blue-200 bg-blue-50 text-blue-700', 'text-blue-700'],
  E: ['Error', 'border-purple-200 bg-purple-50 text-purple-700', 'text-purple-700'],
};

const ERRORS = {
  NETWORK: ['Can’t reach the attendance service', 'Check your connection, then tap Retry.'],
  TIMEOUT: ['SBTET is taking too long', 'The attendance server did not answer in time. Please try again in a moment.'],
  UPSTREAM: ['SBTET server not responding', 'The attendance server of SBTET is unavailable right now. Please try again later.'],
  NOT_FOUND: ['No attendance found', 'SBTET has no attendance record for this PIN yet.'],
  NO_DATA: ['No attendance published yet', 'Attendance for this PIN has not been published yet.'],
};

const Head = ({ p }) => <div className="mb-5"><h1 className="mb-2 text-2xl font-bold text-navy">Attendance</h1><ContextBar p={p} /></div>;

function Skeleton() {
  return <div className="space-y-4" role="status" aria-label="Loading attendance"><div className="card h-40 animate-pulse bg-slate-100" /><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="card h-20 animate-pulse bg-slate-100" />)}</div><div className="card h-64 animate-pulse bg-slate-100" /></div>;
}

function ErrorBox({ error, onRetry }) {
  const [title, text] = ERRORS[error?.code] || ['Couldn’t load attendance', 'Something went wrong. Please try again.'];
  const Icon = error?.code === 'NETWORK' ? WifiOff : AlertTriangle;
  return <div role="alert" className="card flex flex-col items-start gap-3 border-amber-200 bg-amber-50 sm:flex-row sm:items-center"><Icon className="shrink-0 text-amber-600" /><div className="flex-1"><p className="font-semibold text-navy">{title}</p><p className="text-sm text-mute">{text}</p></div><button onClick={onRetry} className="btn-ghost"><RefreshCw size={16} />Retry</button></div>;
}

function Summary({ s }) {
  const pct = s.percentage, ok = pct !== null && pct >= MIN_ATTENDANCE, f = attendanceForecast(s.present, s.working);
  const tone = ok ? 'text-ok' : 'text-amber-600';
  return <div className="card">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-mute">Attendance so far</p><p className={`text-4xl font-bold ${tone}`}>{formatPercent(pct)}</p></div>
      <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${ok ? 'bg-green-50 text-ok' : 'bg-amber-50 text-amber-700'}`}>{ok ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}{ok ? 'Meets minimum' : 'Attendance shortage'}</span></div>
    <div className="relative mt-4 h-3 rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct ?? 0)} aria-label="Attendance percentage">
      <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, pct ?? 0)}%` }} transition={{ duration: 0.8 }} className={`h-3 rounded-full ${ok ? 'bg-ok' : 'bg-accent'}`} />
      <span className="absolute -top-1 h-5 w-0.5 bg-navy" style={{ left: `${MIN_ATTENDANCE}%` }} title={`${MIN_ATTENDANCE}% minimum`} /></div>
    <p className="mt-1 text-right text-xs text-mute">{MIN_ATTENDANCE}% minimum</p>
    {f && <p className="mt-2 text-sm">{f.state === 'ok'
      ? (f.canMiss > 0 ? <>You can miss up to <b>{f.canMiss}</b> more working {f.canMiss === 1 ? 'day' : 'days'} and stay at {MIN_ATTENDANCE}% or above.</> : <>You are right at the limit. Avoid missing any day.</>)
      : <>Attend the next <b>{f.mustAttend}</b> working {f.mustAttend === 1 ? 'day' : 'days'} in a row to reach {MIN_ATTENDANCE}%.</>}</p>}
  </div>;
}

function MonthCalendar({ m }) {
  const byDay = new Map(m.days.map(d => [d.day, d]));
  const cells = [...Array(m.firstWeekday).fill(null), ...Array.from({ length: m.nod }, (_, i) => i + 1)];
  return <div className="card">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-navy">{m.name} {m.year}</h2><p className="text-sm text-mute">{m.present} present · {m.absent} absent{m.other ? ` · ${m.other} other` : ''}{m.percentage !== null ? ` · ${formatPercent(m.percentage)}` : ''}</p></div>
    <div className="grid grid-cols-7 gap-1.5 text-center text-xs" role="grid" aria-label={`${m.name} ${m.year} attendance`}>
      {WEEK.map((w, i) => <div key={i} className="py-1 font-semibold text-mute" aria-hidden="true">{w}</div>)}
      {cells.map((d, i) => { if (d === null) return <div key={`b${i}`} />;
        const r = byDay.get(d), kind = r ? r.kind : 'none', text = r ? (LABEL[r.kind] || CODES[r.status]?.[0] || `Status ${r.status || 'unknown'}`) : 'No record';
        return <div key={d} role="gridcell" aria-label={`${d} ${m.name}: ${text}`} title={`${d} ${m.name}: ${text}`} className={`grid h-10 place-items-center rounded-lg border text-sm font-medium ${CODES[r?.status]?.[1] || CELL[kind]}`}>{r && r.kind !== 'none' ? <span className="leading-none">{d}<span className="block text-[10px] font-bold leading-none">{r.status || '?'}</span></span> : d}</div>; })}
    </div>
    <div className="mt-3 flex flex-wrap gap-3 text-xs text-mute"><span><b className="text-ok">P</b> Present</span><span><b className="text-red-600">A</b> Absent</span>{Object.entries(CODES).map(([c, [name, , tone]]) => <span key={c}><b className={tone}>{c}</b> {name}</span>)}<span>Light cells: no record</span></div>
  </div>;
}

export default function Attendance() {
  const { info } = useStudent(), p = info.profile;
  const { status, data, error, reload } = useAttendance(p.pin);
  const [sel, setSel] = useState(null);

  if (status === 'loading') return <><Head p={p} /><Skeleton /></>;
  if (status === 'error') return <><Head p={p} /><ErrorBox error={error} onRetry={reload} /></>;

  // `sel` is only the month the student clicked. Until then (and whenever that month is not in freshly loaded data) the calendar opens on the current month, else the closest one.
  const { student, summary, months } = data, m = months.find(x => x.key === sel) || pickDefaultMonth(months);
  return <>
    <Head p={p} />
    {student.transferred && <div role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">Your record is marked as transferred. Contact the college office if the figures look wrong.</div>}
    <div className="space-y-4">
      <Summary s={summary} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[
        ['Days present', summary.present ?? '—'],
        ['Working days so far', summary.working ?? '—'],
        ['Semester total days', summary.totalWorkingDays ?? '—'],
        ['Of full semester', formatPercent(summary.totalPercentage)],
      ].map(([l, v]) => <div key={l} className="card"><p className="text-sm text-mute">{l}</p><p className="text-2xl font-bold text-navy">{v}</p></div>)}</div>
      {months.length ? <>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose month">{months.map(x => <button key={x.key} type="button" aria-pressed={x.key === m.key} onClick={() => setSel(x.key)} className={`rounded-full border px-3 py-1 text-sm font-medium ${x.key === m.key ? 'border-navy bg-navy text-white' : 'border-slate-300 bg-white text-ink hover:border-brand'}`}>{x.name.slice(0, 3)} {x.year}</button>)}</div>
        <MonthCalendar m={m} />
      </> : <div className="card text-sm text-mute">No day-wise records have been published yet.</div>}
      <button onClick={reload} className="btn-ghost"><RefreshCw size={16} />Refresh</button>
    </div>
  </>;
}
