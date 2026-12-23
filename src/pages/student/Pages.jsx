import { useEffect, useState } from 'react';
import { useStudent } from '../../context/StudentContext';import ContextBar from '../../components/common/ContextBar';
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
const p=i.profile,key=`${p.regulation}|${p.branchName}|${p.semester}`,[published,setPublished]=useState(null);
useEffect(()=>{let live=true;setPublished(null);fetch('/api/site').then(r=>r.json()).then(j=>{if(live&&j.ok)setPublished(j.data.timetables?.[key]||null)}).catch(()=>{});return()=>{live=false}},[key]);
return <><Head t="Timetable" p={i.profile}/>{published?<TimetableGrid days={days} slots={slots} cell={(r,c)=>published[r][c]||'—'}/>:th.length?<><TimetableGrid days={days} slots={slots} cell={(r,c)=>th[(r+c)%th.length].code}/><p className="mt-2 text-xs text-mute">Sample layout only. Your official timetable has not been published here yet.</p></>:<Empty p={i.profile}/>}</>};
const TimetableGrid=({days,slots,cell})=><div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-50"><tr><th className="p-3 text-left">Day</th>{slots.map(s=><th key={s} className="p-3 text-left">{s}</th>)}</tr></thead><tbody>{days.map((d,r)=><tr key={d} className="border-t"><td className="p-3 font-semibold">{d}</td>{slots.map((_,c)=><td key={c} className="p-3">{cell(r,c)}</td>)}</tr>)}</tbody></table></div>;
// Shows only the notices published from the admin dashboard. Re-checks every 30 seconds and when the tab regains focus.
export const Notifications=()=>{const p=useStudent().info.profile,[items,setItems]=useState(null),[failed,setFailed]=useState(false);
useEffect(()=>{let live=true;const load=()=>fetch('/api/college-notices').then(r=>r.json()).then(j=>{if(!j.ok)throw new Error();if(live){setItems(j.data);setFailed(false)}}).catch(()=>{if(live)setFailed(true)});
load();const t=setInterval(load,30000);window.addEventListener('focus',load);return()=>{live=false;clearInterval(t);window.removeEventListener('focus',load)}},[]);
return <><Head t="Notifications" p={p}/>
{failed&&<p role="status" className="mb-3 text-sm text-red-600">Couldn’t load notices. Retrying shortly.</p>}
{!items&&!failed&&<p className="text-mute">Loading…</p>}
<div className="grid gap-3">{items?.map(n=><article key={n.id} className="card"><p className="text-xs text-mute">{new Date(n.created).toLocaleDateString()}</p><h2 className="mt-1 font-semibold">{n.title}</h2><p className="whitespace-pre-line text-sm text-mute">{n.body}</p>{n.file&&<a className="text-sm text-brand underline" href={n.file} target="_blank" rel="noreferrer">View attachment</a>}</article>)}
{items&&!items.length&&<p className="text-mute">No notices have been published yet.</p>}</div></>};

export { default as Attendance } from './Attendance';
export { default as Profile } from './Profile';
export { default as Results } from './Results';
export { default as HallTicket } from './HallTicket';
