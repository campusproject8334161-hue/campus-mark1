import { Search } from 'lucide-react';

export default function FacultyFilters({ query, onQuery, active, onSelect, options }) {
  return <div className="space-y-4">
    <label className="relative block max-w-md">
      <span className="sr-only">Search faculty by name</span>
      <Search size={18} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
      <input type="search" value={query} onChange={e => onQuery(e.target.value)} placeholder="Search by name" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand" />
    </label>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by department">
      {options.map(o => <button key={o.slug} type="button" aria-pressed={active === o.slug} onClick={() => onSelect(o.slug)} className={active === o.slug ? 'btn-primary' : 'btn-ghost'}>{o.label}</button>)}
    </div>
  </div>;
}
