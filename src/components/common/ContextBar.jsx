export default function ContextBar({ p }) {
  return <div className="flex flex-wrap gap-2 text-xs">{[p.branchName, `Batch ${p.batch}`, p.regulation, p.yearLabel, p.semester ? `Semester ${p.semester}` : null].filter(Boolean).map(x => <span key={x} className="badge">{x}</span>)}</div>;
}
