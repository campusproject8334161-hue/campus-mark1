import { GraduationCap, CalendarDays, Phone } from 'lucide-react';

// Initials from the longer name parts ("P. RAJANNA" -> "R"), since no official photos are available.
const initials = name => { const parts = name.split(/[.\s]+/).filter(Boolean), long = parts.filter(p => p.length > 2); return (long.length ? long : parts).slice(0, 2).map(p => p[0]).join(''); };

export default function FacultyCard({ person, group, department }) {
  const head = person.inCharge?.[group];
  return <article className="card flex gap-4">
    <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-navy text-lg font-bold text-white">{initials(person.name)}</span>
    <div className="min-w-0">
      <h3 className="break-words font-semibold text-navy">{person.name}</h3>
      <p className="text-sm font-medium text-brand">{person.roles[group]}</p>
      {head && <p className="mt-1"><span className="badge">I/C Head ({head.code})</span></p>}
      {head && <a href={`tel:+91${head.mobile}`} className="mt-1 flex items-center gap-1.5 text-sm text-brand hover:underline"><Phone size={15} aria-hidden="true" />{head.mobile}</a>}
      {department && <p className="text-sm text-mute">{department}</p>}
      <p className="mt-2 flex items-center gap-1.5 text-sm text-mute"><GraduationCap size={15} aria-hidden="true" />{person.qualification}</p>
      <p className="flex items-center gap-1.5 text-sm text-mute"><CalendarDays size={15} aria-hidden="true" />At this institution since {person.since}</p>
    </div>
  </article>;
}
