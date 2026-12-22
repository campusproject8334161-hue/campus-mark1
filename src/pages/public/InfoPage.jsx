import { useLocation, Link } from 'react-router-dom';import { Hero, Img } from '../../components/common/Page';import { pages, departments, events, pic } from '../../data/collegeData';import { slugForDepartment } from '../../data/faculty/facultyDepartments';
export default function InfoPage(){const k=useLocation().pathname.slice(1);
let title,cards;
if(k==='departments'){title='Departments';cards=departments.map(d=>[d.name,d.desc])}
else if(k==='events'){title='Events';cards=events.map(([t,d,x])=>[t,`${d} — ${x}`])}
else [title,cards]=pages[k]||['Page',[]];
const photos=k==='departments'||k==='events';
return <><Hero title={title}/><section className="wrap py-12"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(([t,x,links],i)=>{const card=<div className="card h-full overflow-hidden !p-0">{photos&&<Img src={pic(40+i)} alt={t} className="h-36 w-full"/>}<div className="p-5"><h3 className="font-semibold text-navy">{t}</h3><p className="mt-1 text-sm text-mute">{x}</p>{links?.length>0&&<p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">{links.map(([l,u])=><a key={l} href={u} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand underline">{l}<span className="sr-only"> ({t}, opens in a new tab)</span></a>)}</p>}</div></div>;return k==='departments'?<Link key={t} to={`/departments/${slugForDepartment(t)}`} className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">{card}</Link>:<div key={t}>{card}</div>})}</div>
{k==='admissions'&&<Link to="/contact" className="btn-primary mt-8">Contact admissions office</Link>}</section></>}
