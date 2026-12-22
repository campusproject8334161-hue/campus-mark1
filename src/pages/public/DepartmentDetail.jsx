import { useParams, Link } from 'react-router-dom';
import { Hero } from '../../components/common/Page';
import FacultyCard from '../../components/faculty/FacultyCard';
import { departments } from '../../data/collegeData';
import { groupBySlug } from '../../data/faculty/facultyDepartments';
import { membersOf, headOf } from '../../data/faculty/facultyData';

export default function DepartmentDetail() {
  const group = groupBySlug(useParams().slug);
  const department = group && departments.find(d => d.name === group.home);
  if (!department) return <div className="wrap py-16 text-center">Department not found. <Link className="text-brand underline" to="/departments">See all departments</Link></div>;
  const people = membersOf(group.slug), head = headOf(group.slug);
  return <><Hero title={department.name} /><section className="wrap space-y-8 py-12">
    <Link to="/departments" className="text-sm text-brand underline">All departments</Link>
    <div className="max-w-2xl space-y-2">
      <h2 className="text-xl font-bold text-navy">Overview</h2>
      <p>{department.desc}</p>
      {department.intake && <p className="text-sm font-medium">Diploma intake: {department.intake} seats</p>}
      <p className="text-sm text-mute">{people.length ? `${people.length} faculty listed in the staff records.` : 'The staff records used for this site list no faculty for this department yet.'}</p>
    </div>
    {people.length > 0 && <>
      <div>
        <h2 className="mb-2 text-xl font-bold text-navy">Head of Department</h2>
        <p className="text-sm">{head ? `${head.name}, ${head.inCharge?.[group.slug] ? `I/C ${head.inCharge[group.slug].code}, mobile ${head.inCharge[group.slug].mobile}` : head.roles[group.slug]}` : 'Not named in the staff records.'}</p>
      </div>
      <div>
        <h2 className="mb-4 text-xl font-bold text-navy">Faculty</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{people.map(p => <FacultyCard key={p.id} person={p} group={group.slug} />)}</div>
      </div>
    </>}
  </section></>;
}
