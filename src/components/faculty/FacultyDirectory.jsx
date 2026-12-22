import { useState } from 'react';
import { motion } from 'framer-motion';
import FacultyCard from './FacultyCard';
import FacultyFilters from './FacultyFilters';
import { FACULTY_GROUPS } from '../../data/faculty/facultyDepartments';
import { faculty, membersOf, matchesName } from '../../data/faculty/facultyData';

// Only groups that have records get a filter or a heading.
const groups = FACULTY_GROUPS.filter(g => membersOf(g.slug).length);
const options = [{ slug: 'all', label: 'All Faculty' }, ...groups];

export default function FacultyDirectory() {
  const [query, setQuery] = useState(''), [active, setActive] = useState('all');
  const sections = groups.filter(g => active === 'all' || g.slug === active)
    .map(g => ({ ...g, people: membersOf(g.slug).filter(p => matchesName(p, query)) })).filter(g => g.people.length);
  const shown = new Set(sections.flatMap(g => g.people.map(p => p.id))).size;
  return <div className="space-y-8">
    <FacultyFilters query={query} onQuery={setQuery} active={active} onSelect={setActive} options={options} />
    <p role="status" className="text-sm text-mute">Showing {shown} of {faculty.length} people</p>
    {!sections.length && <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-mute">No one matches that name here. Try fewer letters or choose All Faculty.</div>}
    <motion.div key={active} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
      {sections.map(g => <section key={g.slug} aria-labelledby={g.slug}>
        <h2 id={g.slug} className="mb-4 text-xl font-bold text-navy">{g.label}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{g.people.map(p => <FacultyCard key={p.id} person={p} group={g.slug} />)}</div>
      </section>)}
    </motion.div>
  </div>;
}
