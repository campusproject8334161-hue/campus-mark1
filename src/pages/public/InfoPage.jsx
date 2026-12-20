import { useParams, useLocation, Link } from 'react-router-dom';import { Hero, Img } from '../../components/common/Page';import { pages, departments, events, pic } from '../../data/collegeData';
export default function InfoPage(){const k=useLocation().pathname.slice(1);
let title,cards;
if(k==='departments'){title='Departments';cards=departments.map(d=>[d.name,d.desc])}
else if(k==='events'){title='Events';cards=events.map(([t,d,x])=>[t,`${d} — ${x}`])}
else [title,cards]=pages[k]||['Page',[]];
return <><Hero title={title}/><section className="wrap py-12"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(([t,x],i)=><div key={t} className="card overflow-hidden !p-0"><Img src={pic(40+i)} alt={t} className="h-36 w-full"/><div className="p-5"><h3 className="font-semibold text-navy">{t}</h3><p className="mt-1 text-sm text-mute">{x}</p></div></div>)}</div>
{k==='admissions'&&<Link to="/contact" className="btn-primary mt-8">Contact admissions office</Link>}</section></>}
