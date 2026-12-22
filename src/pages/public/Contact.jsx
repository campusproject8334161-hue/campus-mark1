import { MapPin, Phone } from 'lucide-react';
import { Hero } from '../../components/common/Page';
import { college } from '../../data/collegeData';
import { links } from '../../data/officialData';

export default function Contact() {
  return <><Hero title="Contact Us" /><section className="wrap py-12">
    <div className="card max-w-xl space-y-4">
      <h2 className="text-lg font-bold text-navy">{college.name.toUpperCase()} ({college.code})</h2>
      <address className="flex gap-3 not-italic"><MapPin className="shrink-0 text-brand" aria-hidden="true" /><span>{college.address.map(line => <span key={line} className="block">{line}</span>)}</span></address>
      <p className="flex items-center gap-3"><Phone className="shrink-0 text-brand" aria-hidden="true" /><a className="hover:underline" href={`tel:+91${college.phone}`}>Mob: {college.phone}</a></p>
      <p>SBTET institution code: {college.code}</p>
      <p>Grievances: <a className="break-all text-brand underline" href={`mailto:${links.grievanceEmail}`}>{links.grievanceEmail}</a></p>
      <p className="flex flex-wrap gap-4">{[['Submit a grievance', links.grievanceForm], ['YouTube channel', links.youtube], ['Official website', links.officialSite]].map(([label, url]) => <a key={label} className="text-brand underline" href={url} target="_blank" rel="noreferrer">{label}</a>)}</p>
    </div>
  </section></>;
}
