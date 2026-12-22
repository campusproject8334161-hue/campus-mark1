import { useState } from 'react';import { motion } from 'framer-motion';import { FileText } from 'lucide-react';
import { notificationsFor } from '../../data/academic/studentClassification';import { toast } from '../../utils/toast';import { useStudent } from '../../context/StudentContext';import ContextBar from '../../components/common/ContextBar';
const Head=({t,p})=><div className="mb-5"><h1 className="mb-2 text-2xl font-bold text-navy">{t}</h1><ContextBar p={p}/></div>;
const Empty=({p})=><div className="card text-sm text-mute">{p.classified?`The ${p.regulation} ${p.branchName} syllabus for this semester hasn’t been added yet.`:p.notice}</div>;
const real=i=>i.subjects.filter(s=>s.type!=='Training');
export const Syllabus=()=>{const i=useStudent().info,p=i.profile,max=p.semester||0,[sem,setSem]=useState(max),[open,setOpen]=useState(null);
const rows=i.curriculum?.semesters[sem]||[];
return <><Head t="Syllabus" p={p}/>{i.curriculum&&<p className="mb-3 text-sm text-mute">{i.curriculum.title}</p>}
{max>0&&<select aria-label="Semester" value={sem} onChange={e=>{setSem(+e.target.value);setOpen(null)}} className="mb-4 rounded-xl border bg-white px-3 py-2">{Array.from({length:max},(_,k)=>k+1).map(n=><option key={n} value={n}>Semester {n}</option>)}</select>}
{rows.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows.map(s=><div key={s.code} className="card"><div className="flex items-start justify-between gap-2"><span className="text-xs text-mute">{s.code}</span><span className="badge">{s.type}</span></div><h2 className="mt-1 font-semibold">{s.name}</h2><p className="text-xs text-mute">{s.credits!=null?`${s.credits} credits`:'Credits not listed'}{s.elective?' · Elective choice':''}</p>
<button onClick={()=>setOpen(open===s.code?null:s.code)} aria-expanded={open===s.code} className="btn-ghost mt-3">{open===s.code?'Hide details':'View Syllabus'}</button>
{open===s.code&&<dl className="mt-3 space-y-1 border-t pt-3 text-sm"><div><dt className="text-mute">Units</dt><dd>Not added yet</dd></div><div><dt className="text-mute">Examination scheme</dt><dd>Not added yet</dd></div></dl>}</div>)}</div>:<Empty p={p}/>}</>};
export const Timetable=()=>{const i=useStudent().info,th=real(i).filter(s=>s.type==='Theory'),days=['Mon','Tue','Wed','Thu','Fri','Sat'],slots=['9:30','10:30','11:30','1:30','2:30','3:30'];
return <><Head t="Timetable" p={i.profile}/>{th.length?<><div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-50"><tr><th className="p-3 text-left">Day</th>{slots.map(s=><th key={s} className="p-3 text-left">{s}</th>)}</tr></thead><tbody>{days.map((d,r)=><tr key={d} className="border-t"><td className="p-3 font-semibold">{d}</td>{slots.map((_,c)=><td key={c} className="p-3">{th[(r+c)%th.length].code}</td>)}</tr>)}</tbody></table></div><p className="mt-2 text-xs text-mute">Sample layout only. Your official timetable has not been published here yet.</p></>:<Empty p={i.profile}/>}</>};
export const Notifications=()=>{const p=useStudent().info.profile,all=notificationsFor(p),cats=['All',...new Set(all.map(n=>n.cat))],[f,setF]=useState('All'),list=all.filter(n=>f==='All'||n.cat===f);
return <><Head t="Notifications" p={p}/><div className="mb-4 flex flex-wrap gap-2">{cats.map(c=><button key={c} onClick={()=>setF(c)} aria-pressed={f===c} className={`btn !py-1.5 ${f===c?'bg-navy text-white':'border bg-white'}`}>{c}</button>)}</div>
<div className="grid gap-3">{list.map(n=><div key={n.id} className="card"><div className="flex items-center justify-between"><span className="badge">{n.cat}{n.target?' · For your class':''}</span><span className="text-xs text-mute">{n.date}</span></div><h2 className="mt-2 font-semibold">{n.title}</h2><p className="text-sm text-mute">{n.desc}</p><div className="mt-3 flex gap-2"><button onClick={()=>toast('Details are not available yet.')} className="btn-ghost">View Details</button>{n.pdf&&<button onClick={()=>toast('The PDF is not available yet.')} className="btn-ghost"><FileText size={16}/>PDF</button>}</div></div>)}{!list.length&&<p className="text-mute">No notifications in this category yet.</p>}</div></>};

export { default as Attendance } from './Attendance';
export { default as Profile } from './Profile';
export { default as Results } from './Results';
export { default as HallTicket } from './HallTicket';
